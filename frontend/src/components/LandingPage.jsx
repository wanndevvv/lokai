import { useRef, useState } from 'react';
import L from 'leaflet';
import { motion, useScroll, useTransform } from 'framer-motion';
import logoLokai from '../assets/logo-lokai.png';
import { Circle, MapContainer, Marker, TileLayer } from 'react-leaflet';
import { Check, Download, MapPin } from 'lucide-react';

const EASE = [0.22, 1, 0.36, 1];

const HERO_PINS = [
  { rank: 1, pos: [3.5678, 98.6524], primary: true },
  { rank: 2, pos: [3.5712, 98.6478], primary: false },
  { rank: 3, pos: [3.5621, 98.6594], primary: false },
];

const PIPELINE_NODES = [
  {
    id: 'input',
    code: 'preferensi',
    title: 'Input Kuesioner',
    detail:
      'Agen membaca jenis usaha F&B, kecamatan target di Kota Medan, segmen pembeli, dan batas maksimal sewa bulanan Anda.',
  },
  {
    id: 'tools',
    code: 'locations · businesses · scoring_engine',
    title: 'Tool Calling Terstruktur',
    detail:
      'Sistem mengambil titik jalan di kecamatan terpilih, menghitung kompetitor terpetakan, lalu menjalankan bobot AHP dan peringkat TOPSIS.',
  },
  {
    id: 'tradeoff',
    code: 'trade_off_analysis',
    title: 'Penalaran Trade-Off',
    detail:
      'Setiap kandidat dibandingkan dari keseimbangan keramaian, kedekatan target pasar, kepadatan persaingan, dan kesesuaian sewa.',
  },
  {
    id: 'output',
    code: 'top_3_candidates',
    title: 'Output 3 Titik Terbaik',
    detail:
      'Tiga kandidat teratas disajikan di peta bersama rincian skor dan menunggu keputusan Anda di gerbang persetujuan manusia (HITL).',
  },
];

function createHeroPin(rank, primary) {
  const bg = primary ? '#457A4C' : '#64B37C';
  const size = primary ? 40 : 32;
  const delay = rank === 1 ? '0s' : rank === 2 ? '0.6s' : '1.1s';
  return L.divIcon({
    className: 'lokai-pin-wrapper',
    html: `<div class="lokai-pin-float" style="animation-delay:${delay};">
      <div class="${primary ? 'lokai-pin-pulse' : ''}" style="
        position:relative;
        width:${size}px;
        height:${size}px;
        border-radius:9999px;
        background:${bg};
        color:#FFFFFF;
        display:flex;
        align-items:center;
        justify-content:center;
        font-weight:800;
        font-size:${primary ? 14 : 13}px;
        font-family:'Plus Jakarta Sans',sans-serif;
        border:3px solid #FFFFFF;
        box-shadow:0 16px 28px -8px rgba(20, 35, 24, 0.36);
      ">${rank}</div>
    </div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

export default function LandingPage({ onStart }) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [activeNodeId, setActiveNodeId] = useState('tools');
  const heroRef = useRef(null);
  const showcaseRef = useRef(null);

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroMapY = useTransform(heroScroll, [0, 1], [0, 42]);

  const { scrollYProgress: showcaseScroll } = useScroll({
    target: showcaseRef,
    offset: ['start end', 'end start'],
  });
  const showcaseY = useTransform(showcaseScroll, [0, 1], [28, -28]);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-py * 8).toFixed(2)),
      ry: Number((px * 8).toFixed(2)),
    });
  };

  const activeNode =
    PIPELINE_NODES.find((n) => n.id === activeNodeId) || PIPELINE_NODES[0];

  return (
    <div className="mx-auto max-w-6xl space-y-24 px-4 py-12 sm:px-6 sm:py-20 lg:space-y-32">
      {/* SECTION 1: Hero Split (Asimetris + Clean 3D Map Frame) */}
      <section
        ref={heroRef}
        className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14"
      >
        <motion.div
          className="lg:col-span-6"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: EASE }}
        >
          <h1 className="text-[clamp(2.5rem,5vw,4rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#142318]">
            Pilih lokasi F&amp;B di Medan dengan data yang jelas.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-[1.65] text-[#425446]">
            LOKAI membandingkan titik jalan, kepadatan kompetitor, dan biaya sewa di Kota Medan,
            lalu membantu menghitung alokasi modal sebelum Anda mengambil keputusan.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <motion.button
              type="button"
              onClick={onStart}
              whileTap={{ scale: 0.98 }}
              className="lokai-btn-primary inline-flex min-h-[54px] items-center justify-center px-7 text-base font-semibold"
            >
              Mulai Analisis Lokasi
            </motion.button>
            <a
              href="#alur-kerja"
              className="inline-flex min-h-[54px] items-center px-2 text-base font-semibold text-[#425446] underline decoration-[#DCE5DC] decoration-2 underline-offset-8 transition hover:text-[#142318] hover:decoration-[#457A4C]"
            >
              Lihat Cara Kerja
            </a>
          </div>
        </motion.div>

        {/* Clean 3D Map Preview: hanya peta jernih + 3 pin 3D + 1 garis radius fokus */}
        <motion.div
          className="lg:col-span-6"
          style={{ y: heroMapY, perspective: '1200px' }}
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.1, ease: EASE }}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
        >
          <div
            className="lokai-float-shadow overflow-hidden rounded-[24px] border border-[#DCE5DC] bg-white transition-transform duration-200 ease-out"
            style={{
              transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              transformStyle: 'preserve-3d',
            }}
          >
            <div className="relative h-[340px] w-full sm:h-[420px]">
              <MapContainer
                center={[3.5675, 98.653]}
                zoom={14}
                scrollWheelZoom={false}
                dragging={false}
                zoomControl={false}
                attributionControl={false}
                className="z-0 h-full w-full"
              >
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <Circle
                  center={[3.5678, 98.6524]}
                  radius={550}
                  pathOptions={{
                    color: '#64B37C',
                    weight: 2,
                    fillColor: '#93D486',
                    fillOpacity: 0.12,
                  }}
                />
                {HERO_PINS.map((pin) => (
                  <Marker
                    key={pin.rank}
                    position={pin.pos}
                    icon={createHeroPin(pin.rank, pin.primary)}
                  />
                ))}
              </MapContainer>
            </div>
          </div>
        </motion.div>
      </section>

      {/* SECTION 2: Alur Kerja (Visual Stepper + Aset Mini UI + SVG Path) */}
      <section id="alur-kerja" className="scroll-mt-24">
        <motion.div
          className="max-w-2xl"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.6, ease: EASE }}
        >
          <h2 className="text-[clamp(1.875rem,3.2vw,2.75rem)] font-bold leading-[1.15] tracking-[-0.025em] text-[#142318]">
            Tiga langkah dari ide sampai siap survei
          </h2>
          <p className="mt-4 text-base leading-[1.65] text-[#425446]">
            Seluruh alur dirancang agar Anda tetap memegang kendali akhir sebelum memilih tempat
            usaha dan mengeluarkan modal awal.
          </p>
        </motion.div>

        <div className="relative mt-12">
          {/* Animated horizontal SVG connector on desktop */}
          <svg
            aria-hidden="true"
            viewBox="0 0 900 40"
            className="pointer-events-none absolute inset-x-10 top-[104px] hidden h-10 w-[calc(100%-5rem)] lg:block"
            fill="none"
          >
            <path
              d="M 20 20 C 180 20, 260 20, 450 20 C 640 20, 720 20, 880 20"
              stroke="#64B37C"
              strokeWidth="2.5"
              className="lokai-dash-flow"
            />
          </svg>

          <div className="relative z-10 grid grid-cols-1 gap-6 lg:grid-cols-3 lg:gap-8">
            {/* Langkah 1 */}
            <motion.article
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, delay: 0, ease: EASE }}
              className="lokai-card-rest rounded-2xl bg-white p-6 transition hover:-translate-y-1 hover:shadow-[0_18px_36px_-10px_rgba(20,35,24,0.13),0_4px_12px_-2px_rgba(20,35,24,0.05)]"
            >
              {/* Aset mini UI pilihan kategori & kecamatan */}
              <div className="mb-6 rounded-2xl bg-[#F1F6EE] p-4">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between rounded-[10px] bg-white px-3.5 py-2.5 text-[13px] font-semibold text-[#142318]">
                    <span>Kopi Kekinian</span>
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#457A4C] text-white">
                      <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                  </div>
                  <div className="flex items-center gap-2 rounded-[10px] bg-[#DCEFC4] px-3.5 py-2.5 text-[13px] font-semibold text-[#1F3E24]">
                    <MapPin className="h-4 w-4 text-[#457A4C]" aria-hidden="true" />
                    <span>Medan Baru</span>
                  </div>
                </div>
              </div>
              <p className="text-[13px] font-bold text-[#457A4C]">Langkah 1</p>
              <h3 className="mt-1.5 text-xl font-semibold text-[#142318]">
                Pilih kategori &amp; area
              </h3>
              <p className="mt-2.5 text-base leading-[1.65] text-[#425446]">
                Tentukan jenis usaha F&amp;B, kecamatan target, pembeli utama, serta batas sewa
                per bulan.
              </p>
            </motion.article>

            {/* Langkah 2 */}
            <motion.article
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, delay: 0.09, ease: EASE }}
              className="lokai-card-rest rounded-2xl bg-white p-6 transition hover:-translate-y-1 hover:shadow-[0_18px_36px_-10px_rgba(20,35,24,0.13),0_4px_12px_-2px_rgba(20,35,24,0.05)]"
            >
              {/* Aset mini radar/grid kepadatan kompetitor */}
              <div className="mb-6 flex h-[112px] items-center justify-center rounded-2xl bg-[#F1F6EE] p-4">
                <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-[#64B37C]/50">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#64B37C] bg-[#DCEFC4]/70">
                    <span className="h-3.5 w-3.5 rounded-full bg-[#457A4C]" />
                  </div>
                  <span className="absolute right-1 top-3 h-2.5 w-2.5 rounded-full bg-[#64B37C]" />
                  <span className="absolute bottom-2 left-2 h-2.5 w-2.5 rounded-full bg-[#93D486]" />
                  <span className="absolute bottom-3 right-3 h-2 w-2 rounded-full bg-[#142318]/40" />
                </div>
              </div>
              <p className="text-[13px] font-bold text-[#457A4C]">Langkah 2</p>
              <h3 className="mt-1.5 text-xl font-semibold text-[#142318]">
                Ukur kompetitor &amp; skor
              </h3>
              <p className="mt-2.5 text-base leading-[1.65] text-[#425446]">
                Sistem memetakan pesaing dan kedekatan kampus, sekolah, atau kantor dengan bobot
                AHP dan TOPSIS.
              </p>
            </motion.article>

            {/* Langkah 3 */}
            <motion.article
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, delay: 0.18, ease: EASE }}
              className="lokai-card-rest rounded-2xl bg-white p-6 transition hover:-translate-y-1 hover:shadow-[0_18px_36px_-10px_rgba(20,35,24,0.13),0_4px_12px_-2px_rgba(20,35,24,0.05)]"
            >
              {/* Aset mini tombol persetujuan HITL */}
              <div className="mb-6 flex h-[112px] flex-col justify-center gap-2.5 rounded-2xl bg-[#F1F6EE] p-4">
                <div className="flex items-center justify-center rounded-[10px] bg-[#457A4C] px-4 py-2.5 text-[13px] font-semibold text-white">
                  Setujui Lokasi Terpilih
                </div>
                <div className="flex items-center justify-center rounded-[10px] bg-[#FEF3C7] px-4 py-2 text-[13px] font-semibold text-[#92400E]">
                  Minta Revisi
                </div>
              </div>
              <p className="text-[13px] font-bold text-[#457A4C]">Langkah 3</p>
              <h3 className="mt-1.5 text-xl font-semibold text-[#142318]">
                Setujui hasil &amp; modal
              </h3>
              <p className="mt-2.5 text-base leading-[1.65] text-[#425446]">
                Kunci satu kandidat lewat gerbang HITL, unduh ringkasan PNG, lalu lanjut hitung
                modal dan BEP.
              </p>
            </motion.article>
          </div>
        </div>
      </section>

      {/* SECTION 3: Visual Pipeline AI Interaktif (rounded-[28px] soft tint #F1F6EE) */}
      <motion.section
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.65, ease: EASE }}
        className="rounded-[28px] bg-[#F1F6EE] p-7 sm:p-10 lg:p-14"
      >
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <h2 className="text-[clamp(1.875rem,3.2vw,2.75rem)] font-bold leading-[1.15] tracking-[-0.025em] text-[#142318]">
              Bagaimana jawaban Anda diproses
            </h2>
            <p className="mt-4 text-base leading-[1.65] text-[#425446]">
              Hover atau pilih tiap tahap di samping untuk melihat proses nyata di balik tiga
              rekomendasi lokasi Anda.
            </p>

            {/* Detail node aktif */}
            <motion.div
              key={activeNode.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, ease: EASE }}
              className="lokai-card-rest mt-8 rounded-2xl bg-white p-6"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="lokai-live-dot h-2.5 w-2.5 rounded-full bg-[#93D486]"
                  aria-hidden="true"
                />
                <span className="font-mono text-[13px] font-medium text-[#457A4C]">
                  {activeNode.code}
                </span>
              </div>
              <h3 className="mt-3 text-xl font-semibold text-[#142318]">{activeNode.title}</h3>
              <p className="mt-2 text-base leading-[1.65] text-[#425446]">{activeNode.detail}</p>
            </motion.div>
          </div>

          {/* Interactive SVG Node Flow */}
          <div className="relative lg:col-span-7">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 320"
              className="pointer-events-none absolute left-5 top-8 h-[calc(100%-4rem)] w-6"
              fill="none"
            >
              <path
                d="M12 0 L12 320"
                stroke="#64B37C"
                strokeWidth="2.5"
                className="lokai-dash-flow"
              />
            </svg>

            <div className="relative z-10 space-y-4">
              {PIPELINE_NODES.map((node, idx) => {
                const active = node.id === activeNodeId;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onMouseEnter={() => setActiveNodeId(node.id)}
                    onFocus={() => setActiveNodeId(node.id)}
                    onClick={() => setActiveNodeId(node.id)}
                    aria-pressed={active}
                    className={`flex w-full items-center gap-4 rounded-2xl p-5 text-left transition duration-150 ${
                      active
                        ? 'lokai-card-hover bg-[#DCEFC4] text-[#1F3E24]'
                        : 'lokai-card-rest bg-white text-[#142318] hover:-translate-y-0.5'
                    }`}
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[13px] font-bold tabular-nums ${
                        active ? 'bg-[#457A4C] text-white' : 'bg-[#F1F6EE] text-[#457A4C]'
                      }`}
                    >
                      0{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-lg font-semibold leading-snug">{node.title}</p>
                      <p
                        className={`mt-0.5 truncate font-mono text-[13px] ${
                          active ? 'text-[#1F3E24]' : 'text-[#425446]'
                        }`}
                      >
                        {node.code}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </motion.section>

      {/* SECTION 4: Showcase Hasil Output (Angled 3D Mockup Export PNG) */}
      <section
        ref={showcaseRef}
        className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14"
      >
        <motion.div
          className="flex justify-center lg:col-span-6"
          style={{ y: showcaseY, perspective: '1200px' }}
        >
          <div
            className="lokai-float-shadow w-full max-w-[360px] overflow-hidden rounded-[24px] bg-white"
            style={{ transform: 'rotateY(6deg) rotateX(3deg) rotateZ(-1.5deg)' }}
          >
            <div className="flex items-center justify-between bg-[#142318] px-6 py-5 text-white">
              <div className="flex items-center gap-2">
                <img
                  src={logoLokai}
                  alt=""
                  aria-hidden="true"
                  width="25"
                  height="32"
                  className="h-8 w-auto shrink-0 -translate-y-[1px] object-contain"
                />
                <span className="text-[17px] font-extrabold leading-none tracking-[0.02em]">
                  LOKAI
                </span>
              </div>
              <span className="rounded-[10px] bg-[#DCEFC4] px-2.5 py-1 text-[13px] font-bold text-[#1F3E24]">
                Disetujui
              </span>
            </div>
            <div className="space-y-4 p-6">
              <div>
                <p className="text-[13px] font-semibold text-[#457A4C]">
                  Kopi Kekinian · Medan Baru
                </p>
                <h3 className="mt-1 text-xl font-bold leading-snug text-[#142318]">
                  Jl. Dr. Mansyur No. 88
                </h3>
                <p className="mt-1 text-[13px] text-[#425446] tabular-nums">
                  3.5678, 98.6524 · Contoh simulasi
                </p>
              </div>
              <div className="space-y-2.5 border-t border-[#DCE5DC] pt-4 text-[13px]">
                <div className="flex justify-between">
                  <span className="text-[#425446]">Skor TOPSIS</span>
                  <span className="font-bold text-[#457A4C] tabular-nums">86.4</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#425446]">Estimasi sewa</span>
                  <span className="font-bold text-[#142318] tabular-nums">Rp2.200.000/bln</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#425446]">Estimasi modal awal</span>
                  <span className="font-bold text-[#142318] tabular-nums">Tersedia opsional</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        <motion.div
          className="lg:col-span-6"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, ease: EASE }}
        >
          <h2 className="text-[clamp(1.875rem,3.2vw,2.75rem)] font-bold leading-[1.15] tracking-[-0.025em] text-[#142318]">
            Ringkasan siap kirim ke WhatsApp atau tim Anda
          </h2>
          <p className="mt-4 text-base leading-[1.65] text-[#425446]">
            Setelah menyetujui satu kandidat lokasi, seluruh informasi penting dirangkum ke
            dalam kartu gambar PNG yang rapi tanpa perlu tangkapan layar manual.
          </p>

          <ul className="mt-7 space-y-4 text-base text-[#142318]">
            <li className="flex items-start gap-3">
              <Check className="mt-1 h-5 w-5 shrink-0 text-[#457A4C]" aria-hidden="true" />
              <span>Koordinat peta, estimasi sewa bulanan, dan minimal durasi kontrak.</span>
            </li>
            <li className="flex items-start gap-3">
              <Check className="mt-1 h-5 w-5 shrink-0 text-[#457A4C]" aria-hidden="true" />
              <span>Rincian skor keramaian, target pasar, persaingan, dan kesesuaian sewa.</span>
            </li>
            <li className="flex items-start gap-3">
              <Download className="mt-1 h-5 w-5 shrink-0 text-[#64B37C]" aria-hidden="true" />
              <span>Opsi lanjutan kalkulator modal awal, proyeksi laba, dan titik impas (BEP).</span>
            </li>
          </ul>
        </motion.div>
      </section>

      {/* SECTION 5: Deep Forest Final CTA (#457A4C + Topographic Contour SVG) */}
      <motion.section
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.65, ease: EASE }}
        className="lokai-float-shadow relative overflow-hidden rounded-[28px] bg-[#457A4C] px-7 py-12 text-white sm:px-12 sm:py-16"
      >
        {/* Subtle Topographic Contour Lines SVG (opacity 0.12) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 400"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.12]"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          <path
            d="M-80 320 C 160 180, 380 360, 620 220 C 860 80, 1040 260, 1280 120"
            stroke="#DCEFC4"
            strokeWidth="2"
          />
          <path
            d="M-60 250 C 190 120, 410 290, 650 160 C 890 30, 1060 210, 1300 70"
            stroke="#DCEFC4"
            strokeWidth="2"
          />
          <path
            d="M-40 380 C 220 250, 440 410, 680 280 C 920 150, 1090 320, 1320 190"
            stroke="#DCEFC4"
            strokeWidth="2"
          />
          <path
            d="M120 420 C 300 280, 520 340, 760 240 C 980 140, 1120 200, 1280 280"
            stroke="#DCEFC4"
            strokeWidth="1.5"
          />
        </svg>

        <div className="relative z-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <h2 className="text-[clamp(1.875rem,3.4vw,2.75rem)] font-extrabold leading-[1.12] tracking-[-0.025em] text-white">
              Siap menentukan titik usaha terbaik Anda di Kota Medan?
            </h2>
            <p className="mt-4 text-lg leading-[1.6] text-[#DCEFC4]">
              Langsung bandingkan kandidat lokasi dan hitung modal tanpa perlu membuat akun.
            </p>
          </div>

          <motion.button
            type="button"
            onClick={onStart}
            whileTap={{ scale: 0.98 }}
            className="inline-flex min-h-[54px] w-full shrink-0 items-center justify-center rounded-[10px] bg-[#DCEFC4] px-7 text-base font-bold text-[#142318] transition hover:bg-white lg:w-auto"
          >
            Mulai Analisis Gratis, Tanpa Login
          </motion.button>
        </div>
      </motion.section>
    </div>
  );
}
