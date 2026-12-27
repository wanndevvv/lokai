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
app.get('/api/docs.json', (_req, res) => {
  res.json(openapiSpec);
});
app.use(
  '/api/docs',
  swaggerUi.serve,
  swaggerUi.setup(openapiSpec, {
    customSiteTitle: 'LOKAI Backend API Docs',
    swaggerOptions: {
      persistAuthorization: true,
    },
  }),
);

// Liveness check (selalu 200 selama proses Express hidup)
app.get('/api/health/live', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'lokai-backend' });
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

const server = app.listen(env.port, () => {
  console.log(`LOKAI Backend berjalan di http://localhost:${env.port}`);
  console.log(`Swagger UI tersedia di http://localhost:${env.port}/api/docs`);
});

process.on('SIGINT', async () => {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
});
