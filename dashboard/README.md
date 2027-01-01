# Admin Dashboard Module

All admin dashboard code is isolated inside this folder and mounted at `/admin` by [`server.js`](../server.js).

## Structure

- `views/Admin.html` — Dashboard UI shell & login screen (served at `/admin`)
- `public/css/admin.css` — Dashboard stylesheet (served at `/admin/assets/css/admin.css`)
- `public/js/admin.js` — Dashboard SPA client (served at `/admin/assets/js/admin.js`)
- `routes/admin.js` — Protected `/api/auth/*` and `/api/admin/*` routes
- `middleware/auth.js` — Supabase Auth JWT verification & admin email/role allowlist
