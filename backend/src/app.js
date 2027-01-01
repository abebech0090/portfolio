import './config/loadEnv.js';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import { randomBytes } from 'node:crypto';
import { getPool } from './config/database.js';
import contactRoutes from './routes/contactRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { postAnalyticsEvent, getPublicProfile, getPublicAsset } from './controllers/publicController.js';
import { listPublicCertificates } from './controllers/certificateController.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import rateLimit from 'express-rate-limit';

const app = express();
const configuredOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const PgSession = connectPgSimple(session);
const sessionSecret = process.env.SESSION_SECRET || randomBytes(32).toString('hex');
const analyticsLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});
if (!process.env.SESSION_SECRET) {
  console.warn('SESSION_SECRET is not configured; admin authentication is disabled.');
}

app.disable('x-powered-by');
app.set('trust proxy', (process.env.VERCEL || process.env.RENDER) ? 1 : false);
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || configuredOrigins.includes(origin)) {
      return callback(null, true);
    }
    console.warn('Request rejected: CORS_ORIGIN_DENIED');
    const error = new Error('Origin is not allowed by CORS.');
    error.code = 'CORS_ORIGIN_DENIED';
    return callback(error);
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'X-File-Name'],
  credentials: true,
}));
app.use(session({
  name: process.env.NODE_ENV === 'production' ? '__Host-portfolio_admin' : 'portfolio_admin',
  secret: sessionSecret,
  ...(process.env.DATABASE_URL ? {
    store: new PgSession({
      pool: getPool(),
      tableName: 'user_sessions',
      createTableIfMissing: false,
    }),
  } : {}),
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
    path: '/',
    maxAge: 8 * 60 * 60 * 1000,
  },
}));
app.use(express.json({ limit: '20kb' }));

app.get('/api/health', async (_req, res, next) => {
  try {
    await getPool().query('SELECT 1');
    return res.json({ data: { status: 'ok', database: 'connected' } });
  } catch (error) {
    return next(error);
  }
});

app.use('/api/projects', projectRoutes);
app.use('/api/contact', contactRoutes);
app.get('/api/profile', getPublicProfile);
app.get('/api/certificates', listPublicCertificates);
app.get('/api/assets/:key', getPublicAsset);
app.post('/api/analytics', analyticsLimiter, postAnalyticsEvent);
app.use('/api/admin', adminRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;
