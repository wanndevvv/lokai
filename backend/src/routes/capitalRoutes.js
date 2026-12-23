import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/db.js';
import { callAiCapitalPlan } from '../services/aiClient.js';
import { serializeCapitalPlan, toNumber } from '../services/aiAdapter.js';
import { computeCapitalMetrics } from '../services/capitalService.js';

const router = Router();

const createCapitalPlanSchema = z.object({
  candidate_id: z.coerce.number().int().positive(),
  modal_user: z.coerce.number().int().min(0),
  harga_jual: z.coerce.number().int().positive(),
  porsi_per_hari: z.coerce.number().int().positive(),
  hari_jual_per_bulan: z.coerce.number().int().min(1).max(31).default(26),
  target_margin: z.coerce.number().min(0.05).max(0.95).default(0.4),
  deskripsi_usaha: z.string().optional().nullable(),
});

const updateItemsSchema = z.object({
  items: z
    .array(
      z.object({
        nama_pos: z.string().trim().min(1),
        tipe: z.enum(['awal', 'bulanan']),
        jumlah: z.coerce.number().int().min(0),
        sumber: z.enum(['template', 'lokasi', 'user', 'agen']).optional(),
      }),
    )
    .min(1),
  harga_jual: z.coerce.number().int().positive().optional(),
  biaya_per_porsi: z.coerce.number().int().min(0).optional(),
  porsi_per_hari: z.coerce.number().int().positive().optional(),
  hari_jual_per_bulan: z.coerce.number().int().min(1).max(31).optional(),
});

// POST /api/capital-plan — Buat / perbarui rencana alokasi modal via AI Service
router.post('/', async (req, res, next) => {
  try {
    const parsed = createCapitalPlanSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Payload alokasi modal tidak valid',
        details: parsed.error.flatten(),
      });
    }

    const {
      candidate_id,
      modal_user,
      harga_jual,
      porsi_per_hari,
      hari_jual_per_bulan,
      target_margin,
      deskripsi_usaha,
    } = parsed.data;

    const candidate = await prisma.candidate.findUnique({
      where: { id: candidate_id },
      include: {
        location: true,
        analysis: {
          include: {
            category: { include: { costTemplates: true } },
          },
        },
      },
    });

    if (!candidate) {
      return res.status(404).json({ error: `Kandidat id=${candidate_id} tidak ditemukan` });
    }

    const category = candidate.analysis.category;
    const aiPayload = {
      category: {
        id: category.id,
        nama: category.nama,
        kelompok: category.kelompok,
      },
      location: {
        id: candidate.location.id,
        nama_jalan: candidate.location.namaJalan,
        sewa_per_bulan: toNumber(candidate.location.sewaPerBulan),
        min_sewa_bulan: candidate.location.minSewaBulan,
      },
      modal_user,
      harga_jual,
      porsi_per_hari,
      hari_jual_per_bulan,
      target_margin,
      cost_templates: category.costTemplates.map((t) => ({
        id: t.id,
        category_id: t.categoryId,
        nama_pos: t.namaPos,
        tipe: t.tipe,
        jumlah: toNumber(t.jumlah),
      })),
    };

    const aiPlan = await callAiCapitalPlan(aiPayload);
    const items = Array.isArray(aiPlan.items) ? aiPlan.items : [];
    const biayaPerPorsi = toNumber(aiPlan.biaya_per_porsi, Math.round(harga_jual * 0.6));
    const hariJual = toNumber(aiPlan.hari_jual_per_bulan, hari_jual_per_bulan);
    const warnings = Array.isArray(aiPlan.warning) ? aiPlan.warning : [];

    const metrics = computeCapitalMetrics({
      items,
      hargaJual: harga_jual,
      biayaPerPorsi,
      porsiPerHari: porsi_per_hari,
      hariJualPerBulan: hariJual,
    });

    const saved = await prisma.$transaction(async (tx) => {
      const existing = await tx.capitalPlan.findUnique({ where: { candidateId: candidate.id } });
      if (existing) {
        await tx.costItem.deleteMany({ where: { capitalPlanId: existing.id } });
      }

      const plan = await tx.capitalPlan.upsert({
        where: { candidateId: candidate.id },
        update: {
          deskripsiUsaha: deskripsi_usaha || null,
          modalUser: BigInt(modal_user),
          hargaJual: BigInt(harga_jual),
          biayaPerPorsi: BigInt(biayaPerPorsi),
          porsiPerHari: porsi_per_hari,
          hariJualPerBulan: hariJual,
          modalAwal: metrics.modalAwal,
          labaPerBulan: metrics.labaPerBulan,
          bepPorsiPerBulan: metrics.bepPorsiPerBulan,
          balikModalBulan: metrics.balikModalBulan,
          catatanAgen: aiPlan.catatan_agen || null,
          warning: warnings,
          status: 'draft',
        },
        create: {
          candidateId: candidate.id,
          deskripsiUsaha: deskripsi_usaha || null,
          modalUser: BigInt(modal_user),
          hargaJual: BigInt(harga_jual),
          biayaPerPorsi: BigInt(biayaPerPorsi),
          porsiPerHari: porsi_per_hari,
          hariJualPerBulan: hariJual,
          modalAwal: metrics.modalAwal,
          labaPerBulan: metrics.labaPerBulan,
          bepPorsiPerBulan: metrics.bepPorsiPerBulan,
          balikModalBulan: metrics.balikModalBulan,
          catatanAgen: aiPlan.catatan_agen || null,
          warning: warnings,
          status: 'draft',
        },
      });

      if (items.length > 0) {
        await tx.costItem.createMany({
          data: items.map((item) => ({
            capitalPlanId: plan.id,
            namaPos: item.nama_pos,
            tipe: item.tipe,
            jumlah: BigInt(Math.round(toNumber(item.jumlah))),
            sumber: item.sumber || 'template',
          })),
        });
      }

      const existingApproval = await tx.approval.findFirst({
        where: {
          analysisId: candidate.analysisId,
          gerbang: 'finalisasi',
          status: 'pending',
        },
      });

      if (!existingApproval) {
        await tx.approval.create({
          data: {
            analysisId: candidate.analysisId,
            gerbang: 'finalisasi',
            status: 'pending',
            isi: {
              capital_plan_id: plan.id,
              candidate_id: candidate.id,
              modal_user,
              modal_awal: Number(metrics.modalAwal),
              laba_per_bulan: Number(metrics.labaPerBulan),
            },
          },
        });
      }

      return tx.capitalPlan.findUnique({
        where: { id: plan.id },
        include: { costItems: { orderBy: { id: 'asc' } } },
      });
    });

    return res.status(201).json(serializeCapitalPlan(saved));
  } catch (err) {
    next(err);
  }
});

// PUT /api/capital-plan/:id/items — Edit manual rincian pos belanja modal (hitung ulang BEP & laba)
router.put('/:id/items', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID capital plan harus berupa angka positif' });
    }

    const parsed = updateItemsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Payload pos biaya tidak valid',
        details: parsed.error.flatten(),
      });
    }

    const existing = await prisma.capitalPlan.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: `Capital plan id=${id} tidak ditemukan` });
    }

    const hargaJual = parsed.data.harga_jual ?? toNumber(existing.hargaJual);
    const biayaPerPorsi = parsed.data.biaya_per_porsi ?? toNumber(existing.biayaPerPorsi);
    const porsiPerHari = parsed.data.porsi_per_hari ?? existing.porsiPerHari;
    const hariJualPerBulan = parsed.data.hari_jual_per_bulan ?? existing.hariJualPerBulan;

    const metrics = computeCapitalMetrics({
      items: parsed.data.items,
      hargaJual,
      biayaPerPorsi,
      porsiPerHari,
      hariJualPerBulan,
    });

    const updated = await prisma.$transaction(async (tx) => {
      await tx.costItem.deleteMany({ where: { capitalPlanId: id } });
      await tx.costItem.createMany({
        data: parsed.data.items.map((item) => ({
          capitalPlanId: id,
          namaPos: item.nama_pos,
          tipe: item.tipe,
          jumlah: BigInt(item.jumlah),
          sumber: item.sumber || 'user',
        })),
      });

      await tx.capitalPlan.update({
        where: { id },
        data: {
          hargaJual: BigInt(hargaJual),
          biayaPerPorsi: BigInt(biayaPerPorsi),
          porsiPerHari,
          hariJualPerBulan,
          modalAwal: metrics.modalAwal,
          labaPerBulan: metrics.labaPerBulan,
          bepPorsiPerBulan: metrics.bepPorsiPerBulan,
          balikModalBulan: metrics.balikModalBulan,
        },
      });

      return tx.capitalPlan.findUnique({
        where: { id },
        include: { costItems: { orderBy: { id: 'asc' } } },
      });
    });

    res.json(serializeCapitalPlan(updated));
  } catch (err) {
    next(err);
  }
});

// POST /api/capital-plan/:id/approve — HITL gerbang finalisasi: setujui rencana modal
router.post('/:id/approve', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID capital plan harus berupa angka positif' });
    }

    const existing = await prisma.capitalPlan.findUnique({
      where: { id },
      include: { candidate: true, costItems: { orderBy: { id: 'asc' } } },
    });

    if (!existing) {
      return res.status(404).json({ error: `Capital plan id=${id} tidak ditemukan` });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const plan = await tx.capitalPlan.update({
        where: { id },
        data: { status: 'approved' },
        include: { costItems: { orderBy: { id: 'asc' } } },
      });

      const pending = await tx.approval.findFirst({
        where: {
          analysisId: existing.candidate.analysisId,
          gerbang: 'finalisasi',
          status: 'pending',
        },
        orderBy: { id: 'desc' },
      });

      if (pending) {
        await tx.approval.update({
          where: { id: pending.id },
          data: { status: 'approved', decidedAt: new Date() },
        });
      } else {
        await tx.approval.create({
          data: {
            analysisId: existing.candidate.analysisId,
            gerbang: 'finalisasi',
            status: 'approved',
            decidedAt: new Date(),
            isi: { capital_plan_id: plan.id },
          },
        });
      }

      await tx.analysis.update({
        where: { id: existing.candidate.analysisId },
        data: { status: 'selesai' },
      });

      return plan;
    });

    res.json(serializeCapitalPlan(updated));
  } catch (err) {
    next(err);
  }
});

export default router;
