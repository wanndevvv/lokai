import { useEffect, useRef, useState } from 'react';
import {
  Check,
  List,
  Map as MapIcon,
  MapPin,
  RotateCcw,
} from 'lucide-react';
import {
  approveAnalysis,
  getMasterData,
  reviseAnalysis,
  runAnalysis,
  USE_MOCK,
} from '../services/api';
import WizardForm from '../components/WizardForm';
import AgentTraceLog from '../components/AgentTraceLog';
import MedanMap from '../components/MedanMap';
import CandidateCards from '../components/CandidateCards';
import ExportCard from '../components/ExportCard';
import CapitalModalBox from '../components/CapitalModalBox';

const STAGES = [
  { id: 'input', label: 'Preferensi' },
  { id: 'running', label: 'Agen AI' },
  { id: 'review', label: 'Pilih Lokasi' },
  { id: 'approved', label: 'Export & Modal' },
];

export default function HomePage() {
  const [categories, setCategories] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [loadingMaster, setLoadingMaster] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [isRevising, setIsRevising] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const requestIdRef = useRef(0);

  const [stage, setStage] = useState('input');
  const [lastQuery, setLastQuery] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [visibleSteps, setVisibleSteps] = useState(0);
  const [selectedCandidateId, setSelectedCandidateId] = useState(null);
  const [approvedCandidate, setApprovedCandidate] = useState(null);
  const [showCapitalBox, setShowCapitalBox] = useState(false);
  const [mobileTab, setMobileTab] = useState('list');
  const capitalSectionRef = useRef(null);

  useEffect(() => {
    let active = true;
    getMasterData()
      .then((data) => {
        if (!active) return;
        setCategories(data.categories || []);
        setDistricts(data.districts || []);
        setErrorMsg(null);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(
          `Gagal memuat data dari backend: ${err.message}. Pastikan server backend berjalan di port 3000.`,
        );
      })
      .finally(() => {
        if (active) setLoadingMaster(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleStartAnalysis = async (payload, catatanRevisi = '', existingAnalysisId = null) => {
    const reqId = requestIdRef.current + 1;
    requestIdRef.current = reqId;

    setLastQuery(payload);
    setErrorMsg(null);
    setStage('running');
    setShowCapitalBox(false);
    setApprovedCandidate(null);
    setVisibleSteps(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    try {
      let res = null;
      if (existingAnalysisId && catatanRevisi) {
        res = await reviseAnalysis({
          analysisId: existingAnalysisId,
          catatanRevisi,
          preferensi: payload.preferensi,
        });
      }
      if (!res) {
        res = await runAnalysis({ ...payload, catatanRevisi });
      }

      if (requestIdRef.current !== reqId) return;
      setAnalysisResult(res);

      // Animate step-by-step agent execution trace (playback of completed steps)
      const total = res.agent_steps.length;
      for (let i = 1; i <= total; i += 1) {
        if (requestIdRef.current !== reqId) return;
        setVisibleSteps(i);
        // eslint-disable-next-line no-await-in-loop
        await new Promise((resolve) => setTimeout(resolve, 300));
      }

      if (requestIdRef.current !== reqId) return;

      if (!res.candidates || res.candidates.length === 0) {
        setErrorMsg(
          'Tidak ditemukan lokasi yang memenuhi kriteria filter Anda. Coba naikkan batas sewa atau ubah preferensi.',
        );
        setStage('input');
        return;
      }

      setSelectedCandidateId(res.candidates[0]?.id || null);
      setMobileTab('list');
      setStage('review');
    } catch (err) {
      if (requestIdRef.current !== reqId) return;
      setErrorMsg(err.message || 'Gagal menjalankan analisis agen AI.');
      setStage(analysisResult && existingAnalysisId ? 'review' : 'input');
    } finally {
      if (requestIdRef.current === reqId) {
        setIsRevising(false);
      }
    }
  };

  const handleRevise = (note) => {
    if (!lastQuery || isRevising) return;
    setIsRevising(true);
    handleStartAnalysis(lastQuery, note, analysisResult?.analysis?.id || null);
  };

  const handleApprove = async (candidate) => {
    if (!candidate || isApproving) return;
    setIsApproving(true);
    setErrorMsg(null);
    try {
      if (analysisResult?.analysis?.id) {
        await approveAnalysis({
          analysisId: analysisResult.analysis.id,
          candidateId: candidate.id,
        });
      }
      setApprovedCandidate(candidate);
      setStage('approved');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setErrorMsg(err.message || 'Gagal menyetujui lokasi terpilih.');
    } finally {
      setIsApproving(false);
    }
  };

  const handleOpenCapital = () => {
    setShowCapitalBox(true);
    setTimeout(() => {
      capitalSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const handleReset = () => {
    requestIdRef.current += 1;
    setStage('input');
    setErrorMsg(null);
    setIsRevising(false);
    setIsApproving(false);
    setAnalysisResult(null);
    setApprovedCandidate(null);
    setShowCapitalBox(false);
    setVisibleSteps(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeStageIndex = STAGES.findIndex((s) => s.id === stage);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Sticky Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          {/* Brand */}
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-2.5 text-left"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              <MapPin className="h-5 w-5" />
            </span>
            <div>
              <p className="text-base font-extrabold tracking-tight text-slate-900 leading-none">
                LOKAI
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                Medan F&amp;B Site Agent
              </p>
            </div>
          </button>

          {/* Desktop Stepper */}
          <nav aria-label="Tahap analisis" className="hidden items-center gap-1.5 md:flex">
            {STAGES.map((item, idx) => {
              const isActive = idx === activeStageIndex;
              const isDone = idx < activeStageIndex;
              return (
                <div key={item.id} className="flex items-center gap-1.5">
                  <div
                    className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                        : isDone
                          ? 'text-emerald-700'
                          : 'text-slate-400'
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                        isActive
                          ? 'bg-emerald-600 text-white'
                          : isDone
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {isDone ? <Check className="h-3 w-3" /> : idx + 1}
                    </span>
                    {item.label}
                  </div>
                  {idx < STAGES.length - 1 && (
                    <span className="h-px w-4 bg-slate-200" aria-hidden="true" />
                  )}
                </div>
              );
            })}
          </nav>

          {/* Mode Badge & Reset Button */}
          <div className="flex items-center gap-2">
            {USE_MOCK && (
              <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-800">
                Mode Simulasi
              </span>
            )}
            {stage !== 'input' && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Analisis Baru</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Compact Progress */}
        <div className="border-t border-slate-100 px-4 py-2 md:hidden">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
            <span>
              Tahap {activeStageIndex + 1}/{STAGES.length}: {STAGES[activeStageIndex]?.label}
            </span>
            <span className="font-mono text-emerald-700">
              {Math.round(((activeStageIndex + 1) / STAGES.length) * 100)}%
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${((activeStageIndex + 1) / STAGES.length) * 100}%` }}
            />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        className={`mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 ${
          stage === 'review' ? 'pb-28 sm:pb-10' : 'pb-12'
        }`}
      >
        {errorMsg && (
          <div className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <strong className="font-bold">Terjadi kesalahan: </strong>
            {errorMsg}
          </div>
        )}

        {loadingMaster ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Memuat data wilayah Kota Medan...
          </div>
        ) : null}

        {!loadingMaster && stage === 'input' && (
          <WizardForm
            categories={categories}
            districts={districts}
            initialValues={lastQuery}
            onSubmit={(payload) => handleStartAnalysis(payload)}
          />
        )}

        {stage === 'running' && (
          <section className="mx-auto max-w-3xl space-y-5">
            <div className="text-center">
              <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
                Agen AI LOKAI sedang menganalisis lokasi...
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Memanggil tool data Medan, menghitung kompetitor, dan menyusun 3 rekomendasi terbaik.
              </p>
            </div>
            <AgentTraceLog
              steps={analysisResult?.agent_steps || []}
              visibleCount={visibleSteps}
              isRunning
            />
          </section>
        )}

        {stage === 'review' && analysisResult && (
          <section className="space-y-5">
            {/* Summary Subheader */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
                  3 Rekomendasi Lokasi {analysisResult.analysis.category.nama}
                </h2>
                <p className="text-sm text-slate-500">
                  Area <strong className="text-slate-700">{analysisResult.analysis.district.nama_kecamatan}</strong>
                  {analysisResult.analysis.catatan_revisi
                    ? ` · Disesuaikan revisi: "${analysisResult.analysis.catatan_revisi}"`
                    : ' · Diurutkan berdasarkan skor total tertinggi'}
                </p>
              </div>

              {/* Mobile View Toggle */}
              <div className="inline-flex w-full rounded-xl bg-slate-200/70 p-1 lg:hidden sm:w-auto">
                <button
                  type="button"
                  onClick={() => setMobileTab('list')}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition sm:flex-none ${
                    mobileTab === 'list'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  <List className="h-3.5 w-3.5" />
                  Daftar (3)
                </button>
                <button
                  type="button"
                  onClick={() => setMobileTab('map')}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition sm:flex-none ${
                    mobileTab === 'map'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  <MapIcon className="h-3.5 w-3.5" />
                  Peta Medan
                </button>
              </div>
            </div>

            {/* Responsive Split Layout */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
              {/* Left Column: Map + Trace Log */}
              <div
                className={`space-y-4 lg:sticky lg:top-24 lg:col-span-5 ${
                  mobileTab === 'map' ? 'block' : 'hidden lg:block'
                }`}
              >
                <MedanMap
                  candidates={analysisResult.candidates}
                  selectedCandidateId={selectedCandidateId}
                  onSelectCandidate={setSelectedCandidateId}
                  districtName={analysisResult.analysis.district.nama_kecamatan}
                  visible={mobileTab === 'map'}
                />
                <AgentTraceLog
                  steps={analysisResult.agent_steps}
                  compact
                  defaultExpanded={false}
                />
              </div>

              {/* Right Column: Candidate Cards & HITL */}
              <div
                className={`space-y-4 lg:col-span-7 ${
                  mobileTab === 'list' ? 'block' : 'hidden lg:block'
                }`}
              >
                <CandidateCards
                  candidates={analysisResult.candidates}
                  selectedCandidateId={selectedCandidateId}
                  onSelectCandidate={setSelectedCandidateId}
                  onApprove={handleApprove}
                  onRevise={handleRevise}
                  isRevising={isRevising}
                />
                <div className="lg:hidden">
                  <AgentTraceLog
                    steps={analysisResult.agent_steps}
                    compact
                    defaultExpanded={false}
                  />
                </div>
              </div>
            </div>
          </section>
        )}

        {stage === 'approved' && analysisResult && approvedCandidate && (
          <div className="space-y-8">
            <ExportCard
              analysis={analysisResult.analysis}
              candidate={approvedCandidate}
              onOpenCapital={showCapitalBox ? null : handleOpenCapital}
            />

            {showCapitalBox && (
              <div ref={capitalSectionRef} className="scroll-mt-24">
                <CapitalModalBox
                  candidate={approvedCandidate}
                  category={analysisResult.analysis.category}
                />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
