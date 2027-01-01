require('dotenv').config();
const path = require('path');
const express = require('express');
const compression = require('compression');
const cookieParser = require('cookie-parser');

const { env } = require('./src/config/env');
const { isSupabaseConfigured } = require('./src/config/supabase');
const {
  buildHelmet,
  buildCors,
  generalLimiter,
  errorHandler
} = require('./src/middleware/security');
const publicRoutes = require('./src/routes/public');
const adminRoutes = require('./dashboard/routes/admin');

const app = express();

app.set('trust proxy', 1);
app.use(buildHelmet());
app.use(buildCors());
app.use(compression());
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

const staticCacheOptions = {
  etag: true,
  setHeaders(res, filePath) {
    if (filePath.endsWith('.css') || filePath.endsWith('.js') || filePath.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-cache');
    } else if (env.isProd) {
      res.setHeader('Cache-Control', 'public, max-age=604800');
    }
  }
};

// Static assets with smart caching
app.use(
  '/admin/assets',
  express.static(path.join(__dirname, 'dashboard', 'public'), staticCacheOptions)
);
app.use(
  express.static(path.join(__dirname, 'static'), staticCacheOptions)
);

// Rate limit API endpoints
app.use('/api', generalLimiter);

// API routes
app.use(publicRoutes);
app.use(adminRoutes);

// Page routes
app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'Home.html'));
});

app.get('/admin', (_req, res) => {
  res.sendFile(path.join(__dirname, 'dashboard', 'views', 'Admin.html'));
});

app.get('/admin/{*splat}', (_req, res) => {
  res.sendFile(path.join(__dirname, 'dashboard', 'views', 'Admin.html'));
});

// 404 fallback
app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ success: false, message: 'API endpoint not found.' });
  }
  return res.status(404).sendFile(path.join(__dirname, 'views', 'Home.html'));
});

app.use(errorHandler);

app.listen(env.PORT, () => {
  console.log(`Portfolio platform running on http://localhost:${env.PORT}`);
  console.log(`Admin dashboard: http://localhost:${env.PORT}/admin`);
  console.log(
    `Supabase status: ${isSupabaseConfigured() ? 'Configured' : 'Pending .env credentials'}`
  );
});
