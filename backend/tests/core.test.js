import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractAiMeta,
  mapAgentStepStatusToUi,
  mapPreferensiToAi,
  serializeAgentStep,
} from '../src/services/aiAdapter.js';
import {
  buildCapitalWarnings,
  computeCapitalMetrics,
} from '../src/services/capitalService.js';

test('mapPreferensiToAi mempertahankan multi-target pasar (kampus + kantor)', () => {
  const result = mapPreferensiToAi({
    targets: ['kampus', 'kantor'],
    maxSewa: 2500000,
  });

  assert.deepEqual(result.target_pasars, ['kampus', 'kantor']);
  assert.equal(result.target_pasar, 'campuran');
  assert.equal(result.budget_sewa_max, 2500000);
});

test('mapPreferensiToAi memetakan 1 target pasar secara tepat', () => {
  const result = mapPreferensiToAi({
    targets: ['kampus'],
    maxSewa: 3000000,
  });

  assert.deepEqual(result.target_pasars, ['kampus']);
  assert.equal(result.target_pasar, 'kampus');
});

test('mapAgentStepStatusToUi mendukung status warning, error, menunggu, dan ok', () => {
  assert.equal(mapAgentStepStatusToUi('ok'), 'selesai');
  assert.equal(mapAgentStepStatusToUi('warning'), 'warning');
  assert.equal(mapAgentStepStatusToUi('error'), 'error');
  assert.equal(mapAgentStepStatusToUi('menunggu'), 'menunggu');
});

test('serializeAgentStep tidak memalsukan duration_ms ketika tidak tersedia', () => {
  const serialized = serializeAgentStep({
    id: 1,
    urutan: 1,
    namaTool: 'load_context',
    status: 'ok',
    input: {},
    output: {},
    createdAt: new Date().toISOString(),
  });

  assert.equal(serialized.duration_ms, null);
});

test('computeCapitalMetrics mengembalikan BEP null ketika margin negatif', () => {
  const metrics = computeCapitalMetrics({
    items: [
      { tipe: 'awal', jumlah: 2000000 },
      { tipe: 'bulanan', jumlah: 1000000 },
    ],
    hargaJual: 10000,
    biayaPerPorsi: 12000,
    porsiPerHari: 30,
    hariJualPerBulan: 26,
  });

  assert.equal(metrics.bepTercapai, false);
  assert.equal(metrics.bepPorsiPerBulan, null);
  assert.equal(metrics.balikModalBulan, null);
});

test('computeCapitalMetrics menghitung BEP dengan benar ketika margin positif', () => {
  const metrics = computeCapitalMetrics({
    items: [
      { tipe: 'awal', jumlah: 2000000 },
      { tipe: 'bulanan', jumlah: 1500000 },
    ],
    hargaJual: 15000,
    biayaPerPorsi: 10000,
    porsiPerHari: 25,
    hariJualPerBulan: 26,
  });

  assert.equal(metrics.bepTercapai, true);
  assert.equal(metrics.bepPorsiPerBulan, 300);
});

test('buildCapitalWarnings mendeteksi kekurangan modal bulan pertama (skenario Rp3jt vs Rp5.05jt)', () => {
  const warnings = buildCapitalWarnings({
    modalUser: 3000000,
    modalAwal: 2550000,
    biayaBulanan: 2500000,
    hargaJual: 15000,
    biayaPerPorsi: 7000,
    sewaPerBulan: 2200000,
  });

  assert.equal(warnings.length >= 1, true);
  assert.match(warnings[0], /2\.050\.000/);
});

test('extractAiMeta membaca status Gemini dari langkah compose_reasoning', () => {
  const meta = extractAiMeta([
    { namaTool: 'load_context', input: {}, output: {} },
    {
      namaTool: 'compose_reasoning',
      input: { llm_used: true, provider: 'gemini', model: 'gemini-2.5-flash' },
      output: { mode: 'gemini_reasoning' },
    },
  ]);

  assert.equal(meta.llm_used, true);
  assert.equal(meta.provider, 'gemini');
  assert.equal(meta.model, 'gemini-2.5-flash');
  assert.equal(meta.mode, 'gemini_reasoning');
});

test('extractAiMeta mengembalikan fallback deterministik saat Gemini tidak dipakai', () => {
  const meta = extractAiMeta([
    {
      nama_tool: 'compose_reasoning',
      input: { llm_used: false, provider: 'gemini', model: 'gemini-2.5-flash', reason: 'GEMINI_API_KEY belum disetel' },
      output: { mode: 'template_deterministik' },
    },
  ]);

  assert.equal(meta.llm_used, false);
  assert.equal(meta.mode, 'template_deterministik');
  assert.equal(meta.fallback_reason, 'GEMINI_API_KEY belum disetel');
});
