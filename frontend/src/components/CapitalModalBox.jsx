import { useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { AlertCircle, Check, Download, Loader2, Plus, Trash2 } from 'lucide-react';
import {
  approveCapitalPlan,
  formatRupiah,
  generateCapitalPlan,
  updateCapitalPlanItems,
} from '../services/api';

const SOURCE_LABEL = {
  template: 'Template',
  lokasi: 'Lokasi',
  user: 'Edit user',
  agen: 'Agen',
};

function sanitizeNumericInput(raw) {
  if (raw === '') return '';
  const cleaned = String(raw).replace(/\D/g, '');
  if (cleaned === '') return '';
  return cleaned.replace(/^0+(?=\d)/, '');
}

export default function CapitalModalBox({ candidate, category }) {
  const exportRef = useRef(null);
  const [modalUser, setModalUser] = useState('3000000');
  const [hargaJual, setHargaJual] = useState('15000');
  const [porsiPerHari, setPorsiPerHari] = useState('35');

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
        const normalizedItems = items.map((item) => ({
          ...item,
          jumlah: Math.max(0, Number(item.jumlah) || 0),
        }));
        const updated = await updateCapitalPlanItems({
          capitalPlanId,
          items: normalizedItems,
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
    const cleaned = sanitizeNumericInput(value);
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, jumlah: cleaned, sumber: 'user' } : item)),
    );
  };

  const handleUpdateName = (id, value) => {
    setApproved(false);
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, nama_pos: value, sumber: 'user' } : item)),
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
    const modalUserNum = Number(modalUser) || 0;
    const hargaJualNum = Number(hargaJual) || 0;
    const porsiNum = Number(porsiPerHari) || 0;
    const selisihModal = modalUserNum - totalDibutuhkan;

    const marginPerPorsi = hargaJualNum - biayaPerPorsi;
    const omzetBulan = hargaJualNum * porsiNum * hariJualPerBulan;
    const hppBulan = biayaPerPorsi * porsiNum * hariJualPerBulan;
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
        backgroundColor: '#FFFFFF',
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
    <div className="space-y-4">
      {/* Input Form */}
      <div className="lokai-elev-1 rounded-[10px] border border-[#DCE5DC] bg-white p-4">
        <h2 className="text-base font-bold tracking-[-0.02em] text-[#142318]">
          Kalkulator Alokasi Modal
        </h2>
        <p className="mt-0.5 text-xs text-[#425446]">
          Lokasi: <strong className="font-semibold text-[#142318]">{candidate.location.nama_jalan}</strong>
        </p>

        <form onSubmit={handleGenerate} className="mt-4 space-y-3">
          <label className="block">
            <span className="text-xs font-semibold text-[#142318]">Modal Dimiliki (Rp)</span>
            <input
              type="text"
              inputMode="numeric"
              value={modalUser}
              onChange={(e) => {
                setApproved(false);
                setModalUser(sanitizeNumericInput(e.target.value));
              }}
              onBlur={() => {
                if (modalUser === '') setModalUser('0');
              }}
              className="mt-1 min-h-[44px] w-full rounded-md border border-[#DCE5DC] bg-[#F1F6EE] px-3 text-sm font-semibold text-[#142318] tabular-nums focus:border-[#457A4C] focus:bg-white"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-semibold text-[#142318]">Harga / Porsi (Rp)</span>
              <input
                type="text"
                inputMode="numeric"
                value={hargaJual}
                onChange={(e) => {
                  setApproved(false);
                  setHargaJual(sanitizeNumericInput(e.target.value));
                }}
                onBlur={() => {
                  if (hargaJual === '') setHargaJual('0');
                }}
                className="mt-1 min-h-[44px] w-full rounded-md border border-[#DCE5DC] bg-[#F1F6EE] px-3 text-sm font-semibold text-[#142318] tabular-nums focus:border-[#457A4C] focus:bg-white"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-[#142318]">Porsi / Hari</span>
              <input
                type="text"
                inputMode="numeric"
                value={porsiPerHari}
                onChange={(e) => {
                  setApproved(false);
                  setPorsiPerHari(sanitizeNumericInput(e.target.value));
                }}
                onBlur={() => {
                  if (porsiPerHari === '') setPorsiPerHari('0');
                }}
                className="mt-1 min-h-[44px] w-full rounded-md border border-[#DCE5DC] bg-[#F1F6EE] px-3 text-sm font-semibold text-[#142318] tabular-nums focus:border-[#457A4C] focus:bg-white"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="lokai-btn-primary inline-flex min-h-[44px] w-full items-center justify-center gap-2 px-4 text-xs font-semibold disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {planGenerated ? 'Hitung Ulang Rencana Modal' : 'Susun Alokasi Modal'}
          </button>
        </form>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-[#B91C1C]/30 bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#B91C1C]"
        >
          <strong className="font-bold">Gagal: </strong>
          {errorMsg}
        </div>
      )}

      {exportError && (
        <div
          role="alert"
          className="rounded-lg border border-[#B91C1C]/30 bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#B91C1C]"
        >
          {exportError}
        </div>
      )}

      {planGenerated && (
        <div ref={exportRef} className="space-y-4 rounded-lg border border-[#DCE5DC] bg-white p-4">
          {warning && (
            <div className="flex items-start gap-2 rounded-md border border-[#F59E0B]/50 border-l-4 border-l-[#F59E0B] bg-[#FEF3C7] p-3 text-xs text-[#92400E]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p className="leading-relaxed text-[#142318]/85">{warning}</p>
            </div>
          )}

          {/* Summary Metrics */}
          <div className="grid grid-cols-2 divide-y divide-[#DCE5DC] border-y border-[#DCE5DC]">
            <div className="py-3 pr-3">
              <p className="text-[11px] text-[#425446]">Modal Awal</p>
              <p className="mt-0.5 text-sm font-bold text-[#142318] tabular-nums">
                {formatRupiah(metrics.totalAwal)}
              </p>
            </div>
            <div className="border-l border-[#DCE5DC] py-3 pl-3">
              <p className="text-[11px] text-[#425446]">Biaya Bulanan</p>
              <p className="mt-0.5 text-sm font-bold text-[#142318] tabular-nums">
                {formatRupiah(metrics.totalBulanan)}
              </p>
            </div>
            <div className="py-3 pr-3">
              <p className="text-[11px] text-[#425446]">Proyeksi Laba / Bln</p>
              <p
                className={`mt-0.5 text-sm font-bold tabular-nums ${
                  metrics.labaBulan >= 0 ? 'text-[#1F3E24]' : 'text-[#B91C1C]'
                }`}
              >
                {formatRupiah(metrics.labaBulan)}
              </p>
            </div>
            <div className="border-l border-[#DCE5DC] py-3 pl-3">
              <p className="text-[11px] text-[#425446]">BEP / Bulan</p>
              <p
                className={`mt-0.5 text-sm font-bold tabular-nums ${
                  metrics.bepTercapai ? 'text-[#142318]' : 'text-[#B91C1C]'
                }`}
              >
                {metrics.bepTercapai ? `${metrics.bepPorsi} porsi` : 'Tidak tercapai'}
              </p>
              <p className="text-[10px] text-[#425446]">
                {!metrics.bepTercapai
                  ? 'Margin <= 0'
                  : metrics.balikModalBulan
                    ? `~${metrics.balikModalBulan} bln`
                    : 'Belum balik modal'}
              </p>
            </div>
          </div>

          {/* Budget Status */}
          <div
            className={`flex flex-wrap items-center justify-between gap-1 rounded-md px-3 py-2 text-xs font-semibold ${
              metrics.selisihModal >= 0
                ? 'bg-[#DCEFC4] text-[#1F3E24]'
                : 'bg-[#FEF2F2] text-[#B91C1C]'
            }`}
          >
            <span>Awal + bln 1: {formatRupiah(metrics.totalDibutuhkan)}</span>
            <span className="tabular-nums">
              {metrics.selisihModal >= 0
                ? `Sisa ${formatRupiah(metrics.selisihModal)}`
                : `Kurang ${formatRupiah(Math.abs(metrics.selisihModal))}`}
            </span>
          </div>

          {/* Editable Cost Items */}
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold text-[#142318]">Rincian Pos Belanja</h3>
                <p className="mt-0.5 text-[11px] leading-snug text-[#425446]">
                  Nominal ini estimasi referensi awal. Sesuaikan dengan harga vendor dan sewa aktual di lapangan.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddItem}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-md border border-[#DCE5DC] bg-white px-3 text-xs font-semibold text-[#142318] hover:bg-[#F1F6EE]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Tambah Pos
              </button>
            </div>

            {items.length === 0 ? (
              <div className="rounded-md border border-[#DCE5DC] bg-[#F1F6EE] px-3.5 py-5 text-center text-xs text-[#425446]">
                Belum ada pos biaya. Klik <strong className="text-[#142318]">Tambah Pos</strong>{' '}
                atau <strong className="text-[#142318]">Hitung Ulang</strong>.
              </div>
            ) : (
              <div className="space-y-2.5">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="space-y-2 rounded-lg border border-[#DCE5DC] bg-[#F8FAF8] px-3 py-2.5 transition-colors duration-150 hover:border-[#457A4C]/50"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        aria-label={`Nama pos biaya ${item.nama_pos}`}
                        value={item.nama_pos}
                        onChange={(e) => handleUpdateName(item.id, e.target.value)}
                        className="min-h-[44px] min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-2 text-xs font-semibold text-[#142318] hover:border-[#DCE5DC] hover:bg-white focus:border-[#457A4C] focus:bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.id)}
                        aria-label={`Hapus pos ${item.nama_pos}`}
                        className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md text-[#425446] transition-colors duration-150 hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-[#DCE5DC]/80 pt-2 pl-2">
                      <span className="text-[11px] capitalize text-[#425446]">
                        {item.tipe} · {SOURCE_LABEL[item.sumber] || item.sumber}
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        aria-label={`Nominal biaya untuk ${item.nama_pos}`}
                        value={item.jumlah}
                        onChange={(e) => handleUpdateAmount(item.id, e.target.value)}
                        onBlur={() => {
                          if (item.jumlah === '') handleUpdateAmount(item.id, '0');
                        }}
                        className="min-h-[44px] w-32 rounded-md border border-[#DCE5DC] bg-white px-2.5 text-right text-xs font-semibold text-[#142318] tabular-nums focus:border-[#457A4C]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* HITL Finalisasi */}
          <div className="space-y-2.5 border-t border-[#DCE5DC] pt-4">
            <div
              className={`rounded-md border border-l-4 px-3 py-2 text-xs ${
                approved
                  ? 'border-[#1F3E24]/30 border-l-[#1F3E24] bg-[#DCEFC4] text-[#1F3E24]'
                  : 'border-[#F59E0B]/50 border-l-[#F59E0B] bg-[#FEF3C7] text-[#92400E]'
              }`}
            >
              <p className="font-bold">
                {approved ? 'Rencana Modal Disetujui' : 'HITL Gerbang Finalisasi'}
              </p>
              <p className="mt-0.5 text-[#142318]/80">
                {approved
                  ? 'Perhitungan dikunci dan siap diekspor.'
                  : 'Periksa kembali rincian biaya lalu setujui rencana modal.'}
              </p>
            </div>

            {!approved ? (
              <button
                type="button"
                onClick={handleApproveCapital}
                disabled={savingApproval || items.length === 0}
                className="lokai-btn-primary inline-flex min-h-[44px] w-full items-center justify-center gap-2 px-4 text-xs font-semibold disabled:opacity-50"
              >
                {savingApproval ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Check className="h-4 w-4" aria-hidden="true" />
                )}
                Setujui Rencana Modal
              </button>
            ) : (
              <button
                type="button"
                onClick={handleExportPng}
                disabled={exporting}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-[#1F3E24] px-4 text-xs font-semibold text-white transition duration-150 hover:opacity-90 disabled:opacity-60"
              >
                {exporting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="h-4 w-4" aria-hidden="true" />
                )}
                Export Modal (PNG)
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
