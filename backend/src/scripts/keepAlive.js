import 'dotenv/config';
import { prisma } from '../config/db.js';

const INTERVAL_MS = Number(process.env.KEEPALIVE_INTERVAL_MS || 4 * 60 * 1000); // default 4 menit

async function ping() {
  const start = performance.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    const ms = Math.round(performance.now() - start);
    console.log(`[keep-alive ${new Date().toISOString()}] Neon DB aktif (${ms}ms)`);
  } catch (err) {
    console.error(`[keep-alive ${new Date().toISOString()}] Ping gagal:`, err.message);
  }
}

console.log(
  `Menjalankan keep-alive Neon DB setiap ${Math.round(INTERVAL_MS / 1000)} detik. ` +
    `Gunakan hanya saat sesi testing/demo agar kuota Free Tier tetap hemat. Tekan Ctrl+C untuk berhenti.`,
);

await ping();
const timer = setInterval(ping, INTERVAL_MS);

process.on('SIGINT', async () => {
  clearInterval(timer);
  await prisma.$disconnect();
  console.log('Keep-alive dihentikan.');
  process.exit(0);
});
