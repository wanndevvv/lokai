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

  const bepPorsiPerBulan =
    marginPerPorsi > 0 ? Math.ceil(biayaBulanan / marginPerPorsi) : 0;

  const balikModalBulan =
    labaPerBulan > 0 && modalAwal > 0
      ? Math.round((modalAwal / labaPerBulan) * 100) / 100
      : null;

  return {
    modalAwal: BigInt(Math.round(modalAwal)),
    biayaBulanan: Math.round(biayaBulanan),
    labaPerBulan: BigInt(labaPerBulan),
    bepPorsiPerBulan,
    balikModalBulan,
  };
}
