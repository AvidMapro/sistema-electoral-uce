import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { ROOT_DIR } from './config/env.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createPublicRouter } from './routes/publicRoutes.js';
import { createVotingRouter } from './routes/votingRoutes.js';
import { createResultsRouter } from './routes/resultsRoutes.js';
import { createAdminRouter } from './routes/adminRoutes.js';

export function createApp(db) {
  const app = express();

  app.use(
    helmet({
      contentSecurityPolicy: false,
    })
  );
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'sistema-electoral-uce' });
  });

  app.use('/api/auth', createAuthRouter(db));
  app.use('/api', createPublicRouter(db));
  app.use('/api/votacion', createVotingRouter(db));
  app.use('/api/resultados', createResultsRouter(db));
  app.use('/api/admin', createAdminRouter(db));

  // Servir aplicación React compilada (para ejecución directa macOS y Windows)
  const distDir = path.join(ROOT_DIR, 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use((err, _req, res, _next) => {
    console.error('[API Error]', err);
    res.status(500).json({ error: 'Error interno del servidor.' });
  });

  return app;
}
