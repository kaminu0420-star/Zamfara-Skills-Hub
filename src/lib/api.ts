import { COURSES, OPPORTUNITIES } from '../data/catalog.ts';
import type {
  AiConversation,
  AiMessage,
  CertificateRecord,
  CommunityPost,
  CommunityReply,
  Course,
  NotificationItem,
  NotificationPrefs,
  Opportunity,
  SkillCategory,
  UserProfile,
} from '../types.ts';
import { isSupabaseConfigured, supabase } from './supabase.ts';

const DEFAULT_PREFS: NotificationPrefs = {
  newCourses: true,
  learningReminders: true,
  opportunities: true,
  communityUpdates: true,
};

const MISSING_SUPABASE_PROD_ERROR =
  'Supabase backend is not configured for this deployment. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Netlify Environment Variables and redeploy.';

function ensureLocalDevFallbackAllowed() {
  if (import.meta.env.PROD) {
    throw new Error(MISSING_SUPABASE_PROD_ERROR);
  }
}

async function request<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

function normalizePhone(phone?: string): string | undefined {
  if (!phone || typeof phone !== 'string') return undefined;
  const cleaned = phone.replace(/[\s\-()]/g, '').trim();
  return cleaned.length > 0 ? cleaned : undefined;
}

function mapSupabaseAuthError(message: string, fallback: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('could not find the table') || lower.includes('schema cache')) {
    return 'Supabase database tables are not initialized yet. Run supabase/run_all_migrations.sql in your Supabase SQL Editor first.';
  }
  if (lower.includes('already registered') || lower.includes('user already exists')) {
    return 'An account with this email address already exists. Please sign in instead.';
  }
  if (lower.includes('invalid login credentials')) {
    return 'Invalid email/phone or password. Please check your credentials and try again.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please confirm your email address using the link sent to your inbox before signing in.';
  }
  if (lower.includes('password should be at least')) {
    return 'Password must be at least 6 characters long.';
  }
  return message || fallback;
}

export async function hydrateSupabaseUser(
  userId: string,
  fallbackEmail?: string
): Promise<UserProfile> {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }

  const [
    profileRes,
    enrollmentsRes,
    progressRes,
    certsRes,
    savedRes,
    appliedRes,
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('enrollments').select('course_id').eq('learner_id', userId),
    supabase
      .from('lesson_progress')
      .select('course_id, module_id, completion_status')
      .eq('learner_id', userId)
      .eq('completion_status', 'completed'),
    supabase
      .from('certificates')
      .select(
        'course_id, course_title, category, issued_at, certificate_number, certificate_url, verification_status'
      )
      .eq('learner_id', userId)
      .order('issued_at', { ascending: false }),
    supabase.from('saved_opportunities').select('opportunity_id').eq('learner_id', userId),
    supabase.from('opportunity_applications').select('opportunity_id').eq('learner_id', userId),
  ]);

  if (profileRes.error) {
    throw new Error(
      mapSupabaseAuthError(profileRes.error.message || '', 'Could not load learner profile.')
    );
  }

  let profile = profileRes.data;
  if (!profile) {
    const { data: authData } = await supabase.auth.getUser();
    const meta = (authData.user?.user_metadata || {}) as Record<string, unknown>;
    const email = (authData.user?.email || fallbackEmail || '').toLowerCase();
    const fullName =
      typeof meta.full_name === 'string' && meta.full_name.trim()
        ? meta.full_name.trim()
        : email.split('@')[0] || 'Learner';
    const rawPhone =
      typeof meta.phone_number === 'string'
        ? meta.phone_number
        : typeof meta.phone === 'string'
        ? meta.phone
        : undefined;
    const rawLocation =
      typeof meta.location === 'string'
        ? meta.location
        : typeof meta.lga === 'string'
        ? meta.lga
        : 'Gusau';

    const { data: inserted, error: insertErr } = await supabase
      .from('profiles')
      .insert({
        id: userId,
        full_name: fullName,
        email,
        phone_number: normalizePhone(rawPhone) || null,
        location: rawLocation || 'Gusau',
      })
      .select('*')
      .single();
    if (insertErr || !inserted) {
      throw new Error(insertErr?.message || 'Could not initialize learner profile.');
    }
    profile = inserted;
  }

  const completedLessonIds: Record<string, string[]> = {};
  for (const row of progressRes.data || []) {
    const cId = row.course_id as string;
    const mId = row.module_id as string;
    if (!completedLessonIds[cId]) completedLessonIds[cId] = [];
    completedLessonIds[cId].push(mId);
  }

  const certificates: CertificateRecord[] = (certsRes.data || []).map((c) => ({
    courseId: c.course_id as string,
    courseTitle: c.course_title as string,
    category: c.category as SkillCategory,
    issuedAt: c.issued_at as string,
    certificateCode: c.certificate_number as string,
    certificateUrl: (c.certificate_url as string | null) || undefined,
    verificationStatus: (c.verification_status as 'verified' | 'revoked') || 'verified',
  }));

  const rawPrefs = (profile.notification_prefs || {}) as Partial<NotificationPrefs>;

  return {
    id: profile.id as string,
    fullName: profile.full_name as string,
    email: profile.email as string,
    phone: (profile.phone_number as string | null) || undefined,
    lga: (profile.location as string | null) || 'Gusau',
    bio: (profile.bio as string | null) || '',
    educationLevel: (profile.education_level as string | null) || '',
    avatar: (profile.profile_picture as string | null) || 'preset:emerald',
    role: (profile.role as UserProfile['role']) || 'learner',
    interests: Array.isArray(profile.interests)
      ? (profile.interests as SkillCategory[])
      : ['UI/UX Design', 'Web Development'],
    onboardingCompleted: Boolean(profile.onboarding_completed),
    notificationPrefs: {
      newCourses: rawPrefs.newCourses ?? DEFAULT_PREFS.newCourses,
      learningReminders: rawPrefs.learningReminders ?? DEFAULT_PREFS.learningReminders,
      opportunities: rawPrefs.opportunities ?? DEFAULT_PREFS.opportunities,
      communityUpdates: rawPrefs.communityUpdates ?? DEFAULT_PREFS.communityUpdates,
    },
    enrolledCourseIds: (enrollmentsRes.data || []).map((e) => e.course_id as string),
    completedLessonIds,
    certificates,
    savedOpportunityIds: (savedRes.data || []).map((s) => s.opportunity_id as string),
    appliedOpportunityIds: (appliedRes.data || []).map((a) => a.opportunity_id as string),
    createdAt: profile.created_at as string,
  };
}

async function fetchSupabasePosts(viewerId: string): Promise<CommunityPost[]> {
  if (!supabase) return [];

  const { data: posts, error } = await supabase
    .from('community_posts')
    .select(
      `
      id,
      author_id,
      author_name,
      author_role,
      is_announcement,
      category,
      title,
      body,
      created_at,
      community_replies (
        id,
        author_id,
        author_name,
        author_role,
        body,
        created_at
      ),
      community_likes (
        user_id
      ),
      community_reports (
        reporter_id
      )
    `
    )
    .eq('hidden_by_moderation', false)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Unable to load community posts.');
  }

  return (posts || []).map((p) => {
    const repliesRaw = Array.isArray(p.community_replies) ? p.community_replies : [];
    const replies: CommunityReply[] = [...repliesRaw]
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
      .map((r) => ({
        id: r.id as string,
        authorId: (r.author_id as string | null) || 'system-hub',
        authorName: r.author_name as string,
        authorRole: r.author_role as string,
        body: r.body as string,
        createdAt: r.created_at as string,
      }));

    const likes = (Array.isArray(p.community_likes) ? p.community_likes : []).map(
      (l) => l.user_id as string
    );
    const reports = Array.isArray(p.community_reports) ? p.community_reports : [];

    return {
      id: p.id as string,
      authorId: (p.author_id as string | null) || 'system-hub',
      authorName: p.author_name as string,
      authorRole: p.author_role as string,
      isAnnouncement: Boolean(p.is_announcement),
      category: p.category as string,
      title: p.title as string,
      body: p.body as string,
      createdAt: p.created_at as string,
      likes,
      replies,
      reportCount: reports.length,
      reportedByMe: reports.some((r) => r.reporter_id === viewerId),
    };
  });
}

export interface RegisterResult {
  token: string | null;
  user: UserProfile | null;
  emailVerificationRequired?: boolean;
  message?: string;
}

export const api = {
  getRestoredSession: async (): Promise<{ token: string; user: UserProfile } | null> => {
    if (!isSupabaseConfigured || !supabase) return null;
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session?.user) return null;
    const profile = await hydrateSupabaseUser(data.session.user.id, data.session.user.email);
    return {
      token: data.session.access_token,
      user: profile,
    };
  },

  logout: async (): Promise<void> => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
  },

  getCatalog: async (): Promise<{ courses: Course[]; opportunities: Opportunity[] }> => {
    if (isSupabaseConfigured && supabase) {
      const [coursesRes, oppsRes] = await Promise.all([
        supabase
          .from('courses')
          .select(
            `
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
            course_modules (
              id,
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
          `
          )
          .eq('published_status', 'published')
          .order('popularity', { ascending: false }),
        supabase.from('opportunities').select('*').eq('status', 'active').order('deadline'),
      ]);

      const dbCourses: Course[] =
        !coursesRes.error && coursesRes.data && coursesRes.data.length > 0
          ? coursesRes.data.map((c) => {
              const rawModules = Array.isArray(c.course_modules) ? c.course_modules : [];
              const sortedModules = [...rawModules].sort((a, b) => a.module_order - b.module_order);
              return {
                id: c.id as string,
                title: c.title as string,
                category: c.category as SkillCategory,
                level: c.difficulty_level as Course['level'],
                duration: c.duration as string,
                instructor: c.instructor as Course['instructor'],
                description: c.description as string,
                objectives: (c.objectives as string[]) || [],
                imageUrl: (c.thumbnail_url as string | null) || undefined,
                certificationEnabled: Boolean(c.certification_enabled),
                certificationRule: c.certification_rule as string,
                popularity: Number(c.popularity) || 0,
                lessons: sortedModules.map((m) => ({
                  id: m.id as string,
                  title: m.title as string,
                  durationMinutes: Number(m.duration_minutes),
                  type: m.module_type as Course['lessons'][number]['type'],
                  summary: m.description as string,
                  content: (m.content as string[]) || [],
                  keyTakeaways: (m.key_takeaways as string[]) || [],
                  videoHighlights: (m.video_highlights as string[] | null) || undefined,
                  quizQuestion:
                    (m.quiz_question as Course['lessons'][number]['quizQuestion']) || undefined,
                })),
              };
            })
          : COURSES;

      const dbOpps: Opportunity[] =
        !oppsRes.error && oppsRes.data && oppsRes.data.length > 0
          ? oppsRes.data.map((o) => ({
              id: o.id as string,
              title: o.title as string,
              organization: o.organization as string,
              location: o.location as string,
              type: o.opportunity_type as Opportunity['type'],
              category: o.category as SkillCategory,
              deadline: o.deadline as string,
              compensation: (o.compensation as string | null) || undefined,
              eligibility: (o.eligibility as string | null) || undefined,
              applicationUrl: (o.application_url as string | null) || undefined,
              description: o.description as string,
              requirements: (o.requirements as string[]) || [],
              applicationInstructions: o.application_instructions as string,
              applyContact: o.apply_contact as string,
            }))
          : OPPORTUNITIES;

      return { courses: dbCourses, opportunities: dbOpps };
    }

    if (import.meta.env.PROD) {
      return { courses: COURSES, opportunities: OPPORTUNITIES };
    }

    return request<{
      courses: Course[];
      opportunities: Opportunity[];
    }>('/api/catalog');
  },

  register: async (payload: {
    fullName: string;
    email: string;
    phone?: string;
    password: string;
    confirmPassword: string;
  }): Promise<RegisterResult> => {
    const trimmedName = payload.fullName.trim();
    const cleanEmail = payload.email.trim().toLowerCase();
    const normalizedPhone = normalizePhone(payload.phone);

    if (trimmedName.length < 2 || trimmedName.length > 80) {
      throw new Error('Please enter your full name (2–80 characters).');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new Error('Please enter a valid email address.');
    }
    if (normalizedPhone && !/^\+?[0-9]{7,15}$/.test(normalizedPhone)) {
      throw new Error('Please enter a valid phone number or leave it blank.');
    }
    if (payload.password.length < 6) {
      throw new Error('Password must be at least 6 characters long.');
    }
    if (payload.password !== payload.confirmPassword) {
      throw new Error('Passwords do not match.');
    }

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password: payload.password,
        options: {
          emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
          data: {
            full_name: trimmedName,
            phone_number: normalizedPhone || null,
            location: 'Gusau',
          },
        },
      });

      if (error) {
        throw new Error(mapSupabaseAuthError(error.message, 'Unable to create account.'));
      }

      if (!data.user) {
        throw new Error('Account creation did not return a user record. Please try again.');
      }

      // Supabase returns empty identities if user email already exists when confirmation is enabled
      if (Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        throw new Error('An account with this email address already exists. Please sign in.');
      }

      if (!data.session) {
        return {
          token: null,
          user: null,
          emailVerificationRequired: true,
          message:
            'Account created! Please check your email inbox and click the verification link before signing in.',
        };
      }

      const user = await hydrateSupabaseUser(data.user.id, data.user.email);
      return {
        token: data.session.access_token,
        user,
        emailVerificationRequired: false,
      };
    }

    ensureLocalDevFallbackAllowed();

    const localRes = await request<{ token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return {
      token: localRes.token,
      user: localRes.user,
      emailVerificationRequired: false,
    };
  },

  login: async (payload: { identifier: string; password: string }) => {
    if (isSupabaseConfigured && supabase) {
      const identifier = payload.identifier.trim();
      if (identifier.includes('@')) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: identifier.toLowerCase(),
          password: payload.password,
        });
        if (error || !data.session || !data.user) {
          throw new Error(
            mapSupabaseAuthError(
              error?.message || '',
              'Invalid credentials. Check your email and password.'
            )
          );
        }
        const user = await hydrateSupabaseUser(data.user.id, data.user.email);
        return { token: data.session.access_token, user };
      }

      const { data: fnData, error: fnError } = await supabase.functions.invoke(
        'auth-identifier-login',
        {
          body: { identifier, password: payload.password },
        }
      );
      if (fnError || !fnData?.session) {
        throw new Error(
          (fnData as { error?: string } | null)?.error ||
            fnError?.message ||
            'Invalid credentials. Check your phone number and password.'
        );
      }
      const { data: sessionData, error: setErr } = await supabase.auth.setSession({
        access_token: fnData.session.access_token,
        refresh_token: fnData.session.refresh_token,
      });
      if (setErr || !sessionData.session || !sessionData.user) {
        throw new Error(setErr?.message || 'Unable to establish authenticated session.');
      }
      const user = await hydrateSupabaseUser(sessionData.user.id, sessionData.user.email);
      return { token: sessionData.session.access_token, user };
    }

    ensureLocalDevFallbackAllowed();

    return request<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  loginDemo: async () => {
    if (isSupabaseConfigured && supabase) {
      const { data: fnData, error: fnError } = await supabase.functions.invoke(
        'auth-identifier-login',
        {
          body: { demo: true },
        }
      );
      if (fnError || !fnData?.session) {
        throw new Error(
          (fnData as { error?: string } | null)?.error ||
            fnError?.message ||
            'Demo learner session could not be initialized.'
        );
      }
      const { data: sessionData, error: setErr } = await supabase.auth.setSession({
        access_token: fnData.session.access_token,
        refresh_token: fnData.session.refresh_token,
      });
      if (setErr || !sessionData.session || !sessionData.user) {
        throw new Error(setErr?.message || 'Unable to open demo learner session.');
      }
      const user = await hydrateSupabaseUser(sessionData.user.id, sessionData.user.email);
      return { token: sessionData.session.access_token, user };
    }

    ensureLocalDevFallbackAllowed();

    return request<{ token: string; user: UserProfile }>('/api/auth/demo', {
      method: 'POST',
    });
  },

  forgotPassword: async (identifier: string) => {
    if (isSupabaseConfigured && supabase) {
      const trimmed = identifier.trim();
      if (!trimmed.includes('@')) {
        throw new Error('Please enter your registered email address to receive a password reset link.');
      }
      const { error } = await supabase.auth.resetPasswordForEmail(trimmed.toLowerCase(), {
        redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
      });
      if (error) {
        throw new Error(error.message || 'Could not send reset email.');
      }
      return {
        message: 'A password reset link has been sent to your email address.',
      };
    }

    ensureLocalDevFallbackAllowed();

    return request<{ message: string; resetCodePreview?: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ identifier }),
    });
  },

  updatePasswordFromRecovery: async (newPassword: string) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Password recovery link is only available with Supabase Auth.');
    }
    if (newPassword.length < 6) {
      throw new Error('New password must be at least 6 characters long.');
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      throw new Error(error.message || 'Unable to update password.');
    }
    return { message: 'Your password has been reset successfully.' };
  },

  resetPassword: (payload: { identifier: string; code: string; newPassword: string }) => {
    ensureLocalDevFallbackAllowed();
    return request<{ message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  changePassword: async (
    token: string,
    payload: { currentPassword: string; newPassword: string }
  ) => {
    if (isSupabaseConfigured && supabase) {
      const { data: userData } = await supabase.auth.getUser();
      const email = userData.user?.email;
      if (!email) {
        throw new Error('Active session email not found.');
      }
      const { error: verifyErr } = await supabase.auth.signInWithPassword({
        email,
        password: payload.currentPassword,
      });
      if (verifyErr) {
        throw new Error('Current password is incorrect.');
      }
      const { error } = await supabase.auth.updateUser({ password: payload.newPassword });
      if (error) {
        throw new Error(error.message || 'Unable to update password.');
      }
      return { message: 'Password updated successfully.' };
    }

    ensureLocalDevFallbackAllowed();

    return request<{ message: string }>(
      '/api/auth/change-password',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token
    );
  },

  updateProfile: async (token: string, payload: Partial<UserProfile>) => {
    if (isSupabaseConfigured && supabase) {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id;
      if (!userId) throw new Error('Authentication required.');

      const updates: Record<string, unknown> = {};
      if (typeof payload.fullName === 'string') updates.full_name = payload.fullName.trim();
      if (typeof payload.email === 'string') updates.email = payload.email.trim().toLowerCase();
      if (payload.phone !== undefined) updates.phone_number = normalizePhone(payload.phone) || null;
      if (typeof payload.lga === 'string') updates.location = payload.lga.trim();
      if (typeof payload.bio === 'string') updates.bio = payload.bio.trim();
      if (typeof payload.educationLevel === 'string') {
        updates.education_level = payload.educationLevel.trim();
      }
      if (typeof payload.avatar === 'string') updates.profile_picture = payload.avatar;
      if (Array.isArray(payload.interests)) updates.interests = payload.interests;
      if (typeof payload.onboardingCompleted === 'boolean') {
        updates.onboarding_completed = payload.onboardingCompleted;
      }
      if (payload.notificationPrefs) updates.notification_prefs = payload.notificationPrefs;

      if (
        typeof payload.email === 'string' &&
        authData.user?.email &&
        payload.email.trim().toLowerCase() !== authData.user.email.toLowerCase()
      ) {
        const { error: authEmailErr } = await supabase.auth.updateUser({
          email: payload.email.trim().toLowerCase(),
        });
        if (authEmailErr) {
          throw new Error(authEmailErr.message || 'Unable to update login email.');
        }
      }

      const { error } = await supabase.from('profiles').update(updates).eq('id', userId);
      if (error) {
        throw new Error(error.message || 'Unable to update profile.');
      }

      const user = await hydrateSupabaseUser(userId, authData.user?.email);
      return { user };
    }

    ensureLocalDevFallbackAllowed();

    return request<{ user: UserProfile }>(
      '/api/profile',
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
      token
    );
  },

  enrollCourse: async (token: string, courseId: string) => {
    if (isSupabaseConfigured && supabase) {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id;
      if (!userId) throw new Error('Authentication required.');

      const { error } = await supabase.rpc('enroll_in_course', {
        p_course_id: courseId,
      });
      if (error) throw new Error(error.message || 'Unable to enroll in course.');

      const user = await hydrateSupabaseUser(userId, authData.user?.email);
      return { user };
    }

    ensureLocalDevFallbackAllowed();

    return request<{ user: UserProfile }>(
      `/api/courses/${encodeURIComponent(courseId)}/enroll`,
      { method: 'POST' },
      token
    );
  },

  completeLesson: async (
    token: string,
    courseId: string,
    lessonId: string,
    completed: boolean
  ) => {
    if (isSupabaseConfigured && supabase) {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id;
      if (!userId) throw new Error('Authentication required.');

      const { data: rpcData, error } = await supabase.rpc(
        'complete_module_and_issue_certificate',
        {
          p_course_id: courseId,
          p_module_id: lessonId,
          p_completed: completed,
        }
      );
      if (error) throw new Error(error.message || 'Unable to update module progress.');

      const user = await hydrateSupabaseUser(userId, authData.user?.email);
      const newlyIssuedCertificate =
        (rpcData as { newlyIssuedCertificate?: CertificateRecord | null } | null)
          ?.newlyIssuedCertificate ?? null;
      return { user, newlyIssuedCertificate };
    }

    ensureLocalDevFallbackAllowed();

    return request<{
      user: UserProfile;
      newlyIssuedCertificate?: CertificateRecord | null;
    }>(
      `/api/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}/complete`,
      {
        method: 'POST',
        body: JSON.stringify({ completed }),
      },
      token
    );
  },

  toggleSaveOpportunity: async (token: string, opportunityId: string) => {
    if (isSupabaseConfigured && supabase) {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id;
      if (!userId) throw new Error('Authentication required.');

      const { data: existing } = await supabase
        .from('saved_opportunities')
        .select('id')
        .eq('learner_id', userId)
        .eq('opportunity_id', opportunityId)
        .maybeSingle();

      if (existing) {
        const { error } = await supabase.from('saved_opportunities').delete().eq('id', existing.id);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await supabase
          .from('saved_opportunities')
          .insert({ learner_id: userId, opportunity_id: opportunityId });
        if (error) throw new Error(error.message);
      }

      const user = await hydrateSupabaseUser(userId, authData.user?.email);
      return { user };
    }

    ensureLocalDevFallbackAllowed();

    return request<{ user: UserProfile }>(
      `/api/opportunities/${encodeURIComponent(opportunityId)}/save`,
      { method: 'POST' },
      token
    );
  },

  applyOpportunity: async (token: string, opportunityId: string) => {
    if (isSupabaseConfigured && supabase) {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id;
      if (!userId) throw new Error('Authentication required.');

      const { error } = await supabase
        .from('opportunity_applications')
        .upsert(
          { learner_id: userId, opportunity_id: opportunityId, status: 'submitted' },
          { onConflict: 'learner_id,opportunity_id' }
        );
      if (error) throw new Error(error.message || 'Unable to submit application.');

      const user = await hydrateSupabaseUser(userId, authData.user?.email);
      return { user };
    }

    ensureLocalDevFallbackAllowed();

    return request<{ user: UserProfile }>(
      `/api/opportunities/${encodeURIComponent(opportunityId)}/apply`,
      { method: 'POST' },
      token
    );
  },

  getCommunityPosts: async (token: string) => {
    if (isSupabaseConfigured && supabase) {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id;
      if (!userId) throw new Error('Authentication required.');
      const posts = await fetchSupabasePosts(userId);
      return { posts };
    }

    ensureLocalDevFallbackAllowed();

    return request<{ posts: CommunityPost[] }>('/api/community/posts', {}, token);
  },

  createCommunityPost: async (
    token: string,
    payload: { category: string; title: string; body: string }
  ) => {
    if (isSupabaseConfigured && supabase) {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id;
      if (!userId) throw new Error('Authentication required.');

      const { data: prof } = await supabase
        .from('profiles')
        .select('full_name, location')
        .eq('id', userId)
        .single();

      const { data: created, error } = await supabase
        .from('community_posts')
        .insert({
          author_id: userId,
          author_name: prof?.full_name || 'Zamfara Learner',
          author_role: `Learner · ${prof?.location || 'Zamfara'}`,
          category: payload.category,
          title: payload.title.trim(),
          body: payload.body.trim(),
          is_announcement: false,
        })
        .select('id')
        .single();

      if (error || !created) {
        throw new Error(error?.message || 'Unable to publish post.');
      }
      const posts = await fetchSupabasePosts(userId);
      const post = posts.find((p) => p.id === created.id);
      if (!post) throw new Error('Post created but could not be loaded.');
      return { post };
    }

    ensureLocalDevFallbackAllowed();

    return request<{ post: CommunityPost }>(
      '/api/community/posts',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token
    );
  },

  likeCommunityPost: async (token: string, postId: string) => {
    if (isSupabaseConfigured && supabase) {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id;
      if (!userId) throw new Error('Authentication required.');

      const { data: existing } = await supabase
        .from('community_likes')
        .select('post_id')
        .eq('post_id', postId)
        .eq('user_id', userId)
        .maybeSingle();

      if (existing) {
        const { error } = await supabase
          .from('community_likes')
          .delete()
          .eq('post_id', postId)
          .eq('user_id', userId);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await supabase
          .from('community_likes')
          .insert({ post_id: postId, user_id: userId });
        if (error) throw new Error(error.message);
      }

      const posts = await fetchSupabasePosts(userId);
      const post = posts.find((p) => p.id === postId);
      if (!post) throw new Error('Post not found.');
      return { post };
    }

    ensureLocalDevFallbackAllowed();

    return request<{ post: CommunityPost }>(
      `/api/community/posts/${encodeURIComponent(postId)}/like`,
      { method: 'POST' },
      token
    );
  },

  replyCommunityPost: async (token: string, postId: string, body: string) => {
    if (isSupabaseConfigured && supabase) {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id;
      if (!userId) throw new Error('Authentication required.');

      const { data: prof } = await supabase
        .from('profiles')
        .select('full_name, location')
        .eq('id', userId)
        .single();

      const { error } = await supabase.from('community_replies').insert({
        post_id: postId,
        author_id: userId,
        author_name: prof?.full_name || 'Zamfara Learner',
        author_role: `Learner · ${prof?.location || 'Zamfara'}`,
        body: body.trim(),
      });
      if (error) throw new Error(error.message || 'Unable to send reply.');

      const posts = await fetchSupabasePosts(userId);
      const post = posts.find((p) => p.id === postId);
      if (!post) throw new Error('Post not found.');
      return { post };
    }

    ensureLocalDevFallbackAllowed();

    return request<{ post: CommunityPost }>(
      `/api/community/posts/${encodeURIComponent(postId)}/reply`,
      {
        method: 'POST',
        body: JSON.stringify({ body }),
      },
      token
    );
  },

  reportCommunityPost: async (token: string, postId: string, reason: string) => {
    if (isSupabaseConfigured && supabase) {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id;
      if (!userId) throw new Error('Authentication required.');

      const { data: rpcData, error } = await supabase.rpc('report_community_post', {
        p_post_id: postId,
        p_reason: reason,
      });
      if (error) throw new Error(error.message || 'Could not submit report.');

      const hidden = Boolean((rpcData as { hidden?: boolean } | null)?.hidden);
      const posts = await fetchSupabasePosts(userId);
      const fallbackPost: CommunityPost = {
        id: postId,
        authorId: '',
        authorName: '',
        authorRole: '',
        category: 'Question',
        title: '',
        body: '',
        createdAt: new Date().toISOString(),
        likes: [],
        replies: [],
        reportCount: (rpcData as { reportCount?: number } | null)?.reportCount || 1,
        reportedByMe: true,
      };
      return {
        message: 'Report submitted to community moderators. Thank you for keeping discussions respectful.',
        hidden,
        post: posts.find((p) => p.id === postId) || fallbackPost,
      };
    }

    ensureLocalDevFallbackAllowed();

    return request<{ message: string; hidden: boolean; post: CommunityPost }>(
      `/api/community/posts/${encodeURIComponent(postId)}/report`,
      {
        method: 'POST',
        body: JSON.stringify({ reason }),
      },
      token
    );
  },

  getNotifications: async (token: string) => {
    if (isSupabaseConfigured && supabase) {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id;
      if (!userId) throw new Error('Authentication required.');

      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw new Error(error.message);

      const notifications: NotificationItem[] = (data || []).map((n) => ({
        id: n.id as string,
        title: n.title as string,
        message: n.message as string,
        type: n.notification_type as NotificationItem['type'],
        createdAt: n.created_at as string,
        targetTab: (n.target_tab as NotificationItem['targetTab']) || undefined,
        read: Boolean(n.is_read),
      }));
      return { notifications };
    }

    ensureLocalDevFallbackAllowed();

    return request<{ notifications: NotificationItem[] }>('/api/notifications', {}, token);
  },

  markNotificationRead: async (token: string, id?: string) => {
    if (isSupabaseConfigured && supabase) {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id;
      if (!userId) throw new Error('Authentication required.');

      let query = supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', userId);

      if (id) {
        query = query.eq('id', id);
      } else {
        query = query.eq('is_read', false);
      }

      const { data, error } = await query.select('id');
      if (error) throw new Error(error.message);
      return { readNotificationIds: (data || []).map((row) => row.id as string) };
    }

    ensureLocalDevFallbackAllowed();

    return request<{ readNotificationIds: string[] }>(
      '/api/notifications/read',
      {
        method: 'POST',
        body: JSON.stringify({ id }),
      },
      token
    );
  },

  getAiConversations: async (): Promise<AiConversation[]> => {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data: authData } = await supabase.auth.getUser();
    const userId = authData.user?.id;
    if (!userId) return [];

    const { data, error } = await supabase
      .from('ai_conversations')
      .select('id, conversation_title, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []).map((row) => ({
      id: row.id as string,
      conversationTitle: row.conversation_title as string,
      createdAt: row.created_at as string,
    }));
  },

  getAiMessages: async (conversationId: string): Promise<AiMessage[]> => {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data, error } = await supabase
      .from('ai_messages')
      .select('id, conversation_id, role, message_content, created_at')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });
    if (error) throw new Error(error.message);
    return (data || []).map((row) => ({
      id: row.id as string,
      conversationId: row.conversation_id as string,
      role: row.role as 'user' | 'assistant',
      messageContent: row.message_content as string,
      createdAt: row.created_at as string,
    }));
  },

  askStudyHelper: async (
    token: string,
    payload: {
      question: string;
      courseTitle?: string;
      lessonTitle?: string;
      conversationId?: string;
    }
  ): Promise<{ answer: string; conversationId?: string }> => {
    try {
      return await request<{ answer: string; conversationId?: string }>(
        '/api/ai/study-helper',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
        token
      );
    } catch (err) {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.functions.invoke('ai-study-helper', {
          body: payload,
        });
        if (!error && data?.answer) {
          return data as { answer: string; conversationId?: string };
        }
      }
      throw err;
    }
  },
};
