const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { env } = require('../config/env');

function buildHelmet() {
  const storageOrigin = env.SUPABASE_URL
    ? (() => {
        try {
          return new URL(env.SUPABASE_URL).origin;
        } catch {
          return '';
        }
      })()
    : '';

  const imgSrc = [
    "'self'",
    'data:',
    'blob:',
    'https://cdn.jsdelivr.net',
    'https://cdn.simpleicons.org',
    'https://api.iconify.design',
    'https://*.supabase.co'
  ];
  if (storageOrigin && !imgSrc.includes(storageOrigin)) imgSrc.push(storageOrigin);

  return helmet({
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        // Allows the original Home.html scripts (AOS, jQuery, inline nav/init & onclick handlers)
        scriptSrc: [
          "'self'",
          "'unsafe-inline'",
          'https://unpkg.com',
          'https://code.jquery.com'
        ],
        scriptSrcAttr: ["'unsafe-inline'"],
        styleSrc: [
          "'self'",
          "'unsafe-inline'",
          'https://fonts.googleapis.com',
          'https://cdnjs.cloudflare.com',
          'https://unpkg.com'
        ],
        fontSrc: [
          "'self'",
          'data:',
          'https://fonts.gstatic.com',
          'https://cdnjs.cloudflare.com'
        ],
        imgSrc,
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"]
      }
    }
  });
}

function buildCors() {
  const allowed = new Set(
    env.APP_ORIGIN.split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  );

  // Use a function receiving (req, callback) so same-origin requests on Render / custom domains work cleanly
  return cors((req, callback) => {
    const origin = req.headers.origin;
    if (!origin || !env.isProd || allowed.has(origin)) {
      return callback(null, { origin: true, credentials: true });
    }

    try {
      const originHost = new URL(origin).host.toLowerCase();
      const requestHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
        .split(',')[0]
        .trim()
        .toLowerCase();
      if (requestHost && originHost === requestHost) {
        return callback(null, { origin: true, credentials: true });
      }
    } catch {
      // Fall through to reject malformed origin
    }

    return callback(new Error('CORS origin not allowed'));
  });
}

const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please slow down.' }
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many login attempts. Please try again later.' }
});

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Message limit reached. Please wait a few minutes.' }
});

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Chat rate limit reached. Please wait a moment and try again.' }
});

function errorHandler(err, req, res, _next) {
  if (err && err.message === 'CORS origin not allowed') {
    return res.status(403).json({ success: false, message: 'Forbidden origin.' });
  }
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ success: false, message: 'File exceeds maximum allowed size.' });
  }
  console.error('[Server Error]', err?.message || err);
  return res.status(err?.status || 500).json({
    success: false,
    message: env.isProd ? 'Internal server error.' : err?.message || 'Internal server error.'
  });
}

module.exports = {
  buildHelmet,
  buildCors,
  generalLimiter,
  authLimiter,
  contactLimiter,
  chatLimiter,
  errorHandler
};
