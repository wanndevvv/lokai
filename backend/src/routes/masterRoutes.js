import { Router } from 'express';
import { prisma } from '../config/db.js';
import { serializeCategory, serializeDistrict } from '../services/aiAdapter.js';

const router = Router();

// GET /api/master — Data kategori F&B dan kecamatan Medan untuk wizard awal
router.get('/', async (_req, res, next) => {
  try {
    const [categories, districts] = await Promise.all([
      prisma.category.findMany({ orderBy: { id: 'asc' } }),
      prisma.district.findMany({ orderBy: { id: 'asc' } }),
    ]);

    res.json({
      categories: categories.map(serializeCategory),
      districts: districts.map(serializeDistrict),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/master/locations — Daftar lokasi beserta jumlah kompetitor (opsional filter district_id)
router.get('/locations', async (req, res, next) => {
  try {
    const districtId = req.query.district_id ? Number(req.query.district_id) : undefined;
    const locations = await prisma.location.findMany({
      where: districtId ? { districtId } : undefined,
      include: { businesses: true, district: true },
      orderBy: { id: 'asc' },
    });

    res.json({
      locations: locations.map((loc) => ({
        id: loc.id,
        district_id: loc.districtId,
        nama_kecamatan: loc.district?.namaKecamatan || null,
        nama_jalan: loc.namaJalan,
        latitude: Number(loc.latitude),
        longitude: Number(loc.longitude),
        tingkat_keramaian: loc.tingkatKeramaian,
        dekat_kampus: loc.dekatKampus,
        dekat_sekolah: loc.dekatSekolah,
        dekat_kantor: loc.dekatKantor,
        sewa_per_bulan: Number(loc.sewaPerBulan),
        min_sewa_bulan: loc.minSewaBulan,
        highlight: loc.highlight,
        kompetitor_count: loc.businesses.length,
      })),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
