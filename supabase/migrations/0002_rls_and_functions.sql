-- Zamfara Skills Hub: Row Level Security (RLS) Policies & Secure Database Functions

-- Enable RLS across all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunity_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_reads ENABLE ROW LEVEL SECURITY;

-- Profiles policies
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id AND role = 'learner');

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
  );

-- Public / Learner Read Policies for Catalog & Notifications
DROP POLICY IF EXISTS "Anyone can view courses" ON public.courses;
CREATE POLICY "Anyone can view courses"
  ON public.courses FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Anyone can view lessons" ON public.lessons;
CREATE POLICY "Anyone can view lessons"
  ON public.lessons FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Anyone can view active opportunities" ON public.opportunities;
CREATE POLICY "Anyone can view active opportunities"
  ON public.opportunities FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "Authenticated learners can view notifications" ON public.notifications;
CREATE POLICY "Authenticated learners can view notifications"
  ON public.notifications FOR SELECT
  TO authenticated
  USING (true);

-- Per-user learning records (strict owner-only RLS)
DROP POLICY IF EXISTS "Users manage own enrollments" ON public.enrollments;
CREATE POLICY "Users manage own enrollments"
  ON public.enrollments FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own lesson progress" ON public.lesson_progress;
CREATE POLICY "Users manage own lesson progress"
  ON public.lesson_progress FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users read own certificates" ON public.certificates;
CREATE POLICY "Users read own certificates"
  ON public.certificates FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own saved opportunities" ON public.saved_opportunities;
CREATE POLICY "Users manage own saved opportunities"
  ON public.saved_opportunities FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own opportunity applications" ON public.opportunity_applications;
CREATE POLICY "Users manage own opportunity applications"
  ON public.opportunity_applications FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage own notification reads" ON public.notification_reads;
CREATE POLICY "Users manage own notification reads"
  ON public.notification_reads FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Community forum policies
DROP POLICY IF EXISTS "Authenticated users read visible posts" ON public.community_posts;
CREATE POLICY "Authenticated users read visible posts"
  ON public.community_posts FOR SELECT
  TO authenticated
  USING (hidden_by_moderation = false OR author_id = auth.uid());

DROP POLICY IF EXISTS "Authenticated users create learner posts" ON public.community_posts;
CREATE POLICY "Authenticated users create learner posts"
  ON public.community_posts FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = author_id
    AND is_announcement = false
    AND hidden_by_moderation = false
  );

DROP POLICY IF EXISTS "Authors update own posts" ON public.community_posts;
CREATE POLICY "Authors update own posts"
  ON public.community_posts FOR UPDATE
  TO authenticated
  USING (auth.uid() = author_id)
  WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "Authors delete own posts" ON public.community_posts;
CREATE POLICY "Authors delete own posts"
  ON public.community_posts FOR DELETE
  TO authenticated
  USING (auth.uid() = author_id);

DROP POLICY IF EXISTS "Authenticated users read replies on visible posts" ON public.community_replies;
CREATE POLICY "Authenticated users read replies on visible posts"
  ON public.community_replies FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.community_posts p
      WHERE p.id = post_id AND (p.hidden_by_moderation = false OR p.author_id = auth.uid())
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
  USING (auth.uid() = reporter_id);

DROP POLICY IF EXISTS "Users submit own reports" ON public.community_reports;
CREATE POLICY "Users submit own reports"
  ON public.community_reports FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = reporter_id);

-- Updated_at Trigger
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

-- Auto-provision profile on Supabase Auth signup
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name text;
  v_phone text;
  v_lga text;
BEGIN
  v_full_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''),
    split_part(COALESCE(NEW.email, 'Learner'), '@', 1)
  );
  v_phone := NULLIF(regexp_replace(COALESCE(NEW.raw_user_meta_data ->> 'phone', ''), '[\s\-()]', '', 'g'), '');
  v_lga := COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'lga'), ''), 'Gusau');

  INSERT INTO public.profiles (id, full_name, email, phone, lga)
  VALUES (NEW.id, left(v_full_name, 80), lower(NEW.email), v_phone, left(v_lga, 50))
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        full_name = COALESCE(NULLIF(public.profiles.full_name, ''), EXCLUDED.full_name),
        phone = COALESCE(public.profiles.phone, EXCLUDED.phone);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();

-- Secure atomic lesson completion & server-verified certificate issuance
CREATE OR REPLACE FUNCTION public.complete_lesson_and_issue_certificate(
  p_course_id text,
  p_lesson_id text,
  p_completed boolean DEFAULT true
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_course public.courses%ROWTYPE;
  v_lesson_exists boolean;
  v_total_lessons integer;
  v_completed_count integer;
  v_existing_cert public.certificates%ROWTYPE;
  v_new_cert public.certificates%ROWTYPE;
  v_code text;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_course FROM public.courses WHERE id = p_course_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Course not found';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.lessons WHERE id = p_lesson_id AND course_id = p_course_id
  ) INTO v_lesson_exists;

  IF NOT v_lesson_exists THEN
    RAISE EXCEPTION 'Lesson not found in course';
  END IF;

  INSERT INTO public.enrollments (user_id, course_id)
  VALUES (v_user_id, p_course_id)
  ON CONFLICT (user_id, course_id) DO NOTHING;

  IF p_completed THEN
    INSERT INTO public.lesson_progress (user_id, course_id, lesson_id)
    VALUES (v_user_id, p_course_id, p_lesson_id)
    ON CONFLICT (user_id, course_id, lesson_id) DO NOTHING;
  ELSE
    DELETE FROM public.lesson_progress
    WHERE user_id = v_user_id AND course_id = p_course_id AND lesson_id = p_lesson_id;
  END IF;

  SELECT count(*) INTO v_total_lessons FROM public.lessons WHERE course_id = p_course_id;
  SELECT count(*) INTO v_completed_count
  FROM public.lesson_progress
  WHERE user_id = v_user_id AND course_id = p_course_id;

  IF p_completed AND v_total_lessons > 0 AND v_completed_count >= v_total_lessons AND v_course.certification_enabled THEN
    SELECT * INTO v_existing_cert
    FROM public.certificates
    WHERE user_id = v_user_id AND course_id = p_course_id;

    IF NOT FOUND THEN
      v_code := 'ZSH-' || upper(left(p_course_id, 4)) || '-' || upper(encode(gen_random_bytes(3), 'hex'));
      INSERT INTO public.certificates (user_id, course_id, course_title, category, certificate_code)
      VALUES (v_user_id, p_course_id, v_course.title, v_course.category, v_code)
      RETURNING * INTO v_new_cert;

      RETURN jsonb_build_object(
        'newlyIssuedCertificate',
        jsonb_build_object(
          'courseId', v_new_cert.course_id,
          'courseTitle', v_new_cert.course_title,
          'category', v_new_cert.category,
          'issuedAt', v_new_cert.issued_at,
          'certificateCode', v_new_cert.certificate_code
        )
      );
    END IF;
  END IF;

  RETURN jsonb_build_object('newlyIssuedCertificate', NULL);
END;
$$;

REVOKE ALL ON FUNCTION public.complete_lesson_and_issue_certificate(text, text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.complete_lesson_and_issue_certificate(text, text, boolean) TO authenticated;

-- Secure community moderation reporting function (auto-hides post at 2+ unique reports)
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
