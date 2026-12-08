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
