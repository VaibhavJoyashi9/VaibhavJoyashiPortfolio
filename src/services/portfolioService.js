const fs = require('fs');
const path = require('path');
const { getSupabaseAdmin } = require('../config/supabase');
const { env, decryptSecret } = require('../config/env');
const cache = require('./cache');
const { getResumeText } = require('./resumeService');

const PUBLIC_CACHE_TTL_MS = 60_000; // 1 min (immediately invalidated on admin edits)

const DEFAULT_BOT_PUBLIC = {
  is_enabled: true,
  bot_name: 'ZOZO',
  welcome_message:
    "Hi! I'm **ZOZO**, Vaibhav's cute AI robot guide. Ask me anything about his skills, projects, experience, education, publication, or certifications!",
  suggested_questions: [
    'What technologies does Vaibhav know?',
    'Tell me about his best projects',
    'What is his work experience?',
    'How can I contact Vaibhav?'
  ]
};

async function getPublicPortfolio() {
  const cached = cache.get('public_portfolio');
  if (cached) return cached;

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return {
      configured: false,
      profile: null,
      settings: null,
      skills: [],
      experiences: [],
      projects: [],
      education: [],
      publications: [],
      certifications: [],
      achievements: [],
      services: [],
      faqs: [],
      chatbot: { ...DEFAULT_BOT_PUBLIC }
    };
  }

  const [
    profileRes,
    settingsRes,
    skillsRes,
    expRes,
    projRes,
    eduRes,
    pubRes,
    certRes,
    svcRes,
    faqRes,
    botRes
  ] = await Promise.all([
    supabase.from('profile').select('*').eq('id', 1).maybeSingle(),
    supabase.from('site_settings').select('*').eq('id', 1).maybeSingle(),
    supabase
      .from('skills')
      .select('id,name,category,proficiency,icon_url,show_in_marquee,sort_order')
      .eq('is_visible', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
    supabase
      .from('experiences')
      .select('id,job_title,company,location,employment_type,start_date,end_date,is_current,description,contributions,tech_stack,certificate_url,certificate_title,sort_order')
      .eq('is_visible', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false }),
    supabase
      .from('projects')
      .select('id,title,title_highlight,summary,image_url,image_fit,tech_stack,github_url,live_url,period_label,is_featured,sort_order')
      .eq('is_visible', true)
      .order('is_featured', { ascending: false })
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false }),
    supabase
      .from('education')
      .select('id,degree,institution,university,period_label,score_label,description,sort_order')
      .eq('is_visible', true)
      .order('sort_order', { ascending: true }),
    supabase
      .from('publications')
      .select('id,title,published_date,journal,domain,technologies,description,paper_url,certificate_url,certificate_title,sort_order')
      .eq('is_visible', true)
      .order('sort_order', { ascending: true }),
    supabase
      .from('certifications')
      .select('id,title,issuer,issued_date,entry_type,description,image_url,credential_url,sort_order')
      .eq('is_visible', true)
      .order('sort_order', { ascending: true }),
    supabase
      .from('services')
      .select('id,title,description,icon_name,sort_order')
      .eq('is_visible', true)
      .order('sort_order', { ascending: true }),
    supabase
      .from('faqs')
      .select('id,question,answer,sort_order')
      .eq('is_visible', true)
      .order('sort_order', { ascending: true }),
    // NEVER select encrypted_api_key or system_instructions in public payload!
    supabase
      .from('chatbot_settings')
      .select('is_enabled,bot_name,welcome_message,suggested_questions')
      .eq('id', 1)
      .maybeSingle()
  ]);

  const errors = [
    profileRes.error,
    settingsRes.error,
    skillsRes.error,
    expRes.error,
    projRes.error,
    eduRes.error,
    pubRes.error,
    certRes.error,
    svcRes.error,
    faqRes.error,
    botRes.error
  ].filter(Boolean);

  if (errors.length > 0) {
    throw new Error(`Database query failed: ${errors[0].message}`);
  }

  const allCerts = certRes.data || [];
  const certifications = allCerts.filter((c) => c.entry_type !== 'achievement');
  const achievements = allCerts.filter((c) => c.entry_type === 'achievement');

  const payload = {
    configured: true,
    profile: profileRes.data || null,
    settings: settingsRes.data || null,
    skills: skillsRes.data || [],
    experiences: expRes.data || [],
    projects: projRes.data || [],
    education: eduRes.data || [],
    publications: pubRes.data || [],
    certifications,
    achievements,
    services: svcRes.data || [],
    faqs: faqRes.data || [],
    chatbot: botRes.data || { ...DEFAULT_BOT_PUBLIC },
    fetched_at: new Date().toISOString()
  };

  cache.set('public_portfolio', payload, PUBLIC_CACHE_TTL_MS);
  return payload;
}

async function getInternalChatbotSettings() {
  const cached = cache.get('chatbot_settings_internal');
  if (cached) return cached;

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    // Allow ZOZO to operate securely from .env before Supabase credentials are connected
    return {
      is_enabled: true,
      bot_name: DEFAULT_BOT_PUBLIC.bot_name,
      welcome_message: DEFAULT_BOT_PUBLIC.welcome_message,
      model: env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
      system_instructions: '',
      encrypted_api_key: '',
      api_key_last4: '',
      suggested_questions: DEFAULT_BOT_PUBLIC.suggested_questions,
      resolved_api_key: env.GEMINI_API_KEY || '',
      key_source: env.GEMINI_API_KEY ? 'env' : 'none'
    };
  }

  const { data, error } = await supabase
    .from('chatbot_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  if (error) throw new Error(error.message);

  const settings = data || {
    is_enabled: true,
    bot_name: DEFAULT_BOT_PUBLIC.bot_name,
    welcome_message: DEFAULT_BOT_PUBLIC.welcome_message,
    model: env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    system_instructions: '',
    encrypted_api_key: '',
    api_key_last4: '',
    suggested_questions: DEFAULT_BOT_PUBLIC.suggested_questions
  };

  const resolvedApiKey =
    (settings.encrypted_api_key ? decryptSecret(settings.encrypted_api_key) : '') ||
    env.GEMINI_API_KEY ||
    '';

  const result = {
    ...settings,
    resolved_api_key: resolvedApiKey,
    key_source: settings.encrypted_api_key ? 'database' : env.GEMINI_API_KEY ? 'env' : 'none'
  };

  cache.set('chatbot_settings_internal', result, 60_000);
  return result;
}

/**
 * Extracts visible text directly from views/Home.html (excluding scripts, styles,
 * modals, and the chatbot widget itself) when Supabase isn't configured yet.
 * Ensures ZOZO only answers from actual published website content with zero fake data.
 */
function buildHtmlPortfolioContext() {
  try {
    const htmlPath = path.join(__dirname, '..', '..', 'views', 'Home.html');
    let html = fs.readFileSync(htmlPath, 'utf8');

    // Grab body only
    const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    html = bodyMatch ? bodyMatch[1] : html;

    // Preserve useful href links (GitHub, LinkedIn, mailto, tel, research paper) inline
    html = html.replace(
      /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi,
      (_m, href, inner) => {
        const cleanHref = String(href || '').trim();
        if (
          cleanHref.startsWith('https://') ||
          cleanHref.startsWith('mailto:') ||
          cleanHref.startsWith('tel:')
        ) {
          return `${inner} (${cleanHref}) `;
        }
        return inner;
      }
    );

    // Strip scripts, styles, SVGs, chat widget, and modal HTML
    html = html
      .replace(/<!--\s*Floating[\s\S]*$/gi, '')
      .replace(/<div[^>]+id=["']zozoBackdrop["'][\s\S]*$/gi, '')
      .replace(/<div[^>]+id=["']chatWidget["'][\s\S]*$/gi, '')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
      .replace(/<div[^>]+aria-hidden=["']true["'][\s\S]*?<\/div>/gi, ' ')
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<\/(h[1-6]|p|li|div|section|button|span)>/gi, '\n')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, ' ');

    // Normalize whitespace & deduplicate consecutive identical lines
    const seenLines = new Set();
    const cleaned = [];
    for (const rawLine of html.split(/\r?\n/)) {
      const line = rawLine.replace(/\s+/g, ' ').trim();
      if (!line || line.length < 2) continue;
      if (line === 'V.J' || line === '−' || line === '+' || line === '✕' || line === '←' || line === '→') continue;
      if (seenLines.has(line) && line.length < 30) continue;
      seenLines.add(line);
      cleaned.push(line);
    }

    return cleaned.join('\n').slice(0, 12000);
  } catch (err) {
    console.error('[HTML Context Error]', err.message);
    return '';
  }
}

/**
 * Builds a compact, accurate, up-to-date text representation of the live
 * visible portfolio stored in PostgreSQL (or live Home.html before DB setup).
 */
async function buildChatbotPortfolioContext() {
  const cached = cache.get('chatbot_context');
  if (cached) return cached;

  const data = await getPublicPortfolio();
  const resumeUrl = (data.profile && data.profile.resume_url) || '';
  const resumeText = await getResumeText(resumeUrl);

  if (!data.configured) {
    const htmlContext = buildHtmlPortfolioContext();
    const parts = [];
    if (htmlContext) parts.push(`=== WEBSITE CONTENT ===\n${htmlContext}`);
    if (resumeText) parts.push(`\n=== RESUME PDF ===\n${resumeText}`);
    const combined = parts.join('\n').trim();
    if (combined) cache.set('chatbot_context', combined, PUBLIC_CACHE_TTL_MS);
    return combined;
  }

  const lines = [];

  if (data.profile) {
    const p = data.profile;
    lines.push('=== PROFILE ===');
    lines.push(`Name: ${p.full_name}`);
    if (p.professional_title) lines.push(`Title: ${p.professional_title}`);
    if (p.introduction) lines.push(`Intro: ${p.introduction}`);
    if (p.about_heading) lines.push(`About Headline: ${p.about_heading}`);
    if (p.about_description) lines.push(`About: ${p.about_description}`);
    if (p.availability_text) lines.push(`Availability: ${p.is_available ? p.availability_text : 'Currently unavailable'}`);
    if (p.location) lines.push(`Location: ${p.location}`);
    if (p.email) lines.push(`Email: ${p.email}`);
    if (p.phone) lines.push(`Phone: ${p.phone}`);
    if (p.linkedin_url) lines.push(`LinkedIn: ${p.linkedin_url}`);
    if (p.github_url) lines.push(`GitHub: ${p.github_url}`);
    if (p.twitter_url) lines.push(`Twitter/X: ${p.twitter_url}`);
    if (p.website_url) lines.push(`Website: ${p.website_url}`);
    if (Array.isArray(p.languages) && p.languages.length) {
      lines.push(`Languages: ${p.languages.join(', ')}`);
    }
    if (p.resume_url) lines.push('Resume link available on website: Yes');
  }

  if (data.skills.length) {
    lines.push('\n=== SKILLS ===');
    const grouped = new Map();
    for (const s of data.skills) {
      const cat = s.category || 'General';
      if (!grouped.has(cat)) grouped.set(cat, []);
      grouped.get(cat).push(`${s.name}${s.proficiency ? ` (${s.proficiency}%)` : ''}`);
    }
    for (const [cat, items] of grouped.entries()) {
      lines.push(`- ${cat}: ${items.join(', ')}`);
    }
  }

  if (data.experiences.length) {
    lines.push('\n=== EXPERIENCE ===');
    for (const e of data.experiences) {
      const range = e.is_current ? `${e.start_date} - Present` : `${e.start_date} - ${e.end_date}`;
      lines.push(`- ${e.job_title} at ${e.company} (${range}${e.location ? `, ${e.location}` : ''})`);
      if (e.description) lines.push(`  Summary: ${e.description}`);
      if (Array.isArray(e.contributions) && e.contributions.length) {
        for (const c of e.contributions) lines.push(`  * ${c}`);
      }
      if (Array.isArray(e.tech_stack) && e.tech_stack.length) {
        lines.push(`  Tech: ${e.tech_stack.join(', ')}`);
      }
    }
  }

  if (data.projects.length) {
    lines.push('\n=== PROJECTS ===');
    for (const pr of data.projects) {
      const fullTitle = `${pr.title} ${pr.title_highlight || ''}`.trim();
      lines.push(`- ${fullTitle}${pr.is_featured ? ' [Featured]' : ''}${pr.period_label ? ` (${pr.period_label})` : ''}`);
      if (pr.summary) lines.push(`  Description: ${pr.summary}`);
      if (Array.isArray(pr.tech_stack) && pr.tech_stack.length) {
        lines.push(`  Tech: ${pr.tech_stack.join(', ')}`);
      }
      if (pr.github_url) lines.push(`  GitHub: ${pr.github_url}`);
      if (pr.live_url) lines.push(`  Live Demo: ${pr.live_url}`);
    }
  }

  if (data.education.length) {
    lines.push('\n=== EDUCATION ===');
    for (const ed of data.education) {
      lines.push(
        `- ${ed.degree} | ${ed.institution}${ed.university ? ` (${ed.university})` : ''} | ${ed.period_label}${ed.score_label ? ` | ${ed.score_label}` : ''}`
      );
      if (ed.description) lines.push(`  Details: ${ed.description}`);
    }
  }

  if (data.publications.length) {
    lines.push('\n=== PUBLICATIONS ===');
    for (const pub of data.publications) {
      lines.push(`- ${pub.title}${pub.published_date ? ` (${pub.published_date})` : ''}`);
      if (pub.journal) lines.push(`  Journal: ${pub.journal}`);
      if (pub.domain) lines.push(`  Domain: ${pub.domain}`);
      if (pub.technologies) lines.push(`  Tech: ${pub.technologies}`);
      if (pub.paper_url) lines.push(`  Link: ${pub.paper_url}`);
    }
  }

  if (data.certifications.length) {
    lines.push('\n=== CERTIFICATIONS ===');
    for (const c of data.certifications) {
      lines.push(`- ${c.title} — ${c.issuer}${c.issued_date ? ` (${c.issued_date})` : ''}`);
    }
  }

  if (data.achievements.length) {
    lines.push('\n=== ACHIEVEMENTS ===');
    for (const a of data.achievements) {
      lines.push(`- ${a.title}${a.issuer ? ` — ${a.issuer}` : ''}${a.issued_date ? ` (${a.issued_date})` : ''}${a.description ? `: ${a.description}` : ''}`);
    }
  }

  if (data.services.length) {
    lines.push('\n=== SERVICES ===');
    for (const s of data.services) {
      lines.push(`- ${s.title}${s.description ? `: ${s.description}` : ''}`);
    }
  }

  if (data.faqs.length) {
    lines.push('\n=== FAQS ===');
    for (const f of data.faqs) {
      lines.push(`Q: ${f.question}\nA: ${f.answer}`);
    }
  }

  if (resumeText) {
    lines.push('\n=== RESUME PDF ===');
    lines.push(resumeText);
  }

  const contextText = lines.join('\n');
  cache.set('chatbot_context', contextText, PUBLIC_CACHE_TTL_MS);
  return contextText;
}

async function logAudit(adminEmail, action, entity, entityId, summary) {
  try {
    const supabase = getSupabaseAdmin();
    if (!supabase) return;
    await supabase.from('admin_audit_logs').insert({
      admin_email: adminEmail || 'admin',
      action,
      entity,
      entity_id: entityId ? String(entityId) : '',
      summary: String(summary || '').slice(0, 240)
    });
  } catch {
    // Non-fatal
  }
}

module.exports = {
  DEFAULT_BOT_PUBLIC,
  getPublicPortfolio,
  getInternalChatbotSettings,
  buildChatbotPortfolioContext,
  logAudit
};
