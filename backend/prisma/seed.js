import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const CATEGORIES = [
  { nama: 'Kopi Kekinian', kelompok: 'minuman', desc: 'Es kopi susu, matcha & minuman cepat saji' },
  { nama: 'Ayam Geprek', kelompok: 'makanan', desc: 'Makan siang & malam harga mahasiswa' },
  { nama: 'Minuman Boba', kelompok: 'minuman', desc: 'Minuman manis & teh kekinian take-away' },
  { nama: 'Martabak & Terang Bulan', kelompok: 'makanan', desc: 'Jajanan sore–malam ramai keluarga' },
  { nama: 'Dimsum & Snack Box', kelompok: 'makanan', desc: 'Booth ringan cocok dekat kampus & kantor' },
  { nama: 'Nasi Kuliner / Rice Bowl', kelompok: 'makanan', desc: 'Menu praktis pekerja & anak kos' },
];

const DISTRICTS = [
  { namaKecamatan: 'Medan Baru', tagline: 'Pusat kampus USU & koridor kuliner padat', centerLat: 3.5685, centerLng: 98.6562 },
  { namaKecamatan: 'Medan Selayang', tagline: 'Kawasan mahasiswa, kos & hunian berkembang', centerLat: 3.5535, centerLng: 98.6285 },
  { namaKecamatan: 'Medan Johor', tagline: 'Komplek perumahan ramai & akses keluarga', centerLat: 3.5262, centerLng: 98.6788 },
  { namaKecamatan: 'Medan Kota', tagline: 'Perkantoran, sekolah & arus lalu lintas tinggi', centerLat: 3.5752, centerLng: 98.6865 },
  { namaKecamatan: 'Medan Timur', tagline: 'Area niaga, kampus swasta & akses stasiun', centerLat: 3.6062, centerLng: 98.6845 },
];

const LOCATIONS = [
  // Medan Baru
  {
    district: 'Medan Baru',
    namaJalan: 'Jl. Dr. Mansyur No. 88 (Simpang Selayang)',
    latitude: 3.5678,
    longitude: 98.6524,
    tingkatKeramaian: 5,
    dekatKampus: true,
    dekatSekolah: false,
    dekatKantor: true,
    sewaPerBulan: 2200000n,
    minSewaBulan: 6,
    highlight: 'Arus pejalan kaki & mahasiswa tinggi sepanjang pagi hingga malam.',
    businesses: [
      { category: 'Kopi Kekinian', nama: 'Kopi Kampus A' },
      { category: 'Kopi Kekinian', nama: 'Seduh Mansyur' },
      { category: 'Ayam Geprek', nama: 'Geprek Mahasiswa USU' },
      { category: 'Minuman Boba', nama: 'Boba Corner USU' },
    ],
  },
  {
    district: 'Medan Baru',
    namaJalan: 'Jl. Jamin Ginting No. 312 (Dekat Pintu 1)',
    latitude: 3.5621,
    longitude: 98.6594,
    tingkatKeramaian: 5,
    dekatKampus: true,
    dekatSekolah: true,
    dekatKantor: false,
    sewaPerBulan: 2600000n,
    minSewaBulan: 6,
    highlight: 'Sangat terlihat dari jalan protokol, cocok untuk brand yang ingin cepat dikenal.',
    businesses: [
      { category: 'Kopi Kekinian', nama: 'Kopi Literasi' },
      { category: 'Kopi Kekinian', nama: 'Kopi Pintu Satu' },
      { category: 'Kopi Kekinian', nama: 'Es Kopi Jalanan' },
      { category: 'Ayam Geprek', nama: 'Ayam Geprek Juara' },
      { category: 'Minuman Boba', nama: 'Brown Sugar Pintu 1' },
      { category: 'Nasi Kuliner / Rice Bowl', nama: 'Rice Bowl Jamin' },
    ],
  },
  {
    district: 'Medan Baru',
    namaJalan: 'Jl. Abdul Hakim No. 24 (Kawasan Kos USU)',
    latitude: 3.5712,
    longitude: 98.6478,
    tingkatKeramaian: 4,
    dekatKampus: true,
    dekatSekolah: false,
    dekatKantor: false,
    sewaPerBulan: 1500000n,
    minSewaBulan: 3,
    highlight: 'Sewa paling bersahabat dengan persaingan rendah di tengah kantong kos mahasiswa.',
    businesses: [
      { category: 'Ayam Geprek', nama: 'Geprek Anak Kos' },
      { category: 'Nasi Kuliner / Rice Bowl', nama: 'Warung Nasi Harian' },
    ],
  },
  {
    district: 'Medan Baru',
    namaJalan: 'Jl. Iskandar Muda No. 115',
    latitude: 3.5794,
    longitude: 98.6601,
    tingkatKeramaian: 4,
    dekatKampus: false,
    dekatSekolah: true,
    dekatKantor: true,
    sewaPerBulan: 2900000n,
    minSewaBulan: 12,
    highlight: 'Akses kendaraan roda empat mudah, trafik pekerja kantor kuat di jam makan siang.',
    businesses: [
      { category: 'Kopi Kekinian', nama: 'Kopi Kantor Muda' },
      { category: 'Kopi Kekinian', nama: 'Roastery Iskandar' },
      { category: 'Dimsum & Snack Box', nama: 'Dimsum Sore' },
      { category: 'Martabak & Terang Bulan', nama: 'Martabak Iskandar' },
      { category: 'Nasi Kuliner / Rice Bowl', nama: 'Bowl Nusantara' },
    ],
  },
  // Medan Selayang
  {
    district: 'Medan Selayang',
    namaJalan: 'Jl. Setiabudi No. 142 (Simpang Tanjung Sari)',
    latitude: 3.5562,
    longitude: 98.6342,
    tingkatKeramaian: 5,
    dekatKampus: true,
    dekatSekolah: true,
    dekatKantor: false,
    sewaPerBulan: 2100000n,
    minSewaBulan: 6,
    highlight: 'Koridor utama anak muda Medan Selayang dengan parkir motor lega.',
    businesses: [
      { category: 'Kopi Kekinian', nama: 'Kopi Setiabudi' },
      { category: 'Martabak & Terang Bulan', nama: 'Terang Bulan Tanjung' },
      { category: 'Dimsum & Snack Box', nama: 'Dimsum Tanjung Sari' },
    ],
  },
  {
    district: 'Medan Selayang',
    namaJalan: 'Jl. Ring Road Gagak Hitam No. 54',
    latitude: 3.5618,
    longitude: 98.6258,
    tingkatKeramaian: 4,
    dekatKampus: false,
    dekatSekolah: false,
    dekatKantor: true,
    sewaPerBulan: 2800000n,
    minSewaBulan: 12,
    highlight: 'Lalu lintas komuter & ojol ramai, ideal untuk konsep take-away.',
    businesses: [
      { category: 'Kopi Kekinian', nama: 'Kopi Ring Road' },
      { category: 'Kopi Kekinian', nama: 'Kopi Komuter' },
      { category: 'Ayam Geprek', nama: 'Geprek Gagak Hitam' },
      { category: 'Minuman Boba', nama: 'Boba Ring Road' },
      { category: 'Nasi Kuliner / Rice Bowl', nama: 'Rice Box Medan' },
    ],
  },
  {
    district: 'Medan Selayang',
    namaJalan: 'Jl. Ngumban Surbakti No. 19',
    latitude: 3.5458,
    longitude: 98.6384,
    tingkatKeramaian: 4,
    dekatKampus: true,
    dekatSekolah: false,
    dekatKantor: false,
    sewaPerBulan: 1400000n,
    minSewaBulan: 3,
    highlight: 'Biaya sewa ringan untuk tahap validasi pasar awal.',
    businesses: [
      { category: 'Ayam Geprek', nama: 'Geprek Hemat' },
      { category: 'Minuman Boba', nama: 'Teh Manis Surbakti' },
    ],
  },
  // Medan Johor
  {
    district: 'Medan Johor',
    namaJalan: 'Jl. Karya Wisata No. 77 (Simpang Johor)',
    latitude: 3.5284,
    longitude: 98.6745,
    tingkatKeramaian: 5,
    dekatKampus: false,
    dekatSekolah: true,
    dekatKantor: false,
    sewaPerBulan: 1900000n,
    minSewaBulan: 6,
    highlight: 'Dikelilingi komplek perumahan padat & ramai pembeli sore hari.',
    businesses: [
      { category: 'Kopi Kekinian', nama: 'Kopi Johor' },
      { category: 'Martabak & Terang Bulan', nama: 'Martabak Karya' },
      { category: 'Dimsum & Snack Box', nama: 'Dimsum Keluarga' },
    ],
  },
  {
    district: 'Medan Johor',
    namaJalan: 'Jl. AH Nasution No. 102 (Depan Komplek)',
    latitude: 3.5338,
    longitude: 98.6801,
    tingkatKeramaian: 4,
    dekatKampus: false,
    dekatSekolah: true,
    dekatKantor: true,
    sewaPerBulan: 2400000n,
    minSewaBulan: 6,
    highlight: 'Jalur penghubung utama dengan daya beli keluarga stabil.',
    businesses: [
      { category: 'Kopi Kekinian', nama: 'Kopi Nasution' },
      { category: 'Ayam Geprek', nama: 'Geprek Komplek' },
      { category: 'Minuman Boba', nama: 'Boba Time Johor' },
      { category: 'Nasi Kuliner / Rice Bowl', nama: 'Nasi Bowl AH' },
    ],
  },
  {
    district: 'Medan Johor',
    namaJalan: 'Jl. Eka Rasmi No. 14',
    latitude: 3.5221,
    longitude: 98.6712,
    tingkatKeramaian: 3,
    dekatKampus: false,
    dekatSekolah: true,
    dekatKantor: false,
    sewaPerBulan: 1200000n,
    minSewaBulan: 3,
    highlight: 'Minim kompetitor langsung, pas untuk modal awal kecil atau gerobak/booth.',
    businesses: [
      { category: 'Martabak & Terang Bulan', nama: 'Terang Bulan Eka' },
    ],
  },
  // Medan Kota
  {
    district: 'Medan Kota',
    namaJalan: 'Jl. SM Raja No. 210 (Dekat Halte Kampus)',
    latitude: 3.5718,
    longitude: 98.6934,
    tingkatKeramaian: 5,
    dekatKampus: true,
    dekatSekolah: true,
    dekatKantor: true,
    sewaPerBulan: 2500000n,
    minSewaBulan: 6,
    highlight: 'Tiga segmen pasar sekaligus: mahasiswa, pelajar, dan karyawan.',
    businesses: [
      { category: 'Kopi Kekinian', nama: 'Kopi Halte SM' },
      { category: 'Ayam Geprek', nama: 'Geprek SM Raja' },
      { category: 'Minuman Boba', nama: 'Boba Station' },
      { category: 'Nasi Kuliner / Rice Bowl', nama: 'Rice Bowl Kota' },
    ],
  },
  {
    district: 'Medan Kota',
    namaJalan: 'Jl. Brigjen Katamso No. 96',
    latitude: 3.5786,
    longitude: 98.6848,
    tingkatKeramaian: 4,
    dekatKampus: false,
    dekatSekolah: true,
    dekatKantor: true,
    sewaPerBulan: 2300000n,
    minSewaBulan: 6,
    highlight: 'Aktivitas jam makan siang tinggi dari perkantoran sekitar.',
    businesses: [
      { category: 'Kopi Kekinian', nama: 'Kopi Katamso' },
      { category: 'Nasi Kuliner / Rice Bowl', nama: 'Makan Siang Katamso' },
      { category: 'Dimsum & Snack Box', nama: 'Snack Box Kantor' },
    ],
  },
  {
    district: 'Medan Kota',
    namaJalan: 'Jl. Halat No. 45',
    latitude: 3.5764,
    longitude: 98.6982,
    tingkatKeramaian: 4,
    dekatKampus: false,
    dekatSekolah: true,
    dekatKantor: false,
    sewaPerBulan: 1550000n,
    minSewaBulan: 3,
    highlight: 'Kawasan kuliner lokal yang ramai dengan sewa lebih terjangkau.',
    businesses: [
      { category: 'Ayam Geprek', nama: 'Geprek Halat' },
      { category: 'Martabak & Terang Bulan', nama: 'Martabak Halat' },
    ],
  },
  // Medan Timur
  {
    district: 'Medan Timur',
    namaJalan: 'Jl. Krakatau No. 138 (Simpang Pasar III)',
    latitude: 3.6114,
    longitude: 98.6822,
    tingkatKeramaian: 5,
    dekatKampus: true,
    dekatSekolah: true,
    dekatKantor: false,
    sewaPerBulan: 2050000n,
    minSewaBulan: 6,
    highlight: 'Ramai seharian oleh pelajar, mahasiswa & warga sekitar.',
    businesses: [
      { category: 'Kopi Kekinian', nama: 'Kopi Krakatau' },
      { category: 'Dimsum & Snack Box', nama: 'Dimsum Pasar III' },
      { category: 'Minuman Boba', nama: 'Boba Krakatau' },
    ],
  },
  {
    district: 'Medan Timur',
    namaJalan: 'Jl. HM Yamin No. 82 (Akses Stasiun)',
    latitude: 3.5974,
    longitude: 98.6889,
    tingkatKeramaian: 5,
    dekatKampus: false,
    dekatSekolah: false,
    dekatKantor: true,
    sewaPerBulan: 2700000n,
    minSewaBulan: 6,
    highlight: 'Trafik tinggi pekerja komuter & potensi pesanan online kuat.',
    businesses: [
      { category: 'Kopi Kekinian', nama: 'Kopi Stasiun' },
      { category: 'Kopi Kekinian', nama: 'Espresso Yamin' },
      { category: 'Ayam Geprek', nama: 'Geprek Express' },
      { category: 'Nasi Kuliner / Rice Bowl', nama: 'Bowl Komuter' },
      { category: 'Minuman Boba', nama: 'Teh Stasiun' },
    ],
  },
  {
    district: 'Medan Timur',
    namaJalan: 'Jl. Bilal No. 32 (Dekat RS & Kampus)',
    latitude: 3.6092,
    longitude: 98.6898,
    tingkatKeramaian: 4,
    dekatKampus: true,
    dekatSekolah: false,
    dekatKantor: true,
    sewaPerBulan: 1450000n,
    minSewaBulan: 3,
    highlight: 'Titik strategis dengan sewa hemat dan kompetitor belum padat.',
    businesses: [
      { category: 'Nasi Kuliner / Rice Bowl', nama: 'Rice Bowl Bilal' },
      { category: 'Dimsum & Snack Box', nama: 'Dimsum Bilal' },
    ],
  },
];

const COST_TEMPLATES_BY_CATEGORY = {
  'Kopi Kekinian': [
    { namaPos: 'Booth portable / meja lipat', tipe: 'awal', jumlah: 950000n },
    { namaPos: 'Peralatan seduh & blender dasar', tipe: 'awal', jumlah: 750000n },
    { namaPos: 'Bahan baku awal (biji kopi, susu, cup)', tipe: 'awal', jumlah: 600000n },
    { namaPos: 'Branding spanduk & daftar menu', tipe: 'awal', jumlah: 250000n },
    { namaPos: 'Listrik, air & internet bulanan', tipe: 'bulanan', jumlah: 300000n },
  ],
  'Minuman Boba': [
    { namaPos: 'Booth take-away & sealer cup manual', tipe: 'awal', jumlah: 1100000n },
    { namaPos: 'Shaker, termos es & peralatan saji', tipe: 'awal', jumlah: 550000n },
    { namaPos: 'Bahan baku awal (boba, bubuk teh, gula, cup)', tipe: 'awal', jumlah: 650000n },
    { namaPos: 'Spanduk & stiker brand', tipe: 'awal', jumlah: 250000n },
    { namaPos: 'Listrik, air & es batu bulanan', tipe: 'bulanan', jumlah: 350000n },
  ],
  DEFAULT: [
    { namaPos: 'Booth ringkas / gerobak lipat', tipe: 'awal', jumlah: 1000000n },
    { namaPos: 'Peralatan masak & saji dasar', tipe: 'awal', jumlah: 700000n },
    { namaPos: 'Bahan baku & kemasan batch awal', tipe: 'awal', jumlah: 650000n },
    { namaPos: 'Spanduk, menu & materi promosi', tipe: 'awal', jumlah: 250000n },
    { namaPos: 'Listrik, gas & operasional bulanan', tipe: 'bulanan', jumlah: 350000n },
  ],
};

async function main() {
  console.log('Seeding database LOKAI (Kota Medan)...');

  // 1. Default guest user (tanpa login)
  let guestUser = await prisma.user.findFirst({ where: { nama: 'Guest User' } });
  if (!guestUser) {
    guestUser = await prisma.user.create({ data: { nama: 'Guest User' } });
  }

  // 2. Categories
  const categoryMap = new Map();
  for (const cat of CATEGORIES) {
    const saved = await prisma.category.upsert({
      where: { nama: cat.nama },
      update: { kelompok: cat.kelompok, desc: cat.desc },
      create: cat,
    });
    categoryMap.set(saved.nama, saved);
  }

  // 3. Cost templates (reset per kategori hanya jika kosong agar idempotent)
  for (const [catName, cat] of categoryMap.entries()) {
    const existingCount = await prisma.costTemplate.count({ where: { categoryId: cat.id } });
    if (existingCount === 0) {
      const templates = COST_TEMPLATES_BY_CATEGORY[catName] || COST_TEMPLATES_BY_CATEGORY.DEFAULT;
      await prisma.costTemplate.createMany({
        data: templates.map((t) => ({
          categoryId: cat.id,
          namaPos: t.namaPos,
          tipe: t.tipe,
          jumlah: t.jumlah,
        })),
      });
    }
  }

  // 4. Districts
  const districtMap = new Map();
  for (const dist of DISTRICTS) {
    const saved = await prisma.district.upsert({
      where: { namaKecamatan: dist.namaKecamatan },
      update: {
        tagline: dist.tagline,
        centerLat: dist.centerLat,
        centerLng: dist.centerLng,
      },
      create: dist,
    });
    districtMap.set(saved.namaKecamatan, saved);
  }

  // 5. Locations & Businesses
  let locCreated = 0;
  let bizCreated = 0;
  for (const loc of LOCATIONS) {
    const district = districtMap.get(loc.district);
    if (!district) continue;

    let savedLoc = await prisma.location.findFirst({
      where: { districtId: district.id, namaJalan: loc.namaJalan },
    });

    if (!savedLoc) {
      savedLoc = await prisma.location.create({
        data: {
          districtId: district.id,
          namaJalan: loc.namaJalan,
          latitude: loc.latitude,
          longitude: loc.longitude,
          tingkatKeramaian: loc.tingkatKeramaian,
          dekatKampus: loc.dekatKampus,
          dekatSekolah: loc.dekatSekolah,
          dekatKantor: loc.dekatKantor,
          sewaPerBulan: loc.sewaPerBulan,
          minSewaBulan: loc.minSewaBulan,
          highlight: loc.highlight,
        },
      });
      locCreated += 1;
    }

    const existingBizCount = await prisma.business.count({ where: { locationId: savedLoc.id } });
    if (existingBizCount === 0 && loc.businesses.length > 0) {
      await prisma.business.createMany({
        data: loc.businesses
          .filter((b) => categoryMap.has(b.category))
          .map((b) => ({
            locationId: savedLoc.id,
            categoryId: categoryMap.get(b.category).id,
            nama: b.nama,
          })),
      });
      bizCreated += loc.businesses.length;
    }
  }

  console.log(
    `Seed selesai! User=${guestUser.nama}, Categories=${categoryMap.size}, Districts=${districtMap.size}, NewLocations=${locCreated}, NewBusinesses=${bizCreated}`,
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
