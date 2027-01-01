const express = require('express');
const { Resend } = require('resend');
const { env } = require('../config/env');
const { getSupabaseAdmin, isSupabaseConfigured } = require('../config/supabase');
const { getPublicPortfolio } = require('../services/portfolioService');
const { askPortfolioChatbot } = require('../services/geminiService');
const { contactLimiter, chatLimiter } = require('../middleware/security');
const { contactSchema, chatRequestSchema, escapeHtml } = require('../utils/validators');

const router = express.Router();
const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

router.get('/api/health', async (_req, res) => {
  const configured = isSupabaseConfigured();
  let dbOk = false;
  if (configured) {
    try {
      const supabase = getSupabaseAdmin();
      const { error } = await supabase.from('profile').select('id').limit(1);
      dbOk = !error;
    } catch {
      dbOk = false;
    }
  }
  res.json({
    success: true,
    status: 'ok',
    supabaseConfigured: configured,
    databaseConnected: dbOk,
    emailConfigured: Boolean(resend && env.EMAIL_USER),
    timestamp: new Date().toISOString()
  });
});

router.get('/api/portfolio', async (_req, res, next) => {
  try {
    const data = await getPublicPortfolio();
    res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

async function handleContactSubmission(req, res) {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid contact form input.'
    });
  }

  const { name, email, msg } = parsed.data;
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeMsg = escapeHtml(msg).replace(/\r?\n/g, '<br>');

  let savedToDb = false;
  let emailSent = false;

  // Save in Supabase for viewing inside /admin -> Messages
  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      const { error } = await supabase.from('contact_messages').insert({
        name,
        email,
        message: msg
      });
      if (!error) savedToDb = true;
    } catch (dbErr) {
      console.error('[Contact DB Error]', dbErr.message);
    }
  }

  // Send email notification via Resend
  if (resend && env.EMAIL_USER) {
    try {
      const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
        <title>New Portfolio Message</title>
      </head>
      <body style="margin:0; padding:0; background-color:#0b0d10; font-family:Inter, Arial, sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#0b0d10; padding:40px 16px;">
          <tr>
            <td align="center">
              <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px; width:100%; background-color:#12151c; border-radius:14px; overflow:hidden; border:1px solid #232834;">
                <tr>
                  <td style="background:#08090c; padding:24px 32px; border-bottom:2px solid #9AD85D;">
                    <span style="color:#fff; font-size:18px; font-weight:700;">Portfolio Contact</span>
                    <span style="float:right; color:#9AD85D; font-size:13px; font-weight:600;">New Inquiry</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding:32px;">
                    <h2 style="color:#fff; margin:0 0 8px;">New message from <span style="color:#9AD85D;">${safeName}</span></h2>
                    <p style="color:#9ca3af; margin:0 0 24px; font-size:14px;">Submitted through your portfolio contact form.</p>
                    <table width="100%" style="background:#181c24; border:1px solid #252b38; border-radius:10px;">
                      <tr><td style="padding:12px 16px; color:#e5e7eb;"><strong style="color:#9AD85D;">Name:</strong> ${safeName}</td></tr>
                      <tr><td style="padding:12px 16px; color:#e5e7eb; border-top:1px solid #252b38;"><strong style="color:#9AD85D;">Email:</strong> ${safeEmail}</td></tr>
                    </table>
                    <table width="100%" style="background:#181c24; border:1px solid #252b38; border-radius:10px; margin-top:16px;">
                      <tr>
                        <td style="padding:18px 16px;">
                          <div style="color:#9AD85D; font-size:12px; text-transform:uppercase; letter-spacing:1px; margin-bottom:8px;">Message</div>
                          <div style="color:#e5e7eb; line-height:1.65; font-size:14px;">${safeMsg}</div>
                        </td>
                      </tr>
                    </table>
                    <div style="margin-top:24px;">
                      <a href="mailto:${encodeURIComponent(email)}" style="display:inline-block; padding:11px 22px; background:#9AD85D; color:#08090c; font-weight:600; text-decoration:none; border-radius:999px; font-size:14px;">Reply to ${safeName}</a>
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>`;

      await resend.emails.send({
        from: env.RESEND_FROM,
        to: env.EMAIL_USER,
        replyTo: email,
        subject: `New Portfolio Message from ${name}`,
        html
      });
      emailSent = true;
    } catch (mailErr) {
      console.error('[Resend Error]', mailErr.message);
    }
  }

  if (!emailSent && !savedToDb) {
    return res.status(500).json({
      success: false,
      message: 'Message delivery failed. Please try again later.'
    });
  }

  return res.status(200).json({
    success: true,
    message: 'Message delivered successfully!'
  });
}

router.post('/api/contact', contactLimiter, handleContactSubmission);
router.post('/sendEmail', contactLimiter, handleContactSubmission); // backward compatibility

router.post('/api/chat', chatLimiter, async (req, res) => {
  const parsed = chatRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid chat request.'
    });
  }

  try {
    const result = await askPortfolioChatbot(parsed.data);
    return res.json({ success: true, ...result });
  } catch (err) {
    return res.status(err.status || 500).json({
      success: false,
      message: err.message || 'Unable to process chat request right now.'
    });
  }
});

module.exports = router;
