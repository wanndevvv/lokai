import { useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Download,
  Loader2,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  approveCapitalPlan,
  formatRupiah,
  generateCapitalPlan,
  updateCapitalPlanItems,
} from '../services/api';

const SOURCE_BADGE = {
  template: 'bg-slate-100 text-slate-600',
  lokasi: 'bg-sky-50 text-sky-700',
  user: 'bg-emerald-50 text-emerald-700',
  agen: 'bg-violet-50 text-violet-700',
};

export default function CapitalModalBox({ candidate, category }) {
  const exportRef = useRef(null);
  const [modalUser, setModalUser] = useState(3000000);
  const [hargaJual, setHargaJual] = useState(15000);
  const [porsiPerHari, setPorsiPerHari] = useState(35);

  const [loading, setLoading] = useState(false);
  const [savingApproval, setSavingApproval] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [capitalPlanId, setCapitalPlanId] = useState(null);
  const [planGenerated, setPlanGenerated] = useState(false);
  const [warning, setWarning] = useState(null);
  const [biayaPerPorsi, setBiayaPerPorsi] = useState(7200);
  const [hariJualPerBulan, setHariJualPerBulan] = useState(26);
  const [items, setItems] = useState([]);
  const [approved, setApproved] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(null);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setApproved(false);
    setErrorMsg(null);
    try {
      const result = await generateCapitalPlan({
        candidate,
        category,
        modalUser: Number(modalUser) || 0,
        hargaJual: Number(hargaJual) || 0,
        porsiPerHari: Number(porsiPerHari) || 0,
      });
      setCapitalPlanId(result.id || null);
      setItems(result.items || []);
      setWarning(result.warning || null);
      setBiayaPerPorsi(result.biaya_per_porsi);
      setHariJualPerBulan(result.hari_jual_per_bulan);
      setPlanGenerated(true);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal menyusun alokasi modal.');
    } finally {
      setLoading(false);
    }
  };

  const handleApproveCapital = async () => {
    setSavingApproval(true);
    setErrorMsg(null);
    try {
      if (capitalPlanId) {
        const updated = await updateCapitalPlanItems({
          capitalPlanId,
          items,
          modalUser: Number(modalUser) || 0,
          hargaJual: Number(hargaJual) || 0,
          biayaPerPorsi: Number(biayaPerPorsi) || 0,
          porsiPerHari: Number(porsiPerHari) || 0,
          hariJualPerBulan: Number(hariJualPerBulan) || 26,
        });
        if (updated?.warning !== undefined) {
          setWarning(updated.warning);
        }
        await approveCapitalPlan({ capitalPlanId });
      }
      setApproved(true);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal menyimpan persetujuan rencana modal.');
    } finally {
      setSavingApproval(false);
    }
  };

  const handleUpdateAmount = (id, value) => {
    setApproved(false);
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, jumlah: Math.max(0, Number(value) || 0), sumber: 'user' } : item
      )
    );
  };

  const handleUpdateName = (id, value) => {
    setApproved(false);
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, nama_pos: value, sumber: 'user' } : item))
    );
  };

  const handleRemoveItem = (id) => {
    setApproved(false);
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddItem = () => {
    setApproved(false);
    setItems((prev) => [
      ...prev,
      {
        id: Date.now(),
        nama_pos: 'Pos tambahan baru',
        tipe: 'awal',
        jumlah: 100000,
        sumber: 'user',
      },
    ]);
  };

  const metrics = useMemo(() => {
    const totalAwal = items
      .filter((i) => i.tipe === 'awal')
      .reduce((sum, i) => sum + (Number(i.jumlah) || 0), 0);
    const totalBulanan = items
      .filter((i) => i.tipe === 'bulanan')
      .reduce((sum, i) => sum + (Number(i.jumlah) || 0), 0);
    const totalDibutuhkan = totalAwal + totalBulanan;
    const selisihModal = modalUser - totalDibutuhkan;

    const marginPerPorsi = hargaJual - biayaPerPorsi;
    const omzetBulan = hargaJual * porsiPerHari * hariJualPerBulan;
    const hppBulan = biayaPerPorsi * porsiPerHari * hariJualPerBulan;
    const labaBulan = omzetBulan - hppBulan - totalBulanan;
    const bepTercapai = marginPerPorsi > 0;
    const bepPorsi = bepTercapai ? Math.ceil(totalBulanan / marginPerPorsi) : null;
    const balikModalBulan = labaBulan > 0 && totalAwal > 0 ? (totalAwal / labaBulan).toFixed(1) : null;

    return {
      totalAwal,
      totalBulanan,
      totalDibutuhkan,
      selisihModal,
      labaBulan,
      bepTercapai,
      bepPorsi,
      balikModalBulan,
    };
  }, [items, modalUser, hargaJual, porsiPerHari, biayaPerPorsi, hariJualPerBulan]);

  const handleExportPng = async () => {
    if (!exportRef.current) return;
    setExporting(true);
    setExportError(null);
    try {
      const dataUrl = await toPng(exportRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
      });
      const link = document.createElement('a');
      link.download = `LOKAI-Alokasi-Modal-${category.nama.replace(/\s+/g, '-')}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Gagal export PNG modal:', err);
      setExportError('Gagal mengunduh gambar rencana modal. Silakan coba lagi.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <section className="mx-auto w-full max-w-3xl space-y-5">
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-emerald-400">
            <Calculator className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">
              Asisten Alokasi Modal Usaha
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Lokasi terpilih: <strong className="text-slate-700">{candidate.location.nama_jalan}</strong>
            </p>
          </div>
        </div>

        <form onSubmit={handleGenerate} className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="block">
            <span className="text-xs font-semibold text-slate-700">Modal Dimiliki (Rp)</span>
            <input
              type="number"
              min={500000}
              step={100000}
              value={modalUser}
              onChange={(e) => {
                setApproved(false);
                setModalUser(Number(e.target.value));
              }}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm font-semibold text-slate-900 tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-slate-700">Harga Jual / Porsi (Rp)</span>
            <input
              type="number"
              min={2000}
              step={1000}
              value={hargaJual}
              onChange={(e) => {
                setApproved(false);
                setHargaJual(Number(e.target.value));
              }}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm font-semibold text-slate-900 tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-slate-700">Target Porsi / Hari</span>
            <input
              type="number"
              min={5}
              step={5}
              value={porsiPerHari}
              onChange={(e) => {
                setApproved(false);
                setPorsiPerHari(Number(e.target.value));
              }}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm font-semibold text-slate-900 tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </label>

          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60 sm:w-auto"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {planGenerated ? 'Hitung Ulang dengan Agen AI' : 'Susun Alokasi Modal'}
            </button>
          </div>
        </form>
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <strong className="font-bold">Terjadi kesalahan: </strong>
          {errorMsg}
        </div>
      )}

      {exportError && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {exportError}
        </div>
      )}

      {planGenerated && (
        <div
          ref={exportRef}
          className="space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7"
        >
          {warning && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <p className="leading-relaxed">{warning}</p>
            </div>
          )}

          {/* KPI Summary */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl bg-slate-50 p-3.5">
              <p className="text-[11px] font-medium text-slate-500">Modal Awal</p>
              <p className="mt-1 font-mono text-sm font-extrabold text-slate-900 tabular-nums">
                {formatRupiah(metrics.totalAwal)}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3.5">
              <p className="text-[11px] font-medium text-slate-500">Biaya Bulanan</p>
              <p className="mt-1 font-mono text-sm font-extrabold text-slate-900 tabular-nums">
                {formatRupiah(metrics.totalBulanan)}
              </p>
            </div>
            <div
              className={`rounded-2xl p-3.5 ${
                metrics.labaBulan >= 0 ? 'bg-emerald-50' : 'bg-rose-50'
              }`}
            >
              <p className="text-[11px] font-medium text-slate-600">Proyeksi Laba / Bln</p>
              <p
                className={`mt-1 font-mono text-sm font-extrabold tabular-nums ${
                  metrics.labaBulan >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {formatRupiah(metrics.labaBulan)}
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3.5">
              <p className="text-[11px] font-medium text-slate-500">BEP / Bulan</p>
              <p className={`mt-1 font-mono text-sm font-extrabold tabular-nums ${metrics.bepTercapai ? 'text-slate-900' : 'text-rose-700'}`}>
                {metrics.bepTercapai ? `${metrics.bepPorsi} porsi` : 'Tidak tercapai'}
              </p>
              <p className="mt-0.5 text-[10px] text-slate-500">
                {!metrics.bepTercapai
                  ? 'Margin per porsi ≤ 0'
                  : metrics.balikModalBulan
                    ? `Balik modal ~${metrics.balikModalBulan} bln`
                    : 'Belum balik modal'}
              </p>
            </div>
          </div>

          {/* Budget Status Bar */}
          <div
            className={`flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold ${
              metrics.selisihModal >= 0
                ? 'bg-emerald-50 text-emerald-800'
                : 'bg-rose-50 text-rose-800'
            }`}
          >
            <span>
              Total kebutuhan awal + bulan ke-1: {formatRupiah(metrics.totalDibutuhkan)}
            </span>
            <span className="font-mono tabular-nums">
              {metrics.selisihModal >= 0
                ? `Sisa dana: ${formatRupiah(metrics.selisihModal)}`
                : `Kurang: ${formatRupiah(Math.abs(metrics.selisihModal))}`}
            </span>
          </div>

          {/* Editable Cost Items */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Rincian Pos Belanja (Dapat Diedit)</h3>
              <button
                type="button"
                onClick={handleAddItem}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Pos
              </button>
            </div>

            <div className="space-y-2">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-2 rounded-xl border border-slate-200 p-3 sm:flex-row sm:items-center"
                >
                  <input
                    type="text"
                    value={item.nama_pos}
                    onChange={(e) => handleUpdateName(item.id, e.target.value)}
                    className="min-w-0 flex-1 bg-transparent text-sm font-medium text-slate-800 focus:outline-none"
                  />
                  <div className="flex items-center justify-between gap-2 sm:justify-end">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-500">
                      {item.tipe}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        SOURCE_BADGE[item.sumber] || SOURCE_BADGE.template
                      }`}
                    >
                      {item.sumber}
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={50000}
                      value={item.jumlah}
                      onChange={(e) => handleUpdateAmount(item.id, e.target.value)}
                      className="w-28 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums focus:border-emerald-500 focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      aria-label="Hapus pos"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* HITL Finalisasi */}
          <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              {approved ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              ) : (
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              )}
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-slate-900">
                  {approved ? 'Rencana Modal Disetujui' : 'HITL Gerbang Finalisasi'}
                </p>
                <p className="text-xs text-slate-600">
                  {approved
                    ? 'Anda dapat langsung mengekspor ringkasan modal ke PNG.'
                    : 'Sesuaikan nominal bila perlu, lalu setujui rencana modal Anda.'}
                </p>
              </div>
            </div>

            <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto sm:flex-row">
              {!approved ? (
                <button
                  type="button"
                  onClick={handleApproveCapital}
                  disabled={savingApproval}
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 text-xs font-semibold text-white transition hover:bg-amber-700 disabled:opacity-60"
                >
                  {savingApproval ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  Setujui Rencana Modal
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleExportPng}
                  disabled={exporting}
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white transition hover:bg-emerald-700"
                >
                  {exporting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  Export Modal (PNG)
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
