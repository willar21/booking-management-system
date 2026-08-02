# BarberFlow — Appointment Booking System

A React/Supabase booking platform for barbershops with real-time availability, collision detection, and role-based dashboards.

## Live Demo
[booking-management-system-sigma.vercel.app](https://booking-management-system-sigma.vercel.app)

## Tech Stack
- React 18 + TypeScript (strict)
- Vite
- Tailwind CSS
- Supabase (Auth + RLS + PKCE)
- React Query
- Sentry (optional)
- Playwright E2E

## Features
- Automated time-slot collision detection
- Staff availability + service-duration logic
- Role-based dashboards (admin, customer)
- Real-time calendar synchronization
- HttpOnly cookie session storage (via `/api/auth/session`)

## Security notes
- Apply `supabase/migrations/001_rls_policies.sql`, `002_check_constraints.sql`, and `003_public_testimonials.sql` in Supabase.
- Never put **service_role** in `VITE_*` or `public/config.json`.
- Set `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` (build-time) or runtime `public/config.json`.
- Optional: `VITE_SENTRY_DSN` for error monitoring.
- Optional private API proxy: `/api/proxy` + host env `SERVER_API_KEY`.

## Local Setup
1. `npm install`
2. `cp .env.example .env.local` and fill values
3. Run SQL migrations in Supabase
4. `npm run dev` (includes local `/api/auth/session` middleware)
5. `npm run build && npm run preview`
6. `npx playwright install` then `npm run test:e2e`

## Author
Will Araka — [portfolio](https://portfolio-update-gold.vercel.app)
