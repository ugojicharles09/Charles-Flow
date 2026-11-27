import express from 'express';
import cors from 'cors';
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

export function createExpressApp() {
  const app = express();
  app.set('trust proxy', 1);

  const allowedOrigins = new Set([
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    ...(env.APP_URL ? [env.APP_URL.replace(/\/+$/, '')] : []),
  ]);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (allowedOrigins.has(origin) || origin.endsWith('.run.app')) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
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
    res.json({ ok: true, service: 'charlex-flow' });
  });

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
