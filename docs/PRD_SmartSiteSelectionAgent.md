# Product Requirements Document (PRD)
# LOKAI — Aplikasi Web Pemilihan Lokasi Usaha F&B (Medan) & Asisten Alokasi Modal Berbasis Agen AI

**Versi:** 2.0 (Updated: Tanpa Login, F&B Medan, Export Gambar, Fitur Lanjutan Alokasi Modal, Struktur Direktori)  
**Tanggal:** 19 Desember 2026  
**Target Kompetisi:** Software Development Competition — Tech League GDGoC IPB 2026/27  
**Tema:** *Agentic Era: Human-AI Collaboration in the Digital Economy*  
**Target Submission Preliminary:** 6 Januari 2027 (23.59 WIB) — *Sisa waktu: 18 hari*

---

## 1. Ringkasan Eksekutif & Positioning

**LOKAI** adalah aplikasi web berbasis **Agen AI Otonom** dengan kendali **Human-in-the-Loop (HITL)** yang membantu pelaku usaha UMKM bidang **F&B (Makanan & Minuman)** di wilayah **Kota Medan** menentukan 3 kandidat lokasi usaha paling strategis berdasarkan kebutuhan mereka, memvalidasi pilihan lokasi secara sadar, mengekspor hasil analisis menjadi gambar ke perangkat, serta (opsional) membantu menyusun alokasi belanja modal usaha.

### Nilai Utama di Sektor Ekonomi Digital
* **Masalah Nyata:** Banyak pelaku UMKM F&B pemula maupun yang ingin ekspansi di Medan mengalami kerugian modal karena memilih lokasi hanya berdasarkan intuisi (terjebak di area terlalu padat kompetitor atau sepi target pasar) serta bingung membagi modal terbatas (mis. Rp3 juta) agar cukup untuk memulai usaha.
* **Solusi:** Menggabungkan **kuesioner pemandu**, **mesin skoring lokasi deterministik**, dan **Agen AI Otonom** yang menalar *trade-off* antar titik lokasi di Medan melalui *tool calling* terstruktur, mewajibkan **validasi manusia (HITL)** sebelum hasil final dikunci & diekspor ke gambar, serta menyediakan **Asisten Perhitungan & Alokasi Modal** sebagai fitur lanjutan.

---

## 2. Kesesuaian dengan Ketentuan Kompetisi (GDGoC IPB 2026/27)

| Kriteria Wajib Lomba | Implementasi pada LOKAI |
| :--- | :--- |
| **Tanpa Login (Akses Bebas Juri & QR)** | Pengguna/juri langsung masuk ke aplikasi tanpa halaman login (`default/guest session` di backend), mematuhi syarat akses tanpa hambatan otorisasi. |
| **Beyond Text Generation** | Aplikasi web interaktif lengkap dengan peta lokasi Medan (Leaflet), kartu skor perbandingan, log aktivitas agen, ekspor gambar PNG, dan kalkulator alokasi modal. |
| **Tool Calling / Action Execution** | Agen memanggil *tool* terprogram: mengambil data kecamatan & lokasi Medan (`locations`), menghitung kompetitor (`businesses`), menjalankan skoring, mengambil `cost_templates`, serta menyusun `capital_plans`. |
| **Reasoning & Task Decomposition** | Agen memecah jawaban kuesioner pengguna menjadi subtugas: memfilter area Medan → mengecek kepadatan kompetitor F&B → mengevaluasi kedekatan kampus/sekolah/kantor → meranking 3 kandidat terbaik beserta alasan bisnisnya. |
| **Human-in-the-Loop (HITL)** | Terdapat **Gerbang Persetujuan (`approvals`)**: (1) **`rencana`** — agen menyajikan 3 rekomendasi lalu **menunggu pengguna memilih & menyetujui 1 lokasi** (atau meminta revisi dengan catatan); (2) **`finalisasi`** (pada fitur lanjutan modal) — pengguna meninjau/mengedit rincian pos belanja modal sebelum disetujui & dieksekusi. |
| **Data Sintetis / Open Data** | Seluruh data jalan, keramaian, harga sewa, bisnis kompetitor di Medan, dan template biaya menggunakan data sintetis/kurasi lokal sesuai ketentuan privasi lomba. |

---

## 3. Ruang Lingkup Produk: MVP Utama vs Fitur Lanjutan

### A. MVP Utama (Alur Inti Pemilihan Lokasi)
1. **Akses Langsung Tanpa Login:** Masuk ke halaman utama langsung mulai analisis (backend otomatis mengaitkan ke *default user/guest session*).
2. **Pertanyaan Pemandu (Guided Input):** Pengguna menjawab pertanyaan terstruktur:
   * Jenis usaha F&B (`categories`, mis. Kopi Kekinian, Ayam Geprek, Martabak, Minuman Boba).
   * Kecamatan target di Medan (`districts`, mis. Medan Baru, Medan Johor, Medan Selayang, Medan Kota, Medan Timur).
   * Preferensi target pasar (dekat kampus / sekolah / perkantoran) & estimasi kemampuan sewa per bulan.
3. **Proses Agen AI Otonom & Activity Log:**
   * Agen bekerja di *backend* memanggil *tools* secara berurutan dan mencatat setiap langkah ke `agent_steps`.
   * Antarmuka menampilkan **Agent Execution Trace** secara jelas agar pengguna dan juri melihat proses *reasoning* dan *tool calling* yang terjadi.
4. **Tampilan 3 Rekomendasi Lokasi di Peta:**
   * Peta interaktif Kota Medan menampilkan pin 3 lokasi terbaik.
   * Kartu perbandingan peringkat 1–3 berisi `skor_total`, `rincian_skor` (keramaian, akses target pasar, tingkat persaingan, kesesuaian sewa), estimasi biaya sewa, dan `alasan` dari agen.
5. **HITL Checkpoint (`approvals` — Gerbang `rencana`):**
   * Agen menahan finalisasi dan meminta pengguna **memilih 1 lokasi terbaik** (`dipilih = true`) lalu klik **"Setujui Lokasi Terpilih"**, atau klik **"Minta Agen Cari Ulang"** dengan `catatan_revisi` (mis. *"Cari yang dekat kampus dan sewa lebih murah"*).
6. **Export Hasil Menjadi Gambar (PNG):**
   * Setelah lokasi disetujui, pengguna dapat menekan **"Export Gambar (PNG)"** untuk mengunduh kartu ringkasan rekomendasi lokasi (peta/koordinat, skor, alasan, estimasi sewa) langsung ke perangkat pengguna.

### B. Fitur Lanjutan (Opsional di Bawah Hasil Rekomendasi)
Di bawah hasil rekomendasi yang sudah disetujui, tersedia tombol: **"Mau dibantu perhitungan modal bisnis?"**
1. **Pertanyaan Lanjutan Modal:**
   * Pengguna memasukkan modal yang dimiliki (mis. **Rp3.000.000**), rencana harga jual per porsi, dan estimasi porsi terjual per hari.
2. **Agen Alokasi Modal (`capital_plans` & `cost_items`):**
   * Agen memanggil *tool* `get_cost_templates(category_id)` dan mengecek biaya sewa lokasi terpilih.
   * Agen menjabarkan **pos-pos belanja awal & bulanan** agar **pas dengan modal yang dimiliki pengguna** (mis. jika modal Rp3 juta dan sewa ruko Rp2 juta/bulan, agen memberi peringatan realistis dan menyarankan alokasi untuk konsep *booth/gerobak/pre-order* atau menyesuaikan porsi bahan baku awal).
3. **HITL Penyesuaian & Export:**
   * Pengguna dapat meninjau, mengedit nominal tiap `cost_items`, menyetujui rencana modal, melihat proyeksi **Laba/Bulan & BEP**, lalu ikut mengekspor ringkasan modal tersebut ke perangkat.

### C. Di Luar Ruang Lingkup MVP (Out-of-Scope)
* Fitur Register/Login manual (diganti *guest/default user* otomatis).
* Integrasi Google Trends API (tidak stabil dan tidak akurat per kecamatan).
* Pembayaran/booking tempat sewa secara langsung ke pemilik properti.

---

## 4. Gambaran Lengkap ERD, Relasi & Spesifikasi Database

Skema database mengacu pada [ERD_SiteSelectionAgent.png](file:///home/zeshan/Documents/ipb/ERD_SiteSelectionAgent.png) dan [ERD_SiteSelectionAgent.drawio](file:///home/zeshan/Documents/ipb/ERD_SiteSelectionAgent.drawio) yang telah disesuaikan dengan alur MVP terbaru menjadi **12 tabel** dalam **3 kelompok fungsional** (Data Master, Data Pengguna & Analisis, serta Jejak Agen & Human-in-the-Loop).

### A. Diagram Relasi Entitas (ERD — Disesuaikan untuk MVP)

```mermaid
erDiagram
    categories ||--o{ cost_templates : "memiliki template biaya"
    categories ||--o{ businesses : "kategori bisnis"
    categories ||--o{ analyses : "kategori yang dicari"
    districts ||--o{ locations : "memiliki titik lokasi"
    districts ||--o{ analyses : "kecamatan target"
    locations ||--o{ businesses : "lokasi kompetitor"
    locations ||--o{ candidates : "menjadi kandidat"
    users ||--o{ analyses : "membuat analisis"
    analyses ||--o{ candidates : "menghasilkan 3 kandidat"
    analyses ||--o{ agent_steps : "mencatat langkah agen"
    analyses ||--o{ approvals : "memiliki gerbang HITL"
    candidates ||--o| capital_plans : "opsional rencana modal"
    capital_plans ||--o{ cost_items : "rincian pos belanja"

    categories {
        int id PK
        varchar nama UK
        varchar kelompok "makanan / minuman"
    }
    cost_templates {
        int id PK
        int category_id FK
        varchar nama_pos
        varchar tipe "awal / bulanan"
        bigint jumlah
    }
    districts {
        int id PK
        varchar nama_kecamatan UK
    }
    locations {
        int id PK
        int district_id FK
        varchar nama_jalan
        decimal latitude
        decimal longitude
        smallint tingkat_keramaian "1-5"
        boolean dekat_kampus
        boolean dekat_sekolah
        boolean dekat_kantor
        bigint sewa_per_bulan
        smallint min_sewa_bulan
    }
    businesses {
        int id PK
        int location_id FK
        int category_id FK
        varchar nama
    }
    users {
        int id PK
        varchar nama
        timestamp created_at
    }
    analyses {
        int id PK
        int user_id FK
        int category_id FK
        int district_id FK
        jsonb preferensi "jawaban kuesioner"
        varchar status
        timestamp created_at
    }
    candidates {
        int id PK
        int analysis_id FK
        int location_id FK
        smallint peringkat "1-3"
        decimal skor_total
        jsonb rincian_skor
        text alasan
        boolean dipilih
    }
    capital_plans {
        int id PK
        int candidate_id FK "UK"
        text deskripsi_usaha
        bigint modal_user
        bigint harga_jual
        bigint biaya_per_porsi
        int porsi_per_hari
        smallint hari_jual_per_bulan
        bigint modal_awal
        bigint laba_per_bulan
        int bep_porsi_per_bulan
        decimal balik_modal_bulan "nullable"
    }
    cost_items {
        int id PK
        int capital_plan_id FK
        varchar nama_pos
        varchar tipe "awal / bulanan"
        bigint jumlah
        varchar sumber "template / lokasi / user"
    }
    agent_steps {
        int id PK
        int analysis_id FK
        int urutan
        varchar nama_tool
        jsonb input
        jsonb output
        varchar status
        timestamp created_at
    }
    approvals {
        int id PK
        int analysis_id FK
        varchar gerbang "rencana / finalisasi"
        jsonb isi "snapshot"
        varchar status
        text catatan_revisi
        timestamp decided_at
    }
```

### B. Rincian 12 Tabel & Penyesuaian dari ERD Awal

#### 1. Kelompok Data Master / Dummy (Wilayah Medan)
* **`categories`**: Master jenis usaha F&B (`id`, `nama` [UQ], `kelompok`: `makanan` / `minuman`).
* **`cost_templates`**: Template pos biaya standar per kategori (`id`, `category_id`, `nama_pos`, `tipe`: `awal`/`bulanan`, `jumlah`). Digunakan pada fitur lanjutan alokasi modal.
* **`districts`**: Daftar kecamatan target di Kota Medan (`id`, `nama_kecamatan` [UQ]).
* **`locations`**: Titik lokasi potensial di tiap kecamatan (`id`, `district_id`, `nama_jalan`, `latitude` [`DECIMAL(9,6)`], `longitude` [`DECIMAL(9,6)`], `tingkat_keramaian` [1–5], `dekat_kampus`, `dekat_sekolah`, `dekat_kantor`, `sewa_per_bulan`, `min_sewa_bulan`).
* **`businesses`**: Daftar bisnis F&B eksisting di sekitar titik lokasi (`id`, `location_id`, `category_id`, `nama`) untuk menghitung kepadatan kompetitor.

#### 2. Kelompok Data Pengguna, Analisis & Finansial
* **`users`** *(Disederhanakan dari ERD awal)*: `id`, `nama`, `created_at`. Kolom `email` dan `password_hash` dihapus karena aplikasi beroperasi **tanpa login** (menggunakan 1 profil *guest/default* otomatis di backend).
* **`analyses`** *(Ditambah kolom `preferensi`)*: `id`, `user_id`, `category_id`, `district_id`, `preferensi` [`jsonb`], `status`, `created_at`. Menyimpan jawaban lengkap kuesioner awal pengguna (*budget sewa maksimal*, preferensi dekat kampus/kantor, konsep tempat) agar langsung terbaca oleh *tools* Agen AI.
* **`candidates`**: Menyimpan 3 lokasi rekomendasi terbaik hasil skoring (`id`, `analysis_id`, `location_id`, `peringkat` [1–3], `skor_total`, `rincian_skor` [`jsonb`], `alasan` [`text`], `dipilih` [`boolean`]). Backend wajib memastikan maksimal 1 kandidat bernilai `dipilih = true` per `analysis_id`.
* **`capital_plans`** *(Fitur Lanjutan)*: Dibuat **1-to-1** untuk `candidate_id` jika pengguna memilih bantuan perhitungan modal (`id`, `candidate_id` [FK, UQ], `deskripsi_usaha`, `modal_user`, `harga_jual`, `biaya_per_porsi`, `porsi_per_hari`, `hari_jual_per_bulan`, `modal_awal`, `laba_per_bulan`, `bep_porsi_per_bulan`, `balik_modal_bulan` [nullable]).
* **`cost_items`** *(Fitur Lanjutan)*: Rincian pos belanja agar pas dengan modal pengguna (`id`, `capital_plan_id`, `nama_pos`, `tipe`: `awal`/`bulanan`, `jumlah`, `sumber`: `template`/`lokasi`/`user`).

#### 3. Kelompok Jejak Agen AI & Human-in-the-Loop
* **`agent_steps`**: Mencatat setiap langkah eksekusi *tool calling* agen (`id`, `analysis_id`, `urutan`, `nama_tool`, `input` [`jsonb`], `output` [`jsonb`], `status`, `created_at`) untuk ditampilkan pada panel *Agent Execution Trace*.
* **`approvals`**: Mencatat keputusan manusia pada gerbang HITL (`id`, `analysis_id`, `gerbang`: `rencana`/`finalisasi`, `isi` [`jsonb` snapshot], `status`, `catatan_revisi`, `decided_at`).
* *Catatan Penghapusan Tabel `reports`:* Tabel `reports` (`file_url`, `email_tujuan`, `status_kirim`, `sent_at`) dihapus dari skema MVP karena alur ekspor hasil akhir langsung dilakukan menjadi **gambar PNG ke perangkat pengguna** melalui browser, bukan mengirim file PDF ke email.

---

## 5. Tech Stack & Struktur Direktori Proyek

Karena seluruh pengembangan aplikasi web (fullstack) menggunakan **JavaScript** dengan **React JS** di sisi UI dan sisa waktu tinggal **18 hari**, proyek **tidak perlu dipecah menjadi 3 server terpisah** (`frontend`, `backend`, `ai-service`).

Memisahkan `ai-service` sebagai server ke-3 hanya akan menambah kerumitan *deployment*, CORS, dan latensi saat *live demo*. Cukup gunakan **2 folder utama dalam 1 repository (Monorepo)**: `frontend/` dan `backend/`, di mana modul **AI Agent** berada rapi di dalam `backend/src/agent/`.

### Tech Stack
* **Frontend (`frontend/`):** React JS (Vite) + Tailwind CSS + `react-leaflet` (Peta Medan) + `html-to-image` / `html2canvas` (Export Gambar PNG).
* **Backend & AI Agent (`backend/`):** Node.js + Express.js + PostgreSQL (`pg` atau Prisma ORM) + Gemini API (`@google/genai` dengan Function Calling).
* **Deployment:** Frontend di **Vercel**, Backend + PostgreSQL di **Railway / Render / Supabase**.

### Rekomendasi Struktur Direktori

```text
lokai-apps/
├── README.md                      # Wajib 9 bagian sesuai ketentuan guidebook
├── .gitignore
├── docs/                          # File ERD (.drawio, .png) & aset dokumentasi
├── frontend/                      # Aplikasi React JS (Vite)
│   ├── package.json
│   ├── index.html
│   └── src/
│       ├── components/
│       │   ├── WizardForm.jsx     # Pertanyaan pemandu (F&B, Kecamatan Medan, Preferensi)
│       │   ├── AgentTraceLog.jsx  # Tampilan proses reasoning & tool calling agen
│       │   ├── MedanMap.jsx       # Peta interaktif Leaflet + 3 pin kandidat
│       │   ├── CandidateCards.jsx # Kartu 3 rekomendasi + tombol HITL (Pilih/Revisi)
│       │   ├── ExportCard.jsx     # Komponen visual ringkasan untuk export gambar PNG
│       │   └── CapitalModalBox.jsx# Fitur lanjutan: pertanyaan & alokasi modal usaha
│       ├── pages/
│       │   └── HomePage.jsx
│       ├── services/
│       │   └── api.js             # Koneksi REST API ke backend
│       └── App.jsx
└── backend/                       # Server Node.js (Express) + AI Agent + DB
    ├── package.json
    ├── .env.example               # Template ENV (DATABASE_URL, GEMINI_API_KEY)
    └── src/
        ├── config/
        │   └── db.js              # Koneksi PostgreSQL / Prisma Client
        ├── db/
        │   ├── schema.sql         # Skema 13 tabel sesuai ERD
        │   └── seed_medan.js      # Data dummy kurasi kecamatan & lokasi F&B Medan
        ├── agent/                 # Modul AI Agent (tidak perlu server terpisah)
        │   ├── orchestrator.js    # Siklus otonom Gemini Function Calling + logging agent_steps
        │   └── tools.js           # Implementasi tool (get_locations, count_competitors, dll.)
        ├── services/
        │   ├── scoringService.js  # Mesin perhitungan skor lokasi deterministik
        │   └── capitalService.js  # Kalkulator alokasi pos belanja modal & BEP
        ├── routes/
        │   └── analysisRoutes.js  # Endpoint POST /analyses, /approve, /revise, /capital-plan
        └── server.js              # Entry point Express
```

---

## 6. Target Pengerjaan 18 Hari (19 Des 2026 – 6 Jan 2027)

* **Hari 1–3 (19–21 Des):** Setup repo GitHub, migrasi PostgreSQL, dan *seeding* data kurasi **5–6 kecamatan di Medan** (`locations`, `businesses`, `categories`, `cost_templates`).
* **Hari 4–9 (22–27 Des):** Bangun *Scoring Engine*, *Agent Orchestrator* (Gemini Function Calling + `agent_steps`), endpoint HITL (`approve`/`revise`), serta UI React (Wizard Pertanyaan, Peta Leaflet Medan, Log Agen, 3 Kartu Rekomendasi).
* **Hari 10–13 (28–31 Des):** Implementasi **Export Gambar PNG**, **Fitur Lanjutan Alokasi Modal Usaha**, dan integrasi penuh *end-to-end*.
* **Hari 14–16 (1–3 Jan):** Deployment (Vercel + Railway/Supabase), uji *smoke test* akses tanpa login, dan perapian UI.
* **Hari 17–18 (4–6 Jan):** Pembuatan Proposal Teknis, Video Demo (*one-take* 90 dtk–3 mnt), Poster 4:5 + QR Code, Surat Orisinalitas, dan unggah ke `league.gdgocipb.com` sebelum **6 Jan 2027 pukul 23.59 WIB**.
