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
1. **Halaman Pengenalan (Landing Page) & Akses Tanpa Login:**
   * Pengguna/juri disambut halaman pengenalan singkat tanpa login sebelum masuk ke form analisis melalui 1 tombol utama (**"Mulai Analisis Lokasi"**).
   * Terdiri dari 5 bagian: *Hero Split* (ringkasan nilai produk + pratinjau peta Medan), *Alur Kerja 3 Langkah*, *Visual Pipeline Proses AI*, *Showcase Output PNG*, dan *Ajakan Mulai Analisis (Final CTA)*.
   * Backend otomatis mengaitkan sesi analisis ke *default user/guest session*.
2. **Mode Workbench (Map-First Split View):**
   * **Desktop:** Panel kiri (*scrollable*) menampilkan Wizard Preferensi, Jejak Eksekusi Agen, 3 Kartu Kandidat, Gerbang HITL, Export PNG, dan Kalkulator Modal; area kanan (*full-height sticky*) menampilkan Peta interaktif Kota Medan.
   * **Mobile:** Tata letak bertumpuk dengan tab cepat antara **"Daftar & Form"** dan **"Peta Medan"**.
3. **Pertanyaan Pemandu (Guided Input):** Pengguna menjawab pertanyaan terstruktur:
   * Jenis usaha F&B (`categories`, mis. Kopi Kekinian, Ayam Geprek, Martabak, Minuman Boba).
   * Kecamatan target di Medan (`districts`, mis. Medan Baru, Medan Johor, Medan Selayang, Medan Kota, Medan Timur).
   * Preferensi target pasar (dekat kampus / sekolah / perkantoran) & estimasi kemampuan sewa per bulan.
4. **Proses Agen AI Otonom & Activity Log:**
   * Agen bekerja di *backend* memanggil *tools* secara berurutan dan mencatat setiap langkah ke `agent_steps`.
   * Antarmuka menampilkan **Agent Execution Trace** secara jelas agar pengguna dan juri melihat proses *reasoning* dan *tool calling* yang terjadi.
5. **Tampilan 3 Rekomendasi Lokasi di Peta:**
   * Peta interaktif Kota Medan menampilkan pin 3 lokasi terbaik.
   * Kartu perbandingan peringkat 1–3 berisi `skor_total`, `rincian_skor` (keramaian, akses target pasar, tingkat persaingan, kesesuaian sewa), estimasi biaya sewa, dan `alasan` dari agen.
6. **HITL Checkpoint (`approvals` — Gerbang `rencana`):**
   * Agen menahan finalisasi dan meminta pengguna **memilih 1 lokasi terbaik** (`dipilih = true`) lalu klik **"Setujui Lokasi Terpilih"**, atau klik **"Minta Agen Cari Ulang"** dengan `catatan_revisi` (mis. *"Cari yang dekat kampus dan sewa lebih murah"*).
7. **Export Hasil Menjadi Gambar (PNG):**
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

## 5. Tech Stack, Alur Keterkaitan & Struktur Direktori Proyek

Karena tim AI mengembangkan manajemen agen menggunakan **Python**, proyek menggunakan arsitektur **3 layanan dalam 1 repository (Monorepo)**: `frontend/` (React JS), `backend/` (Node.js/Express), dan `ai-service/` (Python FastAPI).

> **Prinsip Batas Tanggung Jawab (Clean Boundary):**
> * **`frontend/`** hanya berkomunikasi ke **`backend/`** (tidak pernah memanggil `ai-service/` langsung) agar CORS, keamanan API key, dan konsistensi database tetap terpusat di 1 pintu.
> * **`backend/`** adalah satu-satunya pemilik koneksi **PostgreSQL** (`analyses`, `candidates`, `agent_steps`, `approvals`, `capital_plans`, `cost_items`).
> * **`ai-service/`** fokus pada *reasoning*, *task decomposition*, *tool calling* AI (Python), dan penyusunan alasan bisnis / rekomendasi alokasi modal, lalu mengembalikan JSON terstruktur + jejak langkah (`agent_steps`) ke `backend/`.

### Tech Stack
* **Frontend (`frontend/`):** React JS (Vite) + Tailwind CSS + `react-leaflet` (Peta Medan) + `html-to-image` (Export Gambar PNG).
* **Backend (`backend/`):** Node.js + Express.js + PostgreSQL (`pg` atau Prisma ORM) + HTTP Client (`fetch` / `axios`) ke `ai-service`.
* **AI Service (`ai-service/`):** Python 3.11+ + **FastAPI** + Pydantic + **Google GenAI SDK (`google-genai`)** / framework orkestrasi pilihan tim AI.
* **Deployment:** Frontend di **Vercel**, Backend + PostgreSQL + AI Service (Python) di **Railway / Render / Supabase**.

### Alur Keterkaitan Antar Layanan

```mermaid
flowchart LR
    U["Pengguna / Juri\n(Browser)"] --> FE["frontend/\nReact + Vite + Leaflet"]
    FE -- "REST API\n/api/analyses, /approve,\n/revise, /capital-plan" --> BE["backend/\nNode.js + Express"]
    BE -- "SQL Query /\nSimpan State & HITL" --> DB[("PostgreSQL\n12 Tabel")]
    BE -- "Internal HTTP (JSON)\n/agent/analyze\n/agent/capital-plan" --> AI["ai-service/\nPython + FastAPI"]
    AI -- "Function Calling /\nReasoning" --> LLM["Gemini API"]
```

### Urutan Alur Eksekusi (Sequence)
1. **Analisis Lokasi (Gerbang HITL `rencana`):**
   * `frontend/` mengirim jawaban wizard ke `POST /api/analyses` di `backend/`.
   * `backend/` membuat record `analyses`, mengambil data kandidat lokasi & kompetitor wilayah Medan dari PostgreSQL (`districts`, `locations`, `businesses`), lalu mengirimnya bersama preferensi pengguna ke `POST /agent/analyze` di `ai-service/`.
   * `ai-service/` menjalankan siklus agen (memecah preferensi → memanggil *tools* → menyusun skor & alasan bisnis) dan mengembalikan `candidates` (Top 3) + daftar `agent_steps`.
   * `backend/` menyimpan `candidates`, `agent_steps`, dan membuat `approvals` (`gerbang = 'rencana'`, `status = 'pending'`), lalu mengirim hasilnya ke `frontend/`.
   * Jika pengguna memilih **Minta Revisi**, `frontend/` mengirim `catatan_revisi` ke `POST /api/analyses/:id/revise` dan `backend/` memanggil ulang `ai-service/`.
2. **Alokasi Modal (Opsional — Gerbang HITL `finalisasi`):**
   * Setelah lokasi disetujui, pengguna mengisi modal & target porsi → `POST /api/capital-plan`.
   * `backend/` mengambil `cost_templates` + `sewa_per_bulan` lokasi terpilih, memanggil `POST /agent/capital-plan` di `ai-service/`, menyimpan `capital_plans` & `cost_items`, lalu menampilkannya untuk ditinjau/diedit pengguna.

### Kontrak Endpoint Internal (`backend/` → `ai-service/`)
* `GET /health` — Mengecek kesiapan server Python AI.
* `POST /agent/analyze` — Menerima `{ category, district, preferensi, catatan_revisi, locations }` dan mengembalikan `{ candidates, agent_steps }`.
* `POST /agent/capital-plan` — Menerima `{ category, location, modal_user, harga_jual, porsi_per_hari, cost_templates }` dan mengembalikan `{ items, warning, biaya_per_porsi, hari_jual_per_bulan, catatan_agen }`.

### Rekomendasi Struktur Direktori

```text
lokai-apps/
├── README.md                      # Wajib 9 bagian sesuai ketentuan guidebook
├── .gitignore                     # Abaikan node_modules, dist, .venv, __pycache__, .env
├── docs/                          # PRD, ERD (.drawio, .png) & aset dokumentasi
├── frontend/                      # Aplikasi React JS (Vite)
│   ├── package.json
│   ├── index.html
│   └── src/
│       ├── assets/
│       │   └── logo-lokai.png    # Logo LOKAI transparan (PNG)
│       ├── components/
│       │   ├── LandingPage.jsx    # Halaman pengenalan 5 bagian (Hero, Alur, Pipeline AI, Showcase PNG, CTA)
│       │   ├── WizardForm.jsx     # Step-by-step choice cards (F&B, Kecamatan Medan, Preferensi)
│       │   ├── AgentTraceLog.jsx  # Tampilan proses reasoning & tool calling agen
│       │   ├── MedanMap.jsx       # Peta interaktif Leaflet + 3 pin kandidat
│       │   ├── CandidateCards.jsx # Kartu 3 rekomendasi + tombol HITL (Pilih/Revisi)
│       │   ├── ExportCard.jsx     # Komponen visual ringkasan untuk export gambar PNG
│       │   └── CapitalModalBox.jsx# Fitur lanjutan: pertanyaan & alokasi modal usaha
│       ├── pages/
│       │   └── HomePage.jsx
│       ├── services/
│       │   └── api.js             # Koneksi REST API ke backend (dengan mode mock sementara)
│       └── App.jsx
├── backend/                       # Server Node.js (Express) — API Gateway & DB
│   ├── package.json
│   ├── .env.example               # Template ENV (PORT, DATABASE_URL, AI_SERVICE_URL)
│   └── src/
│       ├── config/
│       │   └── db.js              # Koneksi PostgreSQL / Prisma Client
│       ├── db/
│       │   ├── schema.sql         # Skema 12 tabel sesuai ERD
│       │   └── seed_medan.js      # Data dummy kurasi kecamatan & lokasi F&B Medan
│       ├── services/
│       │   ├── aiClient.js        # HTTP client pemanggil endpoint Python ai-service/
│       │   ├── scoringService.js  # Mesin perhitungan skor lokasi deterministik
│       │   └── capitalService.js  # Kalkulator alokasi pos belanja modal & BEP
│       ├── routes/
│       │   └── analysisRoutes.js  # Endpoint POST /analyses, /approve, /revise, /capital-plan
│       └── server.js              # Entry point Express
└── ai-service/                    # Layanan AI Agent (Python + FastAPI)
    ├── requirements.txt           # fastapi, uvicorn, pydantic, google-genai, python-dotenv
    ├── .env.example               # Template ENV (GEMINI_API_KEY, AI_SERVICE_PORT)
    └── app/
        ├── __init__.py
        ├── main.py                # Entry point FastAPI (/health, /agent/analyze, /agent/capital-plan)
        ├── agent/
        │   ├── __init__.py
        │   ├── orchestrator.py    # Siklus otonom agen, reasoning & pencatatan agent_steps
        │   ├── tools.py           # Implementasi tool calling agen (scoring, filter, alokasi)
        │   └── prompts.py         # System prompt & instruksi persona agen LOKAI
        └── schemas/
            ├── __init__.py
            └── models.py          # Model Pydantic request & response
```

---

## 6. Target Pengerjaan 18 Hari (19 Des 2026 – 6 Jan 2027)

* **Hari 1–3 (19–21 Des):** Setup repo GitHub, migrasi PostgreSQL, dan *seeding* data kurasi **5–6 kecamatan di Medan** (`locations`, `businesses`, `categories`, `cost_templates`).
* **Hari 4–9 (22–27 Des):** Bangun *Scoring Engine*, *Agent Orchestrator* (Gemini Function Calling + `agent_steps`), endpoint HITL (`approve`/`revise`), serta UI React (Wizard Pertanyaan, Peta Leaflet Medan, Log Agen, 3 Kartu Rekomendasi).
* **Hari 10–13 (28–31 Des):** Implementasi **Export Gambar PNG**, **Fitur Lanjutan Alokasi Modal Usaha**, dan integrasi penuh *end-to-end*.
* **Hari 14–16 (1–3 Jan):** Deployment (Vercel + Railway/Supabase), uji *smoke test* akses tanpa login, dan perapian UI.
* **Hari 17–18 (4–6 Jan):** Pembuatan Proposal Teknis, Video Demo (*one-take* 90 dtk–3 mnt), Poster 4:5 + QR Code, Surat Orisinalitas, dan unggah ke `league.gdgocipb.com` sebelum **6 Jan 2027 pukul 23.59 WIB**.
