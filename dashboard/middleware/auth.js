const { env } = require('../../src/config/env');
const { getSupabaseAdmin } = require('../../src/config/supabase');

const ACCESS_COOKIE = 'portfolio_admin_token';

function isAllowedAdmin(user) {
  if (!user || !user.email) return false;
  const email = user.email.toLowerCase();
  const role = user.app_metadata && user.app_metadata.role;
  if (role === 'admin') return true;
  if (env.ADMIN_EMAILS.length > 0) {
    return env.ADMIN_EMAILS.includes(email);
  }
  // Strict safe default: if ADMIN_EMAILS isn't configured, require explicit app_metadata.role === 'admin'
  return false;
}

function extractToken(req) {
  const cookieToken = req.cookies && req.cookies[ACCESS_COOKIE];
  if (cookieToken) return cookieToken;
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return '';
}

async function requireAdmin(req, res, next) {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return res.status(503).json({
      success: false,
      code: 'SUPABASE_NOT_CONFIGURED',
      message: 'Supabase is not configured. Complete .env setup first.'
    });
  }

  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ success: false, message: 'Authentication required.' });
  }

  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data || !data.user) {
      return res.status(401).json({ success: false, message: 'Session expired or invalid.' });
    }
    if (!isAllowedAdmin(data.user)) {
      return res.status(403).json({
        success: false,
        message: 'Your account is not authorized to access the admin dashboard.'
      });
    }
    req.adminUser = {
      id: data.user.id,
      email: data.user.email
    };
    return next();
  } catch {
    return res.status(401).json({ success: false, message: 'Authentication failed.' });
  }
}

function setAuthCookie(res, token) {
  res.cookie(ACCESS_COOKIE, token, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60, // 1 hour (Supabase access token TTL)
    path: '/'
  });
}

function clearAuthCookie(res) {
  res.clearCookie(ACCESS_COOKIE, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'lax',
    path: '/'
  });
}

module.exports = {
  ACCESS_COOKIE,
  isAllowedAdmin,
  requireAdmin,
  setAuthCookie,
  clearAuthCookie
};
