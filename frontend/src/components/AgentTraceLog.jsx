import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, Check, ChevronDown, ChevronUp, PauseCircle, XCircle } from 'lucide-react';

const EASE = [0.22, 1, 0.36, 1];

const ACTIVE_PHASES = [
  'Memfilter titik lokasi sesuai kecamatan dan batas sewa...',
  'Menyusun matriks kompetitor dan menghitung bobot AHP...',
  'Menjalankan perankingan TOPSIS dan menyusun alasan bisnis...',
];

export default function AgentTraceLog({
  steps = [],
  visibleCount,
  isRunning = false,
  defaultExpanded = false,
  compact = false,
}) {
  const [expandedStepId, setExpandedStepId] = useState(null);
  const [isOpen, setIsOpen] = useState(!compact || defaultExpanded);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [phaseIdx, setPhaseIdx] = useState(0);

  useEffect(() => {
    if (!isRunning) {
      setElapsedMs(0);
      setPhaseIdx(0);
      return undefined;
    }

    const start = Date.now();
    const timer = setInterval(() => {
      const next = Date.now() - start;
      setElapsedMs(next);
      setPhaseIdx(Math.floor(next / 2800) % ACTIVE_PHASES.length);
    }, 100);

    return () => clearInterval(timer);
  }, [isRunning]);

  const displayedSteps =
    typeof visibleCount === 'number' ? steps.slice(0, visibleCount) : steps;

  const isWaitingForResponse = isRunning && steps.length === 0;
  const progressRatio = steps.length > 0 ? displayedSteps.length / steps.length : 0;
  const elapsedLabel = `${(elapsedMs / 1000).toFixed(1)} dtk`;

  return (
    <div className="lokai-card-rest overflow-hidden rounded-2xl bg-white">
      {compact ? (
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className={`flex min-h-[60px] w-full items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-[#F1F6EE]/60 ${
            isOpen ? 'border-b border-[#DCE5DC]' : ''
          }`}
        >
          <div>
            <h3 className="text-base font-semibold text-[#142318]">Jejak Eksekusi Agen</h3>
            <p className="text-[13px] text-[#425446]">
              {steps.length} langkah tercatat (AHP, TOPSIS, HITL)
            </p>
          </div>
          {isOpen ? (
            <ChevronUp className="h-5 w-5 shrink-0 text-[#425446]" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-5 w-5 shrink-0 text-[#425446]" aria-hidden="true" />
          )}
        </button>
      ) : (
        <div className="relative border-b border-[#DCE5DC] px-6 py-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-[#142318]">Jejak Eksekusi Agen</h3>
              <p className="text-[13px] text-[#425446]">
                {isWaitingForResponse
                  ? 'Agen sedang mengeksekusi tool analitik'
                  : isRunning
                    ? 'Memutar ulang langkah yang telah dicatat'
                    : `${steps.length} langkah tercatat`}
              </p>
            </div>
            {isRunning && (
              <span
                role="status"
                aria-live="polite"
                className="inline-flex items-center gap-2 rounded-[10px] bg-[#F1F6EE] px-2.5 py-1 text-[12px] font-semibold text-[#1F3E24] tabular-nums"
              >
                <span
                  className="lokai-live-dot h-2 w-2 rounded-full bg-[#457A4C]"
                  aria-hidden="true"
                />
                <span>Aktif · {elapsedLabel}</span>
              </span>
            )}
          </div>

          {/* Tipis 2px progress sweep hanya saat analisis sedang berjalan */}
          {isRunning && (
            <div
              aria-hidden="true"
              className="absolute bottom-0 left-0 right-0 h-[2px] overflow-hidden bg-[#DCE5DC]"
            >
              <div className="lokai-progress-sweep h-full bg-[#457A4C]" />
            </div>
          )}
        </div>
      )}

      {isOpen && (
        <div className="relative px-5 py-5 sm:px-6">
          {isWaitingForResponse ? (
            <div role="status" aria-live="polite" className="space-y-4">
              <div className="flex items-start gap-3.5">
                <span
                  aria-hidden="true"
                  className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#DCEFC4]"
                >
                  <span className="lokai-spin-slow h-3.5 w-3.5 rounded-full border-2 border-[#457A4C] border-t-transparent" />
                </span>
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="text-[13px] font-semibold text-[#142318]">
                    {ACTIVE_PHASES[phaseIdx]}
                  </p>
                  <div className="lokai-shimmer h-2.5 w-full rounded-[6px]" aria-hidden="true" />
                  <div className="lokai-shimmer h-2.5 w-3/4 rounded-[6px]" aria-hidden="true" />
                </div>
              </div>
              <p className="pl-9 text-[12px] text-[#425446]">
                Rincian tiap tool call (input &amp; output JSON) tampil otomatis setelah analisis selesai.
              </p>
            </div>
          ) : (
            <>
              {/* Vertical timeline track + growing progress line #64B37C */}
              <div
                aria-hidden="true"
                className="absolute bottom-8 left-[31px] top-8 w-[2px] bg-[#DCE5DC] sm:left-[35px]"
              >
                <motion.div
                  className="w-full origin-top bg-[#64B37C]"
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: progressRatio }}
                  transition={{ duration: 0.35, ease: EASE }}
                  style={{ height: '100%' }}
                />
              </div>

              <ol className="relative space-y-5">
                {displayedSteps.map((step, idx) => {
                  const isCurrentRunning =
                    isRunning && idx === displayedSteps.length - 1 && step.status !== 'menunggu';
                  const isWaiting = step.status === 'menunggu';
                  const isWarning = step.status === 'warning';
                  const isError = step.status === 'error';
                  const isExpanded = expandedStepId === step.id;
                  const hasDuration = step.duration_ms !== null && step.duration_ms !== undefined;

                  return (
                    <motion.li
                      key={step.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.32, delay: idx * 0.06, ease: EASE }}
                      className="flex items-start gap-3.5"
                    >
                      {/* Node marker */}
                      <span
                        className={`relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                          isCurrentRunning
                            ? 'bg-[#DCEFC4]'
                            : isError
                              ? 'bg-[#FEF2F2] text-[#B91C1C]'
                              : isWarning || isWaiting
                                ? 'bg-[#FEF3C7] text-[#92400E]'
                                : 'bg-[#457A4C] text-white'
                        }`}
                      >
                        {isCurrentRunning ? (
                          <span className="lokai-spin-slow h-3.5 w-3.5 rounded-full border-2 border-[#457A4C] border-t-transparent" />
                        ) : isError ? (
                          <XCircle className="h-4 w-4" aria-hidden="true" />
                        ) : isWarning ? (
                          <AlertCircle className="h-4 w-4" aria-hidden="true" />
                        ) : isWaiting ? (
                          <PauseCircle className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              {/* JetBrains Mono 13px khusus baris tool log */}
                              <span className="font-mono text-[13px] font-medium text-[#142318]">
                                {step.nama_tool}()
                              </span>
                              <span
                                className={`rounded-[10px] px-2 py-0.5 text-[13px] font-semibold ${
                                  isError
                                    ? 'bg-[#FEF2F2] text-[#B91C1C]'
                                    : isWarning || isWaiting
                                      ? 'bg-[#FEF3C7] text-[#92400E]'
                                      : 'bg-[#DCEFC4] text-[#1F3E24]'
                                }`}
                              >
                                {isError
                                  ? 'Error'
                                  : isWarning
                                    ? 'Warning'
                                    : isWaiting
                                      ? 'HITL Wait'
                                      : isCurrentRunning
                                        ? 'Berjalan'
                                        : 'OK'}
                              </span>
                              {hasDuration && (
                                <span className="font-mono text-[13px] text-[#425446] tabular-nums">
                                  {step.duration_ms}ms
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-[13px] leading-relaxed text-[#425446]">
                              {step.label}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => setExpandedStepId(isExpanded ? null : step.id)}
                            aria-expanded={isExpanded}
                            aria-label={`${isExpanded ? 'Tutup' : 'Lihat'} JSON langkah ${step.urutan}`}
                            className="inline-flex min-h-[44px] shrink-0 items-center rounded-[10px] bg-[#F1F6EE] px-3 text-[13px] font-semibold text-[#142318] transition hover:bg-[#DCEFC4]"
                          >
                            {isExpanded ? 'Tutup' : 'JSON'}
                          </button>
                        </div>

                        {isExpanded && (
                          <div className="mt-3 space-y-3 rounded-2xl bg-[#F1F6EE] p-4 font-mono text-[13px] text-[#142318]">
                            <div>
                              <p className="mb-1 text-[13px] font-semibold text-[#457A4C]">Input</p>
                              <pre className="overflow-x-auto whitespace-pre-wrap break-words text-[13px] text-[#425446]">
                                {JSON.stringify(step.input, null, 2)}
                              </pre>
                            </div>
                            <div className="border-t border-[#DCE5DC] pt-3">
                              <p className="mb-1 text-[13px] font-semibold text-[#457A4C]">Output</p>
                              <pre className="overflow-x-auto whitespace-pre-wrap break-words text-[13px] text-[#425446]">
                                {JSON.stringify(step.output, null, 2)}
                              </pre>
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.li>
                  );
                })}
              </ol>

              {isRunning && displayedSteps.length < steps.length && (
                <p className="mt-4 pl-9 text-[13px] text-[#425446]">Menyiapkan langkah berikutnya...</p>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
