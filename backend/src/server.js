import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import { prisma } from './config/db.js';
import { checkAiHealth } from './services/aiClient.js';
import { openapiSpec } from './docs/openapi.js';
import masterRoutes from './routes/masterRoutes.js';
import analysisRoutes from './routes/analysisRoutes.js';
import capitalRoutes from './routes/capitalRoutes.js';

const app = express();

// CORS
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.corsOrigins.includes('*') || env.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  }),
);

app.use(express.json({ limit: '2mb' }));

// Root info
app.get('/', (_req, res) => {
  res.json({
    service: 'lokai-backend',
    status: 'ok',
    docs: '/api/docs',
    openapi_json: '/api/docs.json',
    health: '/api/health',
  });
});

// Swagger UI & OpenAPI JSON
function buildOpenApiForRequest(req) {
  const proto = (req.headers['x-forwarded-proto'] || req.protocol || 'http').split(',')[0].trim();
  const host = req.headers['x-forwarded-host'] || req.get('host') || `localhost:${env.port}`;
  return {
    ...openapiSpec,
    servers: [
      {
        url: `${proto}://${host}`,
        description: 'Current Server',
      },
    ],
  };
}

app.get('/api/docs.json', (req, res) => {
  res.json(buildOpenApiForRequest(req));
});
app.use(
  '/api/docs',
  swaggerUi.serve,
  (req, res, next) =>
    swaggerUi.setup(buildOpenApiForRequest(req), {
      customSiteTitle: 'LOKAI Backend API Docs',
      swaggerOptions: {
        persistAuthorization: true,
      },
    })(req, res, next),
);

// Liveness check (selalu 200 selama proses Express hidup)
app.get('/api/health/live', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'lokai-backend' });
});

// Database warm-up endpoint (dipanggil ringan saat user membuka landing page)
app.get('/api/health/warmup', async (_req, res) => {
  const start = performance.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return res.status(200).json({
      status: 'ok',
      database: 'ready',
      latency_ms: Math.round(performance.now() - start),
    });
  } catch (err) {
    // Retry 1x untuk menangani transisi cold-start Neon
    try {
      await new Promise((r) => setTimeout(r, 800));
      await prisma.$queryRaw`SELECT 1`;
      return res.status(200).json({
        status: 'ok',
        database: 'ready',
        retried: true,
        latency_ms: Math.round(performance.now() - start),
      });
    } catch (retryErr) {
      return res.status(503).json({
        status: 'error',
        database: 'unavailable',
        error: retryErr.message || err.message,
      });
    }
  }
});

// Readiness / Health Check (Backend + Neon DB + AI Service)
app.get('/api/health', async (_req, res) => {
  let dbStatus = { connected: false };
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = { connected: true };
  } catch (err) {
    dbStatus = { connected: false, error: err.message };
  }

  const aiStatus = await checkAiHealth();
  const overallOk = dbStatus.connected && aiStatus.reachable;

  res.status(overallOk ? 200 : 503).json({
    status: overallOk ? 'ok' : 'degraded',
    service: 'lokai-backend',
    database: dbStatus,
    ai_service: aiStatus,
  });
});

// API Routes
app.use('/api/master', masterRoutes);
app.use('/api/analyses', analysisRoutes);
app.use('/api/capital-plan', capitalRoutes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    error: `Endpoint tidak ditemukan: ${req.method} ${req.originalUrl}`,
    docs: '/api/docs',
  });
});

// Global Error Handler
app.use((err, _req, res, _next) => {
  console.error('[LOKAI Backend Error]', err);
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    error: err.message || 'Terjadi kesalahan internal pada server',
  });
});

export default app;

if (!process.env.VERCEL) {
  const server = app.listen(env.port, () => {
    console.log(`LOKAI Backend berjalan di http://localhost:${env.port}`);
    console.log(`Swagger UI tersedia di http://localhost:${env.port}/api/docs`);

    // Startup warm-up agar Neon DB langsung bangun saat backend menyala
    const start = performance.now();
    prisma.$queryRaw`SELECT 1`
      .then(() => {
        console.log(`[Neon DB] Ready (${Math.round(performance.now() - start)}ms)`);
      })
      .catch((err) => {
        console.warn(`[Neon DB] Warm-up awal gagal (akan dicoba lagi saat request): ${err.message}`);
      });
  });

  process.on('SIGINT', async () => {
    server.close();
    await prisma.$disconnect();
    process.exit(0);
  });
}
