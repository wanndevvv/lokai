import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrismaClient } from '@prisma/client';

const __dirname = dirname(fileURLToPath(import.meta.url));
const prisma = new PrismaClient();

async function main() {
  const dataPath = resolve(__dirname, 'data', 'medan_master.json');
  const raw = JSON.parse(readFileSync(dataPath, 'utf8'));

  console.log(
    `Memulai seed LOKAI (10 kategori, ${raw.cost_templates.length} template biaya, ` +
      `${raw.districts.length} kecamatan, ${raw.locations.length} lokasi, ${raw.businesses.length} bisnis)...`,
  );

  // 1. Default guest user (tanpa login)
  let guestUser = await prisma.user.findFirst({ where: { nama: 'Guest User' } });
  if (!guestUser) {
    guestUser = await prisma.user.create({ data: { nama: 'Guest User' } });
  }

  // 2. Bersihkan data lama agar ID dan relasi cocok 100% dengan dataset baru
  await prisma.$transaction([
    prisma.costItem.deleteMany(),
    prisma.capitalPlan.deleteMany(),
    prisma.candidate.deleteMany(),
    prisma.agentStep.deleteMany(),
    prisma.approval.deleteMany(),
    prisma.analysis.deleteMany(),
    prisma.business.deleteMany(),
    prisma.costTemplate.deleteMany(),
    prisma.location.deleteMany(),
    prisma.district.deleteMany(),
    prisma.category.deleteMany(),
  ]);

  // 3. Insert categories (preserve ID)
  await prisma.category.createMany({
    data: raw.categories.map((c) => ({
      id: c.id,
      nama: c.nama,
      kelompok: c.kelompok,
      desc: c.desc || null,
    })),
  });

  // 4. Insert cost_templates
  await prisma.costTemplate.createMany({
    data: raw.cost_templates.map((t) => ({
      id: t.id,
      categoryId: t.categoryId,
      namaPos: t.namaPos,
      tipe: t.tipe,
      jumlah: BigInt(t.jumlah),
    })),
  });

  // 5. Insert districts
  await prisma.district.createMany({
    data: raw.districts.map((d) => ({
      id: d.id,
      namaKecamatan: d.namaKecamatan,
      tagline: d.tagline || null,
      centerLat: Number(d.centerLat),
      centerLng: Number(d.centerLng),
    })),
  });

  // 6. Insert locations
  await prisma.location.createMany({
    data: raw.locations.map((l) => ({
      id: l.id,
      districtId: l.districtId,
      namaJalan: l.namaJalan,
      latitude: Number(l.latitude),
      longitude: Number(l.longitude),
      tingkatKeramaian: l.tingkatKeramaian,
      dekatKampus: Boolean(l.dekatKampus),
      dekatSekolah: Boolean(l.dekatSekolah),
      dekatKantor: Boolean(l.dekatKantor),
      sewaPerBulan: BigInt(l.sewaPerBulan),
      minSewaBulan: l.minSewaBulan,
      highlight: l.highlight || null,
    })),
  });

  // 7. Insert businesses
  await prisma.business.createMany({
    data: raw.businesses.map((b) => ({
      id: b.id,
      locationId: b.locationId,
      categoryId: b.categoryId,
      nama: b.nama,
    })),
  });

  // 8. Sinkronkan sequence auto-increment PostgreSQL agar insert baru tidak bentrok ID
  const tables = ['categories', 'cost_templates', 'districts', 'locations', 'businesses'];
  for (const tbl of tables) {
    await prisma.$executeRawUnsafe(
      `SELECT setval(pg_get_serial_sequence('${tbl}', 'id'), COALESCE((SELECT MAX(id) FROM "${tbl}"), 1), true);`,
    );
  }

  console.log(
    `Seed selesai! GuestUser=${guestUser.nama}, Categories=${raw.categories.length}, ` +
      `CostTemplates=${raw.cost_templates.length}, Districts=${raw.districts.length}, ` +
      `Locations=${raw.locations.length}, Businesses=${raw.businesses.length}`,
  );
}

main()
  .catch((err) => {
    console.error('Seed gagal:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
