-- =====================================================================
-- Portfolio Platform — Supabase PostgreSQL Schema
-- Portable standard PostgreSQL schema with RLS enabled on all tables.
-- Run this script once in Supabase Dashboard -> SQL Editor.
-- =====================================================================

-- Enable UUID generation extension (standard on Supabase & Postgres 13+)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ---------------------------------------------------------------------
-- 1. Profile (Singleton row id = 1)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS profile (
    id              INTEGER PRIMARY KEY CHECK (id = 1),
    full_name       TEXT NOT NULL DEFAULT '',
    brand_initials  TEXT NOT NULL DEFAULT 'V.J',
    professional_title TEXT NOT NULL DEFAULT '',
    hero_headline_prefix TEXT NOT NULL DEFAULT 'Hi, I Am',
    hero_subheadline_prefix TEXT NOT NULL DEFAULT 'A',
    hero_subheadline_highlight TEXT NOT NULL DEFAULT '',
    hero_subheadline_suffix TEXT NOT NULL DEFAULT '',
    introduction    TEXT NOT NULL DEFAULT '',
    about_heading   TEXT NOT NULL DEFAULT '',
    about_description TEXT NOT NULL DEFAULT '',
    availability_text TEXT NOT NULL DEFAULT 'Available for work',
    is_available    BOOLEAN NOT NULL DEFAULT TRUE,
    contact_intro   TEXT NOT NULL DEFAULT '',
    profile_image_url TEXT NOT NULL DEFAULT '',
    resume_url      TEXT NOT NULL DEFAULT '',
    email           TEXT NOT NULL DEFAULT '',
    phone           TEXT NOT NULL DEFAULT '',
    location        TEXT NOT NULL DEFAULT '',
    linkedin_url    TEXT NOT NULL DEFAULT '',
    github_url      TEXT NOT NULL DEFAULT '',
    twitter_url     TEXT NOT NULL DEFAULT '',
    website_url     TEXT NOT NULL DEFAULT '',
    extra_social_links JSONB NOT NULL DEFAULT '[]'::jsonb,
    languages       TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 2. Website Settings (Singleton row id = 1)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS site_settings (
    id              INTEGER PRIMARY KEY CHECK (id = 1),
    site_title      TEXT NOT NULL DEFAULT 'Portfolio',
    meta_description TEXT NOT NULL DEFAULT '',
    meta_keywords   TEXT NOT NULL DEFAULT '',
    favicon_url     TEXT NOT NULL DEFAULT '',
    og_image_url    TEXT NOT NULL DEFAULT '',
    accent_color    TEXT NOT NULL DEFAULT '#9AD85D',
    theme_mode      TEXT NOT NULL DEFAULT 'dark' CHECK (theme_mode IN ('dark', 'midnight', 'emerald')),
    cta_heading     TEXT NOT NULL DEFAULT 'Turning ideas into digital experiences.',
    footer_note     TEXT NOT NULL DEFAULT '',
    show_services   BOOLEAN NOT NULL DEFAULT TRUE,
    show_publications BOOLEAN NOT NULL DEFAULT TRUE,
    show_faqs       BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 3. Skills & Technologies
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS skills (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            TEXT NOT NULL,
    category        TEXT NOT NULL DEFAULT 'General',
    proficiency     INTEGER NOT NULL DEFAULT 80 CHECK (proficiency >= 0 AND proficiency <= 100),
    icon_url        TEXT NOT NULL DEFAULT '',
    show_in_marquee BOOLEAN NOT NULL DEFAULT FALSE,
    is_visible      BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order      INTEGER NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_skills_visible_order ON skills (is_visible, sort_order);

-- ---------------------------------------------------------------------
-- 4. Work Experience
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS experiences (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_title       TEXT NOT NULL,
    company         TEXT NOT NULL,
    location        TEXT NOT NULL DEFAULT '',
    employment_type TEXT NOT NULL DEFAULT '',
    start_date      TEXT NOT NULL DEFAULT '',
    end_date        TEXT NOT NULL DEFAULT '',
    is_current      BOOLEAN NOT NULL DEFAULT FALSE,
    description     TEXT NOT NULL DEFAULT '',
    contributions   TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    tech_stack      TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    certificate_url TEXT NOT NULL DEFAULT '',
    certificate_title TEXT NOT NULL DEFAULT '',
    is_visible      BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order      INTEGER NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_experiences_visible_order ON experiences (is_visible, sort_order);

-- ---------------------------------------------------------------------
-- 5. Projects
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS projects (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title           TEXT NOT NULL,
    title_highlight TEXT NOT NULL DEFAULT '',
    summary         TEXT NOT NULL DEFAULT '',
    image_url       TEXT NOT NULL DEFAULT '',
    image_fit       TEXT NOT NULL DEFAULT 'cover' CHECK (image_fit IN ('cover', 'contain')),
    tech_stack      TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    github_url      TEXT NOT NULL DEFAULT '',
    live_url        TEXT NOT NULL DEFAULT '',
    period_label    TEXT NOT NULL DEFAULT '',
    is_featured     BOOLEAN NOT NULL DEFAULT FALSE,
    is_visible      BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order      INTEGER NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_projects_visible_featured ON projects (is_visible, is_featured DESC, sort_order);

-- ---------------------------------------------------------------------
-- 6. Education
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS education (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    degree          TEXT NOT NULL,
    institution     TEXT NOT NULL,
    university      TEXT NOT NULL DEFAULT '',
    period_label    TEXT NOT NULL DEFAULT '',
    score_label     TEXT NOT NULL DEFAULT '',
    description     TEXT NOT NULL DEFAULT '',
    is_visible      BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order      INTEGER NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_education_visible_order ON education (is_visible, sort_order);

-- ---------------------------------------------------------------------
-- 7. Research Publications
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS publications (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title           TEXT NOT NULL,
    published_date  TEXT NOT NULL DEFAULT '',
    journal         TEXT NOT NULL DEFAULT '',
    domain          TEXT NOT NULL DEFAULT '',
    technologies    TEXT NOT NULL DEFAULT '',
    description     TEXT NOT NULL DEFAULT '',
    paper_url       TEXT NOT NULL DEFAULT '',
    certificate_url TEXT NOT NULL DEFAULT '',
    certificate_title TEXT NOT NULL DEFAULT '',
    is_visible      BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order      INTEGER NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_publications_visible_order ON publications (is_visible, sort_order);

-- ---------------------------------------------------------------------
-- 8. Certifications & Achievements
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS certifications (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title           TEXT NOT NULL,
    issuer          TEXT NOT NULL DEFAULT '',
    issued_date     TEXT NOT NULL DEFAULT '',
    entry_type      TEXT NOT NULL DEFAULT 'certification' CHECK (entry_type IN ('certification', 'achievement')),
    description     TEXT NOT NULL DEFAULT '',
    image_url       TEXT NOT NULL DEFAULT '',
    credential_url  TEXT NOT NULL DEFAULT '',
    is_visible      BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order      INTEGER NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_certifications_visible_order ON certifications (is_visible, entry_type, sort_order);

-- ---------------------------------------------------------------------
-- 9. Services (Optional dynamic section)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS services (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title           TEXT NOT NULL,
    description     TEXT NOT NULL DEFAULT '',
    icon_name       TEXT NOT NULL DEFAULT 'code',
    is_visible      BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order      INTEGER NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_services_visible_order ON services (is_visible, sort_order);

-- ---------------------------------------------------------------------
-- 10. FAQs
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS faqs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question        TEXT NOT NULL,
    answer          TEXT NOT NULL,
    is_visible      BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order      INTEGER NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_faqs_visible_order ON faqs (is_visible, sort_order);

-- ---------------------------------------------------------------------
-- 11. Contact Messages (Saved alongside Resend email)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contact_messages (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            TEXT NOT NULL,
    email           TEXT NOT NULL,
    message         TEXT NOT NULL,
    is_read         BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_contact_messages_created ON contact_messages (created_at DESC);

-- ---------------------------------------------------------------------
-- 12. AI Chatbot Settings (Singleton row id = 1)
-- Never expose encrypted_api_key or internal fields to public endpoints!
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS chatbot_settings (
    id              INTEGER PRIMARY KEY CHECK (id = 1),
    is_enabled      BOOLEAN NOT NULL DEFAULT TRUE,
    bot_name        TEXT NOT NULL DEFAULT 'ZOZO',
    welcome_message TEXT NOT NULL DEFAULT 'Hi! I''m ZOZO, your cute AI robot guide. Ask me anything about my skills, projects, experience, education, or certifications!',
    model           TEXT NOT NULL DEFAULT 'gemini-3.5-flash-lite',
    system_instructions TEXT NOT NULL DEFAULT 'You are a concise, friendly, professional AI assistant representing the portfolio owner. Answer strictly using the verified portfolio data provided in context. Never invent projects, employers, dates, skills, or achievements. If a detail is not published in the portfolio data, politely say it is not available on the website and suggest using the contact form.',
    encrypted_api_key TEXT NOT NULL DEFAULT '',
    api_key_last4   TEXT NOT NULL DEFAULT '',
    suggested_questions TEXT[] NOT NULL DEFAULT ARRAY[
        'What technologies do you specialize in?',
        'Tell me about your top projects',
        'What is your work experience?',
        'How can I contact you?'
    ],
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 13. Chatbot Usage Logs
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS chatbot_logs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_hash    TEXT NOT NULL DEFAULT '',
    question_preview TEXT NOT NULL DEFAULT '',
    model_used      TEXT NOT NULL DEFAULT '',
    tokens_used     INTEGER NOT NULL DEFAULT 0,
    latency_ms      INTEGER NOT NULL DEFAULT 0,
    status          TEXT NOT NULL DEFAULT 'ok' CHECK (status IN ('ok', 'error', 'rate_limited')),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_chatbot_logs_created ON chatbot_logs (created_at DESC);

-- ---------------------------------------------------------------------
-- 14. Admin Audit Logs (Recent updates widget)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admin_audit_logs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    admin_email     TEXT NOT NULL,
    action          TEXT NOT NULL,
    entity          TEXT NOT NULL,
    entity_id       TEXT NOT NULL DEFAULT '',
    summary         TEXT NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON admin_audit_logs (created_at DESC);

-- ---------------------------------------------------------------------
-- Attach updated_at triggers
-- ---------------------------------------------------------------------
DO $$
DECLARE
    t TEXT;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'profile', 'site_settings', 'skills', 'experiences', 'projects',
        'education', 'publications', 'certifications', 'services', 'faqs',
        'chatbot_settings'
    ]
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON %I;', t, t);
        EXECUTE format(
            'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at();',
            t, t
        );
    END LOOP;
END $$;

-- ---------------------------------------------------------------------
-- Row Level Security (RLS)
-- Backend accesses PostgreSQL via SUPABASE_SERVICE_ROLE_KEY (server-only).
-- Denying direct anon access to private tables protects secrets & messages.
-- ---------------------------------------------------------------------
ALTER TABLE profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE experiences ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE education ENABLE ROW LEVEL SECURITY;
ALTER TABLE publications ENABLE ROW LEVEL SECURITY;
ALTER TABLE certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE chatbot_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE chatbot_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- Public read-only policies for non-sensitive content (optional; backend already enforces visibility)
DROP POLICY IF EXISTS public_read_profile ON profile;
CREATE POLICY public_read_profile ON profile FOR SELECT USING (true);

DROP POLICY IF EXISTS public_read_site_settings ON site_settings;
CREATE POLICY public_read_site_settings ON site_settings FOR SELECT USING (true);

DROP POLICY IF EXISTS public_read_skills ON skills;
CREATE POLICY public_read_skills ON skills FOR SELECT USING (is_visible = true);

DROP POLICY IF EXISTS public_read_experiences ON experiences;
CREATE POLICY public_read_experiences ON experiences FOR SELECT USING (is_visible = true);

DROP POLICY IF EXISTS public_read_projects ON projects;
CREATE POLICY public_read_projects ON projects FOR SELECT USING (is_visible = true);

DROP POLICY IF EXISTS public_read_education ON education;
CREATE POLICY public_read_education ON education FOR SELECT USING (is_visible = true);

DROP POLICY IF EXISTS public_read_publications ON publications;
CREATE POLICY public_read_publications ON publications FOR SELECT USING (is_visible = true);

DROP POLICY IF EXISTS public_read_certifications ON certifications;
CREATE POLICY public_read_certifications ON certifications FOR SELECT USING (is_visible = true);

DROP POLICY IF EXISTS public_read_services ON services;
CREATE POLICY public_read_services ON services FOR SELECT USING (is_visible = true);

DROP POLICY IF EXISTS public_read_faqs ON faqs;
CREATE POLICY public_read_faqs ON faqs FOR SELECT USING (is_visible = true);

-- Explicitly NO anon policies on: contact_messages, chatbot_settings, chatbot_logs, admin_audit_logs

-- ---------------------------------------------------------------------
-- Supabase Storage bucket (public read, backend service-role uploads)
-- ---------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('portfolio-media', 'portfolio-media', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read portfolio media" ON storage.objects;
CREATE POLICY "Public read portfolio media"
ON storage.objects FOR SELECT
USING (bucket_id = 'portfolio-media');
