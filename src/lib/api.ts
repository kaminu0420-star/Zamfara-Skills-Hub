import { COURSES, OPPORTUNITIES } from '../data/catalog.ts';
import type {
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

async function hydrateSupabaseUser(userId: string, fallbackEmail?: string): Promise<UserProfile> {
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
    supabase.from('enrollments').select('course_id').eq('user_id', userId),
    supabase.from('lesson_progress').select('course_id, lesson_id').eq('user_id', userId),
    supabase
      .from('certificates')
      .select('course_id, course_title, category, issued_at, certificate_code')
      .eq('user_id', userId)
      .order('issued_at', { ascending: false }),
    supabase.from('saved_opportunities').select('opportunity_id').eq('user_id', userId),
    supabase.from('opportunity_applications').select('opportunity_id').eq('user_id', userId),
  ]);

  if (profileRes.error) {
    throw new Error(profileRes.error.message || 'Could not load learner profile.');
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
    const { data: inserted, error: insertErr } = await supabase
      .from('profiles')
      .insert({
        id: userId,
        full_name: fullName,
        email,
        phone: typeof meta.phone === 'string' ? normalizePhone(meta.phone) : null,
        lga: typeof meta.lga === 'string' && meta.lga ? meta.lga : 'Gusau',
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
    const lId = row.lesson_id as string;
    if (!completedLessonIds[cId]) completedLessonIds[cId] = [];
    completedLessonIds[cId].push(lId);
  }

  const certificates: CertificateRecord[] = (certsRes.data || []).map((c) => ({
    courseId: c.course_id as string,
    courseTitle: c.course_title as string,
    category: c.category as SkillCategory,
    issuedAt: c.issued_at as string,
    certificateCode: c.certificate_code as string,
  }));

  const rawPrefs = (profile.notification_prefs || {}) as Partial<NotificationPrefs>;

  return {
    id: profile.id as string,
    fullName: profile.full_name as string,
    email: profile.email as string,
    phone: (profile.phone as string | null) || undefined,
    lga: (profile.lga as string | null) || 'Gusau',
    bio: (profile.bio as string | null) || '',
    avatar: (profile.avatar_url as string | null) || 'preset:emerald',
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
            level,
            duration,
            instructor,
            description,
            objectives,
            image_url,
            certification_enabled,
            certification_rule,
            popularity,
            lessons (
              id,
              sort_order,
              title,
              duration_minutes,
              type,
              summary,
              content,
              key_takeaways,
              video_highlights,
              quiz_question
            )
          `
          )
          .order('popularity', { ascending: false }),
        supabase.from('opportunities').select('*').eq('is_active', true).order('deadline'),
      ]);

      const dbCourses: Course[] =
        !coursesRes.error && coursesRes.data && coursesRes.data.length > 0
          ? coursesRes.data.map((c) => {
              const rawLessons = Array.isArray(c.lessons) ? c.lessons : [];
              const sortedLessons = [...rawLessons].sort((a, b) => a.sort_order - b.sort_order);
              return {
                id: c.id as string,
                title: c.title as string,
                category: c.category as SkillCategory,
                level: c.level as Course['level'],
                duration: c.duration as string,
                instructor: c.instructor as Course['instructor'],
                description: c.description as string,
                objectives: (c.objectives as string[]) || [],
                imageUrl: (c.image_url as string | null) || undefined,
                certificationEnabled: Boolean(c.certification_enabled),
                certificationRule: c.certification_rule as string,
                popularity: Number(c.popularity) || 0,
                lessons: sortedLessons.map((l) => ({
                  id: l.id as string,
                  title: l.title as string,
                  durationMinutes: Number(l.duration_minutes),
                  type: l.type as Course['lessons'][number]['type'],
                  summary: l.summary as string,
                  content: (l.content as string[]) || [],
                  keyTakeaways: (l.key_takeaways as string[]) || [],
                  videoHighlights: (l.video_highlights as string[] | null) || undefined,
                  quizQuestion: (l.quiz_question as Course['lessons'][number]['quizQuestion']) || undefined,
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
              type: o.type as Opportunity['type'],
              category: o.category as SkillCategory,
              deadline: o.deadline as string,
              compensation: (o.compensation as string | null) || undefined,
              description: o.description as string,
              requirements: (o.requirements as string[]) || [],
              applicationInstructions: o.application_instructions as string,
              applyContact: o.apply_contact as string,
            }))
          : OPPORTUNITIES;

      return { courses: dbCourses, opportunities: dbOpps };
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
  }) => {
    if (isSupabaseConfigured && supabase) {
      if (payload.password !== payload.confirmPassword) {
        throw new Error('Passwords do not match.');
      }
      const normalizedPhone = normalizePhone(payload.phone);
      const { data, error } = await supabase.auth.signUp({
        email: payload.email.trim().toLowerCase(),
        password: payload.password,
        options: {
          data: {
            full_name: payload.fullName.trim(),
            phone: normalizedPhone || null,
            lga: 'Gusau',
          },
        },
      });
      if (error) {
        throw new Error(error.message || 'Unable to create account.');
      }
      if (!data.session || !data.user) {
        throw new Error(
          'Account created! Please check your email inbox to confirm your address before signing in.'
        );
      }
      const user = await hydrateSupabaseUser(data.user.id, data.user.email);
      return { token: data.session.access_token, user };
    }

    return request<{ token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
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
          throw new Error(error?.message || 'Invalid credentials. Check your email and password.');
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

    return request<{ token: string; user: UserProfile }>('/api/auth/demo', {
      method: 'POST',
    });
  },

  forgotPassword: async (identifier: string) => {
    if (isSupabaseConfigured && supabase) {
      const trimmed = identifier.trim();
      if (!trimmed.includes('@')) {
        throw new Error('Please enter your registered email address to receive a password reset email.');
      }
      const { error } = await supabase.auth.resetPasswordForEmail(trimmed.toLowerCase(), {
        redirectTo: window.location.origin,
      });
      if (error) {
        throw new Error(error.message || 'Could not send reset email.');
      }
      return {
        message: 'A password reset link has been sent to your email address.',
      };
    }

    return request<{ message: string; resetCodePreview?: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ identifier }),
    });
  },

  resetPassword: (payload: { identifier: string; code: string; newPassword: string }) =>
    request<{ message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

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
      if (payload.phone !== undefined) updates.phone = normalizePhone(payload.phone) || null;
      if (typeof payload.lga === 'string') updates.lga = payload.lga.trim();
      if (typeof payload.bio === 'string') updates.bio = payload.bio.trim();
      if (typeof payload.avatar === 'string') updates.avatar_url = payload.avatar;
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

      const { error } = await supabase
        .from('enrollments')
        .upsert({ user_id: userId, course_id: courseId }, { onConflict: 'user_id,course_id' });
      if (error) throw new Error(error.message || 'Unable to enroll in course.');

      const user = await hydrateSupabaseUser(userId, authData.user?.email);
      return { user };
    }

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
        'complete_lesson_and_issue_certificate',
        {
          p_course_id: courseId,
          p_lesson_id: lessonId,
          p_completed: completed,
        }
      );
      if (error) throw new Error(error.message || 'Unable to update lesson progress.');

      const user = await hydrateSupabaseUser(userId, authData.user?.email);
      const newlyIssuedCertificate =
        (rpcData as { newlyIssuedCertificate?: CertificateRecord | null } | null)
          ?.newlyIssuedCertificate ?? null;
      return { user, newlyIssuedCertificate };
    }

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
        .eq('user_id', userId)
        .eq('opportunity_id', opportunityId)
        .maybeSingle();

      if (existing) {
        const { error } = await supabase.from('saved_opportunities').delete().eq('id', existing.id);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await supabase
          .from('saved_opportunities')
          .insert({ user_id: userId, opportunity_id: opportunityId });
        if (error) throw new Error(error.message);
      }

      const user = await hydrateSupabaseUser(userId, authData.user?.email);
      return { user };
    }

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
          { user_id: userId, opportunity_id: opportunityId },
          { onConflict: 'user_id,opportunity_id' }
        );
      if (error) throw new Error(error.message || 'Unable to submit application.');

      const user = await hydrateSupabaseUser(userId, authData.user?.email);
      return { user };
    }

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
        .select('full_name, lga')
        .eq('id', userId)
        .single();

      const { data: created, error } = await supabase
        .from('community_posts')
        .insert({
          author_id: userId,
          author_name: prof?.full_name || 'Zamfara Learner',
          author_role: `Learner · ${prof?.lga || 'Zamfara'}`,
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
        .select('full_name, lga')
        .eq('id', userId)
        .single();

      const { error } = await supabase.from('community_replies').insert({
        post_id: postId,
        author_id: userId,
        author_name: prof?.full_name || 'Zamfara Learner',
        author_role: `Learner · ${prof?.lga || 'Zamfara'}`,
        body: body.trim(),
      });
      if (error) throw new Error(error.message || 'Unable to send reply.');

      const posts = await fetchSupabasePosts(userId);
      const post = posts.find((p) => p.id === postId);
      if (!post) throw new Error('Post not found.');
      return { post };
    }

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

      const [notifsRes, readsRes] = await Promise.all([
        supabase.from('notifications').select('*').order('created_at', { ascending: false }),
        supabase.from('notification_reads').select('notification_id').eq('user_id', userId),
      ]);

      if (notifsRes.error) throw new Error(notifsRes.error.message);

      const readSet = new Set((readsRes.data || []).map((r) => r.notification_id as string));
      const notifications: NotificationItem[] = (notifsRes.data || []).map((n) => ({
        id: n.id as string,
        title: n.title as string,
        message: n.message as string,
        type: n.type as NotificationItem['type'],
        createdAt: n.created_at as string,
        targetTab: (n.target_tab as NotificationItem['targetTab']) || undefined,
        read: readSet.has(n.id as string),
      }));
      return { notifications };
    }

    return request<{ notifications: NotificationItem[] }>('/api/notifications', {}, token);
  },

  markNotificationRead: async (token: string, id?: string) => {
    if (isSupabaseConfigured && supabase) {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData.user?.id;
      if (!userId) throw new Error('Authentication required.');

      let targetIds: string[] = [];
      if (id) {
        targetIds = [id];
      } else {
        const { data } = await supabase.from('notifications').select('id');
        targetIds = (data || []).map((n) => n.id as string);
      }

      if (targetIds.length > 0) {
        const rows = targetIds.map((nid) => ({ user_id: userId, notification_id: nid }));
        const { error } = await supabase
          .from('notification_reads')
          .upsert(rows, { onConflict: 'user_id,notification_id' });
        if (error) throw new Error(error.message);
      }
      return { readNotificationIds: targetIds };
    }

    return request<{ readNotificationIds: string[] }>(
      '/api/notifications/read',
      {
        method: 'POST',
        body: JSON.stringify({ id }),
      },
      token
    );
  },

  askStudyHelper: (
    token: string,
    payload: { question: string; courseTitle?: string; lessonTitle?: string }
  ) =>
    request<{ answer: string }>(
      '/api/ai/study-helper',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token
    ),
};
