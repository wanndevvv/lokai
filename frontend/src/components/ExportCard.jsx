import { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  Building2,
  CheckCircle2,
  Download,
  GraduationCap,
  Loader2,
  MapPin,
  School,
  Store,
  Users,
} from 'lucide-react';
import { formatRupiah } from '../services/api';

const METRIC_LABELS = [
  { key: 'keramaian', label: 'Keramaian' },
  { key: 'akses_target', label: 'Target Pasar' },
  { key: 'persaingan', label: 'Persaingan' },
  { key: 'kesesuaian_sewa', label: 'Sewa' },
];

export default function ExportCard({ analysis, candidate, onOpenCapital }) {
  const cardRef = useRef(null);
  const [exporting, setExporting] = useState(false);
  const [exported, setExported] = useState(false);
  const [exportError, setExportError] = useState(null);

  const loc = candidate.location;
  const dateText = new Date(analysis.created_at).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const handleExportPng = async () => {
    if (!cardRef.current) return;
    setExporting(true);
    setExported(false);
    setExportError(null);
    try {
      const dataUrl = await toPng(cardRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
      });
      const link = document.createElement('a');
      link.download = `LOKAI-Rekomendasi-${analysis.district.nama_kecamatan.replace(/\s+/g, '-')}.png`;
      link.href = dataUrl;
      link.click();
      setExported(true);
    } catch (err) {
      console.error('Gagal export PNG:', err);
      setExportError('Gagal mengunduh gambar PNG. Silakan coba lagi atau gunakan browser desktop.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <section className="mx-auto w-full max-w-3xl space-y-5">
      {/* Success Header */}
      <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <CheckCircle2 className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-emerald-950 sm:text-base">
              Lokasi berhasil disetujui &amp; dikunci!
            </h2>
            <p className="text-xs text-emerald-800/90">
              Simpan ringkasan ini sebagai gambar PNG ke perangkatmu.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleExportPng}
          disabled={exporting}
          className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-60 sm:w-auto"
        >
          {exporting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          {exported ? 'Unduh Ulang PNG' : 'Export Gambar (PNG)'}
        </button>
      </div>

      {exportError && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {exportError}
        </div>
      )}

      {/* Printable / Exportable Visual Card */}
      <div
        ref={cardRef}
        className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
      >
        {/* Brand Banner */}
        <div className="bg-slate-900 px-6 py-5 text-white sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-white">
                <MapPin className="h-5 w-5" />
              </div>
              <div>
                <p className="text-base font-extrabold tracking-tight leading-none">LOKAI</p>
                <p className="mt-1 text-[11px] font-medium text-slate-300">
                  Ringkasan Rekomendasi Lokasi F&amp;B Medan
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className="inline-block rounded-full bg-emerald-500/20 px-3 py-1 text-[11px] font-semibold text-emerald-300">
                Disetujui Manusia (HITL)
              </span>
              <p className="mt-1 text-[11px] text-slate-400">{dateText}</p>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          {/* Category & Score */}
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-start">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                {analysis.category.nama} · {analysis.district.nama_kecamatan}
              </p>
              <h3 className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">
                {loc.nama_jalan}
              </h3>
              <p className="mt-1.5 font-mono text-xs text-slate-500">
                Koordinat: {loc.latitude.toFixed(4)}, {loc.longitude.toFixed(4)}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {loc.dekat_kampus && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">
                    <GraduationCap className="h-3 w-3" /> Dekat Kampus
                  </span>
                )}
                {loc.dekat_sekolah && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                    <School className="h-3 w-3" /> Dekat Sekolah
                  </span>
                )}
                {loc.dekat_kantor && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                    <Building2 className="h-3 w-3" /> Dekat Kantor
                  </span>
                )}
              </div>
            </div>

            <div className="shrink-0 rounded-2xl bg-emerald-50 px-5 py-3 text-center ring-1 ring-emerald-200">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                Skor Total (#{candidate.peringkat})
              </p>
              <p className="mt-0.5 font-mono text-3xl font-extrabold text-emerald-700 tabular-nums">
                {candidate.skor_total}
              </p>
            </div>
          </div>

          {/* Key Stats */}
          <div className="grid grid-cols-1 gap-3 border-b border-slate-100 py-5 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="text-[11px] font-medium text-slate-500">Estimasi Sewa</p>
              <p className="mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums">
                {formatRupiah(loc.sewa_per_bulan)}/bln
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">Min. {loc.min_sewa_bulan} bulan</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
                <Users className="h-3.5 w-3.5" /> Tingkat Keramaian
              </p>
              <p className="mt-1 font-mono text-sm font-bold text-slate-900">
                {loc.tingkat_keramaian} / 5
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">Potensi trafik harian</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5">
              <p className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
                <Store className="h-3.5 w-3.5" /> Kompetitor Sekitar
              </p>
              <p className="mt-1 font-mono text-sm font-bold text-slate-900">
                {loc.kompetitor_count} usaha
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">Kategori serupa</p>
            </div>
          </div>

          {/* Score Breakdown */}
          <div className="grid grid-cols-2 gap-3 border-b border-slate-100 py-5 sm:grid-cols-4">
            {METRIC_LABELS.map((m) => {
              const val = candidate.rincian_skor[m.key] ?? 0;
              return (
                <div key={m.key}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">{m.label}</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">{val}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${Math.min(100, val)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Reasoning */}
          <div className="pt-5">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Catatan Analisis Agen AI
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{candidate.alasan}</p>
          </div>

          <p className="mt-6 text-[10px] text-slate-400">
            Dibuat oleh LOKAI (Smart Site Selection Agent) · Data simulasi wilayah Kota Medan.
          </p>
        </div>
      </div>

      {/* Optional Next Feature CTA */}
      {onOpenCapital && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center">
          <div>
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">
              Fitur Lanjutan (Opsional)
            </span>
            <h3 className="mt-2 text-base font-bold text-slate-900">
              Mau dibantu perhitungan modal bisnis?
            </h3>
            <p className="mt-0.5 text-sm text-slate-600">
              Agen LOKAI dapat membagi pos belanja awal &amp; bulanan agar pas dengan modal yang
              kamu punya, lengkap dengan estimasi laba &amp; BEP.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenCapital}
            className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white transition hover:bg-slate-800 sm:w-auto"
          >
            Hitung Alokasi Modal
          </button>
        </div>
      )}
    </section>
  );
}
