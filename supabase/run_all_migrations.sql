-- >>> supabase/migrations/0001_initial_schema.sql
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

-- >>> supabase/migrations/0002_rls_and_functions.sql
-- Zamfara Skills Hub: Row Level Security (RLS), Helper Functions & Business Logic Triggers

-- Helper: check whether current authenticated user is an admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role = 'admin'
  );
$$;

-- Enable RLS across all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_reports ENABLE ROW LEVEL SECURITY;

-- 1. Profiles RLS
DROP POLICY IF EXISTS "Users read own profile or admins read all" ON public.profiles;
CREATE POLICY "Users read own profile or admins read all"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Users insert own profile" ON public.profiles;
CREATE POLICY "Users insert own profile"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id AND role = 'learner');

DROP POLICY IF EXISTS "Users update own profile without escalating role" ON public.profiles;
CREATE POLICY "Users update own profile without escalating role"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (
    public.is_admin()
    OR (
      auth.uid() = id
      AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
    )
  );

-- 2. Courses & Course Modules RLS (Public read for published courses, Admin CRUD)
DROP POLICY IF EXISTS "Public reads published courses" ON public.courses;
CREATE POLICY "Public reads published courses"
  ON public.courses FOR SELECT
  TO anon, authenticated
  USING (published_status = 'published' OR public.is_admin());

DROP POLICY IF EXISTS "Admins manage courses" ON public.courses;
CREATE POLICY "Admins manage courses"
  ON public.courses FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public reads modules of published courses" ON public.course_modules;
CREATE POLICY "Public reads modules of published courses"
  ON public.course_modules FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = course_id AND (c.published_status = 'published' OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "Admins manage course modules" ON public.course_modules;
CREATE POLICY "Admins manage course modules"
  ON public.course_modules FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 3. Opportunities RLS (Public read for active listings, Admin CRUD)
DROP POLICY IF EXISTS "Public reads active opportunities" ON public.opportunities;
CREATE POLICY "Public reads active opportunities"
  ON public.opportunities FOR SELECT
  TO anon, authenticated
  USING (status = 'active' OR public.is_admin());

DROP POLICY IF EXISTS "Admins manage opportunities" ON public.opportunities;
CREATE POLICY "Admins manage opportunities"
  ON public.opportunities FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 4. Strictly Learner-Owned Learning & Opportunity Tables
DROP POLICY IF EXISTS "Learners manage own enrollments" ON public.enrollments;
CREATE POLICY "Learners manage own enrollments"
  ON public.enrollments FOR ALL
  TO authenticated
  USING (auth.uid() = learner_id OR public.is_admin())
  WITH CHECK (auth.uid() = learner_id);

DROP POLICY IF EXISTS "Learners manage own lesson progress" ON public.lesson_progress;
CREATE POLICY "Learners manage own lesson progress"
  ON public.lesson_progress FOR ALL
  TO authenticated
  USING (auth.uid() = learner_id OR public.is_admin())
  WITH CHECK (auth.uid() = learner_id);

DROP POLICY IF EXISTS "Learners read own certificates" ON public.certificates;
CREATE POLICY "Learners read own certificates"
  ON public.certificates FOR SELECT
  TO authenticated
  USING (auth.uid() = learner_id OR public.is_admin());

DROP POLICY IF EXISTS "Admins manage certificates" ON public.certificates;
CREATE POLICY "Admins manage certificates"
  ON public.certificates FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Learners manage own saved opportunities" ON public.saved_opportunities;
CREATE POLICY "Learners manage own saved opportunities"
  ON public.saved_opportunities FOR ALL
  TO authenticated
  USING (auth.uid() = learner_id)
  WITH CHECK (auth.uid() = learner_id);

DROP POLICY IF EXISTS "Learners manage own opportunity applications" ON public.opportunity_applications;
CREATE POLICY "Learners manage own opportunity applications"
  ON public.opportunity_applications FOR ALL
  TO authenticated
  USING (auth.uid() = learner_id OR public.is_admin())
  WITH CHECK (auth.uid() = learner_id);

-- 5. Per-User Notifications RLS
DROP POLICY IF EXISTS "Users manage own notifications" ON public.notifications;
CREATE POLICY "Users manage own notifications"
  ON public.notifications FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 6. AI Conversations & Messages RLS
DROP POLICY IF EXISTS "Users manage own AI conversations" ON public.ai_conversations;
CREATE POLICY "Users manage own AI conversations"
  ON public.ai_conversations FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own AI messages" ON public.ai_messages;
CREATE POLICY "Users manage own AI messages"
  ON public.ai_messages FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.ai_conversations c
      WHERE c.id = conversation_id AND c.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.ai_conversations c
      WHERE c.id = conversation_id AND c.user_id = auth.uid()
    )
  );

-- 7. Community Forum RLS
DROP POLICY IF EXISTS "Authenticated users read visible posts" ON public.community_posts;
CREATE POLICY "Authenticated users read visible posts"
  ON public.community_posts FOR SELECT
  TO authenticated
  USING (hidden_by_moderation = false OR author_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Authenticated users create learner posts" ON public.community_posts;
CREATE POLICY "Authenticated users create learner posts"
  ON public.community_posts FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = author_id
    AND is_announcement = false
    AND hidden_by_moderation = false
  );

DROP POLICY IF EXISTS "Authors or admins update posts" ON public.community_posts;
CREATE POLICY "Authors or admins update posts"
  ON public.community_posts FOR UPDATE
  TO authenticated
  USING (auth.uid() = author_id OR public.is_admin())
  WITH CHECK (auth.uid() = author_id OR public.is_admin());

DROP POLICY IF EXISTS "Authors or admins delete posts" ON public.community_posts;
CREATE POLICY "Authors or admins delete posts"
  ON public.community_posts FOR DELETE
  TO authenticated
  USING (auth.uid() = author_id OR public.is_admin());

DROP POLICY IF EXISTS "Authenticated users read replies on visible posts" ON public.community_replies;
CREATE POLICY "Authenticated users read replies on visible posts"
  ON public.community_replies FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.community_posts p
      WHERE p.id = post_id AND (p.hidden_by_moderation = false OR p.author_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "Authenticated users create replies" ON public.community_replies;
CREATE POLICY "Authenticated users create replies"
  ON public.community_replies FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "Authenticated users read likes" ON public.community_likes;
CREATE POLICY "Authenticated users read likes"
  ON public.community_likes FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Users manage own likes" ON public.community_likes;
CREATE POLICY "Users manage own likes"
  ON public.community_likes FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users read own reports" ON public.community_reports;
CREATE POLICY "Users read own reports"
  ON public.community_reports FOR SELECT
  TO authenticated
  USING (auth.uid() = reporter_id OR public.is_admin());

DROP POLICY IF EXISTS "Users submit own reports" ON public.community_reports;
CREATE POLICY "Users submit own reports"
  ON public.community_reports FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = reporter_id);

-- 8. Timestamp Triggers
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_lesson_progress_updated_at ON public.lesson_progress;
CREATE TRIGGER trg_lesson_progress_updated_at
  BEFORE UPDATE ON public.lesson_progress
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 9. Auto-Provision Profile & Starter Notifications on Signup
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name text;
  v_phone text;
  v_location text;
BEGIN
  v_full_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''),
    split_part(COALESCE(NEW.email, 'Learner'), '@', 1)
  );
  v_phone := NULLIF(
    regexp_replace(
      COALESCE(NEW.raw_user_meta_data ->> 'phone_number', NEW.raw_user_meta_data ->> 'phone', ''),
      '[\s\-()]',
      '',
      'g'
    ),
    ''
  );
  v_location := COALESCE(
    NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'location', NEW.raw_user_meta_data ->> 'lga')), ''),
    'Gusau'
  );

  INSERT INTO public.profiles (id, full_name, email, phone_number, location)
  VALUES (NEW.id, left(v_full_name, 80), lower(NEW.email), v_phone, left(v_location, 50))
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        full_name = COALESCE(NULLIF(public.profiles.full_name, ''), EXCLUDED.full_name),
        phone_number = COALESCE(public.profiles.phone_number, EXCLUDED.phone_number);

  -- Seed starter hub notifications for the new learner idempotently
  INSERT INTO public.notifications (user_id, legacy_id, title, message, notification_type, target_tab, created_at)
  VALUES
    (NEW.id, 'notif-1', 'New Course Added: Design Systems & Figma Libraries',
     'Build reusable tokens and accessible component variants in our new intermediate UI/UX track.',
     'course', 'explore', now()),
    (NEW.id, 'notif-2', 'Opportunity Deadline Approaching',
     'Applications for the Northern Nigeria Web Engineering Fellowship close on January 30.',
     'opportunity', 'opportunities', now()),
    (NEW.id, 'notif-3', 'Daily Learning Reminder',
     'Set aside 20 minutes today to complete your next lesson and keep your streak moving.',
     'reminder', 'learning', now()),
    (NEW.id, 'notif-4', 'Community Announcement',
     'Saturday mentorship clinics in Gusau and Kaura Namoda are now open for learners.',
     'announcement', 'home', now())
  ON CONFLICT (user_id, legacy_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();

-- 10. Calculate Course Progress Percentage (0 - 100)
CREATE OR REPLACE FUNCTION public.calculate_course_progress(
  p_learner_id uuid,
  p_course_id text
)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN (SELECT count(*) FROM public.course_modules WHERE course_id = p_course_id) = 0 THEN 0
    ELSE round(
      (
        SELECT count(*)::numeric
        FROM public.lesson_progress
        WHERE learner_id = p_learner_id
          AND course_id = p_course_id
          AND completion_status = 'completed'
      ) * 100.0
      / (SELECT count(*)::numeric FROM public.course_modules WHERE course_id = p_course_id)
    )::integer
  END;
$$;

-- 11. Duplicate-Safe Course Enrollment RPC
CREATE OR REPLACE FUNCTION public.enroll_in_course(p_course_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_learner_id uuid := auth.uid();
  v_course public.courses%ROWTYPE;
  v_inserted boolean := false;
BEGIN
  IF v_learner_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_course
  FROM public.courses
  WHERE id = p_course_id AND published_status = 'published';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Course not found or unavailable';
  END IF;

  INSERT INTO public.enrollments (learner_id, course_id, enrollment_status)
  VALUES (v_learner_id, p_course_id, 'active')
  ON CONFLICT (learner_id, course_id) DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;

  IF v_inserted THEN
    INSERT INTO public.notifications (user_id, title, message, notification_type, target_tab)
    VALUES (
      v_learner_id,
      'Enrolled in ' || v_course.title,
      'Your learning track is ready. Complete all modules to earn your verified certificate.',
      'course',
      'learning'
    );
  END IF;

  RETURN jsonb_build_object('enrolled', true, 'alreadyEnrolled', NOT v_inserted);
END;
$$;

REVOKE ALL ON FUNCTION public.enroll_in_course(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.enroll_in_course(text) TO authenticated;

-- 12. Atomic Module Completion, Progress Calculation & Automatic Certificate Issuance
CREATE OR REPLACE FUNCTION public.complete_module_and_issue_certificate(
  p_course_id text,
  p_module_id text,
  p_completed boolean DEFAULT true
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_learner_id uuid := auth.uid();
  v_course public.courses%ROWTYPE;
  v_module_exists boolean;
  v_progress_pct integer;
  v_existing_cert public.certificates%ROWTYPE;
  v_new_cert public.certificates%ROWTYPE;
  v_cert_number text;
BEGIN
  IF v_learner_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_course FROM public.courses WHERE id = p_course_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Course not found';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.course_modules WHERE id = p_module_id AND course_id = p_course_id
  ) INTO v_module_exists;

  IF NOT v_module_exists THEN
    RAISE EXCEPTION 'Module not found in course';
  END IF;

  INSERT INTO public.enrollments (learner_id, course_id, enrollment_status)
  VALUES (v_learner_id, p_course_id, 'active')
  ON CONFLICT (learner_id, course_id) DO NOTHING;

  IF p_completed THEN
    INSERT INTO public.lesson_progress (learner_id, course_id, module_id, completion_status, completed_at)
    VALUES (v_learner_id, p_course_id, p_module_id, 'completed', now())
    ON CONFLICT (learner_id, course_id, module_id) DO UPDATE
      SET completion_status = 'completed',
          completed_at = COALESCE(public.lesson_progress.completed_at, now()),
          updated_at = now();
  ELSE
    DELETE FROM public.lesson_progress
    WHERE learner_id = v_learner_id AND course_id = p_course_id AND module_id = p_module_id;
  END IF;

  v_progress_pct := public.calculate_course_progress(v_learner_id, p_course_id);

  IF v_progress_pct >= 100 THEN
    UPDATE public.enrollments
    SET enrollment_status = 'completed',
        completed_at = COALESCE(completed_at, now())
    WHERE learner_id = v_learner_id AND course_id = p_course_id;
  ELSE
    UPDATE public.enrollments
    SET enrollment_status = 'active',
        completed_at = NULL
    WHERE learner_id = v_learner_id AND course_id = p_course_id;
  END IF;

  IF p_completed AND v_progress_pct >= 100 AND v_course.certification_enabled THEN
    SELECT * INTO v_existing_cert
    FROM public.certificates
    WHERE learner_id = v_learner_id AND course_id = p_course_id;

    IF NOT FOUND THEN
      v_cert_number := 'ZSH-' || upper(left(p_course_id, 4)) || '-' || upper(encode(gen_random_bytes(3), 'hex'));
      INSERT INTO public.certificates (
        learner_id,
        course_id,
        course_title,
        category,
        certificate_number,
        verification_status
      )
      VALUES (
        v_learner_id,
        p_course_id,
        v_course.title,
        v_course.category,
        v_cert_number,
        'verified'
      )
      RETURNING * INTO v_new_cert;

      INSERT INTO public.notifications (user_id, title, message, notification_type, target_tab)
      VALUES (
        v_learner_id,
        'Certificate Earned: ' || v_course.title,
        'Congratulations! Your verified certificate (' || v_new_cert.certificate_number || ') is ready in My Learning.',
        'certificate',
        'learning'
      );

      RETURN jsonb_build_object(
        'progressPct', v_progress_pct,
        'newlyIssuedCertificate',
        jsonb_build_object(
          'courseId', v_new_cert.course_id,
          'courseTitle', v_new_cert.course_title,
          'category', v_new_cert.category,
          'issuedAt', v_new_cert.issued_at,
          'certificateCode', v_new_cert.certificate_number
        )
      );
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'progressPct', v_progress_pct,
    'newlyIssuedCertificate', NULL
  );
END;
$$;

REVOKE ALL ON FUNCTION public.complete_module_and_issue_certificate(text, text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.complete_module_and_issue_certificate(text, text, boolean) TO authenticated;

-- 13. Secure Community Moderation Reporting Function (auto-hides post at 2+ unique reports)
CREATE OR REPLACE FUNCTION public.report_community_post(
  p_post_id uuid,
  p_reason text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_post public.community_posts%ROWTYPE;
  v_report_count integer;
  v_hidden boolean := false;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF char_length(trim(COALESCE(p_reason, ''))) < 3 THEN
    RAISE EXCEPTION 'Please provide a valid reason for reporting.';
  END IF;

  SELECT * INTO v_post FROM public.community_posts WHERE id = p_post_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Post not found.';
  END IF;

  INSERT INTO public.community_reports (post_id, reporter_id, reason)
  VALUES (p_post_id, v_user_id, left(trim(p_reason), 250))
  ON CONFLICT (post_id, reporter_id) DO NOTHING;

  SELECT count(*) INTO v_report_count FROM public.community_reports WHERE post_id = p_post_id;

  IF v_report_count >= 2 AND NOT v_post.is_announcement THEN
    UPDATE public.community_posts
    SET hidden_by_moderation = true
    WHERE id = p_post_id;
    v_hidden := true;
  ELSE
    v_hidden := v_post.hidden_by_moderation;
  END IF;

  RETURN jsonb_build_object(
    'hidden', v_hidden,
    'reportCount', v_report_count
  );
END;
$$;

REVOKE ALL ON FUNCTION public.report_community_post(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.report_community_post(uuid, text) TO authenticated;

-- >>> supabase/migrations/0003_storage_buckets.sql
-- Zamfara Skills Hub: Supabase Storage Buckets & Owner-Scoped Policies

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'profile-pictures',
    'profile-pictures',
    true,
    2097152,
    ARRAY['image/png', 'image/jpeg', 'image/webp']
  ),
  (
    'course-thumbnails',
    'course-thumbnails',
    true,
    5242880,
    ARRAY['image/png', 'image/jpeg', 'image/webp']
  ),
  (
    'learning-materials',
    'learning-materials',
    false,
    10485760,
    ARRAY['application/pdf', 'image/png', 'image/jpeg', 'image/webp']
  ),
  (
    'certificates',
    'certificates',
    false,
    5242880,
    ARRAY['application/pdf', 'image/png']
  )
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 1. Profile Pictures: public read, strictly owner-folder write/update/delete
DROP POLICY IF EXISTS "Public read profile pictures" ON storage.objects;
CREATE POLICY "Public read profile pictures"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'profile-pictures');

DROP POLICY IF EXISTS "Users upload own profile picture" ON storage.objects;
CREATE POLICY "Users upload own profile picture"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'profile-pictures'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users update own profile picture" ON storage.objects;
CREATE POLICY "Users update own profile picture"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'profile-pictures'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'profile-pictures'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users delete own profile picture" ON storage.objects;
CREATE POLICY "Users delete own profile picture"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'profile-pictures'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- 2. Course Thumbnails: public read, admin-only write
DROP POLICY IF EXISTS "Public read course thumbnails" ON storage.objects;
CREATE POLICY "Public read course thumbnails"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'course-thumbnails');

DROP POLICY IF EXISTS "Admins manage course thumbnails" ON storage.objects;
CREATE POLICY "Admins manage course thumbnails"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'course-thumbnails' AND public.is_admin())
  WITH CHECK (bucket_id = 'course-thumbnails' AND public.is_admin());

-- 3. Learning Materials: authenticated learner read, admin-only write
DROP POLICY IF EXISTS "Authenticated read learning materials" ON storage.objects;
CREATE POLICY "Authenticated read learning materials"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'learning-materials');

DROP POLICY IF EXISTS "Admins manage learning materials" ON storage.objects;
CREATE POLICY "Admins manage learning materials"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'learning-materials' AND public.is_admin())
  WITH CHECK (bucket_id = 'learning-materials' AND public.is_admin());

-- 4. Certificates: strictly private owner-folder read, admin/service write
DROP POLICY IF EXISTS "Learners read own certificate files" ON storage.objects;
CREATE POLICY "Learners read own certificate files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'certificates'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
  );

DROP POLICY IF EXISTS "Admins manage certificate files" ON storage.objects;
CREATE POLICY "Admins manage certificate files"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'certificates' AND public.is_admin())
  WITH CHECK (bucket_id = 'certificates' AND public.is_admin());

-- >>> supabase/migrations/0004_seed_catalog_and_community.sql
-- Zamfara Skills Hub: Seed Catalog (Courses, Modules, Opportunities, Community Discussions)

-- Courses
INSERT INTO public.courses (
  id,
  title,
  category,
  difficulty_level,
  duration,
  instructor,
  description,
  objectives,
  thumbnail_url,
  certification_enabled,
  certification_rule,
  popularity,
  published_status
)
VALUES
  (
    'uiux-foundations',
    'Mobile UI/UX Design Foundations',
    'UI/UX Design',
    'Beginner',
    '4 Weeks · 3.5 hrs',
    '{"name":"Amina Bello","role":"Senior Product Designer, Gusau Tech Collective","bio":"Designs accessible mobile products for emerging markets across Northern Nigeria."}'::jsonb,
    'Learn how to transform everyday community problems in Zamfara into clear mobile wireframes, readable typography hierarchies, and interactive Figma prototypes.',
    ARRAY[
      'Conduct lightweight user interviews with local learners and small business owners',
      'Structure mobile screens around ergonomic thumb zones and 44px touch targets',
      'Build reusable components, spacing grids, and high-contrast color systems',
      'Test a clickable prototype with five real users and iterate on feedback'
    ],
    '/src/assets/images/course_uiux_banner_1796650709186.jpg',
    true,
    'Complete all 4 lessons and pass the module review check.',
    98,
    'published'
  ),
  (
    'webdev-html-css-ts',
    'Modern Web Development with HTML, CSS & TypeScript',
    'Web Development',
    'Beginner',
    '6 Weeks · 5 hrs',
    '{"name":"Ibrahim Sani","role":"Lead Frontend Engineer, Northern Digital Labs","bio":"Builds lightweight web platforms and mentors aspiring developers across Zamfara and Kano."}'::jsonb,
    'Build fast, responsive websites from scratch using semantic HTML, modern Flexbox/Grid layouts, and clean TypeScript logic.',
    ARRAY[
      'Write semantic, accessible HTML5 document structures',
      'Build mobile-first responsive layouts using CSS Grid and Flexbox',
      'Add interactive state and form validation with TypeScript',
      'Optimize page assets so sites load fast over mobile networks'
    ],
    '/src/assets/images/course_webdev_banner_1796650709204.jpg',
    true,
    'Complete all 4 lessons and pass the knowledge check.',
    95,
    'published'
  ),
  (
    'data-analysis-spreadsheets-sql',
    'Practical Data Analysis with Spreadsheets & SQL',
    'Data Analysis',
    'Beginner',
    '5 Weeks · 4 hrs',
    '{"name":"Kabir Musa","role":"Data Analyst, Gusau Civic Data Initiative","bio":"Specializes in agricultural market analytics, public-sector reporting, and SQL training."}'::jsonb,
    'Clean messy records, calculate meaningful summaries, and answer real business questions using spreadsheets and structured SQL queries.',
    ARRAY[
      'Clean duplicate rows, missing dates, and inconsistent text formatting',
      'Write summary formulas (SUMIFS, COUNTIFS, XLOOKUP) and pivot tables',
      'Query relational tables with SELECT, WHERE, GROUP BY, and JOIN',
      'Present findings with honest, uncluttered charts'
    ],
    '/src/assets/images/course_data_banner_1796650709858.jpg',
    true,
    'Complete all 3 lessons and pass the final SQL check.',
    92,
    'published'
  ),
  (
    'graphic-design-brand-systems',
    'Graphic Design & Visual Brand Identity',
    'Graphic Design',
    'Beginner',
    '4 Weeks · 3 hrs',
    '{"name":"Zainab Danladi","role":"Creative Director, Craft & Type Studio","bio":"Helps local entrepreneurs and startups craft memorable logos and print collateral."}'::jsonb,
    'Master visual hierarchy, grid composition, color harmony, and logo craftsmanship for local SMEs, events, and digital campaigns.',
    ARRAY[
      'Balance positive and negative space in poster and flyer layouts',
      'Select readable font pairings for print and social graphics',
      'Design scalable vector marks that stay crisp in monochrome'
    ],
    NULL,
    true,
    'Complete all 3 lessons to unlock your course certificate.',
    88,
    'published'
  ),
  (
    'digital-marketing-growth',
    'Digital Marketing for Growing Businesses',
    'Digital Marketing',
    'Beginner',
    '3 Weeks · 2.5 hrs',
    '{"name":"Sadiq Umar","role":"Growth Strategist, Arewa Commerce Network","bio":"Advises SMEs across Northern Nigeria on customer acquisition and WhatsApp commerce."}'::jsonb,
    'Learn practical audience targeting, content calendars, local SEO, and analytics tracking to help businesses grow ethically online.',
    ARRAY[
      'Define ideal customer personas and value propositions',
      'Plan consistent weekly content across search and social channels',
      'Measure conversion rates instead of vanity view counts'
    ],
    NULL,
    false,
    'Certificate verification rules are currently being finalized for this track.',
    85,
    'published'
  ),
  (
    'cybersecurity-essentials',
    'Cybersecurity & Digital Safety Essentials',
    'Cybersecurity',
    'Intermediate',
    '4 Weeks · 3.5 hrs',
    '{"name":"Fatima Lawal","role":"Information Security Specialist","bio":"Trains youth hubs and SMEs in threat awareness, account hardening, and secure operations."}'::jsonb,
    'Protect personal accounts, spot phishing attempts, secure Wi-Fi networks, and understand core defensive security principles.',
    ARRAY[
      'Detect phishing links, social engineering, and credential harvesting',
      'Configure multi-factor authentication and password managers',
      'Understand HTTPS, encryption basics, and safe device hygiene'
    ],
    NULL,
    true,
    'Complete all 3 lessons and pass the incident scenario check.',
    90,
    'published'
  ),
  (
    'webdev-react-spa',
    'Interactive Apps with React & API Integration',
    'Web Development',
    'Intermediate',
    '5 Weeks · 4.5 hrs',
    '{"name":"Ibrahim Sani","role":"Lead Frontend Engineer, Northern Digital Labs","bio":"Builds lightweight web platforms and mentors aspiring developers across Zamfara and Kano."}'::jsonb,
    'Step up from static web pages to component-driven React interfaces that fetch live data and handle loading and error states cleanly.',
    ARRAY[
      'Compose reusable React components with clean TypeScript props',
      'Manage user state with useState and useEffect hooks',
      'Integrate REST APIs with proper loading and empty states'
    ],
    NULL,
    true,
    'Complete both lessons to earn your track certificate.',
    87,
    'published'
  ),
  (
    'uiux-design-systems',
    'Design Systems & Figma Component Libraries',
    'UI/UX Design',
    'Intermediate',
    '4 Weeks · 3 hrs',
    '{"name":"Amina Bello","role":"Senior Product Designer, Gusau Tech Collective","bio":"Designs accessible mobile products for emerging markets across Northern Nigeria."}'::jsonb,
    'Scale your UI craft by building reusable tokens, button variants, form patterns, and clear documentation for engineering teams.',
    ARRAY[
      'Organize color, spacing, and typography tokens systematically',
      'Build auto-layout Figma components with clean variants',
      'Hand off developer-ready specs without ambiguity'
    ],
    NULL,
    true,
    'Complete all lessons to qualify for certification.',
    84,
    'published'
  )
ON CONFLICT (id) DO UPDATE
  SET title = EXCLUDED.title,
      category = EXCLUDED.category,
      difficulty_level = EXCLUDED.difficulty_level,
      duration = EXCLUDED.duration,
      instructor = EXCLUDED.instructor,
      description = EXCLUDED.description,
      objectives = EXCLUDED.objectives,
      thumbnail_url = EXCLUDED.thumbnail_url,
      certification_enabled = EXCLUDED.certification_enabled,
      certification_rule = EXCLUDED.certification_rule,
      popularity = EXCLUDED.popularity,
      published_status = EXCLUDED.published_status;

-- Course Modules
INSERT INTO public.course_modules (
  id,
  course_id,
  module_order,
  title,
  duration_minutes,
  module_type,
  description,
  content,
  key_takeaways,
  video_highlights,
  quiz_question
)
VALUES
  ('uiux-1', 'uiux-foundations', 1, 'Understanding User Needs & Problem Framing', 18, 'reading',
   'Discover how human-centered research uncovers real obstacles before opening any design tool.',
   ARRAY['Great digital products start by listening closely to the people who will use them every day. Before sketching screens, ask what task a learner or merchant is trying to finish and what slows them down—such as slow 3G connectivity, small smartphone screens, or unfamiliar jargon.','Write a concise Problem Statement that names the user, their goal, and the barrier. For example: "Young tailors in Gusau need a quick way to send measurement receipts over mobile data without losing customer records."'],
   ARRAY['Observe real workflows before designing solutions.','Design for low-bandwidth and daylight readability first.','Keep problem statements specific and measurable.'],
   NULL,
   '{"prompt":"What is the most important step before drawing UI wireframes?","options":["Picking brand gradients and animations","Understanding the user goal and real-world constraints","Writing backend database code"],"correctIndex":1,"explanation":"Clarifying user goals and constraints ensures every screen solves an actual need."}'::jsonb),
  ('uiux-2', 'uiux-foundations', 2, 'Mobile Layout Grids & Thumb-Zone Ergonomics', 22, 'video',
   'Organize navigation bars, cards, and primary buttons where thumbs reach comfortably.',
   ARRAY['Most learners interact with smartphones one-handed. Keep primary navigation tabs and high-priority action buttons in the lower third of the screen, and reserve the top header for titles and secondary actions.','Ensure every clickable button or row has at least a 44×44px tap area with generous spacing so users never tap the wrong option accidentally.'],
   ARRAY['Use an 8px spatial rhythm for consistent padding and gaps.','Maintain 44px minimum touch targets on mobile controls.','Limit bottom navigation to 3–5 clear destinations.'],
   ARRAY['00:00 — Anatomy of a 375px smartphone viewport','04:15 — Natural thumb arc vs. hard-to-reach corners','09:40 — Converting a cluttered menu into 5 clean tabs'],
   NULL),
  ('uiux-3', 'uiux-foundations', 3, 'Typography, Contrast & Accessible Color', 20, 'reading',
   'Pair readable fonts and maintain WCAG AA contrast for crisp outdoor legibility.',
   ARRAY['A readable interface depends on clear size contrast between headings, body copy, and supporting metadata. Avoid setting body text smaller than 14px–16px, and separate metadata cleanly with middots rather than cluttered boxes.','Never rely on color alone to signal success or error states—always pair color with an explicit label or clear icon.'],
   ARRAY['Maintain at least 4.5:1 contrast for body text.','Use tabular numerals for progress percentages and scores.','Pair semantic colors with descriptive text labels.'],
   NULL, NULL),
  ('uiux-4', 'uiux-foundations', 4, 'Interactive Prototyping & Usability Check', 25, 'exercise',
   'Connect your wireframes into a testable user journey and validate navigation clarity.',
   ARRAY['Link your Onboarding, Home Dashboard, and Course Detail frames into a complete flow. Ask a friend to complete a task—such as finding and enrolling in a course—without giving them hints.','Note where they hesitate or tap the wrong label. Simplifying a single confusing button label often doubles task completion.'],
   ARRAY['Test real tasks, not individual screens in isolation.','Watch where users hesitate rather than defending your layout.'],
   NULL,
   '{"prompt":"When running a usability test with a new learner, what should you do?","options":["Explain every button before they touch the screen","Give them a realistic task and observe where they hesitate","Ask only whether they like the colors"],"correctIndex":1,"explanation":"Observing unguided task completion reveals genuine navigation friction."}'::jsonb),

  ('web-1', 'webdev-html-css-ts', 1, 'Semantic HTML & Accessible Document Structure', 20, 'reading',
   'Use landmark tags like header, main, nav, and section to build solid web foundations.',
   ARRAY['Semantic HTML communicates meaning to browsers, search engines, and screen readers alike. Using <button> for actions and <a href> for links guarantees keyboard navigation works automatically without extra scripts.','Always connect form inputs to explicit <label> elements so mobile users can tap the label to focus the input field.'],
   ARRAY['Prefer native <button> and <a> tags over clickable <div> elements.','Structure pages with one clear <h1> and logical heading levels.'],
   NULL, NULL),
  ('web-2', 'webdev-html-css-ts', 2, 'Responsive Layouts with Flexbox & CSS Grid', 25, 'video',
   'Design layouts that adapt seamlessly from 375px phones to 1440px desktop monitors.',
   ARRAY['Start with single-column mobile styles so content stacks cleanly without horizontal scrolling. Then use responsive breakpoints to expand into multi-column grids on tablets and desktops.','Use CSS Grid for two-dimensional card galleries and Flexbox for aligning buttons, icons, and navigation bars.'],
   ARRAY['Mobile-first breakpoints keep CSS concise and fast.','Avoid fixed pixel widths that overflow narrow phone screens.'],
   ARRAY['00:00 — Flex direction, gaps, and alignment','06:20 — Responsive CSS Grid with auto-fit columns','12:10 — Testing 375px mobile vs 1280px desktop views'],
   NULL),
  ('web-3', 'webdev-html-css-ts', 3, 'TypeScript Essentials & Safe DOM Interactions', 28, 'reading',
   'Catch bugs early with TypeScript interfaces and clean event handlers.',
   ARRAY['TypeScript adds static types on top of JavaScript so your editor catches typos and missing properties before your code ever reaches a user browser.','Define explicit interfaces for course records, form state, and API responses to keep your codebase predictable as it grows.'],
   ARRAY['Type your data models cleanly with interface and type aliases.','Validate user inputs before submitting requests.'],
   NULL,
   '{"prompt":"Why is TypeScript useful when building larger web apps?","options":["It replaces HTML and CSS completely","It catches data type mismatches before runtime","It automatically deploys apps without a server"],"correctIndex":1,"explanation":"Type checking verifies shapes of objects and functions during development."}'::jsonb),
  ('web-4', 'webdev-html-css-ts', 4, 'Low-Bandwidth Web Performance Checklist', 18, 'exercise',
   'Keep bundles small and images optimized for learners on mobile data.',
   ARRAY['Compress photography, defer non-critical scripts, and avoid unnecessary heavy libraries. Fast initial loads respect learners'' data plans and battery life.'],
   ARRAY['Optimize image dimensions and formats.','Keep interactive feedback under 200ms.'],
   NULL, NULL),

  ('data-1', 'data-analysis-spreadsheets-sql', 1, 'Cleaning & Structuring Messy Datasets', 20, 'reading',
   'Turn raw survey responses and sales logs into tidy, analysis-ready tables.',
   ARRAY['Data analysts spend significant time preparing data before making a single chart. Standardize date formats (YYYY-MM-DD), trim extra spaces, and keep one consistent unit per column.','Never overwrite your raw source sheet—always preserve an untouched original tab and perform cleaning in a working copy.'],
   ARRAY['Keep one observation per row and one variable per column.','Preserve raw source data before applying transformations.'],
   NULL, NULL),
  ('data-2', 'data-analysis-spreadsheets-sql', 2, 'Aggregations, Pivot Tables & Metrics', 24, 'video',
   'Summarize thousands of records by LGA, month, or category in seconds.',
   ARRAY['Pivot tables let you group transactions by region or product line without writing complex formulas. Always pair averages with medians when outliers might skew your summary.'],
   ARRAY['Compare totals, averages, and counts side by side.','Check sample sizes before drawing conclusions.'],
   ARRAY['00:00 — Structuring a clean regional sales table','05:30 — Building a multi-dimension Pivot Table','11:00 — Choosing bar charts vs. line charts'],
   NULL),
  ('data-3', 'data-analysis-spreadsheets-sql', 3, 'Essential SQL Queries for Analysts', 26, 'exercise',
   'Filter, sort, and aggregate database tables with SELECT, WHERE, and GROUP BY.',
   ARRAY['SQL lets you ask direct questions of large databases. Start by selecting specific columns instead of SELECT *, filter with WHERE, and aggregate counts with GROUP BY.'],
   ARRAY['SELECT specifies columns; WHERE filters rows; GROUP BY summarizes groups.','Always verify row counts after joining tables.'],
   NULL,
   '{"prompt":"Which SQL clause groups rows together so you can compute totals per category?","options":["ORDER BY","GROUP BY","LIMIT"],"correctIndex":1,"explanation":"GROUP BY aggregates rows sharing a column value for functions like COUNT() or SUM()."}'::jsonb),

  ('gd-1', 'graphic-design-brand-systems', 1, 'Visual Hierarchy & Composition Grids', 18, 'reading',
   'Guide the viewer''s eye from headline to key message in under three seconds.',
   ARRAY['When every element shouts in the same font size, nothing stands out. Establish three clear levels: primary focal headline, supporting detail, and call-to-action.'],
   ARRAY['Leave 30%–40% breathing room around dense text blocks.','Align elements to a consistent column grid.'],
   NULL, NULL),
  ('gd-2', 'graphic-design-brand-systems', 2, 'Color Psychology & Print-Safe Palettes', 20, 'reading',
   'Combine neutral backdrops with disciplined accent hues for digital and print.',
   ARRAY['Limit a brand palette to one dominant neutral, one structural tone, and one primary accent. Always test designs in grayscale to verify contrast works without color.'],
   ARRAY['Check contrast in grayscale before finalizing.','Separate RGB (screens) from CMYK (print) exports.'],
   NULL, NULL),
  ('gd-3', 'graphic-design-brand-systems', 3, 'Vector Logos & Brand Guidelines', 24, 'exercise',
   'Craft simple geometric marks that stay recognizable at 24px favicon size.',
   ARRAY['A strong logo works cleanly in black-and-white before any colors are added. Avoid ultra-thin lines or complex gradients that disappear on small mobile screens.'],
   ARRAY['Design logos in vector format for infinite scaling.','Test legibility at both billboard and mobile icon sizes.'],
   NULL, NULL),

  ('dm-1', 'digital-marketing-growth', 1, 'Audience Research & Value Messaging', 16, 'reading',
   'Speak directly to customer needs rather than listing generic product features.',
   ARRAY['Effective marketing answers three questions fast: who is this for, what problem does it solve today, and how do I take the next step?'],
   ARRAY['Lead with customer outcomes, not buzzwords.','Keep calls-to-action direct and friction-free.'],
   NULL, NULL),
  ('dm-2', 'digital-marketing-growth', 2, 'Local Search & Content Planning', 20, 'reading',
   'Help customers in Zamfara find local services through clear listings and helpful guides.',
   ARRAY['Complete business profiles, accurate opening hours, and helpful answers to common customer questions build lasting organic trust.'],
   ARRAY['Maintain consistent business details across directories.','Track inquiries and sign-ups, not just impressions.'],
   NULL, NULL),

  ('sec-1', 'cybersecurity-essentials', 1, 'Phishing Defense & Social Engineering', 18, 'reading',
   'Identify urgent fake messages, spoofed domains, and OTP scams before clicking.',
   ARRAY['Attackers rarely break encryption first—they persuade people to hand over passwords or one-time verification codes. Always inspect the exact sender domain and never share OTP codes over phone or chat.'],
   ARRAY['Urgency and fear are common social engineering triggers.','Verify requests through a separate official channel.'],
   NULL,
   '{"prompt":"You receive an urgent message asking you to confirm your bank OTP on an unfamiliar link. What should you do?","options":["Reply immediately so your account is not locked","Ignore the link and contact the institution via its official app or number","Forward the OTP to verify it is real"],"correctIndex":1,"explanation":"Legitimate institutions never ask for your OTP via unsolicited links."}'::jsonb),
  ('sec-2', 'cybersecurity-essentials', 2, 'Account Hardening & Multi-Factor Authentication', 20, 'reading',
   'Use unique passphrases and authenticator apps to block credential stuffing.',
   ARRAY['Reusing one password across websites means a single breach exposes every account. Combine unique 14+ character passphrases with app-based MFA.'],
   ARRAY['Never reuse passwords across email, banking, and learning accounts.','Prefer authenticator apps over SMS codes where supported.'],
   NULL, NULL),
  ('sec-3', 'cybersecurity-essentials', 3, 'Network Safety & Secure Browsing', 22, 'exercise',
   'Audit public Wi-Fi risks, software updates, and encrypted connections.',
   ARRAY['Keep operating systems and browsers updated so known vulnerabilities are patched automatically. Avoid sensitive transactions on untrusted public hotspots.'],
   ARRAY['Enable automatic security updates on phones and laptops.','Verify HTTPS lock indicators before entering credentials.'],
   NULL, NULL),

  ('react-1', 'webdev-react-spa', 1, 'Component Architecture & State Flow', 24, 'reading',
   'Break complex screens into small, focused components with predictable state.',
   ARRAY['Keep state as close as possible to where it is needed, and lift shared state up only when multiple views depend on it.'],
   ARRAY['Design pure presentational components whenever possible.','Avoid duplicating derived state values.'],
   NULL, NULL),
  ('react-2', 'webdev-react-spa', 2, 'Fetching APIs with Resilient Error States', 26, 'exercise',
   'Display clear feedback when requests are loading, empty, or offline.',
   ARRAY['Learners on unstable connections need clear retry buttons and honest feedback rather than blank white screens.'],
   ARRAY['Always handle loading, empty, and error states explicitly.','Clean up in-flight requests when components unmount.'],
   NULL, NULL),

  ('ds-1', 'uiux-design-systems', 1, 'Design Tokens & Naming Discipline', 20, 'reading',
   'Name tokens by semantic purpose rather than raw hex shades.',
   ARRAY['Semantic names like surface-primary or accent-action make updating themes and maintaining consistency effortless across teams.'],
   ARRAY['Separate primitive values from semantic UI tokens.','Document spacing and radius rules clearly.'],
   NULL, NULL),
  ('ds-2', 'uiux-design-systems', 2, 'Accessible Component Variants & Handoff', 22, 'exercise',
   'Cover default, hover, focus, disabled, and error states for every interactive control.',
   ARRAY['Developers should never have to guess what happens when a button is loading or an email input is invalid.'],
   ARRAY['Include focus-visible outlines in every interactive component.','Annotate responsive behavior before handoff.'],
   NULL, NULL)
ON CONFLICT (id) DO UPDATE
  SET title = EXCLUDED.title,
      duration_minutes = EXCLUDED.duration_minutes,
      module_type = EXCLUDED.module_type,
      description = EXCLUDED.description,
      content = EXCLUDED.content,
      key_takeaways = EXCLUDED.key_takeaways,
      video_highlights = EXCLUDED.video_highlights,
      quiz_question = EXCLUDED.quiz_question;

-- Opportunities (Covering Internship, Fellowship, Employment, Scholarship, Training Programme)
INSERT INTO public.opportunities (
  id,
  title,
  organization,
  location,
  opportunity_type,
  category,
  deadline,
  compensation,
  description,
  eligibility,
  requirements,
  application_instructions,
  apply_contact,
  application_url,
  status
)
VALUES
  ('opp-gusau-uiux-intern', 'Junior UI/UX Design Intern', 'Savannah Civic Digital Lab', 'Gusau, Zamfara (Hybrid)', 'Internship', 'UI/UX Design', '2027-02-15', '₦65,000 / month stipend',
   'Join a 12-week paid internship collaborating with product mentors to design citizen service portals and mobile tools for SMEs in Zamfara State.',
   'Early-career product designers based in Gusau or neighboring Zamfara LGAs.',
   ARRAY['Completed foundational UI/UX training or equivalent portfolio','Familiarity with wireframing and Figma auto-layout','Resident in or able to commute to Gusau 2 days per week'],
   'Prepare a 2-page PDF or link to one mobile case study showing your problem statement and wireframes.',
   'talent@savannahciviclab.ng',
   'mailto:talent@savannahciviclab.ng',
   'active'),
  ('opp-frontend-fellowship', 'Northern Nigeria Web Engineering Fellowship', 'Arewa Innovation Network', 'Remote · Zamfara Cohort', 'Fellowship', 'Web Development', '2027-01-30', 'Full tuition + data allowance',
   'An intensive 8-week mentorship fellowship pairing emerging frontend developers in Zamfara with senior Nigerian engineers on real open-source projects.',
   'Emerging frontend developers aged 18–30 resident in Zamfara State.',
   ARRAY['Basic knowledge of HTML, CSS, and JavaScript or TypeScript','Access to a laptop or community hub workstation 10 hrs/week','Strong commitment to peer code reviews'],
   'Submit your application profile along with a short summary of one web page you built.',
   'fellowships@arewainnovation.org',
   'mailto:fellowships@arewainnovation.org',
   'active'),
  ('opp-data-junior-analyst', 'Entry-Level Operations Data Assistant', 'Zamfara Agro-Logistics Co-op', 'Talata Mafara / Hybrid', 'Employment', 'Data Analysis', '2027-02-28', '₦120,000 / month',
   'Support weekly supply tracking, inventory reporting, and clean spreadsheet dashboards for regional grain and produce cooperatives.',
   'Graduates or learners with spreadsheet and SQL reporting proficiency.',
   ARRAY['Strong spreadsheet skills (lookup formulas, pivot tables)','Basic SQL querying familiarity is an advantage','Attention to accuracy and clear written reporting'],
   'Submit your CV and a brief note describing a dataset or spreadsheet report you organized.',
   'careers@zamfaraagrocoop.ng',
   'mailto:careers@zamfaraagrocoop.ng',
   'active'),
  ('opp-cyber-scholarship', 'Youth Cybersecurity Foundations Scholarship', 'Sahel Digital Trust Initiative', 'Online · Self-Paced + Live Labs', 'Scholarship', 'Cybersecurity', '2027-03-10', '100% exam voucher + lab access',
   'Merit- and need-based scholarship covering hands-on defensive security labs and industry entry certification vouchers for learners aged 17–28.',
   'Youth aged 17–28 across Zamfara State pursuing defensive cybersecurity.',
   ARRAY['Completed Cybersecurity & Digital Safety Essentials or equivalent','Resident of Zamfara State or neighboring North-West states','Short 150-word motivation statement'],
   'Mark your interest here and prepare a brief statement explaining how you will share digital safety awareness locally.',
   'scholarships@saheldigitaltrust.org',
   'mailto:scholarships@saheldigitaltrust.org',
   'active'),
  ('opp-brand-design-intern', 'Brand & Social Media Design Apprentice', 'Kaura Creative Studio', 'Kaura Namoda / Remote', 'Training Programme', 'Graphic Design', '2027-02-20', '₦50,000 / month stipend',
   'Work alongside senior brand designers producing clean social graphics, event identities, and packaging templates for local entrepreneurs.',
   'Aspiring graphic designers in Kaura Namoda and surrounding communities.',
   ARRAY['Understanding of typography hierarchy and color contrast','3 sample posters or brand concepts'],
   'Share links or screenshots of three original layouts you created.',
   'studio@kauracreative.ng',
   'mailto:studio@kauracreative.ng',
   'active'),
  ('opp-digital-marketing-assoc', 'Junior Digital Growth Associate', 'Gusau Commerce Hub', 'Gusau, Zamfara', 'Employment', 'Digital Marketing', '2027-03-05', '₦95,000 / month',
   'Help local merchants set up online product catalogs, write clear customer messaging, and track weekly inquiry metrics.',
   'Learners who completed Digital Marketing fundamentals and speak Hausa & English.',
   ARRAY['Completed Digital Marketing fundamentals','Clear Hausa and English communication skills'],
   'Apply with a short example of how you would promote a local business online.',
   'jobs@gusaucommerce.ng',
   'mailto:jobs@gusaucommerce.ng',
   'active')
ON CONFLICT (id) DO UPDATE
  SET title = EXCLUDED.title,
      organization = EXCLUDED.organization,
      location = EXCLUDED.location,
      opportunity_type = EXCLUDED.opportunity_type,
      category = EXCLUDED.category,
      deadline = EXCLUDED.deadline,
      compensation = EXCLUDED.compensation,
      description = EXCLUDED.description,
      eligibility = EXCLUDED.eligibility,
      requirements = EXCLUDED.requirements,
      application_instructions = EXCLUDED.application_instructions,
      apply_contact = EXCLUDED.apply_contact,
      application_url = EXCLUDED.application_url,
      status = EXCLUDED.status;

-- Initial Community Posts
INSERT INTO public.community_posts (legacy_id, author_name, author_role, is_announcement, category, title, body, created_at)
VALUES
  ('post-announce-1', 'Zamfara Skills Hub Team', 'Hub Coordinator · Gusau', true, 'Announcement',
   'Cohort 4 Digital Skills Mentorship Clinics Open in Gusau & Kaura Namoda',
   'Weekly peer study circles and portfolio reviews run every Saturday from 10:00 AM. Bring your course notes or questions—beginners across all six skill tracks are welcome.',
   '2026-12-05T09:00:00.000Z'),
  ('post-question-1', 'Maryam Garba', 'UI/UX Design Track · Talata Mafara', false, 'Question',
   'Tips for testing mobile prototypes on slower 3G connections?',
   'I am designing a market price tracker for farmers around Talata Mafara. What image sizes and font weights keep screens fast for learners using basic Android phones?',
   '2026-12-06T14:20:00.000Z'),
  ('post-share-1', 'Bashir Abubakar', 'Data Analysis Learner · Bungudu', false, 'Experience',
   'Completed my first regional produce spreadsheet cleanup',
   'Applied the raw-tab backup rule and GROUP BY summaries from the Data Analysis track to organize 400 cooperative receipts. Ready to tackle the SQL check next!',
   '2026-12-06T18:45:00.000Z')
ON CONFLICT (legacy_id) DO NOTHING;

-- Initial Replies
INSERT INTO public.community_replies (legacy_id, post_id, author_name, author_role, body, created_at)
SELECT 'rep-1', id, 'Yusuf Lawali', 'Web Development Learner',
       'Attended last Saturday in Gusau—the TypeScript layout walkthrough really helped me fix my responsive grid.',
       '2026-12-05T12:30:00.000Z'
FROM public.community_posts WHERE legacy_id = 'post-announce-1'
ON CONFLICT (legacy_id) DO NOTHING;

INSERT INTO public.community_replies (legacy_id, post_id, author_name, author_role, body, created_at)
SELECT 'rep-2', id, 'Amina Bello', 'UI/UX Instructor',
       'Keep hero assets under 120KB, avoid heavy custom icon packs, and use system-friendly spacing with clear text labels so pages remain usable even before images finish loading.',
       '2026-12-06T15:10:00.000Z'
FROM public.community_posts WHERE legacy_id = 'post-question-1'
ON CONFLICT (legacy_id) DO NOTHING;
