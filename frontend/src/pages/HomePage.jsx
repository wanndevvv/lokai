import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, List, Map as MapIcon, RotateCcw } from 'lucide-react';
import {
  approveAnalysis,
  formatRupiah,
  getMasterData,
  reviseAnalysis,
  runAnalysis,
  USE_MOCK,
} from '../services/api';
import LandingPage from '../components/LandingPage';
import WizardForm from '../components/WizardForm';
import AgentTraceLog from '../components/AgentTraceLog';
import MedanMap from '../components/MedanMap';
import CandidateCards from '../components/CandidateCards';
import ExportCard from '../components/ExportCard';
import CapitalModalBox from '../components/CapitalModalBox';
import logoLokai from '../assets/logo-lokai.png';

const STAGES = [
  { id: 'input', label: 'Preferensi' },
  { id: 'running', label: 'Analisis' },
  { id: 'review', label: 'Pilih Lokasi' },
  { id: 'approved', label: 'Export & Modal' },
];

const TARGET_LABELS = {
  kampus: 'Dekat Kampus',
  sekolah: 'Dekat Sekolah',
  kantor: 'Dekat Perkantoran',
};

export default function HomePage() {
  const [categories, setCategories] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [loadingMaster, setLoadingMaster] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [isRevising, setIsRevising] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const requestIdRef = useRef(0);
  const leftPanelRef = useRef(null);
  const capitalSectionRef = useRef(null);

  const [stage, setStage] = useState('landing');
  const [lastQuery, setLastQuery] = useState(null);
  const [previewDistrictId, setPreviewDistrictId] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [visibleSteps, setVisibleSteps] = useState(0);
  const [selectedCandidateId, setSelectedCandidateId] = useState(null);
  const [hoveredCandidateId, setHoveredCandidateId] = useState(null);
  const [approvedCandidate, setApprovedCandidate] = useState(null);
  const [showCapitalBox, setShowCapitalBox] = useState(false);
  const [showInputSummary, setShowInputSummary] = useState(false);
  const [mobileTab, setMobileTab] = useState('list');

  const scrollPanelTop = () => {
    if (leftPanelRef.current) {
      leftPanelRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const loadMaster = useCallback(() => {
    setLoadingMaster(true);
    setErrorMsg(null);
    return getMasterData()
      .then((data) => {
        const cats = data.categories || [];
        const dists = data.districts || [];
        setCategories(cats);
        setDistricts(dists);
        if (dists[0]?.id) {
          setPreviewDistrictId((prev) => prev || dists[0].id);
        }
      })
      .catch((err) => {
        setErrorMsg(
          `Gagal memuat data wilayah Medan: ${err.message}. Pastikan server backend berjalan di port 3000.`,
        );
      })
      .finally(() => {
        setLoadingMaster(false);
      });
  }, []);

  useEffect(() => {
    loadMaster();
  }, [loadMaster]);

  const handleStartAnalysis = async (payload, catatanRevisi = '', existingAnalysisId = null) => {
    const reqId = requestIdRef.current + 1;
    requestIdRef.current = reqId;

    setLastQuery(payload);
    setPreviewDistrictId(payload.districtId);
    setErrorMsg(null);
    setStage('running');
    setShowCapitalBox(false);
    setApprovedCandidate(null);
    setVisibleSteps(1);
    setMobileTab('list');
    scrollPanelTop();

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
      const safeSteps = Array.isArray(res?.agent_steps) ? res.agent_steps : [];
      const safeCandidates = Array.isArray(res?.candidates) ? res.candidates : [];
      const safeResult = { ...res, agent_steps: safeSteps, candidates: safeCandidates };
      setAnalysisResult(safeResult);

      // Pemutaran ulang jejak eksekusi yang telah selesai dicatat
      const total = safeSteps.length;
      for (let i = 1; i <= total; i += 1) {
        if (requestIdRef.current !== reqId) return;
        setVisibleSteps(i);
        // eslint-disable-next-line no-await-in-loop
        await new Promise((resolve) => setTimeout(resolve, 260));
      }

      if (requestIdRef.current !== reqId) return;

      if (safeCandidates.length === 0) {
        setErrorMsg(
          'Tidak ditemukan lokasi yang memenuhi kriteria filter Anda. Naikkan batas sewa atau ubah target pasar.',
        );
        setStage('input');
        return;
      }

      setSelectedCandidateId(safeCandidates[0]?.id || null);
      setShowInputSummary(false);
      setStage('review');
      scrollPanelTop();
    } catch (err) {
      if (requestIdRef.current !== reqId) return;
      setErrorMsg(err.message || 'Gagal menjalankan analisis lokasi.');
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
      setMobileTab('list');
      scrollPanelTop();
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
    setStage('landing');
    setErrorMsg(null);
    setIsRevising(false);
    setIsApproving(false);
    setAnalysisResult(null);
    setApprovedCandidate(null);
    setShowCapitalBox(false);
    setShowInputSummary(false);
    setVisibleSteps(0);
    setMobileTab('list');
    scrollPanelTop();
  };

  const handleNewAnalysis = () => {
    requestIdRef.current += 1;
    setStage('input');
    setErrorMsg(null);
    setIsRevising(false);
    setIsApproving(false);
    setAnalysisResult(null);
    setApprovedCandidate(null);
    setShowCapitalBox(false);
    setShowInputSummary(false);
    setVisibleSteps(0);
    setMobileTab('list');
    scrollPanelTop();
  };

  const handleEditPreferences = () => {
    const activeAnalysis = analysisResult?.analysis;
    if (activeAnalysis) {
      setLastQuery((prev) => ({
        categoryId: activeAnalysis.category?.id ?? prev?.categoryId,
        districtId: activeAnalysis.district?.id ?? prev?.districtId,
        preferensi: activeAnalysis.preferensi || prev?.preferensi || { targets: ['kampus'], maxSewa: 2500000 },
      }));
      if (activeAnalysis.district?.id) {
        setPreviewDistrictId(activeAnalysis.district.id);
      }
    }
    handleNewAnalysis();
  };

  const activeStageIndex = STAGES.findIndex((s) => s.id === stage);

  const activeDistrict = useMemo(() => {
    if (analysisResult?.analysis?.district) return analysisResult.analysis.district;
    return districts.find((d) => d.id === previewDistrictId) || districts[0] || null;
  }, [analysisResult, districts, previewDistrictId]);

  const mapCandidates = useMemo(() => {
    if (stage === 'approved' && approvedCandidate) return [approvedCandidate];
    if (stage === 'review' && analysisResult?.candidates) return analysisResult.candidates;
    return [];
  }, [stage, approvedCandidate, analysisResult]);

  return (
    <div className="min-h-screen bg-[#F8FAF8] text-[#142318]">
      {/* Fixed/Sticky Header */}
      <header className="sticky top-0 z-30 h-[65px] border-b border-[#DCE5DC] bg-white">
        <div
          className={`mx-auto flex h-full items-center justify-between gap-4 px-4 sm:px-6 ${
            stage === 'landing' ? 'max-w-6xl' : 'w-full'
          }`}
        >
          <button
            type="button"
            onClick={handleReset}
            className="flex min-h-[44px] items-center gap-2 text-left"
          >
            <img
              src={logoLokai}
              alt=""
              aria-hidden="true"
              width="27"
              height="35"
              className="h-8 w-auto shrink-0 -translate-y-[1px] object-contain"
            />
            <span className="text-[18px] font-extrabold leading-none tracking-[0.02em] text-[#142318]">
              LOKAI
            </span>
          </button>

          {stage === 'landing' ? (
            <nav aria-label="Navigasi utama" className="flex items-center gap-3 sm:gap-6">
              <a
                href="#alur-kerja"
                className="hidden text-sm font-semibold text-[#425446] transition duration-150 hover:text-[#142318] sm:inline"
              >
                Alur Kerja
              </a>
              {USE_MOCK && (
                <span className="rounded-md border border-[#F59E0B] bg-[#FEF3C7] px-2.5 py-1 text-xs font-semibold text-[#92400E]">
                  Mode Simulasi
                </span>
              )}
              <button
                type="button"
                onClick={handleNewAnalysis}
                className="lokai-btn-primary inline-flex min-h-[44px] items-center px-4 text-xs font-semibold"
              >
                Mulai Analisis
              </button>
            </nav>
          ) : (
            <>
              <nav aria-label="Tahap analisis" className="hidden items-center gap-5 md:flex">
                {STAGES.map((item, idx) => {
                  const isActive = idx === activeStageIndex;
                  const isDone = idx < activeStageIndex;
                  return (
                    <div key={item.id} className="flex items-center gap-2">
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold tabular-nums ${
                          isActive
                            ? 'bg-[#457A4C] text-white'
                            : isDone
                              ? 'bg-[#64B37C] text-white'
                              : 'border border-[#DCE5DC] bg-[#F8FAF8] text-[#425446]'
                        }`}
                      >
                        {isDone ? <Check className="h-3 w-3" aria-hidden="true" /> : idx + 1}
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          isActive
                            ? 'text-[#142318]'
                            : isDone
                              ? 'text-[#1F3E24]'
                              : 'text-[#425446]'
                        }`}
                      >
                        {item.label}
                      </span>
                    </div>
                  );
                })}
              </nav>

              <div className="flex items-center gap-2">
                {USE_MOCK && (
                  <span className="rounded-md border border-[#F59E0B] bg-[#FEF3C7] px-2.5 py-1 text-xs font-semibold text-[#92400E]">
                    Mode Simulasi
                  </span>
                )}
                {stage !== 'input' && (
                  <button
                    type="button"
                    onClick={handleNewAnalysis}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[#DCE5DC] bg-white px-3.5 text-xs font-semibold text-[#142318] transition duration-150 hover:bg-[#F8FAF8]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Analisis Baru</span>
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </header>

      {/* MODE 1: Landing Page */}
      {stage === 'landing' && (
        <>
          <main>
            <LandingPage onStart={handleNewAnalysis} />
          </main>
          <footer className="border-t border-[#DCE5DC] bg-white">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-[#425446] sm:px-6">
              <span className="inline-flex items-center gap-1.5">
                <img
                  src={logoLokai}
                  alt=""
                  aria-hidden="true"
                  width="18"
                  height="24"
                  className="h-6 w-auto shrink-0 -translate-y-[0.5px] object-contain"
                />
                <span className="text-[13px] font-extrabold leading-none tracking-[0.02em] text-[#142318]">
                  LOKAI
                </span>
              </span>
              <span>Tanpa Login · Kota Medan · Data Kurasi/Simulasi</span>
            </div>
          </footer>
        </>
      )}

      {/* MODE 2: Map-First Split App Workbench */}
      {stage !== 'landing' && (
        <main className="flex flex-col lg:h-[calc(100vh-65px)] lg:flex-row">
          {/* Mobile Tab Switcher */}
          <div className="border-b border-[#DCE5DC] bg-white px-4 py-2.5 lg:hidden">
            <div className="grid grid-cols-2 gap-1.5 rounded-md border border-[#DCE5DC] bg-[#F8FAF8] p-1">
              <button
                type="button"
                onClick={() => setMobileTab('list')}
                className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition duration-150 ${
                  mobileTab === 'list'
                    ? 'bg-[#457A4C] text-white'
                    : 'text-[#425446] hover:text-[#142318]'
                }`}
              >
                <List className="h-3.5 w-3.5" aria-hidden="true" />
                Daftar &amp; Form
              </button>
              <button
                type="button"
                onClick={() => setMobileTab('map')}
                className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition duration-150 ${
                  mobileTab === 'map'
                    ? 'bg-[#457A4C] text-white'
                    : 'text-[#425446] hover:text-[#142318]'
                }`}
              >
                <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                Peta Medan
              </button>
            </div>
          </div>

          {/* Left Fixed Scrollable Panel */}
          <section
            ref={leftPanelRef}
            aria-label="Panel analisis dan kontrol LOKAI"
            className={`w-full border-b border-[#DCE5DC] bg-[#F8FAF8] lg:h-full lg:w-[430px] lg:shrink-0 lg:overflow-y-auto lg:border-b-0 lg:border-r xl:w-[460px] ${
              mobileTab === 'list' ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className={`space-y-5 p-4 sm:p-5 ${stage === 'review' ? 'pb-28 lg:pb-6' : 'pb-10'}`}>
              {errorMsg && (
                <div
                  role="alert"
                  className="flex flex-col gap-2.5 rounded-lg border border-[#B91C1C]/30 bg-[#FEF2F2] p-3.5 text-xs text-[#B91C1C]"
                >
                  <p>
                    <strong className="font-bold">Gagal memproses permintaan: </strong>
                    {errorMsg}
                  </p>
                  <button
                    type="button"
                    onClick={
                      stage === 'input' && categories.length === 0
                        ? loadMaster
                        : () => setErrorMsg(null)
                    }
                    className="inline-flex min-h-[44px] w-fit items-center rounded-md border border-[#B91C1C]/30 bg-white px-3 text-xs font-semibold text-[#B91C1C] transition hover:bg-[#FEF2F2]"
                  >
                    {stage === 'input' && categories.length === 0 ? 'Coba Muat Ulang' : 'Tutup'}
                  </button>
                </div>
              )}

              {loadingMaster && (
                <div
                  aria-busy="true"
                  className="rounded-lg border border-[#DCE5DC] bg-white p-5"
                >
                  <p className="text-xs font-semibold text-[#425446]">
                    Memuat kategori usaha dan data kecamatan Medan...
                  </p>
                  <div className="mt-4 space-y-2.5">
                    <div className="h-12 rounded-md bg-[#F8FAF8]" />
                    <div className="h-12 rounded-md bg-[#F8FAF8]" />
                    <div className="h-12 rounded-md bg-[#F8FAF8]" />
                  </div>
                </div>
              )}

              {!loadingMaster && stage === 'input' && categories.length > 0 && (
                <WizardForm
                  categories={categories}
                  districts={districts}
                  initialValues={lastQuery}
                  onDistrictPreview={setPreviewDistrictId}
                  onSubmit={(payload) => handleStartAnalysis(payload)}
                />
              )}

              {!loadingMaster && stage === 'input' && categories.length === 0 && !errorMsg && (
                <div className="rounded-lg border border-[#DCE5DC] bg-white p-6 text-center">
                  <h1 className="text-base font-bold text-[#142318]">
                    Data wilayah belum tersedia
                  </h1>
                  <p className="mt-1.5 text-xs text-[#425446]">
                    Pastikan database Neon sudah di-seed dan backend berjalan.
                  </p>
                  <button
                    type="button"
                    onClick={loadMaster}
                    className="mt-4 inline-flex min-h-[44px] items-center rounded-md bg-[#457A4C] px-4 text-xs font-semibold text-white hover:bg-[#36633C]"
                  >
                    Muat Ulang Data
                  </button>
                </div>
              )}

              {stage === 'running' && (
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#93D486]"
                        aria-hidden="true"
                      />
                      <h1 className="text-lg font-bold tracking-[-0.02em] text-[#142318]">
                        Menyusun rekomendasi lokasi...
                      </h1>
                    </div>
                    <p className="mt-1 text-xs text-[#425446]">
                      Pemetaan kompetitor, pembobotan AHP, dan perankingan TOPSIS sedang
                      berjalan. Langkah di bawah diputar ulang setelah proses selesai dicatat.
                    </p>
                  </div>
                  <AgentTraceLog
                    steps={analysisResult?.agent_steps || []}
                    visibleCount={visibleSteps}
                    isRunning
                  />
                </div>
              )}

              {stage === 'review' && analysisResult && (() => {
                const pref = analysisResult.analysis.preferensi || {};
                const targetList = Array.isArray(pref.targets) ? pref.targets : [];
                const targetText =
                  targetList.length > 0
                    ? targetList.map((t) => TARGET_LABELS[t] || t).join(', ')
                    : 'Semua target';
                const maxSewaVal = Number(pref.maxSewa);
                const hasMaxSewa = Number.isFinite(maxSewaVal) && maxSewaVal > 0;

                return (
                  <div className="space-y-4">
                    <div className="border-b border-[#DCE5DC] pb-3.5">
                      <p className="text-xs font-semibold text-[#457A4C]">
                        {analysisResult.analysis.category.nama} ·{' '}
                        {analysisResult.analysis.district.nama_kecamatan}
                      </p>
                      <h1 className="mt-0.5 text-xl font-bold tracking-[-0.02em] text-[#142318]">
                        {analysisResult.candidates.length} kandidat lokasi terbaik
                      </h1>
                      {analysisResult.analysis.catatan_revisi && (
                        <p className="mt-1 text-xs text-[#425446]">
                          Revisi: &quot;{analysisResult.analysis.catatan_revisi}&quot;
                        </p>
                      )}

                      <div className="mt-3 rounded-md border border-[#DCE5DC] bg-white">
                        <button
                          type="button"
                          aria-expanded={showInputSummary}
                          aria-controls="review-input-summary"
                          onClick={() => setShowInputSummary((prev) => !prev)}
                          className="flex min-h-[44px] w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition duration-150 hover:bg-[#F1F6EE]"
                        >
                          <span className="min-w-0 truncate text-[#425446]">
                            <strong className="font-semibold text-[#142318]">Input Anda:</strong>{' '}
                            {hasMaxSewa ? `Maks. ${formatRupiah(maxSewaVal)}` : 'Semua budget'} ·{' '}
                            {targetText}
                          </span>
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 text-[#425446] transition-transform duration-150 ${
                              showInputSummary ? 'rotate-180' : ''
                            }`}
                            aria-hidden="true"
                          />
                        </button>

                        {showInputSummary && (
                          <div
                            id="review-input-summary"
                            className="space-y-3 border-t border-[#DCE5DC] px-3 py-3"
                          >
                            <dl className="grid grid-cols-2 gap-x-3 gap-y-2.5 text-xs">
                              <div>
                                <dt className="text-[#425446]">Jenis Usaha</dt>
                                <dd className="mt-0.5 font-semibold text-[#142318]">
                                  {analysisResult.analysis.category.nama}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[#425446]">Kecamatan</dt>
                                <dd className="mt-0.5 font-semibold text-[#142318]">
                                  {analysisResult.analysis.district.nama_kecamatan}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[#425446]">Target Pasar</dt>
                                <dd className="mt-0.5 font-semibold text-[#142318]">
                                  {targetText}
                                </dd>
                              </div>
                              <div>
                                <dt className="text-[#425446]">Maks. Sewa / Bln</dt>
                                <dd className="mt-0.5 font-semibold text-[#142318] tabular-nums">
                                  {hasMaxSewa ? formatRupiah(maxSewaVal) : 'Tidak dibatasi'}
                                </dd>
                              </div>
                            </dl>

                            <button
                              type="button"
                              onClick={handleEditPreferences}
                              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-md border border-[#DCE5DC] bg-[#F1F6EE] px-3 text-xs font-semibold text-[#142318] transition duration-150 hover:border-[#457A4C] hover:bg-[#DCEFC4]/60"
                            >
                              Ubah Preferensi
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <CandidateCards
                      candidates={analysisResult.candidates}
                      selectedCandidateId={selectedCandidateId}
                      onSelectCandidate={setSelectedCandidateId}
                      onHoverCandidate={setHoveredCandidateId}
                      onApprove={handleApprove}
                      onRevise={handleRevise}
                      aiMeta={analysisResult.ai_meta || null}
                      isRevising={isRevising}
                      isApproving={isApproving}
                    />

                    <AgentTraceLog
                      steps={analysisResult.agent_steps}
                      compact
                      defaultExpanded={false}
                    />
                  </div>
                );
              })()}

              {stage === 'approved' && analysisResult && approvedCandidate && (
                <div className="space-y-5">
                  <ExportCard
                    analysis={analysisResult.analysis}
                    candidate={approvedCandidate}
                    onOpenCapital={showCapitalBox ? null : handleOpenCapital}
                  />

                  {showCapitalBox && (
                    <div ref={capitalSectionRef}>
                      <CapitalModalBox
                        candidate={approvedCandidate}
                        category={analysisResult.analysis.category}
                      />
                    </div>
                  )}

                  <AgentTraceLog
                    steps={analysisResult.agent_steps}
                    compact
                    defaultExpanded={false}
                  />
                </div>
              )}
            </div>
          </section>

          {/* Right Full-Height Sticky Map Area */}
          <section
            aria-label="Peta interaktif Kota Medan"
            className={`relative h-[62vh] w-full lg:sticky lg:top-[65px] lg:h-full lg:flex-1 ${
              mobileTab === 'map' ? 'block' : 'hidden lg:block'
            }`}
          >
            <MedanMap
              candidates={mapCandidates}
              selectedCandidateId={
                stage === 'approved' ? approvedCandidate?.id : selectedCandidateId
              }
              hoveredCandidateId={stage === 'review' ? hoveredCandidateId : null}
              onSelectCandidate={(id) => {
                setSelectedCandidateId(id);
              }}
              districtName={activeDistrict?.nama_kecamatan || 'Kota Medan'}
              districtCenter={activeDistrict?.center || [3.5685, 98.6562]}
              visible={mobileTab === 'map'}
              fullHeight
            />
          </section>
        </main>
      )}
    </div>
  );
}
