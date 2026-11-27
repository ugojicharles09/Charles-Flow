import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const runtimeJwtSecret = crypto.randomBytes(32).toString('hex');

export const env = {
  PORT: Number(process.env.PORT) || 3000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  MONGODB_URI: process.env.MONGODB_URI ? process.env.MONGODB_URI.trim() : '',
  JWT_SECRET: process.env.JWT_SECRET ? process.env.JWT_SECRET.trim() : runtimeJwtSecret,
  JWT_EXPIRES_IN: '7d',
  APP_URL: process.env.APP_URL ? process.env.APP_URL.trim() : '',
  ADMIN_EMAIL: process.env.ADMIN_EMAIL ? process.env.ADMIN_EMAIL.trim().toLowerCase() : '',
  ADMIN_INITIAL_PASSWORD: process.env.ADMIN_INITIAL_PASSWORD || '',
};
