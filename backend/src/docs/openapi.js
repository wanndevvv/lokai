export const openapiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'LOKAI Backend API',
    version: '1.0.0',
    description:
      'REST API Gateway untuk **LOKAI** (Aplikasi Pemilihan Lokasi Usaha F&B Kota Medan & Asisten Alokasi Modal Berbasis Agen AI).\n\n' +
      '- **Database**: Neon PostgreSQL via Prisma ORM (12 tabel sesuai PRD v2.0)\n' +
      '- **AI Service**: Internal FastAPI (AHP + TOPSIS)\n' +
      '- **Auth**: Tanpa login (otomatis memakai *Guest User*)',
  },
  servers: [
    {
      url: 'http://localhost:3000',
      description: 'Local Development Server',
    },
  ],
  tags: [
    { name: 'System', description: 'Status server, koneksi database & AI service' },
    { name: 'Master Data', description: 'Kategori F&B, kecamatan & titik lokasi Medan' },
    { name: 'Analyses (HITL Tahap 1)', description: 'Analisis lokasi, revisi & persetujuan lokasi terpilih' },
    { name: 'Capital Plan (HITL Tahap 2)', description: 'Perhitungan & persetujuan alokasi modal usaha' },
  ],
  paths: {
    '/api/health': {
      get: {
        tags: ['System'],
        summary: 'Cek kesehatan backend, database Neon & AI Service',
        responses: {
          200: {
            description: 'Status semua komponen',
            content: {
              'application/json': {
                example: {
                  status: 'ok',
                  service: 'lokai-backend',
                  database: { connected: true },
                  ai_service: { reachable: true, status: 'ok', service: 'lokai-ai-service' },
                },
              },
            },
          },
        },
      },
    },
    '/api/master': {
      get: {
        tags: ['Master Data'],
        summary: 'Ambil daftar kategori F&B dan kecamatan Medan',
        description: 'Dipakai oleh WizardForm di frontend saat pertama kali dibuka.',
        responses: {
          200: {
            description: 'Daftar categories dan districts',
            content: {
              'application/json': {
                example: {
                  categories: [
                    { id: 1, nama: 'Kopi Kekinian', kelompok: 'minuman', desc: 'Es kopi susu, matcha & minuman cepat saji' },
                  ],
                  districts: [
                    { id: 1, nama_kecamatan: 'Medan Baru', tagline: 'Pusat kampus USU & koridor kuliner padat', center: [3.5685, 98.6562] },
                  ],
                },
              },
            },
          },
        },
      },
    },
    '/api/master/locations': {
      get: {
        tags: ['Master Data'],
        summary: 'Ambil daftar titik lokasi Medan',
        parameters: [
          {
            name: 'district_id',
            in: 'query',
            required: false,
            schema: { type: 'integer' },
            description: 'Filter berdasarkan ID kecamatan (opsional)',
          },
        ],
        responses: {
          200: {
            description: 'Daftar titik lokasi beserta jumlah kompetitor',
          },
        },
      },
    },
    '/api/analyses': {
      post: {
        tags: ['Analyses (HITL Tahap 1)'],
        summary: 'Jalankan analisis pemilihan lokasi baru',
        description:
          'Membuat record `analyses` (guest user otomatis), mengambil titik lokasi & kompetitor dari Neon, memanggil `ai-service POST /agent/analyze`, menyimpan 3 kandidat terbaik + `agent_steps` + `approvals (gerbang=rencana, status=pending)`.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['category_id', 'district_id'],
                properties: {
                  category_id: { type: 'integer', example: 1 },
                  district_id: { type: 'integer', example: 1 },
                  preferensi: {
                    type: 'object',
                    description: 'Mendukung format frontend (`targets`, `maxSewa`) maupun format AI service (`target_pasar`, `budget_sewa_max`, `prioritas`).',
                    example: { targets: ['kampus'], maxSewa: 2500000 },
                  },
                  catatan_revisi: { type: 'string', nullable: true, example: null },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Analisis berhasil dibuat dan menunggu persetujuan user (HITL)' },
          400: { description: 'Payload tidak valid' },
          404: { description: 'Kategori atau kecamatan tidak ditemukan' },
          502: { description: 'Gagal terhubung ke AI service' },
        },
      },
    },
    '/api/analyses/{id}': {
      get: {
        tags: ['Analyses (HITL Tahap 1)'],
        summary: 'Ambil detail analisis lengkap berdasarkan ID',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'integer' },
          },
        ],
        responses: {
          200: { description: 'Detail analisis, 3 kandidat, log langkah agen, approvals, dan rencana modal (jika ada)' },
          404: { description: 'Analisis tidak ditemukan' },
        },
      },
    },
    '/api/analyses/{id}/revise': {
      post: {
        tags: ['Analyses (HITL Tahap 1)'],
        summary: 'Minta agen mencari ulang dengan catatan revisi',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'integer' },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['catatan_revisi'],
                properties: {
                  catatan_revisi: {
                    type: 'string',
                    example: 'Cari yang dekat kampus dan biaya sewa lebih murah',
                  },
                  preferensi: { type: 'object', nullable: true },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Kandidat dan agent_steps diperbarui sesuai catatan revisi' },
          400: { description: 'Catatan revisi kosong atau payload tidak valid' },
          404: { description: 'Analisis tidak ditemukan' },
        },
      },
    },
    '/api/analyses/{id}/approve': {
      post: {
        tags: ['Analyses (HITL Tahap 1)'],
        summary: 'Setujui 1 lokasi kandidat terpilih (Gerbang HITL rencana)',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'integer' },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['candidate_id'],
                properties: {
                  candidate_id: { type: 'integer', example: 1 },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Lokasi terpilih dikunci (`dipilih=true`) dan approval menjadi `approved`' },
          404: { description: 'Analisis atau kandidat tidak ditemukan' },
        },
      },
    },
    '/api/capital-plan': {
      post: {
        tags: ['Capital Plan (HITL Tahap 2)'],
        summary: 'Generate rencana alokasi modal usaha untuk kandidat terpilih',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['candidate_id', 'modal_user', 'harga_jual', 'porsi_per_hari'],
                properties: {
                  candidate_id: { type: 'integer', example: 1 },
                  modal_user: { type: 'integer', example: 3000000 },
                  harga_jual: { type: 'integer', example: 15000 },
                  porsi_per_hari: { type: 'integer', example: 40 },
                  hari_jual_per_bulan: { type: 'integer', default: 26, example: 26 },
                  target_margin: { type: 'number', default: 0.4, example: 0.4 },
                  deskripsi_usaha: { type: 'string', nullable: true, example: 'Booth kopi susu depan kos mahasiswa' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Rencana modal, pos biaya, BEP, dan proyeksi laba/bulan berhasil dibuat' },
          400: { description: 'Payload tidak valid' },
          404: { description: 'Kandidat tidak ditemukan' },
        },
      },
    },
    '/api/capital-plan/{id}/items': {
      put: {
        tags: ['Capital Plan (HITL Tahap 2)'],
        summary: 'Edit manual rincian pos belanja modal',
        description: 'Menyimpan perubahan user pada pos belanja modal (`cost_items`) dan otomatis menghitung ulang `modal_awal`, `laba_per_bulan`, `bep_porsi_per_bulan`, dan `balik_modal_bulan`.',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'integer' },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['items'],
                properties: {
                  items: {
                    type: 'array',
                    items: {
                      type: 'object',
                      required: ['nama_pos', 'tipe', 'jumlah'],
                      properties: {
                        nama_pos: { type: 'string', example: 'Booth portable' },
                        tipe: { type: 'string', enum: ['awal', 'bulanan'], example: 'awal' },
                        jumlah: { type: 'integer', example: 800000 },
                        sumber: { type: 'string', enum: ['template', 'lokasi', 'user', 'agen'], example: 'user' },
                      },
                    },
                  },
                  harga_jual: { type: 'integer', example: 15000 },
                  biaya_per_porsi: { type: 'integer', example: 9000 },
                  porsi_per_hari: { type: 'integer', example: 40 },
                  hari_jual_per_bulan: { type: 'integer', example: 26 },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Pos biaya diperbarui & metrik finansial dihitung ulang' },
          404: { description: 'Capital plan tidak ditemukan' },
        },
      },
    },
    '/api/capital-plan/{id}/approve': {
      post: {
        tags: ['Capital Plan (HITL Tahap 2)'],
        summary: 'Setujui rencana modal (Gerbang HITL finalisasi)',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'integer' },
          },
        ],
        responses: {
          200: { description: 'Rencana modal disetujui (`status=approved`) dan status analisis menjadi `selesai`' },
          404: { description: 'Capital plan tidak ditemukan' },
        },
      },
    },
  },
};
