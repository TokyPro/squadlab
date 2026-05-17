import './lib/env.js'; // Validate env first
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { rateLimit } from 'express-rate-limit';
import { env } from './lib/env.js';
import { redis } from './lib/redis.js';
import { prisma } from './db/client.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRouter from './routes/auth.js';
import membersRouter from './routes/members.js';
import projectsRouter from './routes/projects.js';
import dashboardRouter from './routes/dashboard.js';
import aiRouter from './routes/ai.js';
import reportsRouter from './routes/reports.js';
import exportsRouter from './routes/exports.js';
import { startWeeklyJob } from './services/weeklyJob.js';

const app = express();

// ─── MIDDLEWARE ──────────────────────────────────────────
app.use(helmet());
app.use(compression());
app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
app.use(express.json({ limit: '1mb' }));

// Global rate limit
app.use(
  rateLimit({
    windowMs: 60 * 1000,
    max: 200,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, error: 'Trop de requêtes' },
  }),
);

// ─── HEALTH ─────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── ROUTES ─────────────────────────────────────────────
app.use('/auth', authRouter);
app.use('/members', membersRouter);
app.use('/projects', projectsRouter);
app.use('/dashboard', dashboardRouter);
app.use('/ai', aiRouter);
app.use('/reports', reportsRouter);
app.use('/exports', exportsRouter);

// ─── ERROR HANDLER ───────────────────────────────────────
app.use(errorHandler);

// ─── START ───────────────────────────────────────────────
async function start() {
  try {
    await redis.connect();
    console.log('✅ Redis connected');
  } catch {
    console.warn('⚠️  Redis not available — running without cache');
  }

  await prisma.$connect();
  console.log('✅ Database connected');

  startWeeklyJob();

  app.listen(env.PORT, () => {
    console.log(`🚀 Squad Lab API running on http://localhost:${env.PORT}`);
    console.log(`   Environment: ${env.NODE_ENV}`);
  });
}

start().catch((err) => {
  console.error('Failed to start:', err);
  process.exit(1);
});
