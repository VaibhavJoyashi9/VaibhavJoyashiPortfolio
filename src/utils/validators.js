const { z } = require('zod');

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeUrl(value, { allowRelative = true, allowMailtoTel = false } = {}) {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  if (allowRelative && raw.startsWith('/') && !raw.startsWith('//')) {
    return raw;
  }
  try {
    const parsed = new URL(raw);
    const protocol = parsed.protocol.toLowerCase();
    if (protocol === 'http:' || protocol === 'https:') return raw;
    if (allowMailtoTel && (protocol === 'mailto:' || protocol === 'tel:')) return raw;
    return '';
  } catch {
    return '';
  }
}

const urlField = (opts = {}) =>
  z.string().max(1000).optional().default('').transform((v) => sanitizeUrl(v, opts));

const stringArray = z
  .union([z.array(z.string()), z.string()])
  .optional()
  .default([])
  .transform((val) => {
    if (Array.isArray(val)) {
      return val.map((s) => String(s).trim()).filter(Boolean).slice(0, 50);
    }
    return String(val)
      .split(/\r?\n|,/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 50);
  });

const lineArray = z
  .union([z.array(z.string()), z.string()])
  .optional()
  .default([])
  .transform((val) => {
    if (Array.isArray(val)) {
      return val.map((s) => String(s).trim()).filter(Boolean).slice(0, 30);
    }
    return String(val)
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 30);
  });

const profileSchema = z.object({
  full_name: z.string().trim().min(1, 'Name is required').max(120),
  brand_initials: z.string().trim().max(12).optional().default('V.J'),
  professional_title: z.string().trim().max(160).optional().default(''),
  hero_headline_prefix: z.string().trim().max(80).optional().default('Hi, I Am'),
  hero_subheadline_prefix: z.string().trim().max(40).optional().default('A'),
  hero_subheadline_highlight: z.string().trim().max(100).optional().default(''),
  hero_subheadline_suffix: z.string().trim().max(100).optional().default(''),
  introduction: z.string().trim().max(1000).optional().default(''),
  about_heading: z.string().trim().max(240).optional().default(''),
  about_description: z.string().trim().max(2000).optional().default(''),
  availability_text: z.string().trim().max(80).optional().default('Available for work'),
  is_available: z.boolean().optional().default(true),
  contact_intro: z.string().trim().max(1000).optional().default(''),
  profile_image_url: urlField({ allowRelative: true }),
  resume_url: urlField({ allowRelative: true }),
  email: z.string().trim().max(160).optional().default(''),
  phone: z.string().trim().max(40).optional().default(''),
  location: z.string().trim().max(140).optional().default(''),
  linkedin_url: urlField({ allowRelative: false }),
  github_url: urlField({ allowRelative: false }),
  twitter_url: urlField({ allowRelative: false }),
  website_url: urlField({ allowRelative: false }),
  extra_social_links: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(60),
        url: urlField({ allowRelative: false, allowMailtoTel: true }),
        icon: z.string().trim().max(60).optional().default('fa-solid fa-link')
      })
    )
    .optional()
    .default([]),
  languages: stringArray
});

const siteSettingsSchema = z.object({
  site_title: z.string().trim().min(1, 'Website title is required').max(120),
  meta_description: z.string().trim().max(320).optional().default(''),
  meta_keywords: z.string().trim().max(400).optional().default(''),
  favicon_url: urlField({ allowRelative: true }),
  og_image_url: urlField({ allowRelative: true }),
  accent_color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Accent color must be a 6-digit hex code')
    .optional()
    .default('#9AD85D'),
  theme_mode: z.enum(['dark', 'midnight', 'emerald']).optional().default('dark'),
  cta_heading: z.string().trim().max(300).optional().default(''),
  footer_note: z.string().trim().max(200).optional().default(''),
  show_services: z.boolean().optional().default(false),
  show_publications: z.boolean().optional().default(true),
  show_faqs: z.boolean().optional().default(true)
});

const skillSchema = z.object({
  name: z.string().trim().min(1, 'Skill name is required').max(80),
  category: z.string().trim().min(1).max(60).optional().default('General'),
  proficiency: z.coerce.number().int().min(0).max(100).optional().default(80),
  icon_url: urlField({ allowRelative: true }),
  show_in_marquee: z.boolean().optional().default(false),
  is_visible: z.boolean().optional().default(true),
  sort_order: z.coerce.number().int().min(0).max(9999).optional().default(0)
});

const experienceSchema = z.object({
  job_title: z.string().trim().min(1, 'Job title is required').max(140),
  company: z.string().trim().min(1, 'Company is required').max(140),
  location: z.string().trim().max(140).optional().default(''),
  employment_type: z.string().trim().max(60).optional().default(''),
  start_date: z.string().trim().max(40).optional().default(''),
  end_date: z.string().trim().max(40).optional().default(''),
  is_current: z.boolean().optional().default(false),
  description: z.string().trim().max(1500).optional().default(''),
  contributions: lineArray,
  tech_stack: stringArray,
  certificate_url: urlField({ allowRelative: true }),
  certificate_title: z.string().trim().max(140).optional().default(''),
  is_visible: z.boolean().optional().default(true),
  sort_order: z.coerce.number().int().min(0).max(9999).optional().default(0)
});

const projectSchema = z.object({
  title: z.string().trim().min(1, 'Project title is required').max(120),
  title_highlight: z.string().trim().max(80).optional().default(''),
  summary: z.string().trim().max(1500).optional().default(''),
  image_url: urlField({ allowRelative: true }),
  image_fit: z.enum(['cover', 'contain']).optional().default('cover'),
  tech_stack: stringArray,
  github_url: urlField({ allowRelative: false }),
  live_url: urlField({ allowRelative: false }),
  period_label: z.string().trim().max(60).optional().default(''),
  is_featured: z.boolean().optional().default(false),
  is_visible: z.boolean().optional().default(true),
  sort_order: z.coerce.number().int().min(0).max(9999).optional().default(0)
});

const educationSchema = z.object({
  degree: z.string().trim().min(1, 'Degree is required').max(160),
  institution: z.string().trim().min(1, 'Institution is required').max(200),
  university: z.string().trim().max(160).optional().default(''),
  period_label: z.string().trim().max(60).optional().default(''),
  score_label: z.string().trim().max(80).optional().default(''),
  description: z.string().trim().max(1000).optional().default(''),
  is_visible: z.boolean().optional().default(true),
  sort_order: z.coerce.number().int().min(0).max(9999).optional().default(0)
});

const publicationSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(300),
  published_date: z.string().trim().max(60).optional().default(''),
  journal: z.string().trim().max(240).optional().default(''),
  domain: z.string().trim().max(240).optional().default(''),
  technologies: z.string().trim().max(400).optional().default(''),
  description: z.string().trim().max(1500).optional().default(''),
  paper_url: urlField({ allowRelative: false }),
  certificate_url: urlField({ allowRelative: true }),
  certificate_title: z.string().trim().max(140).optional().default(''),
  is_visible: z.boolean().optional().default(true),
  sort_order: z.coerce.number().int().min(0).max(9999).optional().default(0)
});

const certificationSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  issuer: z.string().trim().max(140).optional().default(''),
  issued_date: z.string().trim().max(60).optional().default(''),
  entry_type: z.enum(['certification', 'achievement']).optional().default('certification'),
  description: z.string().trim().max(1000).optional().default(''),
  image_url: urlField({ allowRelative: true }),
  credential_url: urlField({ allowRelative: false }),
  is_visible: z.boolean().optional().default(true),
  sort_order: z.coerce.number().int().min(0).max(9999).optional().default(0)
});

const serviceSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(120),
  description: z.string().trim().max(800).optional().default(''),
  icon_name: z.string().trim().max(60).optional().default('code'),
  is_visible: z.boolean().optional().default(true),
  sort_order: z.coerce.number().int().min(0).max(9999).optional().default(0)
});

const faqSchema = z.object({
  question: z.string().trim().min(1, 'Question is required').max(240),
  answer: z.string().trim().min(1, 'Answer is required').max(2000),
  is_visible: z.boolean().optional().default(true),
  sort_order: z.coerce.number().int().min(0).max(9999).optional().default(0)
});

const chatbotSettingsSchema = z.object({
  is_enabled: z.boolean().optional().default(true),
  bot_name: z.string().trim().min(1).max(60).optional().default('Portfolio Assistant'),
  welcome_message: z.string().trim().max(500).optional().default(''),
  model: z.string().trim().min(3).max(80).optional().default('gemini-3.5-flash-lite'),
  system_instructions: z.string().trim().max(3000).optional().default(''),
  suggested_questions: lineArray,
  api_key: z.string().trim().max(300).optional(),
  clear_api_key: z.boolean().optional().default(false)
});

const contactSchema = z.object({
  name: z.string().trim().min(1, 'Please enter your name').max(120),
  email: z.string().trim().email('Please enter a valid email address').max(160),
  msg: z.string().trim().min(3, 'Please enter a message').max(4000)
});

const chatRequestSchema = z.object({
  message: z.string().trim().min(1, 'Message cannot be empty').max(1000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'model']),
        text: z.string().max(3000)
      })
    )
    .max(12)
    .optional()
    .default([]),
  sessionId: z.string().max(100).optional().default('')
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email required'),
  password: z.string().min(1, 'Password required').max(200)
});

const uuidSchema = z.string().uuid('Invalid record ID');

module.exports = {
  escapeHtml,
  sanitizeUrl,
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
  contactSchema,
  chatRequestSchema,
  loginSchema,
  uuidSchema
};
