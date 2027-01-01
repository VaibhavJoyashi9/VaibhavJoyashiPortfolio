# Dynamic AI-Powered Portfolio Platform

A fast, secure, database-driven developer portfolio platform powered by **Node.js / Express 5**, **Supabase (PostgreSQL + Auth + Storage)**, **Resend**, and **Gemini AI**.

## Features

- **Dynamic Public Portfolio (`/`)** — Responsive, obsidian-dark + lime portfolio loading 100% of content from Supabase PostgreSQL (Hero, Marquee, About + dynamic counters, Skills grouped by category, Experience timeline, Featured/All Projects with GitHub & Live Demo links, Education, Research Publications, Certifications slider & Achievements, optional Services, Contact form, FAQs, Social links).
- **Admin Dashboard (`/admin`)** — Isolated inside [`dashboard/`](dashboard/) (`views/`, `public/`, `routes/`, `middleware/`), protected by Supabase Auth (`HttpOnly` session cookies + admin email/role allowlist). Full CRUD with search, filtering, visibility toggles, image/PDF uploads to Supabase Storage, confirmation dialogs, toast notifications, contact inbox, audit log, and website/SEO settings.
- **Gemini AI Portfolio Chatbot** — Floating ChatGPT-style assistant that retrieves the latest live portfolio data from PostgreSQL on every request (cached and automatically invalidated on admin saves). API key is AES-256-GCM encrypted in the database (or loaded from `.env`) and never exposed publicly.

## Quick Setup (Supabase Free Plan)

1. **Create a Supabase Project** at [supabase.com](https://supabase.com).
2. **Run the SQL Schema**: Open Supabase Dashboard → **SQL Editor**, paste [`supabase/schema.sql`](supabase/schema.sql), and run it. This creates all tables, indexes, triggers, RLS policies, and the `portfolio-media` storage bucket.
3. **Create Admin User**: Go to Supabase Dashboard → **Authentication → Users → Add user**, and create your admin email + password (auto-confirm user).
4. **Configure `.env`** (never commit `.env` — it is gitignored):
   ```env
   SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   SUPABASE_ANON_KEY=your_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
   ADMIN_EMAILS=your-admin-email@example.com
   ENCRYPTION_KEY=generate-a-long-random-hex-secret
   GEMINI_API_KEY=your_gemini_api_key
   GEMINI_MODEL=gemini-3.5-flash-lite
   EMAIL_USER=your-email@example.com
   RESEND_API_KEY=your_resend_api_key
   ```
5. **Seed Existing Portfolio Content**:
   ```bash
   # Keep existing /static images (saves Supabase Storage quota):
   npm run seed

   # Or upload existing images & resume PDF into Supabase Storage:
   node scripts/seed.js --upload-assets
   ```
6. **Start the Server**:
   ```bash
   npm start
   ```
   - Public Portfolio: `http://localhost:3000`
   - Admin Dashboard: `http://localhost:3000/admin`

## Security Highlights

- Supabase `service_role` key and `GEMINI_API_KEY` are strictly backend-only.
- Gemini keys saved via `/admin` are encrypted at rest with AES-256-GCM and masked in all responses.
- RLS enabled on all PostgreSQL tables; private tables (`contact_messages`, `chatbot_settings`, `chatbot_logs`, `admin_audit_logs`) deny anonymous access.
- Helmet CSP, CORS allowlist, per-route rate limiting, Zod input validation, magic-byte file upload validation, HTML escaping for Resend emails & client rendering.
