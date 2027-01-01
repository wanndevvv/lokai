# LOKAI — Pemilihan Lokasi Usaha F&B Berbasis Agen AI

LOKAI adalah aplikasi web yang membantu pelaku UMKM F&B di **Kota Medan** menemukan 3 kandidat lokasi usaha paling strategis. Proses analisis dijalankan dengan arsitektur **Hybrid Agentic AI** — **Gemini** melakukan *native function calling* untuk memanggil *tools* analitik deterministik (filter area, matriks kompetitor, pembobotan **AHP**, dan perankingan **TOPSIS**), disertai **Human-in-the-Loop (HITL)** agar pengguna tetap memegang kendali atas keputusan akhir. Hasil analisis dapat diekspor langsung sebagai gambar PNG ke perangkat pengguna.

---

## Daftar Isi

1. [Latar Belakang](#1-latar-belakang)
2. [Fitur Utama](#2-fitur-utama)
3. [Arsitektur & Tech Stack](#3-arsitektur--tech-stack)
4. [Struktur Direktori](#4-struktur-direktori)
5. [Prasyarat Sistem](#5-prasyarat-sistem)
6. [Variabel Lingkungan (Environment Variables)](#6-variabel-lingkungan-environment-variables)
7. [Cara Menjalankan Proyek (Getting Started)](#7-cara-menjalankan-proyek-getting-started)
8. [Contoh Penggunaan (Usage Example)](#8-contoh-penggunaan-usage-example)
9. [Akun Demo (Demo Credentials)](#9-akun-demo-demo-credentials)
10. [Skema Database](#10-skema-database)
11. [Alur Kerja Agen AI](#11-alur-kerja-agen-ai)
12. [Kesesuaian Kriteria Lomba](#12-kesesuaian-kriteria-lomba)
13. [Lisensi & Ucapan Terima Kasih](#13-lisensi--ucapan-terima-kasih)
14. [Tim](#14-tim)

---

## 1. Latar Belakang

Banyak pelaku UMKM F&B pemula di Kota Medan memilih lokasi usaha hanya berdasarkan intuisi — tanpa mempertimbangkan kepadatan kompetitor, kedekatan target pasar (kampus, sekolah, perkantoran), atau kapasitas sewa yang realistis dengan modal yang dimiliki. Akibatnya, modal awal habis di lokasi yang salah sebelum usaha sempat berjalan.

LOKAI menyelesaikan dua masalah sekaligus:

- **Pemilihan lokasi:** Agen AI menganalisis data lokasi dan bisnis eksisting di 21 kecamatan Kota Medan, menghitung skor tiap titik dengan metode AHP–TOPSIS, lalu menghadirkan 3 rekomendasi terbaik beserta alasan bisnis yang berbasis data.
- **Alokasi modal (opsional):** Setelah lokasi disetujui, sistem membantu menyusun rencana pos belanja awal dan bulanan agar pas dengan modal yang dimiliki pengguna, lengkap dengan proyeksi laba, BEP, dan estimasi balik modal.

---

## 2. Fitur Utama

### MVP Utama — Pemilihan Lokasi
| Fitur | Keterangan |
| :--- | :--- |
| **Akses Tanpa Login** | Juri dan pengguna langsung masuk tanpa hambatan otorisasi (*guest session* otomatis). |
| **Wizard Preferensi** | Form langkah demi langkah: pilih jenis usaha F&B, kecamatan di Medan, target pasar, dan batas sewa. |
| **Hybrid AI Agent (*Native Tool Calling*)** | Gemini memanggil *tools* Python deterministik (`filter_candidates`, `build_decision_matrix`, `ahp_weighting`, `topsis_ranking`) secara terstruktur dan menerjemahkan catatan revisi bahasa natural. |
| **Fallback Deterministik** | Jika `GEMINI_API_KEY` belum disetel, kuota habis, atau API timeout, sistem otomatis beralih ke pipeline deterministik sehingga aplikasi tetap stabil. |
| **Agent Execution Trace** | Panel log transparan yang menampilkan setiap langkah *tool calling* beserta input/output JSON dan mode eksekusi (`gemini_tool_calling` / `gemini_reasoning` / `template_deterministik`). |
| **Peta Interaktif Medan** | Tiga pin kandidat ditampilkan di peta Leaflet Kota Medan secara interaktif. |
| **Kartu Perbandingan** | Kartu peringkat 1–3 berisi skor total, rincian skor (keramaian, persaingan, akses pasar, sewa), dan alasan bisnis. |
| **HITL — Gerbang Rencana** | Sistem berhenti dan menunggu pengguna: pilih 1 lokasi lalu setujui, atau minta pencarian ulang dengan catatan revisi. |
| **Export PNG** | Ringkasan rekomendasi lokasi (data lokasi, skor, alasan, estimasi sewa) diunduh sebagai gambar langsung ke perangkat. |

### Fitur Lanjutan — Alokasi Modal (Opsional)
| Fitur | Keterangan |
| :--- | :--- |
| **Perhitungan Modal** | Pengguna memasukkan modal, harga jual, dan estimasi porsi; sistem menyusun pos belanja dari template & biaya sewa lokasi terpilih. |
| **HITL — Gerbang Finalisasi** | Pengguna meninjau dan mengedit tiap pos belanja (otomatis kembali ke `draft` setiap kali diedit) sebelum rencana disetujui final. |
| **Proyeksi Keuangan** | Laba per bulan, BEP (porsi/bulan), dan estimasi bulan balik modal ditampilkan secara jelas. |

---

## 3. Arsitektur & Tech Stack

LOKAI menggunakan arsitektur **monorepo 3 layanan** dengan batas tanggung jawab yang tegas:

```text
Browser → frontend/ (React) → backend/ (Express + Prisma) → Neon PostgreSQL
                                      ↕ internal HTTP
                               ai-service/ (FastAPI + Gemini)
```

- `frontend/` hanya berkomunikasi ke `backend/` (tidak pernah langsung ke `ai-service/`).
- `backend/` adalah satu-satunya pemilik koneksi database PostgreSQL melalui Prisma ORM.
- `ai-service/` fokus pada orkestrasi agen Gemini (*native function calling* + penyusunan alasan) di atas *tools* analitik deterministik AHP–TOPSIS.

### Stack per Layanan

| Layanan | Teknologi |
| :--- | :--- |
| **Frontend** | React 19 (Vite 6) · Tailwind CSS v4 · React-Leaflet 5 · Leaflet 1.9 · Framer Motion · Lucide React · `html-to-image` |
| **Backend** | Node.js · Express.js 4 · Prisma ORM 6 · Neon PostgreSQL · Zod 3 · Swagger UI Express |
| **AI Service** | Python 3.11+ · FastAPI · Pydantic 2 · Google GenAI SDK (`google-genai`) · `python-dotenv` |
| **Deployment** | Konfigurasi `vercel.json` tersedia di ketiga layanan (`frontend/`, `backend/`, `ai-service/`) |

### Diagram Alur Layanan

```mermaid
flowchart LR
    U["Pengguna / Juri\n(Browser)"] --> FE["frontend/\nReact + Vite + Leaflet"]
    FE -- "REST API\n/api/analyses\n/approve · /revise\n/capital-plan" --> BE["backend/\nNode.js + Express + Prisma"]
    BE -- "SQL Query\nSimpan State & HITL" --> DB[("PostgreSQL\n12 Tabel")]
    BE -- "Internal HTTP\n/agent/analyze\n/agent/capital-plan" --> AI["ai-service/\nPython + FastAPI"]
    AI -- "Native Function Calling\n& Reasoning" --> LLM["Gemini API"]
    AI -. "Deterministic Tools\nAHP · TOPSIS · Fallback" .-> AI
```

---

## 4. Struktur Direktori

```text
lokai-apps/
├── README.md
├── package.json                       # Root monorepo (concurrently)
├── .gitignore
├── scripts/
│   └── dev-ai.mjs                     # Launcher Python AI Service lintas OS
├── docs/
│   └── PRD_SmartSiteSelectionAgent.md
├── frontend/                          # Aplikasi React JS (Vite)
│   ├── package.json
│   ├── .env.example
│   ├── vercel.json
│   ├── public/
│   │   └── logo-lokai.png             # Favicon tab browser
│   └── src/
│       ├── assets/
│       │   └── logo-lokai.png
│       ├── components/
│       │   ├── LandingPage.jsx
│       │   ├── WizardForm.jsx
│       │   ├── AgentTraceLog.jsx
│       │   ├── MedanMap.jsx
│       │   ├── CandidateCards.jsx
│       │   ├── ExportCard.jsx
│       │   ├── CapitalModalBox.jsx
│       │   └── ErrorBoundary.jsx
│       ├── pages/
│       │   └── HomePage.jsx
│       ├── services/
│       │   └── api.js
│       └── App.jsx
├── backend/                           # API Gateway + Database (Express + Prisma)
│   ├── package.json
│   ├── .env.example
│   ├── vercel.json
│   ├── prisma/
│   │   ├── schema.prisma              # Skema 12 tabel PostgreSQL
│   │   ├── seed.js                    # Seeder master data Kota Medan
│   │   └── data/medan_master.json     # Data sintetis/kurasi 21 kecamatan
│   ├── tests/
│   │   └── core.test.js               # Unit test adapter & kalkulasi modal
│   └── src/
│       ├── config/
│       │   ├── db.js
│       │   └── env.js
│       ├── services/
│       │   ├── aiAdapter.js
│       │   ├── aiClient.js
│       │   ├── scoringService.js
│       │   └── capitalService.js
│       ├── routes/
│       │   ├── masterRoutes.js
│       │   ├── analysisRoutes.js
│       │   └── capitalRoutes.js
│       ├── docs/
│       │   └── openapi.js
│       └── server.js
└── ai-service/                        # Layanan AI Agent (Python + FastAPI)
    ├── requirements.txt
    ├── .env.example
    ├── vercel.json
    └── app/
        ├── main.py
        ├── agent/
        │   ├── gemini.py              # Native function calling & compose alasan
        │   ├── orchestrator.py        # Orkestrasi agen + fallback deterministik
        │   ├── tools.py               # Tool AHP, TOPSIS, filter & alokasi modal
        │   └── prompts.py
        └── schemas/
            └── models.py
```

---

## 5. Prasyarat Sistem

- **Node.js** >= 18 dan **npm** >= 9
- **Python** >= 3.11
- **PostgreSQL** (direkomendasikan [Neon](https://neon.tech))
- **Gemini API Key** ([Google AI Studio](https://aistudio.google.com)) — opsional untuk pengembangan lokal karena tersedia *fallback* deterministik jika kosong

---

## 6. Variabel Lingkungan (Environment Variables)

Salin `.env.example` menjadi `.env` di masing-masing layanan. **Jangan pernah mengunggah file `.env` ke repositori.**

### `backend/.env`
| Variabel | Wajib | Default / Contoh | Keterangan |
| :--- | :---: | :--- | :--- |
| `PORT` | Tidak | `3000` | Port server Express backend |
| `DATABASE_URL` | Ya | `postgresql://USER:PASSWORD@HOST-pooler/neondb?sslmode=require` | Connection string PostgreSQL (pooled) untuk runtime |
| `DIRECT_URL` | Ya | `postgresql://USER:PASSWORD@HOST/neondb?sslmode=require` | Connection string PostgreSQL (direct) untuk Prisma Migrate |
| `AI_SERVICE_URL` | Ya | `http://localhost:8000` | URL layanan FastAPI AI Service |
| `AI_SERVICE_TIMEOUT_MS` | Tidak | `35000` | Timeout panggilan HTTP ke AI Service (milidetik) |
| `CORS_ORIGIN` | Tidak | `http://localhost:5173` | Origin frontend yang diizinkan (pisahkan koma jika lebih dari satu) |

### `ai-service/.env`
| Variabel | Wajib | Default / Contoh | Keterangan |
| :--- | :---: | :--- | :--- |
| `GEMINI_API_KEY` | Tidak* | `your_gemini_api_key_here` | API key Gemini. *Jika kosong, layanan otomatis memakai fallback deterministik. |
| `GEMINI_MODEL` | Tidak | `gemini-3.5-flash-lite` | Nama model Gemini yang digunakan untuk *tool calling* & penjelasan |
| `AI_SERVICE_PORT` | Tidak | `8000` | Port server FastAPI |

### `frontend/.env`
| Variabel | Wajib | Default / Contoh | Keterangan |
| :--- | :---: | :--- | :--- |
| `VITE_USE_MOCK` | Tidak | `false` | Set `true` jika ingin menjalankan UI dengan data simulasi tanpa backend |
| `VITE_API_BASE_URL` | Ya | `http://localhost:3000/api` | URL base endpoint REST API backend |

---

## 7. Cara Menjalankan Proyek (Getting Started)

### 1. Clone & Install Dependency Node.js

```bash
git clone https://github.com/wanndevvv/lokai.git
cd lokai-apps
npm install
npm --prefix backend install
npm --prefix frontend install
```

### 2. Setup AI Service (Python)

```bash
cd ai-service
python -m venv .venv

# Windows
.venv\Scripts\activate
# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
cd ..
cp ai-service/.env.example ai-service/.env
```

Isi `GEMINI_API_KEY` pada `ai-service/.env`.

### 3. Setup Backend & Database

```bash
cp backend/.env.example backend/.env
# Isi DATABASE_URL, DIRECT_URL, AI_SERVICE_URL, CORS_ORIGIN
```

Jalankan migrasi dan seeding data Kota Medan:

```bash
npm --prefix backend run prisma:deploy
npm --prefix backend run prisma:seed
```

### 4. Setup Frontend

```bash
cp frontend/.env.example frontend/.env
# Pastikan VITE_API_BASE_URL=http://localhost:3000/api
```

### 5. Jalankan Semua Layanan Sekaligus

```bash
npm run dev
```

| Layanan | URL |
| :--- | :--- |
| Frontend (React) | `http://localhost:5173` |
| Backend (Express) | `http://localhost:3000` |
| AI Service (FastAPI) | `http://localhost:8000` |
| Swagger UI (API Docs) | `http://localhost:3000/api/docs` |
| Health Check (BE + DB + AI) | `http://localhost:3000/api/health` |

> **Menjalankan layanan secara terpisah:**
> ```bash
> npm run dev:frontend
> npm run dev:backend
> npm run dev:ai
> ```

### 6. Menjalankan Pengujian & Build

```bash
npm run test:backend     # Unit test backend (node:test)
npm run build:frontend   # Build produksi frontend (Vite)
```

---

## 8. Contoh Penggunaan (Usage Example)

### Alur di Antarmuka Web
1. Buka aplikasi dan klik **Mulai Analisis** (tanpa perlu login).
2. Pilih jenis usaha F&B (mis. *Kopi Susu Kekinian*), kecamatan (mis. *Medan Baru*), target pasar (*Dekat Kampus*), dan batas sewa maksimal (mis. `Rp2.500.000`).
3. Agen AI memproses data, menampilkan **Jejak Eksekusi Agen** (`filter_candidates` → `build_decision_matrix` → `ahp_weighting` → `topsis_ranking` → `compose_reasoning`), serta memetakan 3 kandidat di peta Kota Medan.
4. Pada gerbang **HITL (`rencana`)**, pilih 1 kandidat lalu klik **Setujui Lokasi Terpilih**, atau kirim catatan revisi (mis. *"Cari yang sewa lebih murah dan minim kompetitor"*).
5. Ekspor hasil sebagai gambar **PNG**, lalu secara opsional buka **Hitung Modal Usaha** untuk menyusun pos belanja dan proyeksi BEP.

### Contoh Pemanggilan REST API

```bash
# 1. Cek data master (kategori & kecamatan)
curl http://localhost:3000/api/master

# 2. Jalankan analisis lokasi baru
curl -X POST http://localhost:3000/api/analyses \
  -H "Content-Type: application/json" \
  -d '{
    "category_id": 7,
    "district_id": 1,
    "preferensi": {
      "targets": ["kampus"],
      "maxSewa": 2500000
    }
  }'

# 3. Minta revisi dengan catatan natural (HITL loop)
curl -X POST http://localhost:3000/api/analyses/1/revise \
  -H "Content-Type: application/json" \
  -d '{
    "catatan_revisi": "Cari yang sewanya lebih hemat dan kompetitornya lebih sedikit"
  }'

# 4. Setujui 1 kandidat lokasi (HITL gerbang rencana)
curl -X POST http://localhost:3000/api/analyses/1/approve \
  -H "Content-Type: application/json" \
  -d '{
    "candidate_id": 1
  }'
```

---

## 9. Akun Demo (Demo Credentials)

**Tidak memerlukan login atau akun demo.**  
LOKAI dirancang agar juri, *voter*, dan pengguna dapat langsung mencoba seluruh fitur secara instan melalui URL atau QR Code. Backend secara otomatis mengaitkan setiap sesi analisis ke profil *guest session* bawaan (`getOrCreateGuestUser()`).

---

## 10. Skema Database

Database PostgreSQL terdiri dari **12 tabel** (didefinisikan di [backend/prisma/schema.prisma](backend/prisma/schema.prisma)) dalam 3 kelompok fungsional:

```mermaid
erDiagram
    categories ||--o{ cost_templates : "template biaya"
    categories ||--o{ businesses : "kategori bisnis"
    categories ||--o{ analyses : "kategori dicari"
    districts ||--o{ locations : "titik lokasi"
    districts ||--o{ analyses : "kecamatan target"
    locations ||--o{ businesses : "kompetitor"
    locations ||--o{ candidates : "kandidat"
    users ||--o{ analyses : "analisis"
    analyses ||--o{ candidates : "3 kandidat"
    analyses ||--o{ agent_steps : "jejak agen"
    analyses ||--o{ approvals : "gerbang HITL"
    candidates ||--o| capital_plans : "rencana modal"
    capital_plans ||--o{ cost_items : "pos belanja"
```

| Kelompok | Tabel |
| :--- | :--- |
| **Data Master (Medan)** | `categories`, `districts`, `locations`, `businesses`, `cost_templates` |
| **Analisis & Finansial** | `users`, `analyses`, `candidates`, `capital_plans`, `cost_items` |
| **Jejak Agen & HITL** | `agent_steps`, `approvals` |

Data awal hasil *seeding* ([medan_master.json](backend/prisma/data/medan_master.json)) mencakup **10 kategori F&B**, **21 kecamatan di Kota Medan**, **63 titik lokasi**, **189 bisnis kompetitor**, dan **50 template pos biaya**.

---

## 11. Alur Kerja Agen AI

### Fase 1: Analisis Lokasi (Hybrid Agentic Pipeline)

```text
Wizard Preferensi
       ↓
POST /api/analyses  (frontend → backend)
       ↓
backend mengambil data locations + businesses dari PostgreSQL
       ↓
POST /agent/analyze  (backend → ai-service)
       ↓
Gemini Native Function Calling Loop (fallback otomatis ke pipeline deterministik bila gagal):
  1. filter_candidates(district_id, budget_sewa_max)
  2. build_decision_matrix(target_pasar, budget_sewa_max)
  3. ahp_weighting(prioritas, target_pasar, penyesuaian_revisi)
  4. topsis_ranking()
  → Gemini menyusun alasan bisnis dalam Bahasa Indonesia dari angka terverifikasi
       ↓
backend menyimpan candidates + agent_steps + approvals (status: pending)
       ↓
[HITL — Gerbang "rencana"]
  → Setujui lokasi  →  Export PNG  →  (opsional) Alokasi Modal
  → Minta revisi    →  POST /api/analyses/:id/revise  →  ulang ke agen
```

### Fase 2: Alokasi Modal (Opsional)

```text
Pengguna isi: modal, harga jual, porsi/hari
       ↓
POST /api/capital-plan  (hanya diizinkan bila lokasi sudah disetujui HITL)
       ↓
backend mengambil cost_templates + sewa lokasi terpilih
       ↓
POST /agent/capital-plan  (backend → ai-service)
       ↓
[HITL — Gerbang "finalisasi"]
  → Tinjau/edit tiap pos (status kembali ke draft bila diubah)  →  Setujui Final
```

### Kontrak Endpoint Internal (`backend/` → `ai-service/`)

| Endpoint | Arah | Deskripsi |
| :--- | :--- | :--- |
| `GET /health` | backend → ai-service | Status kesiapan layanan Python AI |
| `POST /agent/analyze` | backend → ai-service | Menjalankan orkestrasi Gemini *tool calling* + AHP–TOPSIS (dengan fallback) |
| `POST /agent/capital-plan` | backend → ai-service | Menghitung rekomendasi pos belanja modal, target HPP, dan peringatan kelayakan |

---

## 12. Kesesuaian Kriteria Lomba

| Kriteria Kompetisi | Implementasi pada LOKAI |
| :--- | :--- |
| **Tanpa Login** | Seluruh fitur dapat diakses langsung tanpa akun melalui *guest session* otomatis di backend. |
| **Beyond Text Generation** | Aplikasi web interaktif lengkap: peta Leaflet, perbandingan skor, trace eksekusi agen, ekspor gambar PNG, dan kalkulator BEP/modal. |
| **Tool Calling / Action Execution** | Gemini menggunakan *native function calling* (`google-genai`) untuk memanggil *tools* Python deterministik dan mencatat setiap eksekusi aktual ke tabel `agent_steps`. |
| **Reasoning & Task Decomposition** | Permintaan pengguna dan catatan revisi bahasa natural dipecah menjadi tahapan terstruktur: filter lokasi → matriks kompetitor → bobot AHP → ranking TOPSIS → narasi rekomendasi. |
| **Human-in-the-Loop (HITL)** | Dua gerbang wajib di backend & database: **`rencana`** (pilih/setujui lokasi atau revisi) dan **`finalisasi`** (tinjau/edit pos belanja sebelum dikunci). |
| **Data Sintetis / Open Data** | Seluruh data jalan, keramaian, harga sewa, bisnis kompetitor, dan template biaya di Kota Medan menggunakan data sintetis/kurasi untuk demo sesuai ketentuan privasi lomba. |

---

## 13. Lisensi & Ucapan Terima Kasih

- **Lisensi:** Kode proyek LOKAI dibuat untuk keperluan kompetisi **Tech League GDGoC IPB 2026/27** (lisensi repositori: MIT License / hak cipta tetap milik tim pengembang).
- **Library & Layanan Pihak Ketiga:**
  - React, Vite, Tailwind CSS, Framer Motion, Lucide React, `html-to-image`
  - Express.js, Prisma ORM, Zod, Swagger UI Express
  - FastAPI, Pydantic, Uvicorn, Google GenAI SDK (`google-genai`)
  - Peta & *tiles*: Leaflet, React-Leaflet, OpenStreetMap
- **Catatan Data:** Seluruh data bisnis kompetitor, tingkat keramaian, estimasi sewa, dan template biaya merupakan **data sintetis/kurasi** dan tidak mengandung data pribadi individu nyata.

---

## 14. Tim

| Nama | Peran |
| :--- | :--- |
| *(isi nama anggota)* | Frontend |
| *(isi nama anggota)* | Backend |
| *(isi nama anggota)* | AI / Agen |

---

<sub>LOKAI · Tech League GDGoC IPB 2026/27 · Submission Preliminary: 6 Januari 2027</sub>
