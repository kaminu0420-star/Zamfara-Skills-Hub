-- Zamfara Skills Hub: Initial PostgreSQL Schema for Supabase
-- Supports ~100 initial learners with indexed relational structure for future scale.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Learner Profiles (1:1 with Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  legacy_id text UNIQUE,
  full_name text NOT NULL CHECK (char_length(trim(full_name)) BETWEEN 2 AND 80),
  email text NOT NULL UNIQUE,
  phone text UNIQUE,
  lga text NOT NULL DEFAULT 'Gusau',
  bio text NOT NULL DEFAULT '',
  avatar_url text NOT NULL DEFAULT 'preset:emerald',
  interests text[] NOT NULL DEFAULT ARRAY['UI/UX Design', 'Web Development']::text[],
  onboarding_completed boolean NOT NULL DEFAULT false,
  notification_prefs jsonb NOT NULL DEFAULT '{"newCourses": true, "learningReminders": true, "opportunities": true, "communityUpdates": true}'::jsonb,
  role text NOT NULL DEFAULT 'learner' CHECK (role IN ('learner', 'moderator', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Course Catalog & Lessons
CREATE TABLE IF NOT EXISTS public.courses (
  id text PRIMARY KEY,
  title text NOT NULL,
  category text NOT NULL,
  level text NOT NULL CHECK (level IN ('Beginner', 'Intermediate', 'Advanced')),
  duration text NOT NULL,
  instructor jsonb NOT NULL,
  description text NOT NULL,
  objectives text[] NOT NULL DEFAULT '{}'::text[],
  image_url text,
  certification_enabled boolean NOT NULL DEFAULT true,
  certification_rule text NOT NULL,
  popularity integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.lessons (
  id text PRIMARY KEY,
  course_id text NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  sort_order integer NOT NULL,
  title text NOT NULL,
  duration_minutes integer NOT NULL,
  type text NOT NULL CHECK (type IN ('reading', 'video', 'exercise')),
  summary text NOT NULL,
  content text[] NOT NULL DEFAULT '{}'::text[],
  key_takeaways text[] NOT NULL DEFAULT '{}'::text[],
  video_highlights text[],
  quiz_question jsonb,
  UNIQUE (course_id, sort_order)
);

-- 3. Learner Enrollments, Lesson Progress & Certificates
CREATE TABLE IF NOT EXISTS public.enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id text NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  enrolled_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, course_id)
);

CREATE TABLE IF NOT EXISTS public.lesson_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id text NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  lesson_id text NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  completed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, course_id, lesson_id)
);

CREATE TABLE IF NOT EXISTS public.certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id text NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  course_title text NOT NULL,
  category text NOT NULL,
  certificate_code text NOT NULL UNIQUE,
  issued_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, course_id)
);

-- 4. Opportunities & Learner Saves/Applications
CREATE TABLE IF NOT EXISTS public.opportunities (
  id text PRIMARY KEY,
  title text NOT NULL,
  organization text NOT NULL,
  location text NOT NULL,
  type text NOT NULL CHECK (type IN ('Internship', 'Entry-Level Job', 'Training Programme', 'Scholarship')),
  category text NOT NULL,
  deadline date NOT NULL,
  compensation text,
  description text NOT NULL,
  requirements text[] NOT NULL DEFAULT '{}'::text[],
  application_instructions text NOT NULL,
  apply_contact text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.saved_opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  opportunity_id text NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, opportunity_id)
);

CREATE TABLE IF NOT EXISTS public.opportunity_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  opportunity_id text NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'submitted',
  applied_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, opportunity_id)
);

-- 5. Tech Community Forum & Moderation
CREATE TABLE IF NOT EXISTS public.community_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id text UNIQUE,
  author_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  author_name text NOT NULL,
  author_role text NOT NULL,
  is_announcement boolean NOT NULL DEFAULT false,
  category text NOT NULL,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 4 AND 120),
  body text NOT NULL CHECK (char_length(trim(body)) BETWEEN 10 AND 1000),
  hidden_by_moderation boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.community_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id text UNIQUE,
  post_id uuid NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  author_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  author_name text NOT NULL,
  author_role text NOT NULL,
  body text NOT NULL CHECK (char_length(trim(body)) BETWEEN 2 AND 600),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.community_likes (
  post_id uuid NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.community_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason text NOT NULL CHECK (char_length(trim(reason)) BETWEEN 3 AND 250),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (post_id, reporter_id)
);

-- 6. Notifications & Per-User Read State
CREATE TABLE IF NOT EXISTS public.notifications (
  id text PRIMARY KEY,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL CHECK (type IN ('course', 'reminder', 'opportunity', 'announcement')),
  target_tab text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notification_reads (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  notification_id text NOT NULL REFERENCES public.notifications(id) ON DELETE CASCADE,
  read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, notification_id)
);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(lower(email));
CREATE INDEX IF NOT EXISTS idx_profiles_phone ON public.profiles(phone) WHERE phone IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_lessons_course_order ON public.lessons(course_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_enrollments_user ON public.enrollments(user_id);
CREATE INDEX IF NOT EXISTS idx_lesson_progress_user_course ON public.lesson_progress(user_id, course_id);
CREATE INDEX IF NOT EXISTS idx_certificates_user ON public.certificates(user_id);
CREATE INDEX IF NOT EXISTS idx_saved_opp_user ON public.saved_opportunities(user_id);
CREATE INDEX IF NOT EXISTS idx_app_opp_user ON public.opportunity_applications(user_id);
CREATE INDEX IF NOT EXISTS idx_posts_visible_created ON public.community_posts(hidden_by_moderation, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_replies_post_created ON public.community_replies(post_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_reports_post ON public.community_reports(post_id);
