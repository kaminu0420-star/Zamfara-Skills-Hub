# Testing & Verification Guide — Zamfara Skills Hub

## 1. Local Automated Checks (Executable in Repository)

Run all local verification checks before deploying to Netlify:

```bash
# 1. TypeScript static validation
npm run lint

# 2. Production Vite bundle
npm run build

# 3. Migration dry-run against preserved data/hub-store.json
npx tsx scripts/migrate-json-to-supabase.ts --dry-run

# 4. Schema, RLS, Storage bucket, catalog, and client bundle secret-leak checks
npx tsx scripts/verify-app.ts
```

---

## 2. Live End-to-End Verification Checklist (After Applying Migrations & Deploying)

### A. Authentication & Registration (404 Fix Verification)
1. Open the live Netlify URL (`https://<your-site>.netlify.app`) -> click **Get Started**.
2. Fill in **Full Name**, **Email**, **Phone (optional)**, **Password**, **Confirm Password**, and click **Sign Up**.
3. **Expected**:
   - Network request goes to Supabase Auth (`https://<project>.supabase.co/auth/v1/signup`), **never** `/api/auth/register` (no `404`).
   - If email confirmation is enabled, a green verification message appears and redirects cleanly to Login.
   - If email confirmation is disabled, the learner is signed in immediately and taken to onboarding/dashboard.
   - Verify a matching row was automatically created in `public.profiles` and welcome notifications exist in `public.notifications`.
4. Test **Forgot Password** -> open the reset email link -> verify `PASSWORD_RECOVERY` opens the **Set New Password** screen and updates the password cleanly.
5. Refresh the browser while signed in -> confirm `AuthContext` restores the session without signing out.
6. Sign out -> confirm `ProtectedRoute` prevents accessing learner dashboard views.

### B. Courses, Progress & Automatic Certificates
1. Browse courses -> confirm all 8 published courses and ordered `course_modules` load.
2. Click **Enroll Now** -> confirm duplicate clicks do not fail (`enroll_in_course` RPC) and an enrollment notification appears.
3. Complete all modules inside a certification-enabled course -> confirm:
   - `lesson_progress` rows have `completion_status = 'completed'`.
   - `enrollments.enrollment_status` updates to `'completed'`.
   - A verified certificate row is created in `public.certificates` with a `ZSH-...` `certificate_number`.
   - A certificate notification is created in `public.notifications`.

### C. Opportunities & Community
1. Filter opportunities across `Internship`, `Employment`, `Fellowship`, `Training Programme`, and `Scholarship`.
2. Bookmark an opportunity -> refresh -> verify persistence in `saved_opportunities`.
3. Submit interest -> verify persistence in `opportunity_applications`.

### D. Row Level Security (RLS) & Storage Isolation
1. Confirm an authenticated Learner A querying `profiles`, `enrollments`, `lesson_progress`, `certificates`, `saved_opportunities`, `notifications`, `ai_conversations`, or `ai_messages` only receives Learner A's rows.
2. Confirm unauthenticated `anon` requests can read `courses` (`published_status = 'published'`) and `opportunities` (`status = 'active'`), and receive zero rows from `profiles`, `certificates`, `notifications`, or `ai_*`.
3. Upload a profile photo in **Profile & Settings** -> verify it saves under `profile-pictures/<user_id>/...` and updates `profiles.profile_picture`.
4. Confirm Learner A cannot overwrite or delete files under `profile-pictures/<learner_b_id>/...`.

### E. Server-Side Gemini AI Study Helper
1. Verify `dist/assets/*.js` contains zero occurrences of `GEMINI_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY`.
2. Send an authenticated POST request to `/api/ai/study-helper` (or Edge Function `ai-study-helper`) and confirm:
   - Unauthenticated calls return `401`.
   - Authenticated calls return an answer and persist rows in `ai_conversations` and `ai_messages`.
   - Exceeding 20 requests/hour returns `429`.
