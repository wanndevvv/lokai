import { Router } from 'express';
import { z } from 'zod';
import { getOrCreateGuestUser, prisma } from '../config/db.js';
import { callAiAnalyze } from '../services/aiClient.js';
import {
  buildAnalyzePayload,
  extractAiMeta,
  serializeAgentStep,
  serializeCandidate,
  serializeCapitalPlan,
  serializeCategory,
  serializeDistrict,
} from '../services/aiAdapter.js';

const router = Router();

const createAnalysisSchema = z.object({
  category_id: z.coerce.number().int().positive(),
  district_id: z.coerce.number().int().positive(),
  preferensi: z.record(z.any()).default({}),
  catatan_revisi: z.string().optional().nullable(),
});

const reviseSchema = z.object({
  catatan_revisi: z.string().trim().min(1, 'Catatan revisi tidak boleh kosong'),
  preferensi: z.record(z.any()).optional(),
});

const approveSchema = z.object({
  candidate_id: z.coerce.number().int().positive(),
});

async function runAnalysisPipeline({ analysis, category, district, preferensi, catatanRevisi }) {
  const locations = await prisma.location.findMany({
    where: { districtId: district.id },
    include: { businesses: true },
    orderBy: { id: 'asc' },
  });

  const payload = buildAnalyzePayload({
    category,
    district,
    preferensi,
    catatanRevisi,
    locations,
  });

  const aiStart = performance.now();
  let aiResult;
  try {
    aiResult = await callAiAnalyze(payload);
  } catch (err) {
    // Jika analisis baru (belum punya kandidat), tandai status gagal agar tidak menggantung menunggu_persetujuan
    const existingCount = await prisma.candidate.count({ where: { analysisId: analysis.id } });
    if (existingCount === 0) {
      await prisma.analysis
        .update({ where: { id: analysis.id }, data: { status: 'gagal' } })
        .catch(() => {});
    }
    throw err;
  }
  const aiCallDurationMs = Math.round(performance.now() - aiStart);

  const rawCandidates = Array.isArray(aiResult.candidates) ? aiResult.candidates : [];
  const rawSteps = Array.isArray(aiResult.agent_steps) ? aiResult.agent_steps : [];
  const hasCandidates = rawCandidates.length > 0;

  // Tambah langkah terakhir HITL untuk ditampilkan di AgentTraceLog
  const hitlStep = {
    urutan: rawSteps.length + 1,
    nama_tool: 'request_human_approval',
    input: { gerbang: 'rencana', total_kandidat: rawCandidates.length },
    output: hasCandidates
      ? {
          status: 'waiting_user_selection',
          pesan: 'Silakan pilih 1 lokasi terbaik atau minta revisi.',
          ai_call_duration_ms: aiCallDurationMs,
        }
      : {
          status: 'no_candidates',
          pesan: 'Tidak ada lokasi yang memenuhi kriteria filter saat ini.',
          ai_call_duration_ms: aiCallDurationMs,
        },
    status: hasCandidates ? 'menunggu' : 'error',
  };

  const saved = await prisma.$transaction(async (tx) => {
    // Jika ini revisi, tandai approval pending sebelumnya sebagai revised SETELAH AI sukses
    if (catatanRevisi) {
      await tx.approval.updateMany({
        where: {
          analysisId: analysis.id,
          gerbang: 'rencana',
          status: 'pending',
        },
        data: {
          status: 'revised',
          catatanRevisi,
          decidedAt: new Date(),
        },
      });
    }

    // Bersihkan kandidat & langkah lama agar 1 analisis punya Top 3 aktif terbaru
    await tx.candidate.deleteMany({ where: { analysisId: analysis.id } });
    await tx.agentStep.deleteMany({ where: { analysisId: analysis.id } });

    let createdCandidates = [];
    if (rawCandidates.length > 0) {
      await tx.candidate.createMany({
        data: rawCandidates.map((c) => ({
          analysisId: analysis.id,
          locationId: c.location_id,
          peringkat: c.peringkat,
          skorTotal: c.skor_total ?? 0,
          rincianSkor: c.rincian_skor || {},
          alasan: c.alasan || '',
          // Semua kandidat belum terpilih secara final sebelum user menyetujui (HITL)
          dipilih: false,
        })),
      });
      createdCandidates = await tx.candidate.findMany({
        where: { analysisId: analysis.id },
        orderBy: { peringkat: 'asc' },
        include: {
          location: {
            include: { businesses: true },
          },
        },
      });
    }

    const allStepsToSave = [...rawSteps, hitlStep];
    const createdSteps =
      allStepsToSave.length > 0
        ? (
            await tx.agentStep.createManyAndReturn({
              data: allStepsToSave.map((s) => ({
                analysisId: analysis.id,
                urutan: s.urutan,
                namaTool: s.nama_tool,
                input: s.input || {},
                output: s.output || {},
                status: s.status || 'ok',
              })),
            })
          ).sort((a, b) => a.urutan - b.urutan)
        : [];

    const approval = hasCandidates
      ? await tx.approval.create({
          data: {
            analysisId: analysis.id,
            gerbang: 'rencana',
            isi: {
              catatan_revisi: catatanRevisi || null,
              candidate_ids: createdCandidates.map((c) => c.id),
              top_3: createdCandidates.map((c) => ({
                candidate_id: c.id,
                location_id: c.locationId,
                peringkat: c.peringkat,
                nama_jalan: c.location?.namaJalan,
                skor_topsis: Number(c.skorTotal),
              })),
            },
            status: 'pending',
          },
        })
      : null;

    const updatedAnalysis = await tx.analysis.update({
      where: { id: analysis.id },
      data: {
        preferensi,
        catatanRevisi: catatanRevisi || null,
        status: hasCandidates ? 'menunggu_persetujuan' : 'tidak_ada_kandidat',
      },
    });

    return { updatedAnalysis, createdCandidates, createdSteps, approval };
  }, { maxWait: 10000, timeout: 30000 });

  return {
    analysis: {
      id: saved.updatedAnalysis.id,
      category: serializeCategory(category),
      district: serializeDistrict(district),
      preferensi: saved.updatedAnalysis.preferensi,
      catatan_revisi: saved.updatedAnalysis.catatanRevisi,
      status: saved.updatedAnalysis.status,
      created_at: saved.updatedAnalysis.createdAt,
    },
    candidates: saved.createdCandidates.map((c) => serializeCandidate(c, category.id)),
    agent_steps: saved.createdSteps.map(serializeAgentStep),
    ai_meta: extractAiMeta(saved.createdSteps),
    approval: saved.approval
      ? {
          id: saved.approval.id,
          gerbang: saved.approval.gerbang,
          status: saved.approval.status,
          isi: saved.approval.isi,
          catatan_revisi: saved.approval.catatanRevisi,
          decided_at: saved.approval.decidedAt,
        }
      : null,
  };
}

// POST /api/analyses — Mulai analisis lokasi baru via AI Service
router.post('/', async (req, res, next) => {
  try {
    const parsed = createAnalysisSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Payload analisis tidak valid',
        details: parsed.error.flatten(),
      });
    }

    const { category_id, district_id, preferensi, catatan_revisi } = parsed.data;

    const [guestUser, category, district] = await Promise.all([
      getOrCreateGuestUser(),
      prisma.category.findUnique({ where: { id: category_id } }),
      prisma.district.findUnique({ where: { id: district_id } }),
    ]);

    if (!category) {
      return res.status(404).json({ error: `Kategori id=${category_id} tidak ditemukan` });
    }
    if (!district) {
      return res.status(404).json({ error: `Kecamatan id=${district_id} tidak ditemukan` });
    }

    const analysis = await prisma.analysis.create({
      data: {
        userId: guestUser.id,
        categoryId: category.id,
        districtId: district.id,
        preferensi,
        catatanRevisi: catatan_revisi || null,
        status: 'menunggu_persetujuan',
      },
    });

    const result = await runAnalysisPipeline({
      analysis,
      category,
      district,
      preferensi,
      catatanRevisi: catatan_revisi || null,
    });

    return res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

// GET /api/analyses/:id — Ambil detail analisis lengkap
router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID analisis harus berupa angka positif' });
    }

    const analysis = await prisma.analysis.findUnique({
      where: { id },
      include: {
        category: true,
        district: true,
        candidates: {
          orderBy: { peringkat: 'asc' },
          include: {
            location: { include: { businesses: true } },
            capitalPlan: { include: { costItems: { orderBy: { id: 'asc' } } } },
          },
        },
        agentSteps: { orderBy: { urutan: 'asc' } },
        approvals: { orderBy: { id: 'desc' } },
      },
    });

    if (!analysis) {
      return res.status(404).json({ error: `Analisis id=${id} tidak ditemukan` });
    }

    const chosen = analysis.candidates.find((c) => c.dipilih);

    res.json({
      analysis: {
        id: analysis.id,
        category: serializeCategory(analysis.category),
        district: serializeDistrict(analysis.district),
        preferensi: analysis.preferensi,
        catatan_revisi: analysis.catatanRevisi,
        status: analysis.status,
        created_at: analysis.createdAt,
      },
      candidates: analysis.candidates.map((c) => serializeCandidate(c, analysis.categoryId)),
      agent_steps: analysis.agentSteps.map(serializeAgentStep),
      ai_meta: extractAiMeta(analysis.agentSteps),
      approvals: analysis.approvals.map((a) => ({
        id: a.id,
        gerbang: a.gerbang,
        status: a.status,
        isi: a.isi,
        catatan_revisi: a.catatanRevisi,
        decided_at: a.decidedAt,
      })),
      capital_plan: chosen?.capitalPlan ? serializeCapitalPlan(chosen.capitalPlan) : null,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/analyses/:id/revise — Minta agen mencari ulang dengan catatan revisi (HITL)
router.post('/:id/revise', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID analisis harus berupa angka positif' });
    }

    const parsed = reviseSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Payload revisi tidak valid',
        details: parsed.error.flatten(),
      });
    }

    const analysis = await prisma.analysis.findUnique({
      where: { id },
      include: {
        category: true,
        district: true,
        candidates: { include: { capitalPlan: true } },
      },
    });

    if (!analysis) {
      return res.status(404).json({ error: `Analisis id=${id} tidak ditemukan` });
    }

    // Cegah revisi menghapus rencana modal yang sudah dibuat secara cascade
    const hasCapitalPlan = analysis.candidates.some((c) => Boolean(c.capitalPlan));
    if (hasCapitalPlan) {
      return res.status(409).json({
        error:
          'Analisis ini sudah memiliki rencana modal. Buat analisis baru agar riwayat lokasi dan rencana modal sebelumnya tidak hilang.',
      });
    }

    const nextPreferensi = parsed.data.preferensi
      ? { ...(analysis.preferensi || {}), ...parsed.data.preferensi }
      : analysis.preferensi || {};

    const result = await runAnalysisPipeline({
      analysis,
      category: analysis.category,
      district: analysis.district,
      preferensi: nextPreferensi,
      catatanRevisi: parsed.data.catatan_revisi,
    });

    return res.json(result);
  } catch (err) {
    next(err);
  }
});

// POST /api/analyses/:id/approve — Setujui 1 kandidat lokasi (HITL gerbang rencana)
router.post('/:id/approve', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID analisis harus berupa angka positif' });
    }

    const parsed = approveSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Payload persetujuan tidak valid',
        details: parsed.error.flatten(),
      });
    }

    const { candidate_id } = parsed.data;

    const analysis = await prisma.analysis.findUnique({
      where: { id },
      include: { category: true, district: true, candidates: true },
    });

    if (!analysis) {
      return res.status(404).json({ error: `Analisis id=${id} tidak ditemukan` });
    }

    const targetCandidate = analysis.candidates.find((c) => c.id === candidate_id);
    if (!targetCandidate) {
      return res.status(404).json({
        error: `Kandidat id=${candidate_id} bukan bagian dari analisis id=${id}`,
      });
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.candidate.updateMany({
        where: { analysisId: id },
        data: { dipilih: false },
      });

      const chosen = await tx.candidate.update({
        where: { id: candidate_id },
        data: { dipilih: true },
        include: { location: { include: { businesses: true } } },
      });

      const pendingApproval = await tx.approval.findFirst({
        where: { analysisId: id, gerbang: 'rencana', status: 'pending' },
        orderBy: { id: 'desc' },
      });

      const approval = pendingApproval
        ? await tx.approval.update({
            where: { id: pendingApproval.id },
            data: {
              status: 'approved',
              decidedAt: new Date(),
              isi: {
                ...(pendingApproval.isi || {}),
                selected_candidate_id: chosen.id,
                selected_location_id: chosen.locationId,
              },
            },
          })
        : await tx.approval.create({
            data: {
              analysisId: id,
              gerbang: 'rencana',
              status: 'approved',
              decidedAt: new Date(),
              isi: {
                selected_candidate_id: chosen.id,
                selected_location_id: chosen.locationId,
              },
            },
          });

      const updatedAnalysis = await tx.analysis.update({
        where: { id },
        data: { status: 'disetujui' },
      });

      return { updatedAnalysis, chosen, approval };
    }, { maxWait: 10000, timeout: 30000 });

    res.json({
      analysis: {
        id: updated.updatedAnalysis.id,
        status: updated.updatedAnalysis.status,
        category: serializeCategory(analysis.category),
        district: serializeDistrict(analysis.district),
      },
      selected_candidate: serializeCandidate(updated.chosen, analysis.categoryId),
      approval: {
        id: updated.approval.id,
        gerbang: updated.approval.gerbang,
        status: updated.approval.status,
        decided_at: updated.approval.decidedAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
