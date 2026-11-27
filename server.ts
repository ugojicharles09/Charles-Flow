import fs from 'fs';
import path from 'path';
import express from 'express';
import { env } from './server/config/env.js';
import { connectDB } from './server/config/db.js';
import { ensureConfiguredAdmin } from './server/utils/seedDemo.js';
import { createExpressApp } from './server/app.js';

let dbError: Error | null = null;
const dbReadyPromise = connectDB()
  .then(() => ensureConfiguredAdmin())
  .catch((err: unknown) => {
    dbError = err instanceof Error ? err : new Error(String(err));
    console.error('Database initialization error:', dbError.message || dbError);
  });

async function startServer() {
  const app = createExpressApp({
    ensureDbReady: async () => {
      await dbReadyPromise;
      if (dbError) {
        const err = Object.assign(
          new Error(
            'Database connection unavailable. Please set MONGODB_URI in your environment variables.'
          ),
          { statusCode: 503, expose: true }
        );
        throw err;
      }
    },
  });

  if (env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        return next();
      }
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        return res.sendFile(indexFile);
      }
      return res.status(404).send('Build output not found. Run "npm run build" first.');
    });
  }

  app.listen(env.PORT, '0.0.0.0', () => {
    console.log(`Charlex Flow server listening on http://0.0.0.0:${env.PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Charlex Flow server:', err);
  process.exit(1);
});
