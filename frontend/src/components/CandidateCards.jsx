import { useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  GraduationCap,
  MapPin,
  RefreshCcw,
  School,
  Send,
  ShieldCheck,
  Store,
  Users,
} from 'lucide-react';
import { formatRupiah } from '../services/api';

const SCORE_METRICS = [
  { key: 'keramaian', label: 'Keramaian Area' },
  { key: 'akses_target', label: 'Akses Target Pasar' },
  { key: 'persaingan', label: 'Peluang Persaingan' },
  { key: 'kesesuaian_sewa', label: 'Kesesuaian Sewa' },
];

export default function CandidateCards({
  candidates = [],
  selectedCandidateId,
  onSelectCandidate,
  onApprove,
  onRevise,
  isRevising = false,
}) {
  const [showRevisionBox, setShowRevisionBox] = useState(false);
  const [revisionNote, setRevisionNote] = useState('');

  const selectedCandidate = candidates.find((c) => c.id === selectedCandidateId) || candidates[0];

  const handleRevisionSubmit = (e) => {
    e.preventDefault();
    if (!revisionNote.trim()) return;
    onRevise(revisionNote.trim());
    setShowRevisionBox(false);
    setRevisionNote('');
  };

  return (
    <div className="space-y-4">
      {/* HITL Banner */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-amber-800">
              Gerbang Persetujuan Manusia (HITL)
            </p>
            <p className="mt-0.5 text-sm text-amber-900/90">
              Agen telah memilih 3 titik terbaik. Pilih <strong>1 lokasi</strong> yang paling cocok
              lalu setujui, atau minta agen mencari ulang dengan catatan revisi.
            </p>
          </div>
        </div>
      </div>

      {/* Candidate Cards */}
      <div className="space-y-3.5">
        {candidates.map((cand) => {
          const isSelected = cand.id === selectedCandidateId;
          const loc = cand.location;

          return (
            <button
              key={cand.id}
              type="button"
              onClick={() => onSelectCandidate(cand.id)}
              className={`w-full rounded-2xl border p-4 text-left transition-all sm:p-5 ${
                isSelected
                  ? 'border-emerald-500 bg-white ring-2 ring-emerald-500/20 shadow-sm'
                  : 'border-slate-200 bg-white hover:border-emerald-300 hover:bg-slate-50/50'
              }`}
            >
              {/* Top Row */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold ${
                      isSelected
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-900 text-white'
                    }`}
                  >
                    #{cand.peringkat}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-bold text-slate-900 sm:text-base">
                        {loc.nama_jalan}
                      </h4>
                      {isSelected && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          <CheckCircle2 className="h-3 w-3" />
                          Dipilih
                        </span>
                      )}
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 font-mono font-semibold text-emerald-700 tabular-nums">
                        {formatRupiah(loc.sewa_per_bulan)}/bln
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Store className="h-3.5 w-3.5" />
                        {loc.kompetitor_count} kompetitor
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        Keramaian {loc.tingkat_keramaian}/5
                      </span>
                    </p>
                  </div>
                </div>

                {/* Total Score */}
                <div className="shrink-0 text-right">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    Skor
                  </p>
                  <p
                    className={`font-mono text-2xl font-extrabold leading-none tabular-nums ${
                      isSelected ? 'text-emerald-600' : 'text-slate-900'
                    }`}
                  >
                    {cand.skor_total}
                  </p>
                </div>
              </div>

              {/* Proximity Badges */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {loc.dekat_kampus && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">
                    <GraduationCap className="h-3 w-3" />
                    Dekat Kampus
                  </span>
                )}
                {loc.dekat_sekolah && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                    <School className="h-3 w-3" />
                    Dekat Sekolah
                  </span>
                )}
                {loc.dekat_kantor && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                    <Building2 className="h-3 w-3" />
                    Dekat Kantor
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2.5 py-0.5 font-mono text-[10px] text-slate-500 ring-1 ring-slate-200">
                  <MapPin className="h-3 w-3" />
                  Min. sewa {loc.min_sewa_bulan} bln
                </span>
              </div>

              {/* Score Breakdown Bars */}
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {SCORE_METRICS.map((m) => {
                  const val = cand.rincian_skor[m.key] ?? 0;
                  return (
                    <div key={m.key}>
                      <div className="mb-1 flex items-center justify-between text-[11px]">
                        <span className="font-medium text-slate-600">{m.label}</span>
                        <span className="font-mono font-semibold text-slate-800 tabular-nums">
                          {val}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            val >= 80
                              ? 'bg-emerald-500'
                              : val >= 65
                                ? 'bg-amber-500'
                                : 'bg-rose-500'
                          }`}
                          style={{ width: `${Math.min(100, val)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* AI Reasoning */}
              <div className="mt-4 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700">
                <span className="font-bold text-slate-900">Alasan Agen AI: </span>
                {cand.alasan}
              </div>
            </button>
          );
        })}
      </div>

      {/* Revision Form */}
      {showRevisionBox && (
        <form
          onSubmit={handleRevisionSubmit}
          className="rounded-2xl border border-amber-200 bg-white p-4 shadow-xs"
        >
          <label
            htmlFor="catatan-revisi"
            className="flex items-center gap-2 text-xs font-bold text-slate-900"
          >
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            Apa yang perlu diperbaiki agen?
          </label>
          <textarea
            id="catatan-revisi"
            rows={2}
            value={revisionNote}
            onChange={(e) => setRevisionNote(e.target.value)}
            placeholder='Contoh: "Cari yang dekat kampus, sewa lebih murah, dan minim kompetitor"'
            className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
          <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowRevisionBox(false)}
              className="rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!revisionNote.trim() || isRevising}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-amber-700 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              Kirim Revisi ke Agen
            </button>
          </div>
        </form>
      )}

      {/* Desktop/Tablet Action Bar */}
      <div className="hidden flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-slate-500">Lokasi terpilih saat ini</p>
          <p className="truncate text-sm font-bold text-slate-900">
            #{selectedCandidate?.peringkat} {selectedCandidate?.location.nama_jalan}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowRevisionBox((v) => !v)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <RefreshCcw className="h-4 w-4" />
            Minta Cari Ulang
          </button>
          <button
            type="button"
            onClick={() => onApprove(selectedCandidate)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700"
          >
            <CheckCircle2 className="h-4 w-4" />
            Setujui Lokasi Terpilih
          </button>
        </div>
      </div>

      {/* Mobile Sticky Bottom Action Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-md sm:hidden">
        <p className="mb-2 truncate text-[11px] font-medium text-slate-500">
          Dipilih: <span className="font-bold text-slate-900">#{selectedCandidate?.peringkat} {selectedCandidate?.location.nama_jalan}</span>
        </p>
        <div className="grid grid-cols-5 gap-2">
          <button
            type="button"
            onClick={() => {
              setShowRevisionBox(true);
              window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
            }}
            className="col-span-2 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700"
          >
            <RefreshCcw className="h-3.5 w-3.5" />
            Revisi
          </button>
          <button
            type="button"
            onClick={() => onApprove(selectedCandidate)}
            className="col-span-3 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white shadow-xs"
          >
            <CheckCircle2 className="h-4 w-4" />
            Setujui Lokasi
          </button>
        </div>
      </div>
    </div>
  );
}
