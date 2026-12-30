import { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, Check, RefreshCcw } from 'lucide-react';
import { formatRupiah } from '../services/api';

const EASE = [0.22, 1, 0.36, 1];

const SCORE_METRICS = [
  { key: 'keramaian', label: 'Keramaian' },
  { key: 'akses_target', label: 'Target Pasar' },
  { key: 'persaingan', label: 'Persaingan' },
  { key: 'kesesuaian_sewa', label: 'Sewa' },
];

export default function CandidateCards({
  candidates = [],
  selectedCandidateId,
  onSelectCandidate,
  onHoverCandidate,
  onApprove,
  onRevise,
  aiMeta = null,
  isRevising = false,
  isApproving = false,
}) {
  const [showRevisionBox, setShowRevisionBox] = useState(false);
  const [revisionNote, setRevisionNote] = useState('');

  const selectedCandidate = candidates.find((c) => c.id === selectedCandidateId) || candidates[0];

  const handleRevisionSubmit = (e) => {
    e.preventDefault();
    if (!revisionNote.trim() || isRevising) return;
    onRevise(revisionNote.trim());
    setShowRevisionBox(false);
    setRevisionNote('');
  };

  return (
    <div className="space-y-5">
      {/* HITL Banner dengan accent bar kiri tebal Amber #F59E0B */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: EASE }}
        className="flex items-start gap-3 rounded-2xl border-l-4 border-l-[#F59E0B] bg-[#FEF3C7] px-5 py-4 text-[13px] text-[#92400E]"
      >
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div>
          <p className="font-bold">Menunggu Persetujuan Manusia (HITL)</p>
          <p className="mt-0.5 leading-relaxed text-[#142318]/85">
            Pilih satu kandidat lalu setujui, atau kirim catatan revisi untuk pencarian ulang.
          </p>
          {aiMeta && (
            <p className="mt-1.5 text-[13px] font-semibold text-[#1F3E24]">
              {aiMeta.llm_used
                ? aiMeta.mode === 'gemini_tool_calling'
                  ? `Analisis & tool calling dijalankan oleh Gemini (${aiMeta.model || 'gemini-3.5-flash-lite'}).`
                  : `Alasan dirangkai oleh Gemini (${aiMeta.model || 'gemini-3.5-flash-lite'}).`
                : 'Mode deterministik (fallback).'}
            </p>
          )}
        </div>
      </motion.div>

      {/* Candidate List (rounded-2xl p-6, soft tint #DCEFC4 saat aktif, tanpa nested border) */}
      <div className="space-y-4">
        {candidates.map((cand, idx) => {
          const isSelected = cand.id === selectedCandidateId;
          const loc = cand.location;
          const proximityLabels = [];
          if (loc.dekat_kampus) proximityLabels.push('Dekat kampus');
          if (loc.dekat_sekolah) proximityLabels.push('Dekat sekolah');
          if (loc.dekat_kantor) proximityLabels.push('Dekat kantor');
          proximityLabels.push(`Min. ${loc.min_sewa_bulan} bln`);

          return (
            <motion.button
              key={cand.id}
              type="button"
              onClick={() => onSelectCandidate(cand.id)}
              onMouseEnter={() => onHoverCandidate && onHoverCandidate(cand.id)}
              onMouseLeave={() => onHoverCandidate && onHoverCandidate(null)}
              onFocus={() => onHoverCandidate && onHoverCandidate(cand.id)}
              aria-pressed={isSelected}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ y: -4 }}
              transition={{ duration: 0.35, delay: idx * 0.08, ease: EASE }}
              className={`w-full rounded-2xl p-6 text-left transition ${
                isSelected
                  ? 'lokai-card-hover bg-[#DCEFC4] ring-2 ring-[#457A4C]'
                  : 'lokai-card-rest bg-white hover:ring-1 hover:ring-[#457A4C]'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex rounded-[10px] px-2.5 py-0.5 text-[13px] font-bold tabular-nums ${
                        isSelected ? 'bg-[#457A4C] text-white' : 'bg-[#F1F6EE] text-[#457A4C]'
                      }`}
                    >
                      #{cand.peringkat}
                    </span>
                    {isSelected && (
                      <span className="inline-flex items-center gap-1 text-[13px] font-bold text-[#1F3E24]">
                        <Check className="h-4 w-4" aria-hidden="true" />
                        Dipilih sementara
                      </span>
                    )}
                  </div>
                  <h2 className="mt-2 text-xl font-semibold leading-snug text-[#142318]">
                    {loc.nama_jalan}
                  </h2>
                  <p className="mt-1 text-[13px] text-[#425446] tabular-nums">
                    <span className="font-semibold text-[#142318]">
                      {formatRupiah(loc.sewa_per_bulan)}/bln
                    </span>
                    {' · '}
                    {loc.kompetitor_count} kompetitor terpetakan
                  </p>
                </div>

                <div className="shrink-0 text-right">
                  <p className="text-[13px] font-medium text-[#425446]">Skor</p>
                  <p
                    className={`text-3xl font-extrabold leading-none tracking-[-0.03em] tabular-nums ${
                      isSelected ? 'text-[#1F3E24]' : 'text-[#457A4C]'
                    }`}
                  >
                    {cand.skor_total}
                  </p>
                </div>
              </div>

              <p className="mt-3 text-[13px] text-[#425446]">{proximityLabels.join(' · ')}</p>

              {/* Score Bars */}
              <div className="mt-5 grid grid-cols-2 gap-x-5 gap-y-3 border-t border-[#142318]/10 pt-4">
                {SCORE_METRICS.map((m) => {
                  const val = cand.rincian_skor[m.key] ?? 0;
                  return (
                    <div key={m.key}>
                      <div className="mb-1.5 flex items-center justify-between text-[13px]">
                        <span className="text-[#425446]">{m.label}</span>
                        <span className="font-bold text-[#142318] tabular-nums">{val}</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-white/80">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            val >= 75
                              ? 'bg-[#64B37C]'
                              : val >= 55
                                ? 'bg-[#F59E0B]'
                                : 'bg-[#B91C1C]'
                          }`}
                          style={{ width: `${Math.min(100, val)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="mt-4 border-t border-[#142318]/10 pt-3.5 text-[13px] leading-relaxed text-[#425446]">
                <span className="font-semibold text-[#142318]">Alasan: </span>
                {cand.alasan}
              </p>
            </motion.button>
          );
        })}
      </div>

      {/* Revision Form */}
      {showRevisionBox && (
        <form
          onSubmit={handleRevisionSubmit}
          className="lokai-card-rest rounded-2xl bg-white p-5"
        >
          <label htmlFor="catatan-revisi" className="block text-base font-semibold text-[#142318]">
            Catatan revisi pencarian lokasi
          </label>
          <textarea
            id="catatan-revisi"
            rows={2}
            value={revisionNote}
            onChange={(e) => setRevisionNote(e.target.value)}
            placeholder="Contoh: prioritaskan sewa lebih murah dan dekat kampus"
            className="mt-2.5 w-full rounded-[10px] border border-[#DCE5DC] bg-[#F8FAF8] px-3.5 py-2.5 text-base text-[#142318] placeholder:text-[#425446]/70 focus:border-[#457A4C] focus:bg-white"
          />
          <div className="mt-3 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setShowRevisionBox(false)}
              className="min-h-[44px] rounded-[10px] bg-[#F1F6EE] px-4 text-[13px] font-semibold text-[#142318] hover:bg-[#DCEFC4]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!revisionNote.trim() || isRevising}
              className="min-h-[44px] rounded-[10px] bg-[#92400E] px-4 text-[13px] font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
            >
              {isRevising ? 'Memproses...' : 'Kirim Revisi'}
            </button>
          </div>
        </form>
      )}

      {/* Desktop Action Bar */}
      <div className="hidden gap-3 pt-1 lg:flex">
        <button
          type="button"
          disabled={isRevising || isApproving}
          onClick={() => setShowRevisionBox((v) => !v)}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[10px] bg-[#F1F6EE] px-5 text-sm font-semibold text-[#142318] transition hover:bg-[#DCEFC4] disabled:opacity-50"
        >
          <RefreshCcw className="h-4 w-4" aria-hidden="true" />
          Revisi
        </button>
        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          disabled={isApproving || isRevising}
          onClick={() => onApprove(selectedCandidate)}
          className="lokai-btn-primary inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 px-5 text-sm font-semibold disabled:opacity-50"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          {isApproving ? 'Menyimpan...' : `Setujui Lokasi #${selectedCandidate?.peringkat}`}
        </motion.button>
      </div>

      {/* Mobile Sticky Bottom Action Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#DCE5DC] bg-white px-4 py-3 shadow-[0_-8px_24px_rgba(20,35,24,0.08)] lg:hidden">
        <p className="mb-2 truncate text-[13px] text-[#425446]">
          Dipilih:{' '}
          <span className="font-bold text-[#142318]">
            #{selectedCandidate?.peringkat} {selectedCandidate?.location.nama_jalan}
          </span>
        </p>
        <div className="grid grid-cols-5 gap-2">
          <button
            type="button"
            disabled={isRevising || isApproving}
            onClick={() => {
              setShowRevisionBox(true);
              window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
            }}
            className="col-span-2 inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-[#F1F6EE] px-3 text-[13px] font-semibold text-[#142318] disabled:opacity-50"
          >
            Revisi
          </button>
          <button
            type="button"
            disabled={isApproving || isRevising}
            onClick={() => onApprove(selectedCandidate)}
            className="lokai-btn-primary col-span-3 inline-flex min-h-[44px] items-center justify-center px-3 text-[13px] font-semibold disabled:opacity-50"
          >
            {isApproving ? 'Menyimpan...' : 'Setujui Lokasi'}
          </button>
        </div>
      </div>
    </div>
  );
}
