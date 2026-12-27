import { useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Loader2,
  PauseCircle,
  Terminal,
  XCircle,
} from 'lucide-react';

export default function AgentTraceLog({
  steps = [],
  visibleCount,
  isRunning = false,
  defaultExpanded = false,
  compact = false,
}) {
  const [expandedStepId, setExpandedStepId] = useState(null);
  const [isOpen, setIsOpen] = useState(!compact || defaultExpanded);

  const displayedSteps =
    typeof visibleCount === 'number' ? steps.slice(0, visibleCount) : steps;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      <button
        type="button"
        onClick={() => compact && setIsOpen((prev) => !prev)}
        className={`flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left sm:px-5 ${
          compact ? 'hover:bg-slate-50 cursor-pointer' : 'cursor-default'
        } ${isOpen ? 'border-b border-slate-100' : ''}`}
      >
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-emerald-400">
            <Bot className="h-5 w-5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">Agent Execution Trace</h3>
              {isRunning ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Bekerja
                </span>
              ) : (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                  {steps.length} langkah
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500">
              Log penalaran &amp; pemanggilan tool otonom Agen AI LOKAI
            </p>
          </div>
        </div>
        {compact && (
          <span className="text-slate-400">
            {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="divide-y divide-slate-100">
          {displayedSteps.map((step, idx) => {
            const isCurrentRunning =
              isRunning && idx === displayedSteps.length - 1 && step.status !== 'menunggu';
            const isWaiting = step.status === 'menunggu';
            const isWarning = step.status === 'warning';
            const isError = step.status === 'error';
            const isExpanded = expandedStepId === step.id;
            const hasDuration = step.duration_ms !== null && step.duration_ms !== undefined;

            return (
              <div key={step.id} className="px-4 py-3 sm:px-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 shrink-0">
                      {isCurrentRunning ? (
                        <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                      ) : isError ? (
                        <XCircle className="h-4 w-4 text-rose-500" />
                      ) : isWarning ? (
                        <AlertTriangle className="h-4 w-4 text-amber-500" />
                      ) : isWaiting ? (
                        <PauseCircle className="h-4 w-4 text-amber-500" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold text-slate-800">
                          {step.urutan}. {step.nama_tool}()
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            isError
                              ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                              : isWarning
                                ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
                                : isWaiting
                                  ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
                                  : isCurrentRunning
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {isError
                            ? 'Error'
                            : isWarning
                              ? 'Warning'
                              : isWaiting
                                ? 'HITL Wait'
                                : isCurrentRunning
                                  ? 'Running'
                                  : 'OK'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600">{step.label}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {hasDuration && (
                      <span className="hidden items-center gap-1 font-mono text-[10px] text-slate-400 sm:inline-flex">
                        <Clock className="h-3 w-3" />
                        {step.duration_ms}ms
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setExpandedStepId(isExpanded ? null : step.id)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                    >
                      <Terminal className="h-3 w-3" />
                      JSON
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-3 grid grid-cols-1 gap-2 rounded-xl bg-slate-900 p-3 font-mono text-[11px] text-slate-200 sm:grid-cols-2">
                    <div>
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                        Input
                      </p>
                      <pre className="overflow-x-auto whitespace-pre-wrap break-words text-slate-300">
                        {JSON.stringify(step.input, null, 2)}
                      </pre>
                    </div>
                    <div>
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-sky-400">
                        Output
                      </p>
                      <pre className="overflow-x-auto whitespace-pre-wrap break-words text-slate-300">
                        {JSON.stringify(step.output, null, 2)}
                      </pre>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {isRunning && displayedSteps.length < steps.length && (
            <div className="flex items-center gap-2 px-5 py-3 text-xs text-slate-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
              Agen sedang menyiapkan langkah berikutnya...
            </div>
          )}
        </div>
      )}
    </div>
  );
}
