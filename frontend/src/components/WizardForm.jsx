import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Coffee,
  Cookie,
  CupSoda,
  Flame,
  GraduationCap,
  MapPin,
  School,
  Sparkles,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import { formatRupiah } from '../services/api';

const CATEGORY_ICONS = {
  1: Coffee,
  2: Flame,
  3: CupSoda,
  4: Cookie,
  5: UtensilsCrossed,
  6: UtensilsCrossed,
};

const TARGET_OPTIONS = [
  { id: 'kampus', label: 'Dekat Kampus', desc: 'Mahasiswa & anak kos', icon: GraduationCap },
  { id: 'sekolah', label: 'Dekat Sekolah', desc: 'Pelajar & jajanan sore', icon: School },
  { id: 'kantor', label: 'Dekat Perkantoran', desc: 'Karyawan & jam makan siang', icon: Building2 },
];

const BUDGET_PRESETS = [1500000, 2000000, 2500000, 3500000];

export default function WizardForm({ categories, districts, onSubmit, initialValues }) {
  const [step, setStep] = useState(0);
  const [categoryId, setCategoryId] = useState(initialValues?.categoryId || categories[0]?.id || 1);
  const [districtId, setDistrictId] = useState(initialValues?.districtId || districts[0]?.id || 1);
  const [targets, setTargets] = useState(initialValues?.preferensi?.targets || ['kampus']);
  const [maxSewa, setMaxSewa] = useState(initialValues?.preferensi?.maxSewa || 2500000);

  const selectedCategory = categories.find((c) => c.id === categoryId);
  const selectedDistrict = districts.find((d) => d.id === districtId);

  const toggleTarget = (id) => {
    setTargets((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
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
    { id: 0, title: 'Jenis Usaha' },
    { id: 1, title: 'Area Medan' },
    { id: 2, title: 'Target & Sewa' },
  ];

  return (
    <section className="mx-auto w-full max-w-4xl">
      {/* Compact Hero */}
      <div className="mb-8 text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-700">
          <Sparkles className="h-3.5 w-3.5" />
          Tanpa Login · Agen AI Wilayah Kota Medan
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Temukan lokasi F&amp;B paling pas di <span className="text-emerald-600">Medan</span>
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
          Cukup pilih preferensi usahamu dalam 3 langkah singkat. Agen AI LOKAI akan memetakan
          kompetitor, menghitung skor lokasi, dan menunggu persetujuanmu sebelum hasil dikunci.
        </p>
      </div>

      {/* Interactive Card */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        {/* Progress Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-2 sm:gap-3">
            {stepsMeta.map((item, idx) => {
              const active = step === idx;
              const done = step > idx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => idx <= step && setStep(idx)}
                  className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : done
                        ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200/70'
                        : 'bg-white text-slate-400 border border-slate-200'
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] ${
                      active ? 'bg-white/20 text-white' : done ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {done ? <Check className="h-3 w-3" /> : idx + 1}
                  </span>
                  <span className="hidden sm:inline">{item.title}</span>
                </button>
              );
            })}
          </div>

          {/* Live Selection Pill */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-500">
            {selectedCategory && (
              <span className="rounded-md bg-white px-2 py-1 text-slate-700 ring-1 ring-slate-200">
                {selectedCategory.nama}
              </span>
            )}
            {step >= 1 && selectedDistrict && (
              <span className="rounded-md bg-white px-2 py-1 text-slate-700 ring-1 ring-slate-200">
                {selectedDistrict.nama_kecamatan}
              </span>
            )}
          </div>
        </div>

        {/* Step Content */}
        <div className="p-5 sm:p-8">
          {step === 0 && (
            <div>
              <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
                Usaha F&amp;B apa yang mau kamu buka?
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Agen akan menyesuaikan analisis kompetitor dan template modal sesuai kategori ini.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((cat) => {
                  const Icon = CATEGORY_ICONS[cat.id] || UtensilsCrossed;
                  const selected = categoryId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryId(cat.id)}
                      className={`group flex flex-col items-start rounded-2xl border p-4 text-left transition-all ${
                        selected
                          ? 'border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/20'
                          : 'border-slate-200 bg-white hover:border-emerald-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span
                          className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                            selected
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-100 text-slate-600 group-hover:bg-emerald-100 group-hover:text-emerald-700'
                          }`}
                        >
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                          {cat.kelompok}
                        </span>
                      </div>
                      <p className="mt-3 text-sm font-bold text-slate-900">{cat.nama}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{cat.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 1 && (
            <div>
              <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
                Kecamatan mana di Medan yang jadi incaranmu?
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Pilih 1 kecamatan agar agen memindai titik jalan, keramaian, dan sewa di sekitarnya.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {districts.map((dist) => {
                  const selected = districtId === dist.id;
                  return (
                    <button
                      key={dist.id}
                      type="button"
                      onClick={() => setDistrictId(dist.id)}
                      className={`flex items-start gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                        selected
                          ? 'border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/20'
                          : 'border-slate-200 bg-white hover:border-emerald-300 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          selected ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <MapPin className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-bold text-slate-900">{dist.nama_kecamatan}</p>
                          {selected && (
                            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white">
                              <Check className="h-3 w-3" />
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-500">{dist.tagline}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-7">
              <div>
                <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
                  Siapa target utama &amp; batas sewa per bulanmu?
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Kamu bisa pilih lebih dari satu segmen pasar (opsional).
                </p>

                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {TARGET_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = targets.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggleTarget(opt.id)}
                        className={`flex flex-col items-start rounded-2xl border p-4 text-left transition ${
                          active
                            ? 'border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/20'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between">
                          <Icon className={`h-5 w-5 ${active ? 'text-emerald-600' : 'text-slate-500'}`} />
                          <span
                            className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                              active
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : 'border-slate-300 bg-white'
                            }`}
                          >
                            {active && <Check className="h-3 w-3" />}
                          </span>
                        </div>
                        <p className="mt-3 text-sm font-bold text-slate-900">{opt.label}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="budget-slider" className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Wallet className="h-4 w-4 text-emerald-600" />
                    Maksimal Estimasi Sewa / Bulan
                  </label>
                  <span className="font-mono text-lg font-bold text-emerald-700 tabular-nums">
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

                <div className="mt-3 flex flex-wrap gap-2">
                  {BUDGET_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setMaxSewa(preset)}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold tabular-nums transition ${
                        maxSewa === preset
                          ? 'bg-slate-900 text-white'
                          : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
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

        {/* Footer Controls */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-white px-5 py-4 sm:px-8">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:pointer-events-none disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali
          </button>

          {step < 2 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(2, s + 1))}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              Lanjut
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <Sparkles className="h-4 w-4" />
              Jalankan Agen AI LOKAI
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
