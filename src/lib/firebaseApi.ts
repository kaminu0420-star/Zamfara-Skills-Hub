import {
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updatePassword,
  updateProfile as updateFirebaseAuthProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { COURSES } from '../data/catalog.ts';
import type {
  CertificateRecord,
  CommunityPost,
  CommunityReply,
  NotificationItem,
  NotificationPrefs,
  SkillCategory,
  UserProfile,
} from '../types.ts';
import { OperationType, auth, db, googleProvider, handleFirestoreError } from './firebase.ts';
import { checkIsAdmin } from './adminApi.ts';

const DEFAULT_PREFS: NotificationPrefs = {
  newCourses: true,
  learningReminders: true,
  opportunities: true,
  communityUpdates: true,
};

function sanitizeString(value: string | undefined, maxLen: number, fallback = ''): string {
  const cleaned = (value ?? fallback).trim();
  return cleaned.slice(0, maxLen);
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
}

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

export function mapFirebaseAuthError(error: unknown, fallback: string): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const msg = error instanceof Error ? error.message : String(error || '');

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/email-already-in-use':
      return 'An account with this email address already exists. Please sign in instead.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing sign-in.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Please allow popups and try again.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled yet in Firebase Authentication Console. Please enable Email/Password sign-in in Firebase Console → Authentication → Sign-in method.';
    case 'auth/requires-recent-login':
      return 'For security, please log out and sign back in before changing your password.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection and try again.';
    case 'auth/unauthorized-domain':
      return 'This domain is not yet authorized in Firebase Authentication Console → Settings → Authorized domains.';
    default:
      return msg || fallback;
  }
}

function docDataToUserProfile(
  uid: string,
  data: Record<string, unknown>,
  isAdmin = false
): UserProfile {
  const rawPrefs = (data.notificationPrefs || {}) as Partial<NotificationPrefs>;
  return {
    id: uid,
    fullName: typeof data.fullName === 'string' ? data.fullName : 'Learner',
    email: typeof data.email === 'string' ? data.email : '',
    phone: typeof data.phone === 'string' && data.phone ? data.phone : undefined,
    lga: typeof data.lga === 'string' && data.lga ? data.lga : 'Gusau',
    bio: typeof data.bio === 'string' ? data.bio : '',
    educationLevel: typeof data.educationLevel === 'string' ? data.educationLevel : '',
    avatar: typeof data.avatar === 'string' && data.avatar ? data.avatar : 'preset:emerald',
    role: isAdmin ? 'admin' : 'learner',
    accountStatus: data.accountStatus === 'suspended' ? 'suspended' : 'active',
    interests: Array.isArray(data.interests) ? (data.interests as SkillCategory[]) : [],
    onboardingCompleted: Boolean(data.onboardingCompleted),
    notificationPrefs: {
      newCourses: rawPrefs.newCourses ?? DEFAULT_PREFS.newCourses,
      learningReminders: rawPrefs.learningReminders ?? DEFAULT_PREFS.learningReminders,
      opportunities: rawPrefs.opportunities ?? DEFAULT_PREFS.opportunities,
      communityUpdates: rawPrefs.communityUpdates ?? DEFAULT_PREFS.communityUpdates,
    },
    enrolledCourseIds: Array.isArray(data.enrolledCourseIds)
      ? (data.enrolledCourseIds as string[])
      : [],
    completedLessonIds:
      typeof data.completedLessonIds === 'object' && data.completedLessonIds !== null
        ? (data.completedLessonIds as Record<string, string[]>)
        : {},
    certificates: Array.isArray(data.certificates)
      ? (data.certificates as CertificateRecord[])
      : [],
    savedOpportunityIds: Array.isArray(data.savedOpportunityIds)
      ? (data.savedOpportunityIds as string[])
      : [],
    appliedOpportunityIds: Array.isArray(data.appliedOpportunityIds)
      ? (data.appliedOpportunityIds as string[])
      : [],
    createdAt: timestampToIso(data.createdAt),
  };
}

export async function ensureFirebaseUserProfile(
  fbUser: FirebaseUser,
  overrides?: { fullName?: string; phone?: string; onboardingCompleted?: boolean }
): Promise<UserProfile> {
  const path = `users/${fbUser.uid}`;
  const userRef = doc(db, 'users', fbUser.uid);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const isAdmin = await checkIsAdmin(fbUser);

  if (snap.exists()) {
    return docDataToUserProfile(fbUser.uid, snap.data() as Record<string, unknown>, isAdmin);
  }

  const email = sanitizeString(fbUser.email || '', 120, 'learner@zamfaraskills.ng').toLowerCase();
  const fullName = sanitizeString(
    overrides?.fullName || fbUser.displayName || email.split('@')[0],
    80,
    'Zamfara Learner'
  );
  const avatar =
    fbUser.photoURL && fbUser.photoURL.startsWith('https://')
      ? fbUser.photoURL.slice(0, 500)
      : 'preset:emerald';
  const phone = sanitizeString(overrides?.phone || '', 24);

  const initialDoc = {
    uid: fbUser.uid,
    fullName,
    email,
    phone,
    lga: 'Gusau',
    bio: '',
    educationLevel: '',
    avatar,
    role: 'learner' as const,
    interests: ['UI/UX Design', 'Web Development'],
    onboardingCompleted: overrides?.onboardingCompleted ?? false,
    notificationPrefs: { ...DEFAULT_PREFS },
    enrolledCourseIds: [],
    completedLessonIds: {},
    certificates: [],
    savedOpportunityIds: [],
    appliedOpportunityIds: [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(userRef, initialDoc);
    // Create welcome notification
    const welcomeId = makeDocId('welcome');
    await setDoc(doc(db, 'users', fbUser.uid, 'notifications', welcomeId), {
      userId: fbUser.uid,
      title: 'Welcome to Zamfara Skills Hub',
      message: 'Explore digital skill tracks and enroll in your first course to start learning.',
      type: 'announcement',
      targetTab: 'explore',
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return docDataToUserProfile(
    fbUser.uid,
    {
      ...initialDoc,
      createdAt: new Date().toISOString(),
    },
    isAdmin
  );
}

async function fetchRawUserProfile(uid: string): Promise<UserProfile> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) {
      throw new Error('Learner profile not found.');
    }
    const isAdmin =
      auth.currentUser && auth.currentUser.uid === uid
        ? await checkIsAdmin(auth.currentUser)
        : false;
    return docDataToUserProfile(uid, snap.data() as Record<string, unknown>, isAdmin);
  } catch (error) {
    if (error instanceof Error && error.message === 'Learner profile not found.') {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export const firebaseApi = {
  registerWithEmail: async (payload: {
    fullName: string;
    email: string;
    phone?: string;
    password: string;
    confirmPassword: string;
  }): Promise<{ token: string; user: UserProfile; message?: string }> => {
    const fullName = sanitizeString(payload.fullName, 80);
    const email = sanitizeString(payload.email, 120).toLowerCase();

    if (fullName.length < 2) {
      throw new Error('Please enter your full name (2–80 characters).');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('Please enter a valid email address.');
    }
    if (payload.password.length < 6) {
      throw new Error('Password must be at least 6 characters long.');
    }
    if (payload.password !== payload.confirmPassword) {
      throw new Error('Passwords do not match.');
    }

    try {
      const cred = await createUserWithEmailAndPassword(auth, email, payload.password);
      await updateFirebaseAuthProfile(cred.user, { displayName: fullName }).catch(() => {});
      await sendEmailVerification(cred.user).catch(() => {});
      const user = await ensureFirebaseUserProfile(cred.user, {
        fullName,
        phone: payload.phone,
        onboardingCompleted: false,
      });
      const token = await cred.user.getIdToken();
      return { token, user };
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error, 'Unable to create account.'));
    }
  },

  loginWithEmail: async (identifier: string, password: string): Promise<{ token: string; user: UserProfile }> => {
    const clean = identifier.trim();
    if (!clean.includes('@')) {
      throw new Error('Please sign in with your registered email address.');
    }
    try {
      const cred = await signInWithEmailAndPassword(auth, clean.toLowerCase(), password);
      const user = await ensureFirebaseUserProfile(cred.user);
      const token = await cred.user.getIdToken();
      return { token, user };
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error, 'Invalid email or password.'));
    }
  },

  loginWithGoogle: async (): Promise<{ token: string; user: UserProfile }> => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const user = await ensureFirebaseUserProfile(cred.user);
      const token = await cred.user.getIdToken();
      return { token, user };
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error, 'Google sign-in failed. Please try again.'));
    }
  },

  sendPasswordReset: async (email: string): Promise<{ message: string }> => {
    const clean = email.trim().toLowerCase();
    if (!clean.includes('@')) {
      throw new Error('Please enter your registered email address to receive a password reset link.');
    }
    try {
      await sendPasswordResetEmail(auth, clean);
      return {
        message: 'A password reset link has been sent to your email address. Check your inbox and spam folder.',
      };
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error, 'Could not send password reset email.'));
    }
  },

  changePassword: async (currentPassword: string, newPassword: string): Promise<{ message: string }> => {
    const current = auth.currentUser;
    if (!current || !current.email) {
      throw new Error('Please sign in again to change your password.');
    }
    if (newPassword.length < 6) {
      throw new Error('New password must be at least 6 characters long.');
    }
    try {
      const credential = EmailAuthProvider.credential(current.email, currentPassword);
      await reauthenticateWithCredential(current, credential);
      await updatePassword(current, newPassword);
      return { message: 'Password updated successfully.' };
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error, 'Unable to change password.'));
    }
  },

  logout: async (): Promise<void> => {
    await firebaseSignOut(auth);
  },

  updateProfile: async (payload: Partial<UserProfile>): Promise<{ user: UserProfile }> => {
    const current = auth.currentUser;
    if (!current) throw new Error('Authentication required.');
    const path = `users/${current.uid}`;
    const updates: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };

    if (typeof payload.fullName === 'string') {
      updates.fullName = sanitizeString(payload.fullName, 80, 'Learner');
    }
    if (typeof payload.email === 'string') {
      updates.email = sanitizeString(payload.email, 120).toLowerCase();
    }
    if (payload.phone !== undefined) {
      updates.phone = sanitizeString(payload.phone, 24);
    }
    if (typeof payload.lga === 'string') {
      updates.lga = sanitizeString(payload.lga, 60, 'Gusau');
    }
    if (typeof payload.bio === 'string') {
      updates.bio = sanitizeString(payload.bio, 300);
    }
    if (typeof payload.educationLevel === 'string') {
      updates.educationLevel = sanitizeString(payload.educationLevel, 80);
    }
    if (typeof payload.avatar === 'string') {
      // Avoid writing giant base64 strings to Firestore (1MB limit)
      if (!payload.avatar.startsWith('data:image/') || payload.avatar.length < 500) {
        updates.avatar = payload.avatar.slice(0, 500);
      }
    }
    if (Array.isArray(payload.interests)) {
      updates.interests = payload.interests.slice(0, 10);
    }
    if (typeof payload.onboardingCompleted === 'boolean') {
      updates.onboardingCompleted = payload.onboardingCompleted;
    }
    if (payload.notificationPrefs) {
      updates.notificationPrefs = {
        newCourses: Boolean(payload.notificationPrefs.newCourses),
        learningReminders: Boolean(payload.notificationPrefs.learningReminders),
        opportunities: Boolean(payload.notificationPrefs.opportunities),
        communityUpdates: Boolean(payload.notificationPrefs.communityUpdates),
      };
    }

    try {
      await updateDoc(doc(db, 'users', current.uid), updates);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }

    if (typeof updates.fullName === 'string') {
      await updateFirebaseAuthProfile(current, { displayName: updates.fullName }).catch(() => {});
    }

    return { user: await fetchRawUserProfile(current.uid) };
  },

  enrollCourse: async (courseId: string): Promise<{ user: UserProfile }> => {
    const current = auth.currentUser;
    if (!current) throw new Error('Authentication required.');
    const path = `users/${current.uid}`;
    const existing = await fetchRawUserProfile(current.uid);
    const nextEnrolled = existing.enrolledCourseIds.includes(courseId)
      ? existing.enrolledCourseIds
      : [...existing.enrolledCourseIds, courseId].slice(0, 50);

    try {
      await updateDoc(doc(db, 'users', current.uid), {
        enrolledCourseIds: nextEnrolled,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }

    return { user: await fetchRawUserProfile(current.uid) };
  },

  completeLesson: async (
    courseId: string,
    lessonId: string,
    completed: boolean
  ): Promise<{ user: UserProfile; newlyIssuedCertificate: CertificateRecord | null }> => {
    const current = auth.currentUser;
    if (!current) throw new Error('Authentication required.');
    const path = `users/${current.uid}`;
    const existing = await fetchRawUserProfile(current.uid);

    const prevForCourse = existing.completedLessonIds[courseId] || [];
    const nextForCourse = completed
      ? prevForCourse.includes(lessonId)
        ? prevForCourse
        : [...prevForCourse, lessonId]
      : prevForCourse.filter((id) => id !== lessonId);

    const nextCompletedMap: Record<string, string[]> = {
      ...existing.completedLessonIds,
      [courseId]: nextForCourse,
    };

    const course = COURSES.find((c) => c.id === courseId);
    let newlyIssuedCertificate: CertificateRecord | null = null;
    let nextCerts = [...existing.certificates];

    if (
      completed &&
      course &&
      course.certificationEnabled &&
      nextForCourse.length >= course.lessons.length &&
      !nextCerts.some((cert) => cert.courseId === courseId)
    ) {
      newlyIssuedCertificate = {
        courseId: course.id,
        courseTitle: course.title,
        category: course.category,
        issuedAt: new Date().toISOString(),
        certificateCode: `ZSH-${course.id.slice(0, 4).toUpperCase()}-${Date.now()
          .toString(36)
          .toUpperCase()}`,
        verificationStatus: 'verified',
      };
      nextCerts = [newlyIssuedCertificate, ...nextCerts].slice(0, 50);
    }

    try {
      await updateDoc(doc(db, 'users', current.uid), {
        completedLessonIds: nextCompletedMap,
        certificates: nextCerts,
        updatedAt: serverTimestamp(),
      });

      if (newlyIssuedCertificate) {
        const notifId = makeDocId('cert');
        await setDoc(doc(db, 'users', current.uid, 'notifications', notifId), {
          userId: current.uid,
          title: 'Certificate Earned',
          message: `You completed ${newlyIssuedCertificate.courseTitle}. Your certificate code is ${newlyIssuedCertificate.certificateCode}.`,
          type: 'certificate',
          targetTab: 'learning',
          read: false,
          createdAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }

    return {
      user: await fetchRawUserProfile(current.uid),
      newlyIssuedCertificate,
    };
  },

  toggleSaveOpportunity: async (opportunityId: string): Promise<{ user: UserProfile }> => {
    const current = auth.currentUser;
    if (!current) throw new Error('Authentication required.');
    const path = `users/${current.uid}`;
    const existing = await fetchRawUserProfile(current.uid);
    const nextSaved = existing.savedOpportunityIds.includes(opportunityId)
      ? existing.savedOpportunityIds.filter((id) => id !== opportunityId)
      : [...existing.savedOpportunityIds, opportunityId].slice(0, 100);

    try {
      await updateDoc(doc(db, 'users', current.uid), {
        savedOpportunityIds: nextSaved,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }

    return { user: await fetchRawUserProfile(current.uid) };
  },

  applyOpportunity: async (opportunityId: string): Promise<{ user: UserProfile }> => {
    const current = auth.currentUser;
    if (!current) throw new Error('Authentication required.');
    const path = `users/${current.uid}`;
    const existing = await fetchRawUserProfile(current.uid);
    const nextApplied = existing.appliedOpportunityIds.includes(opportunityId)
      ? existing.appliedOpportunityIds
      : [...existing.appliedOpportunityIds, opportunityId].slice(0, 100);

    try {
      await updateDoc(doc(db, 'users', current.uid), {
        appliedOpportunityIds: nextApplied,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }

    return { user: await fetchRawUserProfile(current.uid) };
  },

  getNotifications: async (): Promise<{ notifications: NotificationItem[] }> => {
    const current = auth.currentUser;
    if (!current) return { notifications: [] };
    const path = `users/${current.uid}/notifications`;
    try {
      const q = query(
        collection(db, 'users', current.uid, 'notifications'),
        orderBy('createdAt', 'desc'),
        limit(30)
      );
      const snap = await getDocs(q);
      const notifications: NotificationItem[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title || ''),
          message: String(data.message || ''),
          type: (data.type as NotificationItem['type']) || 'announcement',
          createdAt: timestampToIso(data.createdAt),
          read: Boolean(data.read),
          targetTab: (data.targetTab as NotificationItem['targetTab']) || undefined,
        };
      });
      return { notifications };
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  markNotificationRead: async (id?: string): Promise<{ readNotificationIds: string[] }> => {
    const current = auth.currentUser;
    if (!current) return { readNotificationIds: [] };
    const path = `users/${current.uid}/notifications`;

    try {
      if (id) {
        await updateDoc(doc(db, 'users', current.uid, 'notifications', id), { read: true });
        return { readNotificationIds: [id] };
      }
      const q = query(collection(db, 'users', current.uid, 'notifications'), limit(50));
      const snap = await getDocs(q);
      const batch = writeBatch(db);
      const ids: string[] = [];
      snap.docs.forEach((d) => {
        if (!d.data().read) {
          batch.update(d.ref, { read: true });
          ids.push(d.id);
        }
      });
      if (ids.length > 0) await batch.commit();
      return { readNotificationIds: ids };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  getCommunityPosts: async (): Promise<{ posts: CommunityPost[] }> => {
    const current = auth.currentUser;
    if (!current) return { posts: [] };
    const path = 'communityPosts';

    try {
      const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(25));
      const snap = await getDocs(q);

      const posts: CommunityPost[] = await Promise.all(
        snap.docs.map(async (d) => {
          const data = d.data();
          const [repliesSnap, likesSnap, reportSnap] = await Promise.all([
            getDocs(
              query(
                collection(db, path, d.id, 'replies'),
                orderBy('createdAt', 'asc'),
                limit(50)
              )
            ),
            getDocs(query(collection(db, path, d.id, 'likes'), limit(100))),
            getDoc(doc(db, path, d.id, 'reports', current.uid)),
          ]);

          const replies: CommunityReply[] = repliesSnap.docs.map((r) => {
            const rd = r.data();
            return {
              id: r.id,
              authorId: String(rd.authorId || ''),
              authorName: String(rd.authorName || 'Learner'),
              authorRole: String(rd.authorRole || 'Learner'),
              body: String(rd.body || ''),
              createdAt: timestampToIso(rd.createdAt),
            };
          });

          return {
            id: d.id,
            authorId: String(data.authorId || ''),
            authorName: String(data.authorName || 'Learner'),
            authorRole: String(data.authorRole || 'Learner'),
            isAnnouncement: Boolean(data.isAnnouncement),
            category: String(data.category || 'Question'),
            title: String(data.title || ''),
            body: String(data.body || ''),
            createdAt: timestampToIso(data.createdAt),
            likes: likesSnap.docs.map((l) => l.id),
            replies,
            reportCount: reportSnap.exists() ? 1 : 0,
            reportedByMe: reportSnap.exists(),
          };
        })
      );

      return { posts };
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  createCommunityPost: async (payload: {
    category: string;
    title: string;
    body: string;
  }): Promise<{ post: CommunityPost }> => {
    const current = auth.currentUser;
    if (!current) throw new Error('Authentication required.');
    const profile = await fetchRawUserProfile(current.uid);
    const postId = makeDocId('post');
    const path = `communityPosts/${postId}`;

    const docPayload = {
      authorId: current.uid,
      authorName: sanitizeString(profile.fullName, 80, 'Zamfara Learner'),
      authorRole: sanitizeString(`Learner · ${profile.lga || 'Zamfara'}`, 80),
      isAnnouncement: false,
      category: sanitizeString(payload.category, 40, 'Question'),
      title: sanitizeString(payload.title, 140),
      body: sanitizeString(payload.body, 2000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'communityPosts', postId), docPayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }

    return {
      post: {
        id: postId,
        authorId: docPayload.authorId,
        authorName: docPayload.authorName,
        authorRole: docPayload.authorRole,
        isAnnouncement: false,
        category: docPayload.category,
        title: docPayload.title,
        body: docPayload.body,
        createdAt: new Date().toISOString(),
        likes: [],
        replies: [],
        reportCount: 0,
        reportedByMe: false,
      },
    };
  },

  likeCommunityPost: async (postId: string): Promise<{ post: CommunityPost }> => {
    const current = auth.currentUser;
    if (!current) throw new Error('Authentication required.');
    const likeRef = doc(db, 'communityPosts', postId, 'likes', current.uid);
    const path = `communityPosts/${postId}/likes/${current.uid}`;

    try {
      const snap = await getDoc(likeRef);
      if (snap.exists()) {
        await deleteDoc(likeRef);
      } else {
        await setDoc(likeRef, {
          userId: current.uid,
          createdAt: serverTimestamp(),
        });
      }
      const { posts } = await firebaseApi.getCommunityPosts();
      const post = posts.find((p) => p.id === postId);
      if (!post) throw new Error('Post not found.');
      return { post };
    } catch (error) {
      if (error instanceof Error && error.message === 'Post not found.') throw error;
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  replyCommunityPost: async (postId: string, body: string): Promise<{ post: CommunityPost }> => {
    const current = auth.currentUser;
    if (!current) throw new Error('Authentication required.');
    const profile = await fetchRawUserProfile(current.uid);
    const replyId = makeDocId('reply');
    const path = `communityPosts/${postId}/replies/${replyId}`;

    try {
      await setDoc(doc(db, 'communityPosts', postId, 'replies', replyId), {
        authorId: current.uid,
        authorName: sanitizeString(profile.fullName, 80, 'Zamfara Learner'),
        authorRole: sanitizeString(`Learner · ${profile.lga || 'Zamfara'}`, 80),
        body: sanitizeString(body, 1200),
        createdAt: serverTimestamp(),
      });
      const { posts } = await firebaseApi.getCommunityPosts();
      const post = posts.find((p) => p.id === postId);
      if (!post) throw new Error('Post not found.');
      return { post };
    } catch (error) {
      if (error instanceof Error && error.message === 'Post not found.') throw error;
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  reportCommunityPost: async (
    postId: string,
    reason: string
  ): Promise<{ message: string; hidden: boolean; post: CommunityPost }> => {
    const current = auth.currentUser;
    if (!current) throw new Error('Authentication required.');
    const path = `communityPosts/${postId}/reports/${current.uid}`;

    try {
      await setDoc(doc(db, 'communityPosts', postId, 'reports', current.uid), {
        reporterId: current.uid,
        reason: sanitizeString(reason, 300, 'Reported for review'),
        createdAt: serverTimestamp(),
      });
      const { posts } = await firebaseApi.getCommunityPosts();
      const post = posts.find((p) => p.id === postId);
      return {
        message: 'Report submitted for review. Thank you for helping keep the community respectful.',
        hidden: false,
        post: post || {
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
          reportCount: 1,
          reportedByMe: true,
        },
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },
};
