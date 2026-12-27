function formatRupiahSimple(amount) {
  return `Rp${Math.round(Number(amount) || 0).toLocaleString('id-ID')}`;
}

/**
 * Kalkulator finansial deterministik untuk fitur lanjutan Alokasi Modal.
 * Menghitung modal_awal, biaya_bulanan, laba_per_bulan, BEP (porsi/bulan), dan estimasi balik modal.
 */
export function computeCapitalMetrics({
  items = [],
  hargaJual,
  biayaPerPorsi,
  porsiPerHari,
  hariJualPerBulan = 26,
}) {
  const modalAwal = items
    .filter((i) => i.tipe === 'awal')
    .reduce((sum, i) => sum + Number(i.jumlah || 0), 0);

  const biayaBulanan = items
    .filter((i) => i.tipe === 'bulanan')
    .reduce((sum, i) => sum + Number(i.jumlah || 0), 0);

  const marginPerPorsi = Number(hargaJual) - Number(biayaPerPorsi);
  const porsiBulan = Number(porsiPerHari) * Number(hariJualPerBulan);
  const labaKotorBulan = marginPerPorsi * porsiBulan;
  const labaPerBulan = Math.round(labaKotorBulan - biayaBulanan);

  const bepTercapai = marginPerPorsi > 0;
  const bepPorsiPerBulan = bepTercapai
    ? Math.ceil(biayaBulanan / marginPerPorsi)
    : null;

  const balikModalBulan =
    labaPerBulan > 0 && modalAwal > 0
      ? Math.round((modalAwal / labaPerBulan) * 100) / 100
      : null;

  return {
    modalAwal: BigInt(Math.round(modalAwal)),
    biayaBulanan: Math.round(biayaBulanan),
    totalKebutuhanBulan1: Math.round(modalAwal + biayaBulanan),
    marginPerPorsi: Math.round(marginPerPorsi),
    labaPerBulan: BigInt(labaPerBulan),
    bepTercapai,
    bepPorsiPerBulan,
    balikModalBulan,
  };
}

/**
 * Menyusun daftar peringatan modal secara konsisten (dipakai saat generate & saat edit manual).
 */
export function buildCapitalWarnings({
  modalUser,
  modalAwal,
  biayaBulanan,
  hargaJual,
  biayaPerPorsi,
  sewaPerBulan = 0,
  extraWarnings = [],
}) {
  const warnings = [];
  const modal = Number(modalUser) || 0;
  const awal = Number(modalAwal) || 0;
  const bulanan = Number(biayaBulanan) || 0;
  const totalBulan1 = awal + bulanan;
  const margin = Number(hargaJual) - Number(biayaPerPorsi);

  if (modal > 0 && totalBulan1 > modal) {
    const kurang = totalBulan1 - modal;
    warnings.push(
      `Modal (${formatRupiahSimple(modal)}) belum mencukupi total kebutuhan awal + operasional bulan pertama (${formatRupiahSimple(totalBulan1)}). Kekurangan dana: ${formatRupiahSimple(kurang)}.`,
    );
  }

  if (modal > 0 && Number(sewaPerBulan) > modal) {
    warnings.push(
      `Biaya sewa lokasi (${formatRupiahSimple(sewaPerBulan)}/bulan) melebihi modal awal yang dimiliki. Pertimbangkan konsep booth/sharing teras atau lokasi lebih terjangkau.`,
    );
  }

  if (margin <= 0) {
    warnings.push(
      `Margin per porsi tidak positif (harga jual ${formatRupiahSimple(hargaJual)} vs biaya per porsi ${formatRupiahSimple(biayaPerPorsi)}). BEP tidak dapat dicapai sebelum harga jual dinaikkan atau biaya per porsi ditekan.`,
    );
  }

  // Gabungkan warning tambahan dari AI service tanpa duplikasi
  for (const w of extraWarnings) {
    if (w && !warnings.includes(w)) {
      warnings.push(String(w));
    }
  }

  return warnings;
}
