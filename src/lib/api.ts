import { COURSES, OPPORTUNITIES } from '../data/catalog.ts';
import type {
  AiConversation,
  AiMessage,
  CertificateRecord,
  CommunityPost,
  Course,
  NotificationItem,
  Opportunity,
  UserProfile,
} from '../types.ts';
import { auth } from './firebase.ts';
import { ensureFirebaseUserProfile, firebaseApi } from './firebaseApi.ts';

export interface RegisterResult {
  token: string | null;
  user: UserProfile | null;
  emailVerificationRequired?: boolean;
  message?: string;
}

export const api = {
  getRestoredSession: async (): Promise<{ token: string; user: UserProfile } | null> => {
    const current = auth.currentUser;
    if (!current) return null;
    const [token, user] = await Promise.all([
      current.getIdToken(),
      ensureFirebaseUserProfile(current),
    ]);
    return { token, user };
  },

  logout: async (): Promise<void> => {
    await firebaseApi.logout();
  },

  getCatalog: async (): Promise<{ courses: Course[]; opportunities: Opportunity[] }> => {
    return { courses: COURSES, opportunities: OPPORTUNITIES };
  },

  register: async (payload: {
    fullName: string;
    email: string;
    phone?: string;
    password: string;
    confirmPassword: string;
  }): Promise<RegisterResult> => {
    const res = await firebaseApi.registerWithEmail(payload);
    return {
      token: res.token,
      user: res.user,
      emailVerificationRequired: false,
      message: res.message,
    };
  },

  login: async (payload: { identifier: string; password: string }) => {
    return firebaseApi.loginWithEmail(payload.identifier, payload.password);
  },

  loginWithGoogle: async () => {
    return firebaseApi.loginWithGoogle();
  },

  loginDemo: async () => {
    // Use real Google sign-in instead of any simulated/mock demo account
    return firebaseApi.loginWithGoogle();
  },

  forgotPassword: async (identifier: string): Promise<{ message: string; resetCodePreview?: string }> => {
    return firebaseApi.sendPasswordReset(identifier);
  },

  updatePasswordFromRecovery: async (_newPassword: string): Promise<{ message: string }> => {
    throw new Error('Use the password reset link sent to your email inbox to set a new password.');
  },

  resetPassword: async (_payload: {
    identifier: string;
    code: string;
    newPassword: string;
  }): Promise<{ message: string }> => {
    throw new Error('Use the password reset link sent to your email inbox to set a new password.');
  },

  changePassword: async (
    _token: string,
    payload: { currentPassword: string; newPassword: string }
  ) => {
    return firebaseApi.changePassword(payload.currentPassword, payload.newPassword);
  },

  updateProfile: async (_token: string, payload: Partial<UserProfile>) => {
    return firebaseApi.updateProfile(payload);
  },

  enrollCourse: async (_token: string, courseId: string) => {
    return firebaseApi.enrollCourse(courseId);
  },

  completeLesson: async (
    _token: string,
    courseId: string,
    lessonId: string,
    completed: boolean
  ): Promise<{ user: UserProfile; newlyIssuedCertificate?: CertificateRecord | null }> => {
    return firebaseApi.completeLesson(courseId, lessonId, completed);
  },

  toggleSaveOpportunity: async (_token: string, opportunityId: string) => {
    return firebaseApi.toggleSaveOpportunity(opportunityId);
  },

  applyOpportunity: async (_token: string, opportunityId: string) => {
    return firebaseApi.applyOpportunity(opportunityId);
  },

  getCommunityPosts: async (_token: string): Promise<{ posts: CommunityPost[] }> => {
    return firebaseApi.getCommunityPosts();
  },

  createCommunityPost: async (
    _token: string,
    payload: { category: string; title: string; body: string }
  ) => {
    return firebaseApi.createCommunityPost(payload);
  },

  likeCommunityPost: async (_token: string, postId: string) => {
    return firebaseApi.likeCommunityPost(postId);
  },

  replyCommunityPost: async (_token: string, postId: string, body: string) => {
    return firebaseApi.replyCommunityPost(postId, body);
  },

  reportCommunityPost: async (_token: string, postId: string, reason: string) => {
    return firebaseApi.reportCommunityPost(postId, reason);
  },

  getNotifications: async (_token: string): Promise<{ notifications: NotificationItem[] }> => {
    return firebaseApi.getNotifications();
  },

  markNotificationRead: async (_token: string, id?: string) => {
    return firebaseApi.markNotificationRead(id);
  },

  getAiConversations: async (): Promise<AiConversation[]> => {
    return [];
  },

  getAiMessages: async (_conversationId: string): Promise<AiMessage[]> => {
    return [];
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
    const res = await fetch('/api/ai/study-helper', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data as { answer: string; conversationId?: string };
  },
};
