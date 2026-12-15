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
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
  type UploadTaskSnapshot,
} from 'firebase/storage';
import type { User as FirebaseUser } from 'firebase/auth';
import { COURSES } from '../data/catalog.ts';
import type {
  CommunityPost,
  Course,
  CourseLevel,
  Lesson,
  SkillCategory,
  UserProfile,
} from '../types.ts';
import { OperationType, auth, db, handleFirestoreError, storage } from './firebase.ts';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'kaminu0420@gmail.com';

export function slugifyCategory(category: string): string {
  return category
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'general';
}

export function padLessonNumber(num: number): string {
  const safe = Number.isFinite(num) && num > 0 ? Math.floor(num) : 1;
  return String(safe).padStart(2, '0');
}

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);
}

function sanitize(value: string | undefined, maxLen: number, fallback = ''): string {
  return (value ?? fallback).trim().slice(0, maxLen);
}

export async function checkIsAdmin(fbUser: FirebaseUser | null): Promise<boolean> {
  if (!fbUser) return false;
  if (
    fbUser.emailVerified &&
    fbUser.email?.trim().toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL
  ) {
    return true;
  }
  try {
    const adminSnap = await getDoc(doc(db, 'admins', fbUser.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

export interface AdminLessonRecord extends Lesson {
  courseId: string;
  courseTitle?: string;
  courseCategory?: SkillCategory;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminCourseRecord extends Course {
  lessonCount: number;
  videoCount: number;
  isFromFirestore: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminDashboardStats {
  totalStudents: number;
  totalCourses: number;
  totalLessons: number;
  totalUploadedVideos: number;
  recentStudents: UserProfile[];
  recentCourses: AdminCourseRecord[];
}

export interface CourseInput {
  id?: string;
  title: string;
  category: SkillCategory;
  level: CourseLevel;
  duration: string;
  description: string;
  objectives?: string[];
  imageUrl?: string;
  imageStoragePath?: string;
  published: boolean;
  instructorName?: string;
  instructorRole?: string;
  instructorBio?: string;
  certificationEnabled?: boolean;
  certificationRule?: string;
}

export interface LessonInput {
  id?: string;
  courseId: string;
  lessonNumber: number;
  title: string;
  summary: string;
  description?: string;
  durationMinutes: number;
  type: 'reading' | 'video' | 'exercise';
  keyTakeaways?: string[];
  videoUrl?: string;
  videoStoragePath?: string;
  videoFileName?: string;
}

function docToLesson(id: string, data: Record<string, unknown>): Lesson {
  const contentArr = Array.isArray(data.content)
    ? data.content.map((x) => String(x))
    : typeof data.description === 'string' && data.description.trim()
      ? [data.description.trim()]
      : [];
  const takeawaysArr = Array.isArray(data.keyTakeaways)
    ? data.keyTakeaways.map((x) => String(x))
    : [];
  const lessonNumber =
    typeof data.lessonNumber === 'number' && Number.isFinite(data.lessonNumber)
      ? data.lessonNumber
      : 1;

  return {
    id,
    title: String(data.title || 'Untitled Lesson'),
    durationMinutes:
      typeof data.durationMinutes === 'number' && data.durationMinutes > 0
        ? data.durationMinutes
        : 10,
    type:
      data.type === 'video' || data.type === 'reading' || data.type === 'exercise'
        ? data.type
        : data.videoUrl
          ? 'video'
          : 'reading',
    summary: String(data.summary || data.description || ''),
    content: contentArr.length ? contentArr : [String(data.summary || 'Lesson content.')],
    keyTakeaways: takeawaysArr.length
      ? takeawaysArr
      : ['Review the lesson carefully and practice the key concepts.'],
    videoHighlights: Array.isArray(data.videoHighlights)
      ? data.videoHighlights.map((x) => String(x))
      : undefined,
    videoUrl: typeof data.videoUrl === 'string' && data.videoUrl ? data.videoUrl : undefined,
    videoStoragePath:
      typeof data.videoStoragePath === 'string' && data.videoStoragePath
        ? data.videoStoragePath
        : undefined,
    videoFileName:
      typeof data.videoFileName === 'string' && data.videoFileName
        ? data.videoFileName
        : undefined,
    lessonNumber,
  };
}

function docToCourse(
  id: string,
  data: Record<string, unknown>,
  lessons: Lesson[]
): AdminCourseRecord {
  const instructor = (data.instructor || {}) as Record<string, unknown>;
  const sortedLessons = [...lessons].sort(
    (a, b) => (a.lessonNumber ?? 999) - (b.lessonNumber ?? 999)
  );
  return {
    id,
    title: String(data.title || 'Untitled Course'),
    category: (data.category as SkillCategory) || 'Web Development',
    level: (data.level as CourseLevel) || 'Beginner',
    duration: String(data.duration || '4 Weeks'),
    instructor: {
      name: String(instructor.name || data.instructorName || 'Zamfara Skills Hub Mentor'),
      role: String(instructor.role || data.instructorRole || 'Digital Skills Instructor'),
      bio: String(
        instructor.bio ||
          data.instructorBio ||
          'Experienced digital mentor supporting learners across Zamfara State.'
      ),
    },
    description: String(data.description || ''),
    objectives: Array.isArray(data.objectives)
      ? data.objectives.map((o) => String(o))
      : [],
    imageUrl: typeof data.imageUrl === 'string' && data.imageUrl ? data.imageUrl : undefined,
    imageStoragePath:
      typeof data.imageStoragePath === 'string' && data.imageStoragePath
        ? data.imageStoragePath
        : undefined,
    published: data.published !== false,
    certificationEnabled: data.certificationEnabled !== false,
    certificationRule: String(
      data.certificationRule || 'Complete all lessons to earn a verified certificate.'
    ),
    lessons: sortedLessons,
    popularity: typeof data.popularity === 'number' ? data.popularity : 80,
    lessonCount: sortedLessons.length,
    videoCount: sortedLessons.filter((l) => Boolean(l.videoUrl)).length,
    isFromFirestore: true,
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

function docToStudent(uid: string, data: Record<string, unknown>): UserProfile {
  return {
    id: uid,
    fullName: typeof data.fullName === 'string' ? data.fullName : 'Learner',
    email: typeof data.email === 'string' ? data.email : '',
    phone: typeof data.phone === 'string' && data.phone ? data.phone : undefined,
    lga: typeof data.lga === 'string' && data.lga ? data.lga : 'Gusau',
    bio: typeof data.bio === 'string' ? data.bio : '',
    educationLevel: typeof data.educationLevel === 'string' ? data.educationLevel : '',
    avatar: typeof data.avatar === 'string' && data.avatar ? data.avatar : 'preset:emerald',
    role: 'learner',
    accountStatus: data.accountStatus === 'suspended' ? 'suspended' : 'active',
    interests: Array.isArray(data.interests) ? (data.interests as SkillCategory[]) : [],
    onboardingCompleted: Boolean(data.onboardingCompleted),
    notificationPrefs: {
      newCourses: true,
      learningReminders: true,
      opportunities: true,
      communityUpdates: true,
    },
    enrolledCourseIds: Array.isArray(data.enrolledCourseIds)
      ? (data.enrolledCourseIds as string[])
      : [],
    completedLessonIds:
      typeof data.completedLessonIds === 'object' && data.completedLessonIds !== null
        ? (data.completedLessonIds as Record<string, string[]>)
        : {},
    certificates: Array.isArray(data.certificates) ? (data.certificates as UserProfile['certificates']) : [],
    savedOpportunityIds: Array.isArray(data.savedOpportunityIds)
      ? (data.savedOpportunityIds as string[])
      : [],
    appliedOpportunityIds: Array.isArray(data.appliedOpportunityIds)
      ? (data.appliedOpportunityIds as string[])
      : [],
    createdAt: timestampToIso(data.createdAt),
  };
}

export function formatStorageError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  switch (code) {
    case 'storage/unauthorized':
      return 'Permission denied by Firebase Storage Rules. Confirm you are signed in as a verified admin and that storage.rules are published in Firebase Console.';
    case 'storage/canceled':
      return 'Upload was canceled.';
    case 'storage/quota-exceeded':
      return 'Firebase Storage quota exceeded. Please check your Firebase plan.';
    case 'storage/retry-limit-exceeded':
      return 'Upload timed out due to network issues. Please retry.';
    case 'storage/invalid-argument':
      return 'Invalid file selected. Please choose an MP4, WebM, or MOV video file (or JPG/PNG/WebP image).';
    default:
      return error instanceof Error
        ? error.message
        : 'Storage upload failed. Confirm Firebase Storage is enabled in Firebase Console.';
  }
}

export const adminApi = {
  /**
   * Lists all courses stored in Firestore together with their lessons subcollection.
   */
  listCoursesWithLessons: async (): Promise<AdminCourseRecord[]> => {
    const path = 'courses';
    try {
      const snap = await getDocs(query(collection(db, path), limit(100)));
      const courses = await Promise.all(
        snap.docs.map(async (courseDoc) => {
          const lessonsSnap = await getDocs(
            query(collection(db, path, courseDoc.id, 'lessons'), limit(200))
          );
          const lessons = lessonsSnap.docs.map((ld) =>
            docToLesson(ld.id, ld.data() as Record<string, unknown>)
          );
          return docToCourse(
            courseDoc.id,
            courseDoc.data() as Record<string, unknown>,
            lessons
          );
        })
      );
      return courses.sort((a, b) =>
        (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || '')
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  /**
   * Merges published Firestore courses + uploaded lesson videos with the bundled catalog
   * so student-facing views automatically reflect newly published courses and uploaded videos.
   */
  fetchMergedCatalog: async (): Promise<Course[]> => {
    try {
      const fsCourses = await adminApi.listCoursesWithLessons();
      const publishedFs = fsCourses.filter((c) => c.published !== false);
      const fsMap = new Map<string, AdminCourseRecord>();
      publishedFs.forEach((c) => fsMap.set(c.id, c));

      const merged: Course[] = COURSES.map((baseCourse) => {
        const override = fsMap.get(baseCourse.id);
        if (!override) return baseCourse;
        fsMap.delete(baseCourse.id);
        const mergedLessons = override.lessons.length > 0 ? override.lessons : baseCourse.lessons;
        return {
          ...baseCourse,
          ...override,
          imageUrl: override.imageUrl || baseCourse.imageUrl,
          lessons: mergedLessons,
        };
      });

      // Add any brand-new courses created via Admin Dashboard
      fsMap.forEach((c) => {
        merged.unshift({
          id: c.id,
          title: c.title,
          category: c.category,
          level: c.level,
          duration: c.duration,
          instructor: c.instructor,
          description: c.description,
          objectives: c.objectives.length
            ? c.objectives
            : ['Build practical skills through structured lessons.'],
          imageUrl: c.imageUrl,
          imageStoragePath: c.imageStoragePath,
          published: c.published,
          certificationEnabled: c.certificationEnabled,
          certificationRule: c.certificationRule,
          lessons: c.lessons,
          popularity: c.popularity,
        });
      });

      return merged;
    } catch {
      return COURSES;
    }
  },

  /**
   * Seeds the bundled catalog into Firestore courses if the admin clicks "Sync Starter Courses".
   */
  syncStarterCoursesToFirestore: async (): Promise<{ imported: number }> => {
    const existingSnap = await getDocs(query(collection(db, 'courses'), limit(100)));
    const existingIds = new Set(existingSnap.docs.map((d) => d.id));
    let imported = 0;

    for (const course of COURSES) {
      if (existingIds.has(course.id)) continue;
      const courseRef = doc(db, 'courses', course.id);
      await setDoc(courseRef, {
        id: course.id,
        title: course.title,
        category: course.category,
        level: course.level,
        duration: course.duration,
        description: course.description,
        objectives: course.objectives,
        imageUrl: course.imageUrl || '',
        imageStoragePath: '',
        published: true,
        certificationEnabled: course.certificationEnabled,
        certificationRule: course.certificationRule,
        popularity: course.popularity,
        instructor: course.instructor,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const batch = writeBatch(db);
      course.lessons.forEach((lesson, idx) => {
        const lessonRef = doc(db, 'courses', course.id, 'lessons', lesson.id);
        batch.set(lessonRef, {
          id: lesson.id,
          courseId: course.id,
          lessonNumber: idx + 1,
          title: lesson.title,
          summary: lesson.summary,
          durationMinutes: lesson.durationMinutes,
          type: lesson.type,
          content: lesson.content,
          keyTakeaways: lesson.keyTakeaways,
          videoHighlights: lesson.videoHighlights || [],
          videoUrl: lesson.videoUrl || '',
          videoStoragePath: lesson.videoStoragePath || '',
          videoFileName: lesson.videoFileName || '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      imported += 1;
    }
    return { imported };
  },

  fetchDashboardStats: async (): Promise<AdminDashboardStats> => {
    const [students, courses] = await Promise.all([
      adminApi.listStudents(),
      adminApi.listCoursesWithLessons(),
    ]);

    const totalLessons = courses.reduce((acc, c) => acc + c.lessonCount, 0);
    const totalUploadedVideos = courses.reduce((acc, c) => acc + c.videoCount, 0);

    const recentStudents = [...students]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 6);

    const recentCourses = [...courses]
      .sort((a, b) =>
        (b.createdAt || '').localeCompare(a.createdAt || '')
      )
      .slice(0, 6);

    return {
      totalStudents: students.length,
      totalCourses: courses.length,
      totalLessons,
      totalUploadedVideos,
      recentStudents,
      recentCourses,
    };
  },

  uploadCourseThumbnail: async (
    courseId: string,
    file: File,
    onProgress?: (pct: number) => void
  ): Promise<{ imageUrl: string; imageStoragePath: string }> => {
    if (!file.type.startsWith('image/')) {
      throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
    }
    if (file.size > 10 * 1024 * 1024) {
      throw new Error('Thumbnail image must be smaller than 10 MB.');
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
    const storagePath = `course-thumbnails/${courseId}/${Date.now()}_${safeName}`;
    const storageRef = ref(storage, storagePath);

    return new Promise((resolve, reject) => {
      const task = uploadBytesResumable(storageRef, file, {
        contentType: file.type,
      });
      task.on(
        'state_changed',
        (snapshot: UploadTaskSnapshot) => {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          onProgress?.(pct);
        },
        (error) => reject(new Error(formatStorageError(error))),
        async () => {
          try {
            const imageUrl = await getDownloadURL(task.snapshot.ref);
            resolve({ imageUrl, imageStoragePath: storagePath });
          } catch (err) {
            reject(new Error(formatStorageError(err)));
          }
        }
      );
    });
  },

  saveCourse: async (input: CourseInput): Promise<AdminCourseRecord> => {
    const courseId = input.id ? input.id : makeDocId('course');
    const path = `courses/${courseId}`;
    const isNew = !input.id;

    const payload: Record<string, unknown> = {
      id: courseId,
      title: sanitize(input.title, 120),
      category: input.category,
      level: input.level,
      duration: sanitize(input.duration, 40, '4 Weeks'),
      description: sanitize(input.description, 2000),
      objectives: (input.objectives || [])
        .map((o) => o.trim())
        .filter(Boolean)
        .slice(0, 12),
      imageUrl: sanitize(input.imageUrl, 1000),
      imageStoragePath: sanitize(input.imageStoragePath, 300),
      published: Boolean(input.published),
      certificationEnabled: input.certificationEnabled !== false,
      certificationRule: sanitize(
        input.certificationRule,
        300,
        'Complete all lessons to earn a verified certificate.'
      ),
      instructor: {
        name: sanitize(input.instructorName, 80, 'Zamfara Skills Hub Mentor'),
        role: sanitize(input.instructorRole, 80, 'Digital Skills Instructor'),
        bio: sanitize(
          input.instructorBio,
          300,
          'Experienced digital mentor supporting learners across Zamfara State.'
        ),
      },
      popularity: 85,
      updatedAt: serverTimestamp(),
    };

    try {
      if (isNew) {
        payload.createdAt = serverTimestamp();
        await setDoc(doc(db, 'courses', courseId), payload);
      } else {
        await updateDoc(doc(db, 'courses', courseId), payload);
      }
      const lessonsSnap = await getDocs(
        query(collection(db, 'courses', courseId, 'lessons'), limit(200))
      );
      const lessons = lessonsSnap.docs.map((ld) =>
        docToLesson(ld.id, ld.data() as Record<string, unknown>)
      );
      return docToCourse(courseId, payload, lessons);
    } catch (error) {
      handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
    }
  },

  toggleCoursePublished: async (courseId: string, published: boolean): Promise<void> => {
    const path = `courses/${courseId}`;
    try {
      await updateDoc(doc(db, 'courses', courseId), {
        published,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  deleteCourse: async (course: AdminCourseRecord): Promise<void> => {
    const path = `courses/${course.id}`;
    try {
      // Delete uploaded lesson videos and lesson docs
      for (const lesson of course.lessons) {
        if (lesson.videoStoragePath) {
          await deleteObject(ref(storage, lesson.videoStoragePath)).catch(() => {});
        }
        await deleteDoc(doc(db, 'courses', course.id, 'lessons', lesson.id));
      }
      if (course.imageStoragePath) {
        await deleteObject(ref(storage, course.imageStoragePath)).catch(() => {});
      }
      await deleteDoc(doc(db, 'courses', course.id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  /**
   * Uploads a lesson video to Firebase Cloud Storage at:
   * course-videos/{categorySlug}/lesson-{paddedNumber}.mp4
   */
  uploadLessonVideo: async (params: {
    courseCategory: SkillCategory;
    lessonNumber: number;
    file: File;
    onProgress?: (pct: number) => void;
  }): Promise<{ videoUrl: string; videoStoragePath: string; videoFileName: string }> => {
    const { courseCategory, lessonNumber, file, onProgress } = params;
    const allowedTypes = ['video/mp4', 'video/webm', 'video/quicktime'];
    const looksLikeVideo =
      allowedTypes.includes(file.type) || /\.(mp4|webm|mov)$/i.test(file.name);
    if (!looksLikeVideo) {
      throw new Error('Only MP4, WebM, or MOV video files are supported.');
    }
    if (file.size > 500 * 1024 * 1024) {
      throw new Error('Video file must be smaller than 500 MB.');
    }

    const categorySlug = slugifyCategory(courseCategory);
    const padded = padLessonNumber(lessonNumber);
    const ext = file.name.toLowerCase().endsWith('.webm')
      ? 'webm'
      : file.name.toLowerCase().endsWith('.mov')
        ? 'mov'
        : 'mp4';
    const storagePath = `course-videos/${categorySlug}/lesson-${padded}.${ext}`;
    const storageRef = ref(storage, storagePath);

    return new Promise((resolve, reject) => {
      const task = uploadBytesResumable(storageRef, file, {
        contentType: file.type || 'video/mp4',
      });
      task.on(
        'state_changed',
        (snapshot: UploadTaskSnapshot) => {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          onProgress?.(pct);
        },
        (error) => reject(new Error(formatStorageError(error))),
        async () => {
          try {
            const videoUrl = await getDownloadURL(task.snapshot.ref);
            resolve({
              videoUrl,
              videoStoragePath: storagePath,
              videoFileName: file.name,
            });
          } catch (err) {
            reject(new Error(formatStorageError(err)));
          }
        }
      );
    });
  },

  saveLesson: async (input: LessonInput): Promise<Lesson> => {
    const lessonId = input.id ? input.id : makeDocId('lesson');
    const path = `courses/${input.courseId}/lessons/${lessonId}`;
    const isNew = !input.id;

    const payload: Record<string, unknown> = {
      id: lessonId,
      courseId: input.courseId,
      lessonNumber: Math.max(1, Math.floor(input.lessonNumber || 1)),
      title: sanitize(input.title, 140),
      summary: sanitize(input.description || input.summary, 1500),
      durationMinutes: Math.max(1, Math.floor(input.durationMinutes || 10)),
      type: input.videoUrl ? 'video' : input.type,
      content: [sanitize(input.description || input.summary, 2000) || sanitize(input.title, 140)],
      keyTakeaways:
        input.keyTakeaways && input.keyTakeaways.length > 0
          ? input.keyTakeaways.slice(0, 20)
          : ['Apply the key steps demonstrated in this lesson.'],
      videoUrl: input.videoUrl ? sanitize(input.videoUrl, 1500) : '',
      videoStoragePath: input.videoStoragePath ? sanitize(input.videoStoragePath, 400) : '',
      videoFileName: input.videoFileName ? sanitize(input.videoFileName, 200) : '',
      updatedAt: serverTimestamp(),
    };

    try {
      if (isNew) {
        payload.createdAt = serverTimestamp();
        await setDoc(doc(db, 'courses', input.courseId, 'lessons', lessonId), payload);
      } else {
        await updateDoc(doc(db, 'courses', input.courseId, 'lessons', lessonId), payload);
      }
      await updateDoc(doc(db, 'courses', input.courseId), {
        updatedAt: serverTimestamp(),
      }).catch(() => {});
      return docToLesson(lessonId, payload);
    } catch (error) {
      handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
    }
  },

  replaceLessonVideo: async (params: {
    courseId: string;
    lessonId: string;
    courseCategory: SkillCategory;
    lessonNumber: number;
    oldStoragePath?: string;
    file: File;
    onProgress?: (pct: number) => void;
  }): Promise<{ videoUrl: string; videoStoragePath: string; videoFileName: string }> => {
    const uploaded = await adminApi.uploadLessonVideo({
      courseCategory: params.courseCategory,
      lessonNumber: params.lessonNumber,
      file: params.file,
      onProgress: params.onProgress,
    });

    if (params.oldStoragePath && params.oldStoragePath !== uploaded.videoStoragePath) {
      await deleteObject(ref(storage, params.oldStoragePath)).catch(() => {});
    }

    const path = `courses/${params.courseId}/lessons/${params.lessonId}`;
    try {
      await updateDoc(doc(db, 'courses', params.courseId, 'lessons', params.lessonId), {
        videoUrl: uploaded.videoUrl,
        videoStoragePath: uploaded.videoStoragePath,
        videoFileName: uploaded.videoFileName,
        type: 'video',
        updatedAt: serverTimestamp(),
      });
      return uploaded;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  deleteLessonVideo: async (
    courseId: string,
    lessonId: string,
    storagePath?: string
  ): Promise<void> => {
    if (storagePath) {
      await deleteObject(ref(storage, storagePath)).catch(() => {});
    }
    const path = `courses/${courseId}/lessons/${lessonId}`;
    try {
      await updateDoc(doc(db, 'courses', courseId, 'lessons', lessonId), {
        videoUrl: '',
        videoStoragePath: '',
        videoFileName: '',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  deleteLesson: async (
    courseId: string,
    lessonId: string,
    storagePath?: string
  ): Promise<void> => {
    if (storagePath) {
      await deleteObject(ref(storage, storagePath)).catch(() => {});
    }
    const path = `courses/${courseId}/lessons/${lessonId}`;
    try {
      await deleteDoc(doc(db, 'courses', courseId, 'lessons', lessonId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  listStudents: async (): Promise<UserProfile[]> => {
    const path = 'users';
    try {
      const snap = await getDocs(query(collection(db, path), limit(100)));
      return snap.docs
        .map((d) => docToStudent(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  setStudentAccountStatus: async (
    userId: string,
    status: 'active' | 'suspended'
  ): Promise<void> => {
    const path = `users/${userId}`;
    try {
      await updateDoc(doc(db, 'users', userId), {
        accountStatus: status,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  listCommunityPostsForAdmin: async (): Promise<CommunityPost[]> => {
    const path = 'communityPosts';
    try {
      const snap = await getDocs(
        query(collection(db, path), orderBy('createdAt', 'desc'), limit(50))
      );
      return snap.docs.map((d) => {
        const data = d.data();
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
          likes: [],
          replies: [],
          reportCount: 0,
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  createAnnouncement: async (title: string, body: string): Promise<void> => {
    const current = auth.currentUser;
    if (!current) throw new Error('Admin authentication required.');
    const postId = makeDocId('announce');
    const path = `communityPosts/${postId}`;
    try {
      await setDoc(doc(db, 'communityPosts', postId), {
        authorId: current.uid,
        authorName: current.displayName || 'Zamfara Skills Hub Admin',
        authorRole: 'Administrator',
        isAnnouncement: true,
        category: 'Announcement',
        title: sanitize(title, 140),
        body: sanitize(body, 2000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  toggleAnnouncement: async (postId: string, isAnnouncement: boolean): Promise<void> => {
    const path = `communityPosts/${postId}`;
    try {
      await updateDoc(doc(db, 'communityPosts', postId), {
        isAnnouncement,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  deleteCommunityPost: async (postId: string): Promise<void> => {
    const path = `communityPosts/${postId}`;
    try {
      await deleteDoc(doc(db, 'communityPosts', postId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },
};
