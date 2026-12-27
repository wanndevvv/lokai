# DESIGN.md — LOKAI (Smart Site Selection Agent, Kota Medan)

**Design Read:** Aplikasi web geospasial dan alat bantu keputusan lokasi usaha F&B + alokasi modal untuk pelaku UMKM Kota Medan. Terasa **modern, hidup, organik, dan taktil**—bukan dashboard kaku atau template AI generik. Menggabungkan keterbacaan tipografi besar yang tegas, kedalaman 3D halus (*spatial elevation*), aset visual yang bersih, dan koreografi animasi *on-scroll* yang mulus.  
**Dial:** `ENERGY 3 / RHYTHM 3 / MOTION 3`

## 1. Koreksi Anti-Slop: Tipografi Besar, Tegas & Lega
Hindari font mini yang membuat tampilan terasa sesak seperti template AI.
- **Font Utama (UI, Heading & Angka):** `Plus Jakarta Sans` (`font-variant-numeric: tabular-nums` pada nominal sewa, skor, BEP).
- **Font Teknis (Khusus baris log `AgentTraceLog.jsx`):** `JetBrains Mono` (`13px`, bukan lebih kecil).
- **Skala Minimum & Hierarki (Wajib):**
  - **Hero H1 (Landing):** `clamp(2.5rem, 5vw, 4rem)` (`40px–64px`), `font-extrabold`, `tracking-[-0.03em]`, `leading-[1.08]`.
  - **Section H2:** `clamp(1.875rem, 3.2vw, 2.75rem)` (`30px–44px`), `font-bold`, `tracking-[-0.025em]`.
  - **Card / Subheading H3:** `1.25rem–1.5rem` (`20px–24px`), `font-semibold`.
  - **Body Copy:** Minimal `1rem` (`16px`), `leading-relaxed` (`1.65`) — dilarang memakai `12px`/`13px` untuk paragraf.
  - **Label / Metadata:** Minimal `0.8125rem` (`13px`). Tidak ada teks mikro `10px–11px` atau tumpukan *pill badge* kecil.

## 2. Sistem Animasi Hidup (On-Scroll & Interaktif)
Gunakan **`framer-motion`** (atau CSS transitions GPU-accelerated `transform` & `opacity`) dengan *easing* organik `[0.22, 1, 0.36, 1]` agar gerak terasa mahal dan tidak patah-patah.
- **On-Scroll Reveal (`whileInView`, `viewport={{ once: true, amount: 0.2 }}`):**
  - Setiap section masuk dengan kombinasi *fade-up* (`y: 28 -> 0`) dan *stagger* (`90ms` antar elemen).
- **Scroll-Linked Parallax (`useScroll` + `useTransform`):**
  - Pada aset visual Hero dan Showcase Output PNG, elemen bergerak vertikal ringan mengikuti kecepatan scroll sehingga halaman terasa punya dimensi kedalaman.
- **Hero Interactive 3D Map Frame:**
  - Peta bersih bereaksi lembut mengikuti kursor (`rotateX`/`rotateY` maks `±4deg`, `perspective(1200px)`).
  - **Aturan Bersih Peta Hero:** Tanpa tumpukan teks, tanpa *floating score chip* ramai, tanpa banyak badge. Cukup peta vektor/tile Kota Medan yang jernih dengan **3 pin 3D geometris** yang melayang halus (*gentle float*) dan **1 garis radius/fokus tipis** `#64B37C`.
- **Pipeline AI Live Animation (Section Proses AI):**
  - Animasi alur node SVG (`strokeDashoffset` berjalan) yang menghubungkan jawaban pengguna → proses filter lokasi → hitung kompetitor → 3 kandidat terbaik.
  - Indikator titik aktif (*soft breathing pulse* `#93D486`) dan perubahan status langkah yang hidup saat kartu masuk ke viewport.
- **Interactive Card Tilt & Map Sync (Workbench):**
  - Kartu kandidat 1–3 terangkat halus (`y: -4px`) saat di-hover dan langsung menggerakkan kamera peta Leaflet (`flyTo`) disertai efek *ripple ring* tipis pada pin tujuan.
- **Tactile Feedback:**
  - Semua tombol utama punya respons tekan fisik ringan (`whileTap={{ scale: 0.98 }}`).
- **Aksesibilitas:** Wajib dibungkus `<MotionConfig reducedMotion="user">` agar aman bagi pengguna yang mematikan animasi.

## 3. Arsitektur Landing Page (5 Section — Lengkap & Tidak Flat)
Setiap section memakai **ritme visual berbeda** (jangan semua berupa grid kotak putih yang sama).

1. **Section 1 — Hero Split (Asimetris):**
   - **Kiri:** Headline besar & lugas (tanpa kata klise AI), subjudul 1–2 baris (`18px`), dan 1 tombol primer **"Mulai Analisis Lokasi"** + tautan teks halus **"Lihat Cara Kerja"**.
   - **Kanan:** **Clean 3D Map Preview Kota Medan** — hanya visual peta rapi dan 3 pin 3D tanpa teks penuh atau badge bertumpuk.
2. **Section 2 — Alur Kerja (Visual Stepper + Aset Grafis):**
   - Bukan daftar teks polos. Gunakan **3 kartu visual miring/berlayer** atau *horizontal flow* dengan garis penghubung animasi (`SVG path`):
     - *Langkah 1:* Aset mini UI pilihan kategori F&B & kecamatan Medan.
     - *Langkah 2:* Aset mini radar/grid kepadatan kompetitor & kedekatan kampus/kantor.
     - *Langkah 3:* Aset mini tombol persetujuan **HITL** (Setujui / Minta Revisi).
3. **Section 3 — Bagaimana AI Memproses Jawabanmu (Visual Pipeline Interaktif):**
   - Ditempatkan **sebelum** container pertanyaan/CTA.
   - Layout 2 kolom dinamis dengan **background soft tint (`#F1F6EE`)** dan sudut membulat besar (`rounded-[28px]`) agar tidak terasa kaku.
   - Menampilkan **diagram node animasi**: Input kuesioner → *Tool Calling* (`locations`, `businesses`, `scoring_engine`) → Penalaran *trade-off* sewa vs keramaian → Output 3 titik.
   - Setiap node bisa di-hover/diklik untuk melihat 1 kalimat singkat apa yang dikerjakan agen pada tahap tersebut.
4. **Section 4 — Showcase Hasil Output (Export Gambar PNG & Modal Usaha):**
   - Menampilkan **mockup visual kartu hasil Export PNG** dengan sudut 3D sedikit miring (*angled showcase*) yang bisa langsung dibayangkan siap dibagikan ke WhatsApp.
   - Disertai poin singkat tentang isi output: peta koordinat, perbandingan skor 3 kandidat, estimasi sewa, serta opsi lanjutan rincian alokasi modal & BEP.
5. **Section 5 — Container "Siap Membantu" / Mulai Sekarang (Final CTA):**
   - **Bukan kotak datar putih dengan border tipis.** Gunakan container menonjol berwarna **`#457A4C` (Deep Forest)** dengan pola *subtle topographic contour lines* SVG (`opacity: 0.12` warna `#DCEFC4`), sudut membulat besar (`rounded-[28px]`), teks putih tajam berukuran besar, dan 1 tombol kontras tinggi (`#DCEFC4` teks `#142318`) **"Mulai Analisis Gratis — Tanpa Login"**.

## 4. App Workbench (Tetap Hidup & Tidak Kaku)
- **Layout Desktop:** Split view — panel kiri (`420px–460px`, *scrollable*) untuk Wizard Form, Agent Execution Trace, 3 Kartu Kandidat, Gerbang HITL, dan Kalkulator Modal. Area kanan *full-height sticky* untuk Peta Leaflet Kota Medan.
- **Wizard & Kartu:** Gunakan `rounded-2xl` (`16px`) dan padding lega (`p-6`), jangan menumpuk border di dalam border. Gunakan pemisah ruang kosong dan *soft surface tint* (`#F1F6EE` / `#DCEFC4`) untuk item yang sedang aktif.
- **Agent Execution Trace (`AgentTraceLog.jsx`):** Tampil seperti timeline vertikal halus dengan garis progres hijau `#64B37C` yang memanjang sesuai langkah selesai, bukan kotak log hitam yang kaku.
- **Gerbang HITL (`approvals`):** Card hangat dengan *accent bar* kiri tebal warna Amber (`#F59E0B`) saat menunggu persetujuan, berubah mulus menjadi `#457A4C` saat disetujui.

## 5. Palet Warna (Botanical Growth — Fresh & High Contrast)
- **Canvas utama:** `#F8FAF8` (Off-white netral segar)
- **Soft Section Surface:** `#F1F6EE` (Hijau sangat lembut untuk membedakan ritme antar section tanpa garis keras)
- **Surface Kartu:** `#FFFFFF`
- **Tinta utama:** `#142318` (Deep Charcoal-Green)
- **Tinta sekunder:** `#425446` (Slate-Green kontras tinggi)
- **Garis halus:** `#DCE5DC` (Dipakai hemat)

### Brand Green Scale
- **`--lokai-forest`:** `#457A4C` (Hover: `#36633C`) — Tombol primer, Container CTA akhir, pin peringkat #1, border fokus.
- **`--lokai-sage`:** `#64B37C` — Progress bar skor, garis koneksi SVG, pin #2/#3, aksen grafis.
- **`--lokai-mint`:** `#93D486` — *Pulse dot* proses AI, efek hidup pada diagram & hover.
- **`--lokai-tint`:** `#DCEFC4` — Background kartu terpilih, badge **"Disetujui"** (teks `#1F3E24`), tombol utama di atas container hijau tua.

### Semantik Terbatas
- **Menunggu HITL / Peringatan:** Teks `#92400E`, bg `#FEF3C7`, accent `#F59E0B`.
- **Error / Over-budget:** Teks `#B91C1C`, bg `#FEF2F2`.

## 6. Kedalaman & Shadow (Anti-Flat)
- **Border Radius Modern:** `24px–28px` untuk section container besar, `16px` untuk kartu utama, `10px` untuk tombol & input.
- **Layered Elevation (Bayangan Bernuansa Hijau Gelap Sangat Tipis):**
  - Kartu istirahat: `0 6px 20px -6px rgba(20, 35, 24, 0.07), 0 1px 4px rgba(20, 35, 24, 0.03)`.
  - Kartu hover / aktif: `0 18px 36px -10px rgba(20, 35, 24, 0.13), 0 4px 12px -2px rgba(20, 35, 24, 0.05)`.
  - Floating Visual / Hero 3D: `0 28px 56px -14px rgba(20, 35, 24, 0.16)`.
