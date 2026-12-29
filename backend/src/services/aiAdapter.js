// Jembatan (Adapter) antara kontrak Frontend, PostgreSQL/Prisma, dan AI Service (FastAPI)

const STEP_LABELS = {
  load_context: 'Memecah konteks usaha, kecamatan & preferensi pengguna',
  filter_candidates: 'Menyaring titik lokasi potensial sesuai kecamatan & batas sewa',
  build_decision_matrix: 'Menyusun matriks keputusan & menghitung kompetitor sekitar',
  ahp_weighting: 'Menghitung bobot kriteria secara otomatis dengan metode AHP',
  topsis_ranking: 'Meranking seluruh lokasi dengan metode TOPSIS & memilih Top 3',
  compose_reasoning: 'Menyusun penjelasan bisnis berbasis data AHP & TOPSIS',
  finalize_candidates: 'Menyelesaikan daftar 3 kandidat lokasi terbaik',
  request_human_approval: 'Menahan finalisasi: menunggu persetujuan Anda (HITL)',
};

export function toNumber(value, fallback = 0) {
  if (value === null || value === undefined) return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Mengubah format preferensi Frontend ({ targets, maxSewa })
 * ke format yang diharapkan AI Service ({ target_pasar, budget_sewa_max, prioritas, min_sewa_bulan }).
 */
export function mapPreferensiToAi(rawPrefs = {}, catatanRevisi = '') {
  const validTargets = ['kampus', 'sekolah', 'kantor'];
  const rawTargets = Array.isArray(rawPrefs.targets)
    ? rawPrefs.targets
    : Array.isArray(rawPrefs.target_pasars)
      ? rawPrefs.target_pasars
      : [];
  const targetPasars = [...new Set(rawTargets.filter((t) => validTargets.includes(t)))];

  let targetPasar = rawPrefs.target_pasar || 'campuran';
  if (!rawPrefs.target_pasar) {
    if (targetPasars.length === 1) {
      targetPasar = targetPasars[0];
    } else {
      targetPasar = 'campuran';
    }
  }

  const budgetSewaMax =
    rawPrefs.budget_sewa_max !== undefined
      ? toNumber(rawPrefs.budget_sewa_max, null)
      : rawPrefs.maxSewa !== undefined
        ? toNumber(rawPrefs.maxSewa, null)
        : null;

  let prioritas = rawPrefs.prioritas || 'seimbang';
  if (!rawPrefs.prioritas && catatanRevisi) {
    const note = catatanRevisi.toLowerCase();
    if (/murah|hemat|terjangkau|sewa/.test(note)) prioritas = 'hemat_sewa';
    else if (/ramai|traffic|keramaian/.test(note)) prioritas = 'ramai';
    else if (/kompetitor|pesaing|saingan|sepi/.test(note)) prioritas = 'minim_persaingan';
    else if (/kampus|sekolah|kantor|target/.test(note)) prioritas = 'target_pasar';
  }

  const minSewaBulan =
    rawPrefs.min_sewa_bulan !== undefined ? toNumber(rawPrefs.min_sewa_bulan, null) : null;

  return {
    target_pasar: targetPasar,
    target_pasars: targetPasars,
    budget_sewa_max: budgetSewaMax,
    prioritas,
    ...(minSewaBulan !== null ? { min_sewa_bulan: minSewaBulan } : {}),
  };
}

/**
 * Membentuk payload request POST /agent/analyze untuk AI Service.
 */
export function buildAnalyzePayload({ category, district, preferensi, catatanRevisi, locations }) {
  return {
    category: {
      id: category.id,
      nama: category.nama,
      kelompok: category.kelompok || null,
    },
    district: district
      ? {
          id: district.id,
          nama_kecamatan: district.namaKecamatan,
        }
      : null,
    preferensi: mapPreferensiToAi(preferensi, catatanRevisi),
    catatan_revisi: catatanRevisi || null,
    locations: locations.map((loc) => ({
      id: loc.id,
      district_id: loc.districtId,
      nama_jalan: loc.namaJalan,
      latitude: toNumber(loc.latitude),
      longitude: toNumber(loc.longitude),
      tingkat_keramaian: loc.tingkatKeramaian,
      dekat_kampus: loc.dekatKampus,
      dekat_sekolah: loc.dekatSekolah,
      dekat_kantor: loc.dekatKantor,
      sewa_per_bulan: toNumber(loc.sewaPerBulan),
      min_sewa_bulan: loc.minSewaBulan,
      businesses: (loc.businesses || []).map((b) => ({
        id: b.id,
        category_id: b.categoryId,
        nama: b.nama,
      })),
    })),
  };
}

/**
 * Mengonversi skor mentah AHP/TOPSIS dari AI Service ke skala 0-100 agar cocok dengan progress bar UI.
 */
export function buildUiScoreBreakdown(rincianSkor = {}) {
  const raw = rincianSkor?.data_lokasi || {};
  const keramaian = Math.round(Math.min(100, Math.max(0, toNumber(raw.tingkat_keramaian, 3) * 20)));
  const aksesTarget = Math.round(Math.min(100, Math.max(0, toNumber(raw.skor_kesesuaian_target, 3) * 20)));
  const kompetitor = toNumber(raw.kompetitor_sejenis, 0);
  const persaingan = Math.round(Math.max(30, Math.min(100, 100 - kompetitor * 12)));
  const kesesuaianSewa = Math.round(Math.min(100, Math.max(0, toNumber(raw.skor_kesesuaian_sewa, 3) * 20)));

  return {
    keramaian,
    akses_target: aksesTarget,
    persaingan,
    kesesuaian_sewa: kesesuaianSewa,
  };
}

/**
 * Map status langkah AI Service ke status yang dibaca AgentTraceLog.jsx.
 */
export function mapAgentStepStatusToUi(status) {
  if (status === 'ok' || status === 'selesai') return 'selesai';
  if (status === 'warning') return 'warning';
  if (status === 'menunggu') return 'menunggu';
  if (status === 'skipped') return 'skipped';
  return 'error';
}

export function getAgentStepLabel(namaTool) {
  return STEP_LABELS[namaTool] || `Menjalankan tool ${namaTool}`;
}

/**
 * Mengekstrak ringkasan metadata Gemini/LLM dari langkah compose_reasoning.
 */
export function extractAiMeta(steps = []) {
  const step = steps.find((s) => (s.namaTool || s.nama_tool) === 'compose_reasoning');
  if (!step) {
    return {
      llm_used: false,
      provider: 'gemini',
      model: null,
      mode: 'template_deterministik',
      fallback_reason: null,
    };
  }

  const inp = step.input || {};
  const out = step.output || {};
  return {
    llm_used: Boolean(inp.llm_used),
    provider: inp.provider || 'gemini',
    model: inp.model || null,
    mode: out.mode || (inp.llm_used ? 'gemini_reasoning' : 'template_deterministik'),
    fallback_reason: inp.reason || null,
  };
}

/**
 * Serialisasi record Category, District, Location ke format JSON API.
 */
export function serializeCategory(cat) {
  if (!cat) return null;
  return {
    id: cat.id,
    nama: cat.nama,
    kelompok: cat.kelompok,
    desc: cat.desc || null,
  };
}

export function serializeDistrict(dist) {
  if (!dist) return null;
  return {
    id: dist.id,
    nama_kecamatan: dist.namaKecamatan,
    tagline: dist.tagline || null,
    center:
      dist.centerLat !== null && dist.centerLng !== null
        ? [toNumber(dist.centerLat), toNumber(dist.centerLng)]
        : null,
  };
}

export function serializeLocation(loc, categoryId = null) {
  if (!loc) return null;
  const businesses = loc.businesses || [];
  const kompetitorCount =
    categoryId !== null
      ? businesses.filter((b) => b.categoryId === categoryId).length
      : businesses.length;

  return {
    id: loc.id,
    district_id: loc.districtId,
    nama_jalan: loc.namaJalan,
    latitude: toNumber(loc.latitude),
    longitude: toNumber(loc.longitude),
    tingkat_keramaian: loc.tingkatKeramaian,
    dekat_kampus: loc.dekatKampus,
    dekat_sekolah: loc.dekatSekolah,
    dekat_kantor: loc.dekatKantor,
    sewa_per_bulan: toNumber(loc.sewaPerBulan),
    min_sewa_bulan: loc.minSewaBulan,
    highlight: loc.highlight || null,
    kompetitor_count: kompetitorCount,
  };
}

export function serializeCandidate(cand, categoryId = null) {
  const rawScore = toNumber(cand.skorTotal);
  const rincian = cand.rincianSkor || {};
  const uiScores = buildUiScoreBreakdown(rincian);

  return {
    id: cand.id,
    analysis_id: cand.analysisId,
    location_id: cand.locationId,
    peringkat: cand.peringkat,
    // skor_total dalam skala 0-100 untuk tampilan kartu UI; skor_topsis menyimpan nilai asli 0-1
    skor_total: Math.round(rawScore * 1000) / 10,
    skor_topsis: rawScore,
    rincian_skor: {
      ...uiScores,
      raw: rincian,
    },
    alasan: cand.alasan,
    dipilih: cand.dipilih,
    location: cand.location ? serializeLocation(cand.location, categoryId) : null,
  };
}

export function serializeAgentStep(step) {
  const durationMs =
    step.output?.duration_ms !== undefined && step.output?.duration_ms !== null
      ? toNumber(step.output.duration_ms, null)
      : null;

  return {
    id: step.id,
    urutan: step.urutan,
    nama_tool: step.namaTool,
    label: getAgentStepLabel(step.namaTool),
    status: mapAgentStepStatusToUi(step.status),
    raw_status: step.status,
    duration_ms: durationMs,
    input: step.input,
    output: step.output,
    created_at: step.createdAt,
  };
}

export function serializeCapitalPlan(plan) {
  if (!plan) return null;
  const warnings = Array.isArray(plan.warning)
    ? plan.warning
    : plan.warning
      ? [String(plan.warning)]
      : [];

  const costItems = plan.costItems || [];
  const totalBulanan = costItems
    .filter((i) => i.tipe === 'bulanan')
    .reduce((sum, i) => sum + toNumber(i.jumlah), 0);
  const modalAwal = toNumber(plan.modalAwal);
  const modalUser = toNumber(plan.modalUser);
  const hargaJual = toNumber(plan.hargaJual);
  const biayaPerPorsi = toNumber(plan.biayaPerPorsi);
  const marginPerPorsi = hargaJual - biayaPerPorsi;
  const bepTercapai = marginPerPorsi > 0 && plan.bepPorsiPerBulan !== null;
  const totalKebutuhanBulan1 = modalAwal + totalBulanan;

  return {
    id: plan.id,
    candidate_id: plan.candidateId,
    deskripsi_usaha: plan.deskripsiUsaha,
    modal_user: modalUser,
    harga_jual: hargaJual,
    biaya_per_porsi: biayaPerPorsi,
    porsi_per_hari: plan.porsiPerHari,
    hari_jual_per_bulan: plan.hariJualPerBulan,
    modal_awal: modalAwal,
    total_bulanan: totalBulanan,
    total_kebutuhan_bulan_1: totalKebutuhanBulan1,
    selisih_modal: modalUser - totalKebutuhanBulan1,
    laba_per_bulan: toNumber(plan.labaPerBulan),
    bep_tercapai: bepTercapai,
    bep_porsi_per_bulan: bepTercapai ? plan.bepPorsiPerBulan : null,
    balik_modal_bulan: plan.balikModalBulan !== null ? toNumber(plan.balikModalBulan) : null,
    catatan_agen: plan.catatanAgen,
    warning: warnings.length > 0 ? warnings.join(' ') : null,
    warnings,
    status: plan.status,
    created_at: plan.createdAt,
    items: costItems.map((item) => ({
      id: item.id,
      capital_plan_id: item.capitalPlanId,
      nama_pos: item.namaPos,
      tipe: item.tipe,
      jumlah: toNumber(item.jumlah),
      sumber: item.sumber,
    })),
  };
}
