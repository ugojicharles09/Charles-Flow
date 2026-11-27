import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Business } from '../models/Business.js';

export const SESSION_COOKIE_NAME = 'cf_session';

export function signToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      businessId: user.businessId ? String(user.businessId) : null,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

function buildCookieFlags(req) {
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const isHttps = Boolean(req.secure || forwardedProto === 'https');
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const isIframeOrRunApp =
    req.headers['sec-fetch-dest'] === 'iframe' || host.endsWith('.run.app');

  if (!isHttps) {
    return ['SameSite=Lax'];
  }
  if (isIframeOrRunApp) {
    return ['Secure', 'SameSite=None', 'Partitioned'];
  }
  return ['Secure', 'SameSite=Lax'];
}

export function setSessionCookie(req, res, token) {
  const cookieParts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${7 * 24 * 60 * 60}`,
    ...buildCookieFlags(req),
  ];

  res.setHeader('Set-Cookie', cookieParts.join('; '));
}

export function clearSessionCookie(req, res) {
  const cookieParts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    ...buildCookieFlags(req),
  ];

  res.setHeader('Set-Cookie', cookieParts.join('; '));
}

function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader) return cookies;
  cookieHeader.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > -1) {
      const key = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();
      cookies[key] = decodeURIComponent(val);
    }
  });
  return cookies;
}

export async function protect(req, res, next) {
  try {
    let token = '';
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else {
      const cookies = parseCookies(req.headers.cookie);
      if (cookies[SESSION_COOKIE_NAME]) {
        token = cookies[SESSION_COOKIE_NAME];
        // CSRF protection for cookie-authenticated state-changing requests
        if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
          const hasCustomHeader = req.headers['x-requested-with'] === 'XMLHttpRequest';
          const origin = req.headers.origin;
          const host = req.headers['x-forwarded-host'] || req.headers.host;
          const originMatchesHost = origin && host && origin.includes(host);
          if (!hasCustomHeader && !originMatchesHost) {
            return res.status(403).json({ message: 'Forbidden: CSRF verification failed' });
          }
        }
      }
    }

    if (!token) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const decoded = jwt.verify(token, env.JWT_SECRET);
    const user = await User.findById(decoded.sub);
    if (!user) {
      return res.status(401).json({ message: 'Account not found' });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({
        message: 'Your account has been suspended. Please contact platform support.',
      });
    }

    let business = null;
    if (user.businessId) {
      business = await Business.findById(user.businessId);
      if (business && business.status === 'suspended' && user.role !== 'admin') {
        return res.status(403).json({
          message: 'Your business workspace has been suspended by an administrator.',
        });
      }
    }

    req.user = user;
    req.business = business;
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired session' });
  }
}

export function requireBusiness(req, res, next) {
  if (!req.user?.businessId || !req.business) {
    return res.status(403).json({ message: 'No active business workspace associated with this account' });
  }
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied: insufficient permissions' });
    }
    next();
  };
}
