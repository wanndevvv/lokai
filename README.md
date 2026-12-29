# LOKAI — Pemilihan Lokasi Usaha F&B Berbasis Agen AI

> **Kompetisi:** Software Development Competition — Tech League GDGoC IPB 2026/27  
> **Tema:** *Agentic Era: Human-AI Collaboration in the Digital Economy*

LOKAI adalah aplikasi web yang membantu pelaku UMKM F&B di **Kota Medan** menemukan 3 kandidat lokasi usaha paling strategis. Proses analisis dijalankan oleh **Agen AI Otonom** berbasis Gemini dengan *tool calling* dan *task decomposition*, serta dilengkapi **Human-in-the-Loop (HITL)** agar pengguna tetap memegang kendali atas keputusan akhir. Hasil analisis dapat diekspor langsung sebagai gambar PNG ke perangkat pengguna.

---

## Daftar Isi

1. [Latar Belakang](#1-latar-belakang)
2. [Fitur Utama](#2-fitur-utama)
3. [Arsitektur & Tech Stack](#3-arsitektur--tech-stack)
4. [Struktur Direktori](#4-struktur-direktori)
5. [Cara Menjalankan Proyek](#5-cara-menjalankan-proyek)
6. [Skema Database](#6-skema-database)
7. [Alur Kerja Agen AI](#7-alur-kerja-agen-ai)
8. [Kesesuaian Kriteria Lomba](#8-kesesuaian-kriteria-lomba)
9. [Tim](#9-tim)

---

## 1. Latar Belakang

Banyak pelaku UMKM F&B pemula di Kota Medan memilih lokasi usaha hanya berdasarkan intuisi — tanpa mempertimbangkan kepadatan kompetitor, kedekatan target pasar (kampus, sekolah, perkantoran), atau kapasitas sewa yang realistis dengan modal yang dimiliki. Akibatnya, modal awal habis di lokasi yang salah sebelum usaha sempat berjalan.

LOKAI menyelesaikan dua masalah sekaligus:

- **Pemilihan lokasi:** Agen AI menganalisis data lokasi dan bisnis eksisting di Medan, menghitung skor tiap titik, lalu menghadirkan 3 rekomendasi terbaik beserta alasan bisnis yang bisa dipahami.
- **Alokasi modal:** Setelah lokasi dipilih, agen membantu menyusun rencana pos belanja awal dan bulanan agar pas dengan modal yang dimiliki pengguna, lengkap dengan proyeksi laba dan BEP.

---

## 2. Fitur Utama

### MVP Utama — Pemilihan Lokasi
| Fitur | Keterangan |
| :--- | :--- |
| **Akses Tanpa Login** | Juri dan pengguna langsung masuk tanpa hambatan otorisasi (*guest session* otomatis). |
| **Wizard Preferensi** | Form langkah demi langkah: pilih jenis usaha F&B, kecamatan di Medan, target pasar, dan batas sewa. |
| **Agen AI Otonom** | Agen memanggil *tools* secara berurutan: filter area, cek kompetitor, hitung skor, susun alasan bisnis. |
| **Agent Execution Trace** | Panel log yang menampilkan setiap langkah *reasoning* dan *tool calling* agen secara transparan. |
| **Peta Interaktif Medan** | Tiga pin kandidat ditampilkan di peta Leaflet Kota Medan secara real-time. |
| **Kartu Perbandingan** | Kartu peringkat 1–3 berisi skor total, rincian skor (keramaian, persaingan, akses pasar, sewa), dan alasan agen. |
| **HITL — Gerbang Rencana** | Agen berhenti dan menunggu pengguna: pilih 1 lokasi lalu setujui, atau minta agen cari ulang dengan catatan revisi. |
| **Export PNG** | Ringkasan rekomendasi lokasi (peta, skor, alasan, estimasi sewa) diunduh sebagai gambar langsung ke perangkat. |

### Fitur Lanjutan — Alokasi Modal (Opsional)
| Fitur | Keterangan |
| :--- | :--- |
| **Perhitungan Modal** | Pengguna memasukkan modal, harga jual, dan estimasi porsi; agen menyesuaikan pos belanja agar pas. |
| **HITL — Gerbang Finalisasi** | Pengguna meninjau dan mengedit tiap pos belanja sebelum rencana disetujui. |
| **Proyeksi Keuangan** | Laba per bulan, BEP (porsi/bulan), dan estimasi bulan balik modal ditampilkan secara jelas. |

---

## 3. Arsitektur & Tech Stack

LOKAI menggunakan arsitektur **monorepo 3 layanan** dengan batas tanggung jawab yang tegas:

```
Browser → frontend/ (React) → backend/ (Express + Prisma) → PostgreSQL
                                      ↕ internal HTTP
                               ai-service/ (FastAPI + Gemini)
```

- `frontend/` hanya berkomunikasi ke `backend/` (tidak pernah langsung ke `ai-service/`).
- `backend/` adalah satu-satunya pemilik koneksi database.
- `ai-service/` fokus pada *reasoning*, *tool calling*, dan penyusunan alasan bisnis.

### Stack per Layanan

| Layanan | Teknologi |
| :--- | :--- |
| **Frontend** | React 19 (Vite) · Tailwind CSS v4 · React-Leaflet · Framer Motion · html-to-image |
| **Backend** | Node.js · Express.js · Prisma ORM · Neon PostgreSQL · Zod · Swagger UI |
| **AI Service** | Python 3.11+ · FastAPI · Pydantic · Google GenAI SDK (`google-genai`) |
| **Deployment** | Frontend: Vercel · Backend + DB + AI Service: Railway / Render |

### Diagram Alur Layanan

```mermaid
flowchart LR
    U["Pengguna / Juri\n(Browser)"] --> FE["frontend/\nReact + Vite + Leaflet"]
    FE -- "REST API\n/api/analyses\n/approve · /revise\n/capital-plan" --> BE["backend/\nNode.js + Express"]
    BE -- "SQL Query\nSimpan State & HITL" --> DB[("PostgreSQL\n12 Tabel")]
    BE -- "Internal HTTP\n/agent/analyze\n/agent/capital-plan" --> AI["ai-service/\nPython + FastAPI"]
    AI -- "Function Calling\nReasoning" --> LLM["Gemini API"]
```

---

## 4. Struktur Direktori

```text
lokai/
├── README.md
├── package.json               # Root monorepo (concurrently)
├── .gitignore
├── docs/
│   └── PRD_SmartSiteSelectionAgent.md
├── anti-slop/                 # Catatan audit UI internal
├── frontend/                  # Aplikasi React JS (Vite)
│   ├── package.json
│   ├── index.html
│   └── src/
│       ├── components/
│       │   ├── LandingPage.jsx
│       │   ├── WizardForm.jsx
│       │   ├── AgentTraceLog.jsx
│       │   ├── MedanMap.jsx
│       │   ├── CandidateCards.jsx
│       │   ├── ExportCard.jsx
│       │   └── CapitalModalBox.jsx
│       ├── pages/
│       │   └── HomePage.jsx
│       ├── services/
│       │   └── api.js
│       └── App.jsx
├── backend/                   # API Gateway + Database (Express + Prisma)
│   ├── package.json
│   ├── .env.example
│   ├── prisma/
│   └── src/
│       ├── config/
│       │   ├── db.js
│       │   └── env.js
│       ├── db/
│       │   ├── schema.sql
│       │   └── seed_medan.js
│       ├── services/
│       │   ├── aiAdapter.js
│       │   ├── aiClient.js
│       │   ├── scoringService.js
│       │   └── capitalService.js
│       ├── routes/
│       │   ├── analysisRoutes.js
│       │   ├── capitalRoutes.js
│       │   └── masterRoutes.js
│       ├── docs/
│       │   └── openapi.js
│       └── server.js
└── ai-service/                # Layanan AI Agent (Python + FastAPI)
    ├── requirements.txt
    ├── .env.example
    └── app/
        ├── main.py
        ├── agent/
        │   ├── orchestrator.py
        │   ├── tools.py
        │   └── prompts.py
        └── schemas/
            └── models.py
```

---

## 5. Cara Menjalankan Proyek

### Prasyarat

- Node.js >= 18
- Python >= 3.11
- PostgreSQL (atau akun [Neon](https://neon.tech))
- Gemini API Key ([Google AI Studio](https://aistudio.google.com))

### 1. Clone & Install

```bash
git clone https://github.com/<org>/lokai.git
cd lokai
npm install
npm --prefix backend install
npm --prefix frontend install
```

### 2. Setup AI Service

```bash
cd ai-service
python -m venv .venv

# Windows
.venv\Scripts\activate
# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
```

Salin dan isi file env:

```bash
cp ai-service/.env.example ai-service/.env
# Isi GEMINI_API_KEY dan AI_SERVICE_PORT (default: 8000)
```

### 3. Setup Backend & Database

```bash
cp backend/.env.example backend/.env
# Isi DATABASE_URL, DIRECT_URL, AI_SERVICE_URL, CORS_ORIGIN
```

Jalankan migrasi dan seeding data Medan:

```bash
npm --prefix backend run prisma:migrate
npm --prefix backend run prisma:seed
```

### 4. Setup Frontend

```bash
cp frontend/.env.example frontend/.env
# Isi VITE_API_BASE_URL=http://localhost:3000
```

### 5. Jalankan Semua Layanan Sekaligus

```bash
# Dari root monorepo
npm run dev
```

Perintah ini menjalankan ketiga layanan secara bersamaan via `concurrently`:

| Layanan | URL |
| :--- | :--- |
| Frontend (React) | http://localhost:5173 |
| Backend (Express) | http://localhost:3000 |
| AI Service (FastAPI) | http://localhost:8000 |
| Swagger UI (API Docs) | http://localhost:3000/api-docs |

> **Atau jalankan terpisah:**
> ```bash
> npm run dev:frontend   # Frontend saja
> npm run dev:backend    # Backend saja
> npm run dev:ai         # AI Service saja
> ```

---

## 6. Skema Database

Database terdiri dari **12 tabel** dalam 3 kelompok fungsional.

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

### Kelompok 1: Data Master (Wilayah Medan)

| Tabel | Fungsi |
| :--- | :--- |
| `categories` | Jenis usaha F&B (Kopi Kekinian, Ayam Geprek, dll.) |
| `districts` | Kecamatan target di Kota Medan |
| `locations` | Titik lokasi potensial per kecamatan (koordinat, keramaian, sewa, proximity) |
| `businesses` | Bisnis F&B eksisting di sekitar titik lokasi (untuk hitung kompetitor) |
| `cost_templates` | Template pos biaya standar per kategori usaha |

### Kelompok 2: Data Analisis & Finansial

| Tabel | Fungsi |
| :--- | :--- |
| `users` | Profil pengguna (1 profil *guest* default; tanpa login) |
| `analyses` | Sesi analisis: preferensi wizard, status, kecamatan, kategori |
| `candidates` | 3 lokasi terbaik hasil skoring: skor, rincian, alasan, status dipilih |
| `capital_plans` | Rencana modal per kandidat terpilih |
| `cost_items` | Rincian pos belanja awal dan bulanan |

### Kelompok 3: Jejak Agen & HITL

| Tabel | Fungsi |
| :--- | :--- |
| `agent_steps` | Log setiap langkah *tool calling* agen (urutan, nama tool, input, output, status) |
| `approvals` | Keputusan manusia di gerbang HITL (`rencana` / `finalisasi`) |

---

## 7. Alur Kerja Agen AI

### Fase 1: Analisis Lokasi

```
Wizard Preferensi
       ↓
POST /api/analyses  (frontend → backend)
       ↓
backend ambil data locations + businesses dari PostgreSQL
       ↓
POST /agent/analyze  (backend → ai-service)
       ↓
Agen Gemini:
  1. filter_locations(district_id, budget_sewa)
  2. get_competitors(location_ids, category_id)
  3. score_locations(locations, preferensi)
  4. compose_reasons(top_3, preferensi)
       ↓
backend simpan candidates + agent_steps + approvals (pending)
       ↓
Frontend tampilkan: Peta Pin + 3 Kartu Kandidat + Log Agen
       ↓
[HITL — Gerbang "rencana"]
  → Setujui lokasi  →  Export PNG
  → Minta revisi   →  POST /api/analyses/:id/revise  →  loop ke agen
```

### Fase 2: Alokasi Modal (Opsional)

```
Pengguna isi: modal, harga jual, porsi/hari
       ↓
POST /api/capital-plan  (frontend → backend)
       ↓
backend ambil cost_templates + sewa lokasi terpilih
       ↓
POST /agent/capital-plan  (backend → ai-service)
       ↓
Agen Gemini:
  1. get_cost_templates(category_id)
  2. check_sewa(location_id)
  3. allocate_budget(modal_user, items)
  4. compute_bep(harga_jual, biaya_per_porsi, porsi_per_hari)
       ↓
[HITL — Gerbang "finalisasi"]
  → Tinjau/edit tiap pos  →  Setujui  →  Export PNG
```

### Kontrak Endpoint Internal

| Endpoint | Arah | Payload |
| :--- | :--- | :--- |
| `GET /health` | backend → ai-service | — |
| `POST /agent/analyze` | backend → ai-service | `{ category, district, preferensi, catatan_revisi?, locations }` |
| `POST /agent/capital-plan` | backend → ai-service | `{ category, location, modal_user, harga_jual, porsi_per_hari, cost_templates }` |

---

## 8. Kesesuaian Kriteria Lomba

| Kriteria Kompetisi | Implementasi pada LOKAI |
| :--- | :--- |
| **Tanpa Login** | Semua fitur dapat diakses langsung tanpa akun; *guest session* dibuat otomatis di backend. Juri bisa masuk via URL atau QR tanpa hambatan. |
| **Beyond Text Generation** | Aplikasi web interaktif penuh: peta Leaflet Kota Medan, kartu skor perbandingan, log eksekusi agen, ekspor gambar PNG, kalkulator alokasi modal. |
| **Tool Calling / Action Execution** | Agen memanggil *tools* terprogram: `filter_locations`, `get_competitors`, `score_locations`, `get_cost_templates`, `check_sewa`, `allocate_budget`, `compute_bep`. Setiap pemanggilan dicatat ke `agent_steps` dan ditampilkan di frontend. |
| **Reasoning & Task Decomposition** | Agen memecah preferensi wizard menjadi subtugas: filter kecamatan → cek kepadatan kompetitor F&B → evaluasi proximity target pasar → ranking + susun alasan bisnis per lokasi. |
| **Human-in-the-Loop (HITL)** | Dua gerbang wajib: (1) **Gerbang "rencana"** — agen menunggu pengguna memilih dan menyetujui 1 lokasi atau memberikan catatan revisi; (2) **Gerbang "finalisasi"** — pengguna meninjau dan mengedit rincian pos belanja modal sebelum rencana dikunci. |
| **Data Sintetis / Open Data** | Seluruh data lokasi, keramaian, harga sewa, dan bisnis kompetitor di Medan menggunakan data kurasi sintetis sesuai ketentuan privasi lomba. |

---

## 9. Tim

| Nama | Peran |
| :--- | :--- |
| *(isi nama anggota)* | Frontend |
| *(isi nama anggota)* | Backend |
| *(isi nama anggota)* | AI / Agen |

---

<sub>LOKAI · GDGoC IPB Tech League 2026/27 · Submission Preliminary: 6 Januari 2027</sub>
