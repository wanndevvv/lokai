import { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import logoLokai from '../assets/logo-lokai.png';
import { Check, Download, Loader2 } from 'lucide-react';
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

  const proximityLabels = [];
  if (loc.dekat_kampus) proximityLabels.push('Dekat kampus');
  if (loc.dekat_sekolah) proximityLabels.push('Dekat sekolah');
  if (loc.dekat_kantor) proximityLabels.push('Dekat kantor');

  const handleExportPng = async () => {
    if (!cardRef.current) return;
    setExporting(true);
    setExported(false);
    setExportError(null);
    try {
      const dataUrl = await toPng(cardRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#FFFFFF',
      });
      const link = document.createElement('a');
      link.download = `LOKAI-Rekomendasi-${analysis.district.nama_kecamatan.replace(/\s+/g, '-')}.png`;
      link.href = dataUrl;
      link.click();
      setExported(true);
    } catch (err) {
      console.error('Gagal export PNG:', err);
      setExportError('Gagal mengunduh gambar PNG. Silakan coba lagi.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Status Banner */}
      <div className="flex flex-col gap-3 rounded-lg border border-[#1F3E24]/25 bg-[#DCEFC4] p-4">
        <div className="flex items-start gap-2.5">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#1F3E24]" aria-hidden="true" />
          <div>
            <h1 className="text-sm font-bold text-[#1F3E24]">Lokasi disetujui &amp; dikunci</h1>
            <p className="mt-0.5 text-xs text-[#142318]/80">
              Kartu ringkasan siap diunduh sebagai gambar PNG untuk dibagikan ke WhatsApp.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleExportPng}
          disabled={exporting}
          className="lokai-btn-primary inline-flex min-h-[44px] w-full items-center justify-center gap-2 px-4 text-xs font-semibold disabled:opacity-60"
        >
          {exporting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Download className="h-4 w-4" aria-hidden="true" />
          )}
          {exported ? 'Unduh Ulang PNG' : 'Export Gambar (PNG)'}
        </button>
      </div>

      {exportError && (
        <div
          role="alert"
          className="rounded-lg border border-[#B91C1C]/30 bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#B91C1C]"
        >
          {exportError}
        </div>
      )}

      {/* Printable 4:5 Business Summary Card (ready for WhatsApp) */}
      <div
        ref={cardRef}
        className="lokai-elev-1 flex aspect-[4/5] w-full flex-col justify-between overflow-hidden rounded-[10px] border border-[#DCE5DC] bg-white"
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between bg-[#142318] px-5 py-4 text-white">
          <div className="flex items-center gap-2">
            <img
              src={logoLokai}
              alt=""
              aria-hidden="true"
              width="23"
              height="30"
              className="h-7 w-auto shrink-0 -translate-y-[1px] object-contain"
            />
            <div>
              <p className="text-[15px] font-extrabold leading-none tracking-[0.02em]">LOKAI</p>
              <p className="mt-0.5 text-[10px] text-[#CBD5E1]">Ringkasan Lokasi F&amp;B Medan</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-bold text-[#93D486]">Disetujui (HITL)</p>
            <p className="text-[10px] text-[#CBD5E1]">{dateText}</p>
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-1 flex-col justify-between p-5">
          <div>
            <div className="flex items-start justify-between gap-3 border-b border-[#DCE5DC] pb-4">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#457A4C]">
                  {analysis.category.nama} · {analysis.district.nama_kecamatan}
                </p>
                <h2 className="mt-1 text-lg font-extrabold leading-snug tracking-[-0.02em] text-[#142318]">
                  {loc.nama_jalan}
                </h2>
                <p className="mt-1 text-[11px] text-[#425446] tabular-nums">
                  {loc.latitude.toFixed(4)}, {loc.longitude.toFixed(4)}
                  {proximityLabels.length > 0 ? ` · ${proximityLabels.join(' · ')}` : ''}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[10px] font-semibold text-[#425446]">
                  Skor #{candidate.peringkat}
                </p>
                <p className="text-3xl font-extrabold leading-none tracking-[-0.02em] text-[#457A4C] tabular-nums">
                  {candidate.skor_total}
                </p>
              </div>
            </div>

            {/* Key Facts */}
            <dl className="divide-y divide-[#DCE5DC] border-b border-[#DCE5DC] text-xs">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#425446]">Estimasi sewa</dt>
                <dd className="font-bold text-[#142318] tabular-nums">
                  {formatRupiah(loc.sewa_per_bulan)}/bln (min. {loc.min_sewa_bulan} bln)
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#425446]">Tingkat keramaian</dt>
                <dd className="font-bold text-[#142318] tabular-nums">
                  {loc.tingkat_keramaian} / 5
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#425446]">Kompetitor terpetakan</dt>
                <dd className="font-bold text-[#142318] tabular-nums">
                  {loc.kompetitor_count} usaha
                </dd>
              </div>
            </dl>

            {/* Score Bars */}
            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5">
              {METRIC_LABELS.map((m) => {
                const val = candidate.rincian_skor[m.key] ?? 0;
                return (
                  <div key={m.key}>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#425446]">{m.label}</span>
                      <span className="font-bold text-[#142318] tabular-nums">{val}</span>
                    </div>
                    <div className="mt-1 h-1.5 bg-[#F8FAF8]">
                      <div
                        className="h-full bg-[#457A4C]"
                        style={{ width: `${Math.min(100, val)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 border-t border-[#DCE5DC] pt-3">
              <p className="text-[11px] font-bold text-[#142318]">Catatan Analisis</p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#425446]">{candidate.alasan}</p>
            </div>
          </div>

          <p className="border-t border-[#DCE5DC] pt-2.5 text-[10px] text-[#425446]">
            Dibuat dengan LOKAI · Data kurasi/simulasi Kota Medan
          </p>
        </div>
      </div>

      {/* Optional Capital Planner CTA */}
      {onOpenCapital && (
        <div className="rounded-lg border border-[#DCE5DC] bg-white p-4">
          <p className="text-[11px] font-bold text-[#457A4C]">Langkah lanjutan (opsional)</p>
          <h3 className="mt-1 text-sm font-bold text-[#142318]">
            Hitung alokasi modal di lokasi ini?
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#425446]">
            Bagi pos belanja awal dan bulanan agar pas dengan modal Anda, lengkap dengan proyeksi
            laba dan titik impas (BEP).
          </p>
          <button
            type="button"
            onClick={onOpenCapital}
            className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center rounded-md bg-[#142318] px-4 text-xs font-semibold text-white transition duration-150 hover:opacity-90"
          >
            Buka Kalkulator Modal
          </button>
        </div>
      )}
    </div>
  );
}
