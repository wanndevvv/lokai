-- CreateTable
CREATE TABLE "categories" (
    "id" SERIAL NOT NULL,
    "nama" VARCHAR(100) NOT NULL,
    "kelompok" VARCHAR(30) NOT NULL,
    "desc" TEXT,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cost_templates" (
    "id" SERIAL NOT NULL,
    "category_id" INTEGER NOT NULL,
    "nama_pos" VARCHAR(150) NOT NULL,
    "tipe" VARCHAR(20) NOT NULL,
    "jumlah" BIGINT NOT NULL,

    CONSTRAINT "cost_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "districts" (
    "id" SERIAL NOT NULL,
    "nama_kecamatan" VARCHAR(100) NOT NULL,
    "tagline" VARCHAR(255),
    "center_lat" DECIMAL(9,6),
    "center_lng" DECIMAL(9,6),

    CONSTRAINT "districts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "locations" (
    "id" SERIAL NOT NULL,
    "district_id" INTEGER NOT NULL,
    "nama_jalan" VARCHAR(200) NOT NULL,
    "latitude" DECIMAL(9,6) NOT NULL,
    "longitude" DECIMAL(9,6) NOT NULL,
    "tingkat_keramaian" SMALLINT NOT NULL,
    "dekat_kampus" BOOLEAN NOT NULL DEFAULT false,
    "dekat_sekolah" BOOLEAN NOT NULL DEFAULT false,
    "dekat_kantor" BOOLEAN NOT NULL DEFAULT false,
    "sewa_per_bulan" BIGINT NOT NULL,
    "min_sewa_bulan" SMALLINT NOT NULL DEFAULT 1,
    "highlight" TEXT,

    CONSTRAINT "locations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "businesses" (
    "id" SERIAL NOT NULL,
    "location_id" INTEGER NOT NULL,
    "category_id" INTEGER NOT NULL,
    "nama" VARCHAR(150) NOT NULL,

    CONSTRAINT "businesses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "nama" VARCHAR(100) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analyses" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "category_id" INTEGER NOT NULL,
    "district_id" INTEGER NOT NULL,
    "preferensi" JSONB NOT NULL,
    "catatan_revisi" TEXT,
    "status" VARCHAR(40) NOT NULL DEFAULT 'menunggu_persetujuan',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "analyses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "candidates" (
    "id" SERIAL NOT NULL,
    "analysis_id" INTEGER NOT NULL,
    "location_id" INTEGER NOT NULL,
    "peringkat" SMALLINT NOT NULL,
    "skor_total" DECIMAL(10,6) NOT NULL,
    "rincian_skor" JSONB NOT NULL,
    "alasan" TEXT NOT NULL,
    "dipilih" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "candidates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "capital_plans" (
    "id" SERIAL NOT NULL,
    "candidate_id" INTEGER NOT NULL,
    "deskripsi_usaha" TEXT,
    "modal_user" BIGINT NOT NULL,
    "harga_jual" BIGINT NOT NULL,
    "biaya_per_porsi" BIGINT NOT NULL,
    "porsi_per_hari" INTEGER NOT NULL,
    "hari_jual_per_bulan" SMALLINT NOT NULL DEFAULT 26,
    "modal_awal" BIGINT NOT NULL,
    "laba_per_bulan" BIGINT NOT NULL,
    "bep_porsi_per_bulan" INTEGER NOT NULL,
    "balik_modal_bulan" DECIMAL(10,2),
    "catatan_agen" TEXT,
    "warning" JSONB,
    "status" VARCHAR(30) NOT NULL DEFAULT 'draft',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "capital_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cost_items" (
    "id" SERIAL NOT NULL,
    "capital_plan_id" INTEGER NOT NULL,
    "nama_pos" VARCHAR(150) NOT NULL,
    "tipe" VARCHAR(20) NOT NULL,
    "jumlah" BIGINT NOT NULL,
    "sumber" VARCHAR(20) NOT NULL,

    CONSTRAINT "cost_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "agent_steps" (
    "id" SERIAL NOT NULL,
    "analysis_id" INTEGER NOT NULL,
    "urutan" INTEGER NOT NULL,
    "nama_tool" VARCHAR(100) NOT NULL,
    "input" JSONB NOT NULL,
    "output" JSONB NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'ok',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "agent_steps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "approvals" (
    "id" SERIAL NOT NULL,
    "analysis_id" INTEGER NOT NULL,
    "gerbang" VARCHAR(30) NOT NULL,
    "isi" JSONB NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'pending',
    "catatan_revisi" TEXT,
    "decided_at" TIMESTAMP(3),

    CONSTRAINT "approvals_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "categories_nama_key" ON "categories"("nama");

-- CreateIndex
CREATE UNIQUE INDEX "districts_nama_kecamatan_key" ON "districts"("nama_kecamatan");

-- CreateIndex
CREATE UNIQUE INDEX "capital_plans_candidate_id_key" ON "capital_plans"("candidate_id");

-- AddForeignKey
ALTER TABLE "cost_templates" ADD CONSTRAINT "cost_templates_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "locations" ADD CONSTRAINT "locations_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "districts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analyses" ADD CONSTRAINT "analyses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analyses" ADD CONSTRAINT "analyses_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analyses" ADD CONSTRAINT "analyses_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "candidates" ADD CONSTRAINT "candidates_analysis_id_fkey" FOREIGN KEY ("analysis_id") REFERENCES "analyses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "candidates" ADD CONSTRAINT "candidates_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "capital_plans" ADD CONSTRAINT "capital_plans_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "candidates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cost_items" ADD CONSTRAINT "cost_items_capital_plan_id_fkey" FOREIGN KEY ("capital_plan_id") REFERENCES "capital_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agent_steps" ADD CONSTRAINT "agent_steps_analysis_id_fkey" FOREIGN KEY ("analysis_id") REFERENCES "analyses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "approvals" ADD CONSTRAINT "approvals_analysis_id_fkey" FOREIGN KEY ("analysis_id") REFERENCES "analyses"("id") ON DELETE CASCADE ON UPDATE CASCADE;
