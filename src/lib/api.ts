import type {
  CommunityPost,
  Course,
  NotificationItem,
  Opportunity,
  UserProfile,
} from '../types.ts';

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

export const api = {
  getCatalog: () =>
    request<{
      courses: Course[];
      opportunities: Opportunity[];
    }>('/api/catalog'),

  register: (payload: {
    fullName: string;
    email: string;
    phone?: string;
    password: string;
    confirmPassword: string;
  }) =>
    request<{ token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { identifier: string; password: string }) =>
    request<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  loginDemo: () =>
    request<{ token: string; user: UserProfile }>('/api/auth/demo', {
      method: 'POST',
    }),

  forgotPassword: (identifier: string) =>
    request<{ message: string; resetCodePreview?: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ identifier }),
    }),

  resetPassword: (payload: { identifier: string; code: string; newPassword: string }) =>
    request<{ message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  changePassword: (
    token: string,
    payload: { currentPassword: string; newPassword: string }
  ) =>
    request<{ message: string }>(
      '/api/auth/change-password',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token
    ),

  updateProfile: (token: string, payload: Partial<UserProfile>) =>
    request<{ user: UserProfile }>(
      '/api/profile',
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
      token
    ),

  enrollCourse: (token: string, courseId: string) =>
    request<{ user: UserProfile }>(
      `/api/courses/${encodeURIComponent(courseId)}/enroll`,
      { method: 'POST' },
      token
    ),

  completeLesson: (
    token: string,
    courseId: string,
    lessonId: string,
    completed: boolean
  ) =>
    request<{
      user: UserProfile;
      newlyIssuedCertificate?: UserProfile['certificates'][number] | null;
    }>(
      `/api/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}/complete`,
      {
        method: 'POST',
        body: JSON.stringify({ completed }),
      },
      token
    ),

  toggleSaveOpportunity: (token: string, opportunityId: string) =>
    request<{ user: UserProfile }>(
      `/api/opportunities/${encodeURIComponent(opportunityId)}/save`,
      { method: 'POST' },
      token
    ),

  applyOpportunity: (token: string, opportunityId: string) =>
    request<{ user: UserProfile }>(
      `/api/opportunities/${encodeURIComponent(opportunityId)}/apply`,
      { method: 'POST' },
      token
    ),

  getCommunityPosts: (token: string) =>
    request<{ posts: CommunityPost[] }>('/api/community/posts', {}, token),

  createCommunityPost: (
    token: string,
    payload: { category: string; title: string; body: string }
  ) =>
    request<{ post: CommunityPost }>(
      '/api/community/posts',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token
    ),

  likeCommunityPost: (token: string, postId: string) =>
    request<{ post: CommunityPost }>(
      `/api/community/posts/${encodeURIComponent(postId)}/like`,
      { method: 'POST' },
      token
    ),

  replyCommunityPost: (token: string, postId: string, body: string) =>
    request<{ post: CommunityPost }>(
      `/api/community/posts/${encodeURIComponent(postId)}/reply`,
      {
        method: 'POST',
        body: JSON.stringify({ body }),
      },
      token
    ),

  reportCommunityPost: (token: string, postId: string, reason: string) =>
    request<{ message: string; hidden: boolean; post: CommunityPost }>(
      `/api/community/posts/${encodeURIComponent(postId)}/report`,
      {
        method: 'POST',
        body: JSON.stringify({ reason }),
      },
      token
    ),

  getNotifications: (token: string) =>
    request<{ notifications: NotificationItem[] }>('/api/notifications', {}, token),

  markNotificationRead: (token: string, id?: string) =>
    request<{ readNotificationIds: string[] }>(
      '/api/notifications/read',
      {
        method: 'POST',
        body: JSON.stringify({ id }),
      },
      token
    ),
};
