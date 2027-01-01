const express = require('express');
const multer = require('multer');
const { encryptSecret, maskLast4 } = require('../../src/config/env');
const {
  getSupabaseAuthClient,
  requireSupabase
} = require('../../src/config/supabase');
const {
  isAllowedAdmin,
  requireAdmin,
  setAuthCookie,
  clearAuthCookie
} = require('../middleware/auth');
const { authLimiter } = require('../../src/middleware/security');
const cache = require('../../src/services/cache');
const { getInternalChatbotSettings, logAudit } = require('../../src/services/portfolioService');
const { uploadMediaFile } = require('../../src/services/storageService');
const {
  profileSchema,
  siteSettingsSchema,
  skillSchema,
  experienceSchema,
  projectSchema,
  educationSchema,
  publicationSchema,
  certificationSchema,
  serviceSchema,
  faqSchema,
  chatbotSettingsSchema,
  loginSchema,
  uuidSchema
} = require('../../src/utils/validators');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }
});

// ---------------- Auth ----------------
router.post('/api/auth/login', authLimiter, async (req, res) => {
  const authClient = getSupabaseAuthClient();
  if (!authClient) {
    return res.status(503).json({
      success: false,
      code: 'SUPABASE_NOT_CONFIGURED',
      message: 'Supabase is not configured. Add SUPABASE_URL and keys to .env first.'
    });
  }

  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid login credentials.'
    });
  }

  try {
    const { data, error } = await authClient.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password
    });

    if (error || !data || !data.session || !data.user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    if (!isAllowedAdmin(data.user)) {
      return res.status(403).json({
        success: false,
        message: 'This account is not authorized for admin access.'
      });
    }

    setAuthCookie(res, data.session.access_token);
    return res.json({
      success: true,
      user: {
        id: data.user.id,
        email: data.user.email
      }
    });
  } catch (err) {
    console.error('[Auth Login Error]', err.message);
    return res.status(500).json({ success: false, message: 'Login failed.' });
  }
});

router.post('/api/auth/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ success: true });
});

router.get('/api/auth/me', requireAdmin, (req, res) => {
  res.json({ success: true, user: req.adminUser });
});

// All routes below require verified admin auth
router.use('/api/admin', requireAdmin);

// ---------------- Dashboard Overview ----------------
router.get('/api/admin/overview', async (req, res, next) => {
  const supabase = requireSupabase(res);
  if (!supabase) return;

  try {
    const [
      projectsRes,
      skillsRes,
      expRes,
      eduRes,
      certRes,
      pubRes,
      faqRes,
      msgUnreadRes,
      auditRes,
      chatCountRes,
      chatTokensRes
    ] = await Promise.all([
      supabase.from('projects').select('*', { count: 'exact', head: true }),
      supabase.from('skills').select('*', { count: 'exact', head: true }),
      supabase.from('experiences').select('id,job_title,company,start_date,end_date,is_current').order('sort_order', { ascending: true }).limit(5),
      supabase.from('education').select('*', { count: 'exact', head: true }),
      supabase.from('certifications').select('*', { count: 'exact', head: true }),
      supabase.from('publications').select('*', { count: 'exact', head: true }),
      supabase.from('faqs').select('*', { count: 'exact', head: true }),
      supabase.from('contact_messages').select('*', { count: 'exact', head: true }).eq('is_read', false),
      supabase.from('admin_audit_logs').select('*').order('created_at', { ascending: false }).limit(8),
      supabase.from('chatbot_logs').select('*', { count: 'exact', head: true }),
      supabase.from('chatbot_logs').select('tokens_used,status').order('created_at', { ascending: false }).limit(100)
    ]);

    const recentChats = chatTokensRes.data || [];
    const totalTokensRecent = recentChats.reduce((acc, row) => acc + (row.tokens_used || 0), 0);

    res.json({
      success: true,
      data: {
        counts: {
          projects: projectsRes.count || 0,
          skills: skillsRes.count || 0,
          experiences: (expRes.data || []).length,
          education: eduRes.count || 0,
          certifications: certRes.count || 0,
          publications: pubRes.count || 0,
          faqs: faqRes.count || 0,
          unread_messages: msgUnreadRes.count || 0,
          chatbot_queries: chatCountRes.count || 0,
          chatbot_tokens_recent: totalTokensRecent
        },
        experiences: expRes.data || [],
        recent_updates: auditRes.data || []
      }
    });
  } catch (err) {
    next(err);
  }
});

// ---------------- File Upload (Supabase Storage) ----------------
router.post('/api/admin/upload', upload.single('file'), async (req, res) => {
  try {
    const folder = req.body.folder || 'misc';
    const result = await uploadMediaFile(req.file, folder);
    await logAudit(req.adminUser.email, 'upload', 'media', result.path, `Uploaded ${folder} asset`);
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(err.status || 500).json({
      success: false,
      message: err.message || 'Upload failed.'
    });
  }
});

// ---------------- Profile (singleton id=1) ----------------
router.get('/api/admin/profile', async (req, res, next) => {
  const supabase = requireSupabase(res);
  if (!supabase) return;
  try {
    const { data, error } = await supabase.from('profile').select('*').eq('id', 1).maybeSingle();
    if (error) throw new Error(error.message);
    res.json({ success: true, data: data || {} });
  } catch (err) {
    next(err);
  }
});

router.put('/api/admin/profile', async (req, res, next) => {
  const supabase = requireSupabase(res);
  if (!supabase) return;
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, message: parsed.error.issues[0]?.message || 'Validation failed.' });
  }
  try {
    const { data, error } = await supabase
      .from('profile')
      .upsert({ id: 1, ...parsed.data }, { onConflict: 'id' })
      .select()
      .single();
    if (error) throw new Error(error.message);
    cache.clearPortfolioCache();
    await logAudit(req.adminUser.email, 'update', 'profile', '1', `Updated profile (${parsed.data.full_name})`);
    res.json({ success: true, data, message: 'Profile saved successfully.' });
  } catch (err) {
    next(err);
  }
});

// ---------------- Website Settings (singleton id=1) ----------------
router.get('/api/admin/settings', async (req, res, next) => {
  const supabase = requireSupabase(res);
  if (!supabase) return;
  try {
    const { data, error } = await supabase.from('site_settings').select('*').eq('id', 1).maybeSingle();
    if (error) throw new Error(error.message);
    res.json({ success: true, data: data || {} });
  } catch (err) {
    next(err);
  }
});

router.put('/api/admin/settings', async (req, res, next) => {
  const supabase = requireSupabase(res);
  if (!supabase) return;
  const parsed = siteSettingsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, message: parsed.error.issues[0]?.message || 'Validation failed.' });
  }
  try {
    const { data, error } = await supabase
      .from('site_settings')
      .upsert({ id: 1, ...parsed.data }, { onConflict: 'id' })
      .select()
      .single();
    if (error) throw new Error(error.message);
    cache.clearPortfolioCache();
    await logAudit(req.adminUser.email, 'update', 'site_settings', '1', 'Updated website & SEO settings');
    res.json({ success: true, data, message: 'Website settings saved.' });
  } catch (err) {
    next(err);
  }
});

// ---------------- Chatbot Settings & Stats ----------------
router.get('/api/admin/chatbot', async (req, res, next) => {
  try {
    const settings = await getInternalChatbotSettings();
    if (!settings) return requireSupabase(res);

    // NEVER return raw or encrypted API key!
    res.json({
      success: true,
      data: {
        is_enabled: settings.is_enabled,
        bot_name: settings.bot_name,
        welcome_message: settings.welcome_message,
        model: settings.model,
        system_instructions: settings.system_instructions,
        suggested_questions: settings.suggested_questions || [],
        has_api_key: Boolean(settings.resolved_api_key),
        key_source: settings.key_source,
        api_key_last4:
          settings.api_key_last4 ||
          (settings.key_source === 'env' ? maskLast4(settings.resolved_api_key) : '')
      }
    });
  } catch (err) {
    next(err);
  }
});

router.put('/api/admin/chatbot', async (req, res, next) => {
  const supabase = requireSupabase(res);
  if (!supabase) return;

  const parsed = chatbotSettingsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, message: parsed.error.issues[0]?.message || 'Validation failed.' });
  }

  try {
    const updates = {
      id: 1,
      is_enabled: parsed.data.is_enabled,
      bot_name: parsed.data.bot_name,
      welcome_message: parsed.data.welcome_message,
      model: parsed.data.model,
      system_instructions: parsed.data.system_instructions,
      suggested_questions: parsed.data.suggested_questions
    };

    if (parsed.data.clear_api_key) {
      updates.encrypted_api_key = '';
      updates.api_key_last4 = '';
    } else if (parsed.data.api_key && parsed.data.api_key.trim().length > 0) {
      const cleanKey = parsed.data.api_key.trim();
      updates.encrypted_api_key = encryptSecret(cleanKey);
      updates.api_key_last4 = maskLast4(cleanKey);
    }

    const { error } = await supabase
      .from('chatbot_settings')
      .upsert(updates, { onConflict: 'id' });
    if (error) throw new Error(error.message);

    cache.clearPortfolioCache();
    await logAudit(req.adminUser.email, 'update', 'chatbot', '1', 'Updated AI chatbot configuration');

    const fresh = await getInternalChatbotSettings();
    res.json({
      success: true,
      message: 'Chatbot settings saved.',
      data: {
        is_enabled: fresh.is_enabled,
        bot_name: fresh.bot_name,
        welcome_message: fresh.welcome_message,
        model: fresh.model,
        system_instructions: fresh.system_instructions,
        suggested_questions: fresh.suggested_questions || [],
        has_api_key: Boolean(fresh.resolved_api_key),
        key_source: fresh.key_source,
        api_key_last4: fresh.api_key_last4 || (fresh.key_source === 'env' ? maskLast4(fresh.resolved_api_key) : '')
      }
    });
  } catch (err) {
    next(err);
  }
});

router.get('/api/admin/chatbot/stats', async (req, res, next) => {
  const supabase = requireSupabase(res);
  if (!supabase) return;

  try {
    const { data, error } = await supabase
      .from('chatbot_logs')
      .select('id,question_preview,model_used,tokens_used,latency_ms,status,created_at')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) throw new Error(error.message);
    const logs = data || [];
    const total = logs.length;
    const okCount = logs.filter((l) => l.status === 'ok').length;
    const errorCount = logs.filter((l) => l.status === 'error').length;
    const avgLatency =
      okCount > 0
        ? Math.round(
            logs.filter((l) => l.status === 'ok').reduce((s, l) => s + (l.latency_ms || 0), 0) /
              okCount
          )
        : 0;
    const totalTokens = logs.reduce((s, l) => s + (l.tokens_used || 0), 0);

    res.json({
      success: true,
      data: {
        recent_total: total,
        ok_count: okCount,
        error_count: errorCount,
        avg_latency_ms: avgLatency,
        total_tokens: totalTokens,
        logs
      }
    });
  } catch (err) {
    next(err);
  }
});

// ---------------- Contact Messages ----------------
router.get('/api/admin/messages', async (req, res, next) => {
  const supabase = requireSupabase(res);
  if (!supabase) return;
  try {
    const { data, error } = await supabase
      .from('contact_messages')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    res.json({ success: true, data: data || [] });
  } catch (err) {
    next(err);
  }
});

router.patch('/api/admin/messages/:id/read', async (req, res, next) => {
  const supabase = requireSupabase(res);
  if (!supabase) return;
  const idCheck = uuidSchema.safeParse(req.params.id);
  if (!idCheck.success) return res.status(400).json({ success: false, message: 'Invalid ID.' });
  try {
    const isRead = Boolean(req.body.is_read);
    const { error } = await supabase
      .from('contact_messages')
      .update({ is_read: isRead })
      .eq('id', idCheck.data);
    if (error) throw new Error(error.message);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/api/admin/messages/:id', async (req, res, next) => {
  const supabase = requireSupabase(res);
  if (!supabase) return;
  const idCheck = uuidSchema.safeParse(req.params.id);
  if (!idCheck.success) return res.status(400).json({ success: false, message: 'Invalid ID.' });
  try {
    const { error } = await supabase.from('contact_messages').delete().eq('id', idCheck.data);
    if (error) throw new Error(error.message);
    await logAudit(req.adminUser.email, 'delete', 'message', idCheck.data, 'Deleted contact message');
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

// ---------------- Generic CRUD Factory ----------------
function registerCrudRoutes(pathName, tableName, schema, labelField) {
  router.get(`/api/admin/${pathName}`, async (req, res, next) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;
    try {
      const { data, error } = await supabase
        .from(tableName)
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true });
      if (error) throw new Error(error.message);
      res.json({ success: true, data: data || [] });
    } catch (err) {
      next(err);
    }
  });

  router.post(`/api/admin/${pathName}`, async (req, res, next) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Validation failed.'
      });
    }
    try {
      const { data, error } = await supabase
        .from(tableName)
        .insert(parsed.data)
        .select()
        .single();
      if (error) throw new Error(error.message);
      cache.clearPortfolioCache();
      await logAudit(
        req.adminUser.email,
        'create',
        pathName,
        data.id,
        `Added ${pathName.slice(0, -1)}: ${data[labelField] || ''}`
      );
      res.status(201).json({ success: true, data, message: 'Created successfully.' });
    } catch (err) {
      next(err);
    }
  });

  router.put(`/api/admin/${pathName}/:id`, async (req, res, next) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;
    const idCheck = uuidSchema.safeParse(req.params.id);
    if (!idCheck.success) return res.status(400).json({ success: false, message: 'Invalid ID.' });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Validation failed.'
      });
    }
    try {
      const { data, error } = await supabase
        .from(tableName)
        .update(parsed.data)
        .eq('id', idCheck.data)
        .select()
        .single();
      if (error) throw new Error(error.message);
      cache.clearPortfolioCache();
      await logAudit(
        req.adminUser.email,
        'update',
        pathName,
        data.id,
        `Updated ${pathName.slice(0, -1)}: ${data[labelField] || ''}`
      );
      res.json({ success: true, data, message: 'Updated successfully.' });
    } catch (err) {
      next(err);
    }
  });

  router.patch(`/api/admin/${pathName}/:id/visibility`, async (req, res, next) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;
    const idCheck = uuidSchema.safeParse(req.params.id);
    if (!idCheck.success) return res.status(400).json({ success: false, message: 'Invalid ID.' });
    try {
      const isVisible = Boolean(req.body.is_visible);
      const { data, error } = await supabase
        .from(tableName)
        .update({ is_visible: isVisible })
        .eq('id', idCheck.data)
        .select()
        .single();
      if (error) throw new Error(error.message);
      cache.clearPortfolioCache();
      await logAudit(
        req.adminUser.email,
        'visibility',
        pathName,
        data.id,
        `${isVisible ? 'Shown' : 'Hidden'} ${pathName.slice(0, -1)}: ${data[labelField] || ''}`
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  });

  router.delete(`/api/admin/${pathName}/:id`, async (req, res, next) => {
    const supabase = requireSupabase(res);
    if (!supabase) return;
    const idCheck = uuidSchema.safeParse(req.params.id);
    if (!idCheck.success) return res.status(400).json({ success: false, message: 'Invalid ID.' });
    try {
      const { error } = await supabase.from(tableName).delete().eq('id', idCheck.data);
      if (error) throw new Error(error.message);
      cache.clearPortfolioCache();
      await logAudit(req.adminUser.email, 'delete', pathName, idCheck.data, `Deleted item from ${pathName}`);
      res.json({ success: true, message: 'Deleted successfully.' });
    } catch (err) {
      next(err);
    }
  });
}

registerCrudRoutes('projects', 'projects', projectSchema, 'title');
registerCrudRoutes('skills', 'skills', skillSchema, 'name');
registerCrudRoutes('experiences', 'experiences', experienceSchema, 'job_title');
registerCrudRoutes('education', 'education', educationSchema, 'degree');
registerCrudRoutes('publications', 'publications', publicationSchema, 'title');
registerCrudRoutes('certifications', 'certifications', certificationSchema, 'title');
registerCrudRoutes('services', 'services', serviceSchema, 'title');
registerCrudRoutes('faqs', 'faqs', faqSchema, 'question');

module.exports = router;
