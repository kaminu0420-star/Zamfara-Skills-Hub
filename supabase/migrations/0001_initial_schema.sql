-- Zamfara Skills Hub: Production PostgreSQL Schema for Supabase
-- Supports ~100 initial learners with normalized, indexed tables designed for scale.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Learner Profiles (1:1 with Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  legacy_id text UNIQUE,
  full_name text NOT NULL CHECK (char_length(trim(full_name)) BETWEEN 2 AND 80),
  email text NOT NULL UNIQUE,
  phone_number text UNIQUE,
  profile_picture text NOT NULL DEFAULT 'preset:emerald',
  location text NOT NULL DEFAULT 'Gusau',
  bio text NOT NULL DEFAULT '',
  education_level text NOT NULL DEFAULT '',
  interests text[] NOT NULL DEFAULT ARRAY['UI/UX Design', 'Web Development']::text[],
  onboarding_completed boolean NOT NULL DEFAULT false,
  notification_prefs jsonb NOT NULL DEFAULT '{"newCourses": true, "learningReminders": true, "opportunities": true, "communityUpdates": true}'::jsonb,
  role text NOT NULL DEFAULT 'learner' CHECK (role IN ('learner', 'moderator', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Courses & Course Modules
CREATE TABLE IF NOT EXISTS public.courses (
  id text PRIMARY KEY,
  title text NOT NULL,
  description text NOT NULL,
  category text NOT NULL,
  difficulty_level text NOT NULL CHECK (difficulty_level IN ('Beginner', 'Intermediate', 'Advanced')),
  duration text NOT NULL,
  thumbnail_url text,
  instructor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  instructor jsonb NOT NULL DEFAULT '{"name":"Zamfara Skills Hub Instructor","role":"Faculty","bio":""}'::jsonb,
  objectives text[] NOT NULL DEFAULT '{}'::text[],
  certification_enabled boolean NOT NULL DEFAULT true,
  certification_rule text NOT NULL DEFAULT 'Complete all course modules to earn your certificate.',
  popularity integer NOT NULL DEFAULT 0,
  published_status text NOT NULL DEFAULT 'published' CHECK (published_status IN ('draft', 'published', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.course_modules (
  id text PRIMARY KEY,
  course_id text NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL,
  content text[] NOT NULL DEFAULT '{}'::text[],
  module_order integer NOT NULL,
  duration_minutes integer NOT NULL DEFAULT 15,
  module_type text NOT NULL DEFAULT 'reading' CHECK (module_type IN ('reading', 'video', 'exercise')),
  key_takeaways text[] NOT NULL DEFAULT '{}'::text[],
  video_highlights text[],
  quiz_question jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (course_id, module_order)
);

-- 3. Enrollments, Lesson Progress & Certificates
CREATE TABLE IF NOT EXISTS public.enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id text NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  enrollment_status text NOT NULL DEFAULT 'active' CHECK (enrollment_status IN ('active', 'completed', 'dropped')),
  enrolled_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  UNIQUE (learner_id, course_id)
);

CREATE TABLE IF NOT EXISTS public.lesson_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id text NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  module_id text NOT NULL REFERENCES public.course_modules(id) ON DELETE CASCADE,
  completion_status text NOT NULL DEFAULT 'completed' CHECK (completion_status IN ('in_progress', 'completed')),
  completed_at timestamptz DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (learner_id, course_id, module_id)
);

CREATE TABLE IF NOT EXISTS public.certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id text NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  course_title text NOT NULL,
  category text NOT NULL,
  certificate_number text NOT NULL UNIQUE,
  certificate_url text,
  issued_at timestamptz NOT NULL DEFAULT now(),
  verification_status text NOT NULL DEFAULT 'verified' CHECK (verification_status IN ('verified', 'revoked')),
  UNIQUE (learner_id, course_id)
);

-- 4. Opportunities, Saved Opportunities & Applications
CREATE TABLE IF NOT EXISTS public.opportunities (
  id text PRIMARY KEY,
  title text NOT NULL,
  organization text NOT NULL,
  description text NOT NULL,
  opportunity_type text NOT NULL CHECK (
    opportunity_type IN ('Internship', 'Employment', 'Scholarship', 'Fellowship', 'Training Programme')
  ),
  location text NOT NULL,
  application_url text,
  deadline date NOT NULL,
  eligibility text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'closed', 'draft')),
  category text NOT NULL,
  compensation text,
  requirements text[] NOT NULL DEFAULT '{}'::text[],
  application_instructions text NOT NULL DEFAULT '',
  apply_contact text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.saved_opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  opportunity_id text NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  saved_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (learner_id, opportunity_id)
);

CREATE TABLE IF NOT EXISTS public.opportunity_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  opportunity_id text NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'reviewed', 'shortlisted', 'withdrawn')),
  applied_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (learner_id, opportunity_id)
);

-- 5. Per-User Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  legacy_id text,
  title text NOT NULL,
  message text NOT NULL,
  notification_type text NOT NULL CHECK (
    notification_type IN ('course', 'reminder', 'opportunity', 'announcement', 'certificate')
  ),
  is_read boolean NOT NULL DEFAULT false,
  target_tab text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, legacy_id)
);

-- 6. AI Tutor Conversations & Messages
CREATE TABLE IF NOT EXISTS public.ai_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  conversation_title text NOT NULL DEFAULT 'Study Helper Session',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ai_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.ai_conversations(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant')),
  message_content text NOT NULL CHECK (char_length(trim(message_content)) > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 7. Tech Community Forum & Moderation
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

-- Performance Indexes across foreign keys, lookups, and common filters
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(lower(email));
CREATE INDEX IF NOT EXISTS idx_profiles_phone ON public.profiles(phone_number) WHERE phone_number IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_courses_published_pop ON public.courses(published_status, popularity DESC);
CREATE INDEX IF NOT EXISTS idx_courses_category ON public.courses(category);
CREATE INDEX IF NOT EXISTS idx_course_modules_course_order ON public.course_modules(course_id, module_order);
CREATE INDEX IF NOT EXISTS idx_enrollments_learner ON public.enrollments(learner_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_course ON public.enrollments(course_id);
CREATE INDEX IF NOT EXISTS idx_lesson_progress_learner_course ON public.lesson_progress(learner_id, course_id);
CREATE INDEX IF NOT EXISTS idx_lesson_progress_module ON public.lesson_progress(module_id);
CREATE INDEX IF NOT EXISTS idx_certificates_learner ON public.certificates(learner_id);
CREATE INDEX IF NOT EXISTS idx_certificates_number ON public.certificates(certificate_number);
CREATE INDEX IF NOT EXISTS idx_opportunities_status_deadline ON public.opportunities(status, deadline);
CREATE INDEX IF NOT EXISTS idx_opportunities_type ON public.opportunities(opportunity_type);
CREATE INDEX IF NOT EXISTS idx_saved_opp_learner ON public.saved_opportunities(learner_id);
CREATE INDEX IF NOT EXISTS idx_app_opp_learner ON public.opportunity_applications(learner_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON public.notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON public.notifications(user_id) WHERE is_read = false;
CREATE INDEX IF NOT EXISTS idx_ai_conversations_user ON public.ai_conversations(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_messages_conv_created ON public.ai_messages(conversation_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_posts_visible_created ON public.community_posts(hidden_by_moderation, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_replies_post_created ON public.community_replies(post_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_reports_post ON public.community_reports(post_id);
