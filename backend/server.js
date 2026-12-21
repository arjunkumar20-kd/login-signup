import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import healthRouter from './routes/health.js';
import profileRouter from './routes/profile.js';
import { assertSupabaseConfig } from './lib/supabase.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load secrets from the project root .env first, then backend/.env if present.
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '.env') });

try {
  assertSupabaseConfig();
} catch (err) {
  console.error(`[config] ${err.message}`);
  console.error('[config] Copy .env.example to .env in the project root and fill in your Supabase keys.');
}

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// Comma-separated list of allowed frontend origins. Empty means "allow all",
// which is handy for local development. Set FRONTEND_URL in production.
const allowedOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.disable('x-powered-by');
app.use(
  cors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : '*',
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(express.json({ limit: '10kb' }));

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// API routes
app.use('/api/health', healthRouter);
app.use('/api/profile', profileRouter);

// Unknown API routes always answer with JSON.
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

// Serve the built frontend (frontend/dist) when it exists. This lets you deploy
// the whole app as one Node service.
const distDir = path.resolve(__dirname, '../frontend/dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/', (req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.json({
      status: 'ok',
      message: 'Auth API is running. In development, open the frontend dev server (http://localhost:3000).',
    });
  });
}

// Central error handler
app.use((err, req, res, next) => {
  console.error('[error]', err);
  const status = Number(err.status) || 500;
  const message = status < 500 && err.expose ? err.message : 'Internal server error.';
  res.status(status).json({ error: message });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Auth API listening on http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
});
