import { useState } from 'react';
import { Check, MapPin, SlidersHorizontal } from 'lucide-react';
import { formatRupiah } from '../services/api';

const TARGET_OPTIONS = [
  { id: 'kampus', label: 'Dekat Kampus', desc: 'Mahasiswa dan kawasan kos' },
  { id: 'sekolah', label: 'Dekat Sekolah', desc: 'Pelajar dan jajanan sore' },
  { id: 'kantor', label: 'Dekat Perkantoran', desc: 'Karyawan dan makan siang' },
];

const BUDGET_PRESETS = [1500000, 2000000, 2500000, 3500000];

export default function WizardForm({
  categories,
  districts,
  onSubmit,
  onDistrictPreview,
  initialValues,
}) {
  const [step, setStep] = useState(0);
  const [categoryId, setCategoryId] = useState(initialValues?.categoryId || categories[0]?.id || 1);
  const [districtId, setDistrictId] = useState(initialValues?.districtId || districts[0]?.id || 1);
  const [targets, setTargets] = useState(initialValues?.preferensi?.targets || ['kampus']);
  const [maxSewa, setMaxSewa] = useState(initialValues?.preferensi?.maxSewa || 2500000);

  const toggleTarget = (id) => {
    setTargets((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSelectDistrict = (id) => {
    setDistrictId(id);
    if (onDistrictPreview) onDistrictPreview(id);
  };

  const handleFinish = () => {
    onSubmit({
      categoryId,
      districtId,
      preferensi: {
        targets,
        maxSewa,
      },
    });
  };

  const stepsMeta = [
    { id: 0, title: 'Usaha' },
    { id: 1, title: 'Kecamatan' },
    { id: 2, title: 'Target & Sewa' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold tracking-[-0.02em] text-[#142318]">
            Preferensi Lokasi
          </h1>
          <p className="mt-0.5 text-xs text-[#425446]">
            Atur kriteria untuk memfilter dan meranking titik di peta Medan.
          </p>
        </div>
        <SlidersHorizontal className="mt-1 h-4 w-4 shrink-0 text-[#425446]" aria-hidden="true" />
      </div>

      <div className="lokai-elev-1 rounded-[10px] border border-[#DCE5DC] bg-white">
        {/* Compact Step Tabs */}
        <div
          className="grid grid-cols-3 border-b border-[#DCE5DC]"
          role="tablist"
          aria-label="Langkah preferensi"
        >
          {stepsMeta.map((item, idx) => {
            const active = step === idx;
            const done = step > idx;
            const reachable = idx <= step;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                disabled={!reachable}
                onClick={() => reachable && setStep(idx)}
                className={`flex min-h-[44px] items-center justify-center gap-1.5 border-b-2 px-2 text-xs font-semibold transition duration-150 ${
                  active
                    ? 'border-[#457A4C] text-[#457A4C]'
                    : done
                      ? 'border-transparent text-[#64B37C] hover:bg-[#F1F6EE]'
                      : 'border-transparent text-[#425446] opacity-65'
                }`}
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold tabular-nums ${
                    active
                      ? 'bg-[#457A4C] text-white'
                      : done
                        ? 'bg-[#64B37C] text-white'
                        : 'border border-[#DCE5DC] bg-[#F1F6EE] text-[#425446]'
                  }`}
                >
                  {done ? <Check className="h-2.5 w-2.5" aria-hidden="true" /> : idx + 1}
                </span>
                <span className="truncate">{item.title}</span>
              </button>
            );
          })}
        </div>

        {/* Step Body */}
        <div className="p-4">
          {step === 0 && (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-[#142318]">
                Pilih jenis usaha F&amp;B Anda
              </p>
              <div className="space-y-2">
                {categories.map((cat) => {
                  const selected = categoryId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryId(cat.id)}
                      aria-pressed={selected}
                      className={`flex min-h-[56px] w-full items-start justify-between gap-3 rounded-md border px-3.5 py-2.5 text-left transition duration-150 ${
                        selected
                          ? 'border-[#457A4C] bg-[#DCEFC4]/60 ring-1 ring-[#457A4C]'
                          : 'border-[#DCE5DC] bg-white hover:border-[#142318]/30'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#142318]">{cat.nama}</p>
                        <p className="mt-0.5 text-xs text-[#425446]">{cat.desc}</p>
                      </div>
                      <span
                        className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                          selected ? 'bg-[#457A4C] text-white' : 'border border-[#DCE5DC]'
                        }`}
                      >
                        {selected && <Check className="h-3 w-3" aria-hidden="true" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-[#142318]">
                Pilih kecamatan target di Medan (peta otomatis mengikuti)
              </p>
              <div className="divide-y divide-[#DCE5DC] rounded-md border border-[#DCE5DC]">
                {districts.map((dist) => {
                  const selected = districtId === dist.id;
                  return (
                    <button
                      key={dist.id}
                      type="button"
                      onClick={() => handleSelectDistrict(dist.id)}
                      aria-pressed={selected}
                      className={`flex min-h-[60px] w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition duration-150 ${
                        selected ? 'bg-[#DCEFC4]/60' : 'bg-white hover:bg-[#F1F6EE]'
                      }`}
                    >
                      <div className="flex min-w-0 items-start gap-2.5">
                        <MapPin
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            selected ? 'text-[#457A4C]' : 'text-[#425446]'
                          }`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#142318]">
                            {dist.nama_kecamatan}
                          </p>
                          <p className="mt-0.5 text-xs text-[#425446]">{dist.tagline}</p>
                        </div>
                      </div>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                          selected ? 'bg-[#457A4C] text-white' : 'border border-[#DCE5DC]'
                        }`}
                      >
                        {selected && <Check className="h-3 w-3" aria-hidden="true" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-[#142318]">
                  Target pasar utama (boleh pilih lebih dari satu)
                </p>
                <div className="space-y-2">
                  {TARGET_OPTIONS.map((opt) => {
                    const active = targets.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggleTarget(opt.id)}
                        aria-pressed={active}
                        className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-md border px-3.5 py-2.5 text-left transition duration-150 ${
                          active
                            ? 'border-[#457A4C] bg-[#DCEFC4]/60 ring-1 ring-[#457A4C]'
                            : 'border-[#DCE5DC] bg-white hover:border-[#142318]/30'
                        }`}
                      >
                        <div>
                          <p className="text-sm font-bold text-[#142318]">{opt.label}</p>
                          <p className="text-xs text-[#425446]">{opt.desc}</p>
                        </div>
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                            active
                              ? 'border-[#457A4C] bg-[#457A4C] text-white'
                              : 'border-[#DCE5DC] bg-white'
                          }`}
                        >
                          {active && <Check className="h-3 w-3" aria-hidden="true" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-[#DCE5DC] pt-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <label htmlFor="budget-slider" className="text-xs font-semibold text-[#142318]">
                    Maksimal Sewa / Bulan
                  </label>
                  <span className="text-lg font-extrabold tracking-[-0.02em] text-[#457A4C] tabular-nums">
                    {formatRupiah(maxSewa)}
                  </span>
                </div>

                <input
                  id="budget-slider"
                  type="range"
                  min={1000000}
                  max={4500000}
                  step={100000}
                  value={maxSewa}
                  onChange={(e) => setMaxSewa(Number(e.target.value))}
                  className="lokai-slider mt-4 w-full"
                />

                <div className="mt-3 grid grid-cols-2 gap-2">
                  {BUDGET_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setMaxSewa(preset)}
                      className={`min-h-[44px] rounded-md border px-2 text-xs font-semibold tabular-nums transition duration-150 ${
                        maxSewa === preset
                          ? 'border-[#142318] bg-[#142318] text-white'
                          : 'border-[#DCE5DC] bg-white text-[#142318] hover:bg-[#F1F6EE]'
                      }`}
                    >
                      {formatRupiah(preset)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Buttons */}
        <div className="flex items-center justify-between gap-2.5 border-t border-[#DCE5DC] px-4 py-3">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            className="inline-flex min-h-[44px] items-center rounded-md border border-[#DCE5DC] bg-white px-4 text-xs font-semibold text-[#142318] transition duration-150 hover:bg-[#F1F6EE] disabled:opacity-40"
          >
            Kembali
          </button>

          {step < 2 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(2, s + 1))}
              className="lokai-btn-primary inline-flex min-h-[44px] flex-1 items-center justify-center px-5 text-xs font-semibold"
            >
              Lanjut
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="lokai-btn-primary inline-flex min-h-[44px] flex-1 items-center justify-center px-5 text-xs font-semibold"
            >
              Jalankan Analisis
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
