const { createClient } = require('@supabase/supabase-js');
const { env } = require('./env');

let adminClient = null;
let authClient = null;

function isSupabaseConfigured() {
  return Boolean(
    env.SUPABASE_URL &&
    env.SUPABASE_SERVICE_ROLE_KEY &&
    env.SUPABASE_URL.startsWith('http')
  );
}

function getSupabaseAdmin() {
  if (!isSupabaseConfigured()) return null;
  if (!adminClient) {
    adminClient = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });
  }
  return adminClient;
}

function getSupabaseAuthClient() {
  const key = env.SUPABASE_ANON_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
  if (!env.SUPABASE_URL || !key || !env.SUPABASE_URL.startsWith('http')) return null;
  if (!authClient) {
    authClient = createClient(env.SUPABASE_URL, key, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });
  }
  return authClient;
}

function requireSupabase(res) {
  const client = getSupabaseAdmin();
  if (!client) {
    res.status(503).json({
      success: false,
      code: 'SUPABASE_NOT_CONFIGURED',
      message:
        'Database is not configured yet. Please add SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY to your .env file and run supabase/schema.sql.'
    });
    return null;
  }
  return client;
}

module.exports = {
  isSupabaseConfigured,
  getSupabaseAdmin,
  getSupabaseAuthClient,
  requireSupabase
};
