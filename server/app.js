import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { sanitizeObject } from './utils/validators.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import businessRoutes from './routes/businessRoutes.js';
import customerRoutes from './routes/customerRoutes.js';
import productRoutes from './routes/productRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import invoiceRoutes from './routes/invoiceRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import uploadRoutes, { UPLOAD_DIR } from './routes/uploadRoutes.js';
import { getExchangeRates, SUPPORTED_CURRENCIES } from './utils/currencies.js';

function buildExplicitOriginSet() {
  const origins = new Set();
  const candidates = [
    env.APP_URL,
    ...(process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(',') : []),
  ];
  for (const item of candidates) {
    const clean = String(item || '').trim().replace(/\/+$/, '');
    if (clean) origins.add(clean);
  }
  return origins;
}

function isOriginAllowed(origin, req, explicitOrigins) {
  if (!origin) return true;

  let parsed;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }

  // Always allow same-origin requests across any deployment domain (Render, Railway, Vercel, custom domains)
  const reqHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  if (reqHost && parsed.host.toLowerCase() === reqHost) {
    return true;
  }

  // Allow local development on any port
  if (['localhost', '127.0.0.1', '::1', '[::1]'].includes(parsed.hostname)) {
    return true;
  }

  // Allow Google AI Studio preview & shared URLs
  if (parsed.hostname.endsWith('.run.app')) {
    return true;
  }

  // Allow explicitly configured origins (APP_URL / CORS_ORIGINS)
  const normalizedOrigin = `${parsed.protocol}//${parsed.host}`;
  if (explicitOrigins.has(normalizedOrigin)) {
    return true;
  }

  return false;
}

export function createExpressApp(options = {}) {
  const { ensureDbReady } = options;
  const app = express();
  app.set('trust proxy', 1);

  const explicitOrigins = buildExplicitOriginSet();

  app.use(
    cors((req, callback) => {
      const origin = req.headers.origin;
      if (isOriginAllowed(origin, req, explicitOrigins)) {
        return callback(null, { origin: true, credentials: true });
      }
      return callback(null, { origin: false });
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // Sanitize incoming payloads against NoSQL operator injection
  app.use((req, res, next) => {
    if (req.body && typeof req.body === 'object') {
      req.body = sanitizeObject(req.body);
    }
    next();
  });

  app.use('/uploads', express.static(UPLOAD_DIR));

  app.get('/api/health', (req, res) => {
    const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
    res.json({
      ok: true,
      service: 'charlex-flow',
      db: states[mongoose.connection.readyState] || 'unknown',
    });
  });

  // Ensure DB is initialized before handling API endpoints
  if (typeof ensureDbReady === 'function') {
    app.use('/api', async (req, res, next) => {
      if (req.path === '/health' || req.path === '/rates') {
        return next();
      }
      try {
        await ensureDbReady();
        return next();
      } catch (err) {
        return next(err);
      }
    });
  }

  app.get('/api/rates', async (req, res) => {
    const data = await getExchangeRates();
    res.json({
      base: 'USD',
      currencies: SUPPORTED_CURRENCIES,
      ...data,
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/business', businessRoutes);
  app.use('/api/customers', customerRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/bookings', bookingRoutes);
  app.use('/api/invoices', invoiceRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/uploads', uploadRoutes);

  app.use('/api/*', notFoundHandler);
  app.use(errorHandler);

  return app;
}
