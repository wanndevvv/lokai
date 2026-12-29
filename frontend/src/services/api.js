// LOKAI API Service
// Set VITE_USE_MOCK=false and VITE_API_BASE_URL=http://localhost:3000/api when backend is ready.

export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const formatRupiah = (value) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

// Master Data (Mock — selaras dengan tabel categories, districts, locations, businesses, cost_templates)
export const MOCK_CATEGORIES = [
  { id: 1, nama: 'Kopi Kekinian', kelompok: 'minuman', desc: 'Es kopi susu, matcha & minuman cepat saji' },
  { id: 2, nama: 'Ayam Geprek', kelompok: 'makanan', desc: 'Makan siang & malam harga mahasiswa' },
  { id: 3, nama: 'Minuman Boba', kelompok: 'minuman', desc: 'Minuman manis & teh kekinian take-away' },
  { id: 4, nama: 'Martabak & Terang Bulan', kelompok: 'makanan', desc: 'Jajanan sore–malam ramai keluarga' },
  { id: 5, nama: 'Dimsum & Snack Box', kelompok: 'makanan', desc: 'Booth ringan cocok dekat kampus & kantor' },
  { id: 6, nama: 'Nasi Kuliner / Rice Bowl', kelompok: 'makanan', desc: 'Menu praktis pekerja & anak kos' },
];

export const MOCK_DISTRICTS = [
  {
    id: 1,
    nama_kecamatan: 'Medan Baru',
    tagline: 'Pusat kampus USU & koridor kuliner padat',
    center: [3.5685, 98.6562],
  },
  {
    id: 2,
    nama_kecamatan: 'Medan Selayang',
    tagline: 'Kawasan mahasiswa, kos & hunian berkembang',
    center: [3.5535, 98.6285],
  },
  {
    id: 3,
    nama_kecamatan: 'Medan Johor',
    tagline: 'Komplek perumahan ramai & akses keluarga',
    center: [3.5262, 98.6788],
  },
  {
    id: 4,
    nama_kecamatan: 'Medan Kota',
    tagline: 'Perkantoran, sekolah & arus lalu lintas tinggi',
    center: [3.5752, 98.6865],
  },
  {
    id: 5,
    nama_kecamatan: 'Medan Timur',
    tagline: 'Area niaga, kampus swasta & akses stasiun',
    center: [3.6062, 98.6845],
  },
];

const MOCK_LOCATIONS_BY_DISTRICT = {
  1: [
    {
      id: 101,
      district_id: 1,
      nama_jalan: 'Jl. Dr. Mansyur No. 88 (Simpang Selayang)',
      latitude: 3.5678,
      longitude: 98.6524,
      tingkat_keramaian: 5,
      dekat_kampus: true,
      dekat_sekolah: false,
      dekat_kantor: true,
      sewa_per_bulan: 2200000,
      min_sewa_bulan: 6,
      kompetitor_count: 4,
      highlight: 'Arus pejalan kaki & mahasiswa tinggi sepanjang pagi hingga malam.',
    },
    {
      id: 102,
      district_id: 1,
      nama_jalan: 'Jl. Jamin Ginting No. 312 (Dekat Pintu 1)',
      latitude: 3.5621,
      longitude: 98.6594,
      tingkat_keramaian: 5,
      dekat_kampus: true,
      dekat_sekolah: true,
      dekat_kantor: false,
      sewa_per_bulan: 2600000,
      min_sewa_bulan: 6,
      kompetitor_count: 6,
      highlight: 'Sangat terlihat dari jalan protokol, cocok untuk brand yang ingin cepat dikenal.',
    },
    {
      id: 103,
      district_id: 1,
      nama_jalan: 'Jl. Abdul Hakim No. 24 (Kawasan Kos USU)',
      latitude: 3.5712,
      longitude: 98.6478,
      tingkat_keramaian: 4,
      dekat_kampus: true,
      dekat_sekolah: false,
      dekat_kantor: false,
      sewa_per_bulan: 1500000,
      min_sewa_bulan: 3,
      kompetitor_count: 2,
      highlight: 'Sewa paling bersahabat dengan persaingan rendah di tengah kantong kos mahasiswa.',
    },
    {
      id: 104,
      district_id: 1,
      nama_jalan: 'Jl. Iskandar Muda No. 115',
      latitude: 3.5794,
      longitude: 98.6601,
      tingkat_keramaian: 4,
      dekat_kampus: false,
      dekat_sekolah: true,
      dekat_kantor: true,
      sewa_per_bulan: 2900000,
      min_sewa_bulan: 12,
      kompetitor_count: 5,
      highlight: 'Akses kendaraan roda empat mudah, trafik pekerja kantor kuat di jam makan siang.',
    },
  ],
  2: [
    {
      id: 201,
      district_id: 2,
      nama_jalan: 'Jl. Setiabudi No. 142 (Simpang Tanjung Sari)',
      latitude: 3.5562,
      longitude: 98.6342,
      tingkat_keramaian: 5,
      dekat_kampus: true,
      dekat_sekolah: true,
      dekat_kantor: false,
      sewa_per_bulan: 2100000,
      min_sewa_bulan: 6,
      kompetitor_count: 3,
      highlight: 'Koridor utama anak muda Medan Selayang dengan parkir motor lega.',
    },
    {
      id: 202,
      district_id: 2,
      nama_jalan: 'Jl. Ring Road Gagak Hitam No. 54',
      latitude: 3.5618,
      longitude: 98.6258,
      tingkat_keramaian: 4,
      dekat_kampus: false,
      dekat_sekolah: false,
      dekat_kantor: true,
      sewa_per_bulan: 2800000,
      min_sewa_bulan: 12,
      kompetitor_count: 5,
      highlight: 'Lalu lintas komuter & ojol ramai, ideal untuk konsep take-away.',
    },
    {
      id: 203,
      district_id: 2,
      nama_jalan: 'Jl. Ngumban Surbakti No. 19',
      latitude: 3.5458,
      longitude: 98.6384,
      tingkat_keramaian: 4,
      dekat_kampus: true,
      dekat_sekolah: false,
      dekat_kantor: false,
      sewa_per_bulan: 1400000,
      min_sewa_bulan: 3,
      kompetitor_count: 2,
      highlight: 'Biaya sewa ringan untuk tahap validasi pasar awal.',
    },
  ],
  3: [
    {
      id: 301,
      district_id: 3,
      nama_jalan: 'Jl. Karya Wisata No. 77 (Simpang Johor)',
      latitude: 3.5284,
      longitude: 98.6745,
      tingkat_keramaian: 5,
      dekat_kampus: false,
      dekat_sekolah: true,
      dekat_kantor: false,
      sewa_per_bulan: 1900000,
      min_sewa_bulan: 6,
      kompetitor_count: 3,
      highlight: 'Dikelilingi komplek perumahan padat & ramai pembeli sore hari.',
    },
    {
      id: 302,
      district_id: 3,
      nama_jalan: 'Jl. AH Nasution No. 102 (Depan Komplek)',
      latitude: 3.5338,
      longitude: 98.6801,
      tingkat_keramaian: 4,
      dekat_kampus: false,
      dekat_sekolah: true,
      dekat_kantor: true,
      sewa_per_bulan: 2400000,
      min_sewa_bulan: 6,
      kompetitor_count: 4,
      highlight: 'Jalur penghubung utama dengan daya beli keluarga stabil.',
    },
    {
      id: 303,
      district_id: 3,
      nama_jalan: 'Jl. Eka Rasmi No. 14',
      latitude: 3.5221,
      longitude: 98.6712,
      tingkat_keramaian: 3,
      dekat_kampus: false,
      dekat_sekolah: true,
      dekat_kantor: false,
      sewa_per_bulan: 1200000,
      min_sewa_bulan: 3,
      kompetitor_count: 1,
      highlight: 'Minim kompetitor langsung, pas untuk modal awal kecil atau gerobak/booth.',
    },
  ],
  4: [
    {
      id: 401,
      district_id: 4,
      nama_jalan: 'Jl. SM Raja No. 210 (Dekat Halte Kampus)',
      latitude: 3.5718,
      longitude: 98.6934,
      tingkat_keramaian: 5,
      dekat_kampus: true,
      dekat_sekolah: true,
      dekat_kantor: true,
      sewa_per_bulan: 2500000,
      min_sewa_bulan: 6,
      kompetitor_count: 4,
      highlight: 'Tiga segmen pasar sekaligus: mahasiswa, pelajar, dan karyawan.',
    },
    {
      id: 402,
      district_id: 4,
      nama_jalan: 'Jl. Brigjen Katamso No. 96',
      latitude: 3.5786,
      longitude: 98.6848,
      tingkat_keramaian: 4,
      dekat_kampus: false,
      dekat_sekolah: true,
      dekat_kantor: true,
      sewa_per_bulan: 2300000,
      min_sewa_bulan: 6,
      kompetitor_count: 3,
      highlight: 'Aktivitas jam makan siang tinggi dari perkantoran sekitar.',
    },
    {
      id: 403,
      district_id: 4,
      nama_jalan: 'Jl. Halat No. 45',
      latitude: 3.5764,
      longitude: 98.6982,
      tingkat_keramaian: 4,
      dekat_kampus: false,
      dekat_sekolah: true,
      dekat_kantor: false,
      sewa_per_bulan: 1550000,
      min_sewa_bulan: 3,
      kompetitor_count: 2,
      highlight: 'Kawasan kuliner lokal yang ramai dengan sewa lebih terjangkau.',
    },
  ],
  5: [
    {
      id: 501,
      district_id: 5,
      nama_jalan: 'Jl. Krakatau No. 138 (Simpang Pasar III)',
      latitude: 3.6114,
      longitude: 98.6822,
      tingkat_keramaian: 5,
      dekat_kampus: true,
      dekat_sekolah: true,
      dekat_kantor: false,
      sewa_per_bulan: 2050000,
      min_sewa_bulan: 6,
      kompetitor_count: 3,
      highlight: 'Ramai seharian oleh pelajar, mahasiswa & warga sekitar.',
    },
    {
      id: 502,
      district_id: 5,
      nama_jalan: 'Jl. HM Yamin No. 82 (Akses Stasiun)',
      latitude: 3.5974,
      longitude: 98.6889,
      tingkat_keramaian: 5,
      dekat_kampus: false,
      dekat_sekolah: false,
      dekat_kantor: true,
      sewa_per_bulan: 2700000,
      min_sewa_bulan: 6,
      kompetitor_count: 5,
      highlight: 'Trafik tinggi pekerja komuter & potensi pesanan online kuat.',
    },
    {
      id: 503,
      district_id: 5,
      nama_jalan: 'Jl. Bilal No. 32 (Dekat RS & Kampus)',
      latitude: 3.6092,
      longitude: 98.6898,
      tingkat_keramaian: 4,
      dekat_kampus: true,
      dekat_sekolah: false,
      dekat_kantor: true,
      sewa_per_bulan: 1450000,
      min_sewa_bulan: 3,
      kompetitor_count: 2,
      highlight: 'Titik strategis dengan sewa hemat dan kompetitor belum padat.',
    },
  ],
};

const MOCK_COST_TEMPLATES = {
  1: [
    { nama_pos: 'Booth portable / meja lipat', tipe: 'awal', jumlah: 950000 },
    { nama_pos: 'Peralatan seduh & blender dasar', tipe: 'awal', jumlah: 750000 },
    { nama_pos: 'Bahan baku awal (biji kopi, susu, cup)', tipe: 'awal', jumlah: 600000 },
    { nama_pos: 'Branding spanduk & daftar menu', tipe: 'awal', jumlah: 250000 },
    { nama_pos: 'Listrik, air & internet bulanan', tipe: 'bulanan', jumlah: 300000 },
  ],
  default: [
    { nama_pos: 'Booth ringkas / gerobak lipat', tipe: 'awal', jumlah: 1000000 },
    { nama_pos: 'Peralatan masak & saji dasar', tipe: 'awal', jumlah: 700000 },
    { nama_pos: 'Bahan baku & kemasan batch awal', tipe: 'awal', jumlah: 650000 },
    { nama_pos: 'Spanduk, menu & materi promosi', tipe: 'awal', jumlah: 250000 },
    { nama_pos: 'Listrik, gas & operasional bulanan', tipe: 'bulanan', jumlah: 350000 },
  ],
};

function computeScore(loc, prefs, revisionNote = '') {
  const maxSewa = prefs.maxSewa || 2500000;
  const targets = prefs.targets || [];
  const wantsCheaper = /murah|hemat|terjangkau|kecil|turun/i.test(revisionNote);
  const wantsCampus = /kampus|mahasiswa|kuliah/i.test(revisionNote);
  const wantsQuiet = /sepi|kompetitor|saing/i.test(revisionNote);

  const keramaian = Math.min(100, loc.tingkat_keramaian * 18 + 6);

  let matchedTargets = 0;
  if (targets.includes('kampus') && loc.dekat_kampus) matchedTargets += 1;
  if (targets.includes('sekolah') && loc.dekat_sekolah) matchedTargets += 1;
  if (targets.includes('kantor') && loc.dekat_kantor) matchedTargets += 1;
  const aksesTarget =
    targets.length > 0
      ? Math.round(58 + (matchedTargets / targets.length) * 38)
      : Math.round(68 + ((loc.dekat_kampus ? 1 : 0) + (loc.dekat_sekolah ? 1 : 0) + (loc.dekat_kantor ? 1 : 0)) * 9);

  const persaingan = Math.max(48, Math.min(96, 100 - loc.kompetitor_count * 8));

  const budgetRatio = loc.sewa_per_bulan / maxSewa;
  let sewaScore = budgetRatio <= 0.75 ? 95 : budgetRatio <= 1 ? 86 : Math.max(45, Math.round(85 - (budgetRatio - 1) * 70));
  if (wantsCheaper && loc.sewa_per_bulan <= 1600000) sewaScore = Math.min(99, sewaScore + 12);

  let total =
    keramaian * 0.25 +
    aksesTarget * 0.3 +
    persaingan * 0.2 +
    sewaScore * 0.25;

  if (wantsCampus && loc.dekat_kampus) total += 6;
  if (wantsQuiet && loc.kompetitor_count <= 2) total += 7;
  if (wantsCheaper && loc.sewa_per_bulan <= 1600000) total += 8;

  return {
    skor_total: Math.min(98, Math.round(total * 10) / 10),
    rincian_skor: {
      keramaian,
      akses_target: Math.min(98, aksesTarget),
      persaingan,
      kesesuaian_sewa: sewaScore,
    },
  };
}

function buildReason(loc, categoryName, districtName, revisionNote) {
  const tags = [];
  if (loc.dekat_kampus) tags.push('kampus');
  if (loc.dekat_sekolah) tags.push('sekolah');
  if (loc.dekat_kantor) tags.push('perkantoran');
  const targetText = tags.length ? tags.join(' & ') : 'hunian padat';
  const revPrefix = revisionNote ? 'Menyesuaikan revisi Anda: ' : '';

  return `${revPrefix}Titik ini unggul untuk ${categoryName} di ${districtName} karena berada dekat area ${targetText} dengan ${loc.kompetitor_count} kompetitor langsung. ${loc.highlight}`;
}

async function fetchJson(url, options = {}, retries = 0) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const res = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {}),
        },
        ...options,
      });

      const text = await res.text();
      let data = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = null;
      }

      if (!res.ok) {
        const err = new Error(data?.error || `Request gagal (${res.status} ${res.statusText})`);
        err.status = res.status;
        if (attempt < retries && res.status >= 502) {
          lastError = err;
          await delay(900 * (attempt + 1));
          continue;
        }
        throw err;
      }

      return data;
    } catch (err) {
      lastError = err;
      if (attempt < retries && (!err.status || err.status >= 502)) {
        await delay(900 * (attempt + 1));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

export async function warmupDatabase() {
  if (USE_MOCK) return { status: 'mock' };
  try {
    return await fetchJson(`${API_BASE_URL}/health/warmup`, {}, 1);
  } catch {
    return { status: 'unavailable' };
  }
}

export async function getMasterData() {
  if (!USE_MOCK) {
    return fetchJson(`${API_BASE_URL}/master`, {}, 2);
  }
  await delay(150);
  return { categories: MOCK_CATEGORIES, districts: MOCK_DISTRICTS };
}

export async function runAnalysis({ categoryId, districtId, preferensi, catatanRevisi = '' }) {
  if (!USE_MOCK) {
    return fetchJson(`${API_BASE_URL}/analyses`, {
      method: 'POST',
      body: JSON.stringify({
        category_id: categoryId,
        district_id: districtId,
        preferensi,
        catatan_revisi: catatanRevisi || null,
      }),
    });
  }

  const category = MOCK_CATEGORIES.find((c) => c.id === categoryId) || MOCK_CATEGORIES[0];
  const district = MOCK_DISTRICTS.find((d) => d.id === districtId) || MOCK_DISTRICTS[0];
  const rawLocations = MOCK_LOCATIONS_BY_DISTRICT[district.id] || MOCK_LOCATIONS_BY_DISTRICT[1];

  const scored = rawLocations
    .map((loc) => ({
      loc,
      ...computeScore(loc, preferensi, catatanRevisi),
    }))
    .sort((a, b) => b.skor_total - a.skor_total)
    .slice(0, 3);

  const candidates = scored.map((item, idx) => ({
    id: item.loc.id * 10 + idx + 1,
    analysis_id: 9001,
    location_id: item.loc.id,
    peringkat: idx + 1,
    skor_total: item.skor_total,
    rincian_skor: item.rincian_skor,
    alasan: buildReason(item.loc, category.nama, district.nama_kecamatan, catatanRevisi),
    dipilih: idx === 0,
    location: item.loc,
  }));

  const agentSteps = [
    {
      id: 1,
      urutan: 1,
      nama_tool: 'parse_user_preferences',
      label: 'Memecah kebutuhan usaha & batas sewa',
      status: 'selesai',
      duration_ms: 420,
      input: {
        kategori: category.nama,
        kecamatan: district.nama_kecamatan,
        preferensi,
        ...(catatanRevisi ? { catatan_revisi: catatanRevisi } : {}),
      },
      output: {
        prioritas: catatanRevisi ? 'Disesuaikan dengan catatan revisi pengguna' : 'Keseimbangan trafik, target pasar & sewa',
        max_sewa: preferensi.maxSewa,
      },
    },
    {
      id: 2,
      urutan: 2,
      nama_tool: 'get_locations_by_district',
      label: `Mengambil titik lokasi potensial di ${district.nama_kecamatan}`,
      status: 'selesai',
      duration_ms: 680,
      input: { district_id: district.id, nama_kecamatan: district.nama_kecamatan },
      output: {
        total_titik_ditemukan: rawLocations.length,
        lokasi: rawLocations.map((l) => l.nama_jalan),
      },
    },
    {
      id: 3,
      urutan: 3,
      nama_tool: 'count_nearby_competitors',
      label: `Menghitung kepadatan kompetitor ${category.nama}`,
      status: 'selesai',
      duration_ms: 540,
      input: { category_id: category.id, location_ids: rawLocations.map((l) => l.id) },
      output: rawLocations.reduce((acc, l) => {
        acc[l.nama_jalan] = `${l.kompetitor_count} kompetitor F&B`;
        return acc;
      }, {}),
    },
    {
      id: 4,
      urutan: 4,
      nama_tool: 'score_and_rank_locations',
      label: 'Menjalankan skoring deterministik & memilih Top 3',
      status: 'selesai',
      duration_ms: 760,
      input: { bobot: { keramaian: 0.25, akses_target: 0.3, persaingan: 0.2, sewa: 0.25 } },
      output: {
        top_3: candidates.map((c) => ({
          peringkat: c.peringkat,
          jalan: c.location.nama_jalan,
          skor_total: c.skor_total,
        })),
      },
    },
    {
      id: 5,
      urutan: 5,
      nama_tool: 'request_human_approval',
      label: 'Menahan finalisasi: menunggu keputusan Anda (HITL)',
      status: 'menunggu',
      duration_ms: 210,
      input: { gerbang: 'rencana', total_kandidat: candidates.length },
      output: { status: 'waiting_user_selection', pesan: 'Silakan pilih 1 lokasi terbaik atau minta revisi.' },
    },
  ];

  return {
    analysis: {
      id: 9001,
      category,
      district,
      preferensi,
      catatan_revisi: catatanRevisi,
      status: 'menunggu_persetujuan',
      created_at: new Date().toISOString(),
    },
    candidates,
    agent_steps: agentSteps,
  };
}

export async function reviseAnalysis({ analysisId, catatanRevisi, preferensi }) {
  if (!USE_MOCK) {
    return fetchJson(`${API_BASE_URL}/analyses/${analysisId}/revise`, {
      method: 'POST',
      body: JSON.stringify({
        catatan_revisi: catatanRevisi,
        ...(preferensi ? { preferensi } : {}),
      }),
    });
  }
  await delay(250);
  return null;
}

export async function approveAnalysis({ analysisId, candidateId }) {
  if (!USE_MOCK) {
    return fetchJson(`${API_BASE_URL}/analyses/${analysisId}/approve`, {
      method: 'POST',
      body: JSON.stringify({
        candidate_id: candidateId,
      }),
    });
  }
  await delay(150);
  return { approved: true };
}

export async function generateCapitalPlan({ candidate, category, modalUser, hargaJual, porsiPerHari }) {
  if (!USE_MOCK) {
    return fetchJson(`${API_BASE_URL}/capital-plan`, {
      method: 'POST',
      body: JSON.stringify({
        candidate_id: candidate.id,
        modal_user: modalUser,
        harga_jual: hargaJual,
        porsi_per_hari: porsiPerHari,
      }),
    });
  }

  await delay(650);
  const template = MOCK_COST_TEMPLATES[category.id] || MOCK_COST_TEMPLATES.default;
  const sewa = candidate.location.sewa_per_bulan;
  const tightBudget = modalUser < sewa + 1800000;

  const items = [
    ...template.map((t, i) => ({
      id: i + 1,
      nama_pos: t.nama_pos,
      tipe: t.tipe,
      jumlah: tightBudget && t.tipe === 'awal' ? Math.round((t.jumlah * 0.65) / 50000) * 50000 : t.jumlah,
      sumber: 'template',
    })),
    {
      id: template.length + 1,
      nama_pos: tightBudget
        ? `Estimasi sewa slot booth / halaman (${candidate.location.nama_jalan.split('(')[0].trim()})`
        : `Sewa bulan pertama (${candidate.location.nama_jalan.split('(')[0].trim()})`,
      tipe: 'bulanan',
      jumlah: tightBudget ? Math.round((sewa * 0.45) / 50000) * 50000 : sewa,
      sumber: 'lokasi',
    },
  ];

  const warning = tightBudget
    ? `Modal Anda (${formatRupiah(modalUser)}) lebih kecil dari kebutuhan sewa penuh (${formatRupiah(sewa)}/bln) + perlengkapan awal. Agen menyesuaikan skema ke konsep booth/sharing teras agar tetap realistis untuk mulai.`
    : null;

  return {
    items,
    warning,
    biaya_per_porsi: Math.round(hargaJual * 0.48),
    hari_jual_per_bulan: 26,
  };
}

export async function updateCapitalPlanItems({
  capitalPlanId,
  items,
  modalUser,
  hargaJual,
  biayaPerPorsi,
  porsiPerHari,
  hariJualPerBulan,
}) {
  if (!USE_MOCK) {
    return fetchJson(`${API_BASE_URL}/capital-plan/${capitalPlanId}/items`, {
      method: 'PUT',
      body: JSON.stringify({
        items: items.map((item) => ({
          nama_pos: item.nama_pos,
          tipe: item.tipe,
          jumlah: Number(item.jumlah) || 0,
          sumber: item.sumber || 'user',
        })),
        ...(modalUser !== undefined ? { modal_user: modalUser } : {}),
        harga_jual: hargaJual,
        biaya_per_porsi: biayaPerPorsi,
        porsi_per_hari: porsiPerHari,
        hari_jual_per_bulan: hariJualPerBulan,
      }),
    });
  }
  await delay(150);
  return { items };
}

export async function approveCapitalPlan({ capitalPlanId }) {
  if (!USE_MOCK) {
    return fetchJson(`${API_BASE_URL}/capital-plan/${capitalPlanId}/approve`, {
      method: 'POST',
    });
  }
  await delay(150);
  return { status: 'approved' };
}
