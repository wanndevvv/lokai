// Utilitas ringkas untuk skoring & normalisasi nilai lokasi.
// Catatan: perhitungan utama AHP & TOPSIS dijalankan di ai-service/ (Python FastAPI).

export function normalizeTopsisToPercent(cc) {
  const val = Number(cc);
  if (!Number.isFinite(val)) return 0;
  return Math.round(Math.max(0, Math.min(1, val)) * 1000) / 10;
}
