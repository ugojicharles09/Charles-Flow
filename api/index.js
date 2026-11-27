import { connectDB } from '../server/config/db.js';
import { ensureConfiguredAdmin } from '../server/utils/seedDemo.js';
import { createExpressApp } from '../server/app.js';

let initialized = false;
let initPromise = null;

async function ensureReady() {
  if (initialized) return;
  if (!initPromise) {
    initPromise = connectDB()
      .then(() => ensureConfiguredAdmin())
      .then(() => {
        initialized = true;
      })
      .catch((err) => {
        initPromise = null;
        throw err;
      });
  }
  try {
    await initPromise;
  } catch (err) {
    console.error('Vercel DB initialization error:', err);
    throw Object.assign(
      new Error('Database connection unavailable. Please set MONGODB_URI in your Vercel environment variables.'),
      { statusCode: 503, expose: true }
    );
  }
}

const app = createExpressApp({
  ensureDbReady: ensureReady,
});

export default function handler(req, res) {
  return app(req, res);
}
