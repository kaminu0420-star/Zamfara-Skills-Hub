# Environment & Deployment Guide — Zamfara Skills Hub

This document covers configuring Supabase (PostgreSQL, Auth, Storage, Edge Functions) and Netlify (frontend hosting + server-side Gemini AI function) for **Zamfara Skills Hub**.

---

## 1. Hosting Architecture (Retaining Netlify)
- **Frontend**: React + TypeScript + Vite + Tailwind CSS deployed directly to **Netlify** (`dist/`).
- **Database, Auth & Storage**: **Supabase** (`profiles`, `courses`, `course_modules`, `enrollments`, `lesson_progress`, `certificates`, `opportunities`, `saved_opportunities`, `opportunity_applications`, `notifications`, `ai_conversations`, `ai_messages`, `community_*`).
- **Server-Side AI**: `GEMINI_API_KEY` stays strictly server-side inside **Netlify Functions** (`/api/ai/study-helper` -> `/.netlify/functions/gemini-ai`) and/or **Supabase Edge Functions** (`supabase/functions/ai-study-helper`).

---

## 2. Environment Variables

### Public Client Variables (Netlify Build Environment)
Set these in **Netlify Site Configuration -> Environment Variables** (`Scopes: Builds + Functions`), or install the **Netlify Supabase Extension** (Vite automatically maps `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` at build time if `VITE_*` are omitted):

| Variable | Required | Exposure | Description |
| --- | --- | --- | --- |
| `VITE_SUPABASE_URL` (or `SUPABASE_URL`) | Yes | Client bundle | Your Supabase Project URL (`https://<ref>.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` (or `SUPABASE_PUBLISHABLE_KEY`) | Yes | Client bundle | Your Supabase `anon` / publishable public key |

> **Important**: Public Supabase client values are baked into the Vite production bundle at build time. Trigger a **Clear cache and deploy site** in Netlify whenever you add or change them. Missing these causes production registration/login to fail instead of connecting to Supabase Auth.

### Strictly Server-Side Variables (Never prefix with `VITE_`)
| Variable | Where Used | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Netlify Functions & Supabase Edge Function secrets | Google Gemini API key (`gemini-4-hydrogen`) |
| `SUPABASE_URL` | Netlify Functions & migration CLI | Same Supabase Project URL |
| `SUPABASE_PUBLISHABLE_KEY` / `SUPABASE_ANON_KEY` | Netlify Functions & Edge Functions | Public key for validating caller JWTs |
| `SUPABASE_SECRET_KEY` / `SUPABASE_SERVICE_ROLE_KEY` | Netlify Functions, Edge Functions & migration CLI only | Secret/service role key; never exposed in frontend code |
| `SUPABASE_JWKS_URL` | Optional Auth metadata | Supabase Auth JWKS URL (`https://<ref>.supabase.co/auth/v1/.well-known/jwks.json`) |

---

## 3. Supabase Provisioning Checklist

1. **Apply SQL Migrations in Order**:
   Using Supabase CLI or the Supabase SQL Editor, execute:
   - `supabase/migrations/0001_initial_schema.sql` (11+ core tables + indexes)
   - `supabase/migrations/0002_rls_and_functions.sql` (RLS policies, `is_admin()`, triggers, `enroll_in_course`, `complete_module_and_issue_certificate`, `calculate_course_progress`)
   - `supabase/migrations/0003_storage_buckets.sql` (`profile-pictures`, `course-thumbnails`, `learning-materials`, `certificates`)
   - `supabase/migrations/0004_seed_catalog_and_community.sql` (8 courses, modules, 6 opportunities, community posts)

2. **Configure Supabase Authentication Redirect URLs**:
   In **Supabase Dashboard -> Authentication -> URL Configuration**:
   - **Site URL**: Your production Netlify URL (e.g., `https://<your-site>.netlify.app`)
   - **Redirect URLs**: Add `https://<your-site>.netlify.app`, `https://*.netlify.app`, and `http://localhost:3000`
   - **Email Confirmations**: Supported! If enabled, `AuthScreen` shows a verification prompt after registration; if disabled, learners sign in immediately after registration.

3. **Deploy Supabase Edge Functions**:
   ```bash
   supabase secrets set GEMINI_API_KEY=your_key_here
   supabase functions deploy auth-identifier-login --no-verify-jwt
   supabase functions deploy ai-study-helper
   supabase functions deploy admin-content
   ```

4. **Migrate Existing JSON Data (Safe & Idempotent)**:
   ```bash
   # Preview migration plan without modifying database or deleting data/hub-store.json
   npx tsx scripts/migrate-json-to-supabase.ts --dry-run

   # Execute against live Supabase
   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run migrate:supabase
   ```

---

## 4. Netlify Deployment Checklist
1. Confirm `netlify.toml` is present at the repository root (`build = "npm run build"`, `publish = "dist"`, `functions = "netlify/functions"`).
2. Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `GEMINI_API_KEY` in Netlify Environment Variables.
3. Trigger a fresh production build (`npm run build`).
4. Verify `/api/health` returns `200 OK` and test registration, login, course progress, certificate issuance, and AI study helper on the live Netlify URL.
