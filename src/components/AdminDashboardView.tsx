import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  FileVideo,
  Film,
  Image as ImageIcon,
  LayoutDashboard,
  ListVideo,
  Loader2,
  LogOut,
  Megaphone,
  Menu,
  Pencil,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
  Trash2,
  UploadCloud,
  UserCheck,
  UserX,
  Users,
  Video,
  X,
  AlertCircle,
} from 'lucide-react';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  adminApi,
  BOOTSTRAPPED_ADMIN_EMAIL,
  padLessonNumber,
  slugifyCategory,
  type AdminCourseRecord,
  type AdminDashboardStats,
} from '../lib/adminApi.ts';
import type {
  CommunityPost,
  CourseLevel,
  Lesson,
  SkillCategory,
  UserProfile,
} from '../types.ts';
import { AvatarBadge, HubLogo } from './BrandMark.tsx';

type AdminSection =
  | 'overview'
  | 'courses'
  | 'upload'
  | 'lessons'
  | 'students'
  | 'community'
  | 'settings';

const SKILL_CATEGORIES: SkillCategory[] = [
  'UI/UX Design',
  'Web Development',
  'Graphic Design',
  'Data Analysis',
  'Digital Marketing',
  'Cybersecurity',
];

const COURSE_LEVELS: CourseLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

interface NoticeState {
  type: 'success' | 'error';
  message: string;
}

interface ConfirmDialogState {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
}

function formatDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AdminDashboardView({
  adminUser,
  onBackToPortal,
  onLogout,
  onCatalogChanged,
}: {
  adminUser: UserProfile;
  onBackToPortal: () => void;
  onLogout: () => Promise<void>;
  onCatalogChanged: () => void;
}) {
  const [section, setSection] = useState<AdminSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [courses, setCourses] = useState<AdminCourseRecord[]>([]);
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [lessonFilterCourseId, setLessonFilterCourseId] = useState<string>('all');

  const [notice, setNotice] = useState<NoticeState | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [syncingStarter, setSyncingStarter] = useState(false);

  // Course form state
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<AdminCourseRecord | null>(null);
  const [courseTitle, setCourseTitle] = useState('');
  const [courseCategory, setCourseCategory] = useState<SkillCategory>('Web Development');
  const [courseLevel, setCourseLevel] = useState<CourseLevel>('Beginner');
  const [courseDuration, setCourseDuration] = useState('4 Weeks');
  const [courseDescription, setCourseDescription] = useState('');
  const [courseObjectivesText, setCourseObjectivesText] = useState('');
  const [courseInstructorName, setCourseInstructorName] = useState('');
  const [coursePublished, setCoursePublished] = useState(true);
  const [courseThumbnailFile, setCourseThumbnailFile] = useState<File | null>(null);
  const [courseThumbnailUrl, setCourseThumbnailUrl] = useState('');
  const [courseThumbnailPath, setCourseThumbnailPath] = useState('');
  const [courseThumbProgress, setCourseThumbProgress] = useState(0);
  const [savingCourse, setSavingCourse] = useState(false);

  // Video upload form state
  const [uploadCourseId, setUploadCourseId] = useState('');
  const [uploadLessonNumber, setUploadLessonNumber] = useState(1);
  const [uploadLessonTitle, setUploadLessonTitle] = useState('');
  const [uploadLessonDescription, setUploadLessonDescription] = useState('');
  const [uploadDurationMinutes, setUploadDurationMinutes] = useState(12);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const videoInputRef = useRef<HTMLInputElement | null>(null);

  // Lesson edit / replace video state
  const [editingLesson, setEditingLesson] = useState<{
    course: AdminCourseRecord;
    lesson: Lesson;
  } | null>(null);
  const [editLessonTitle, setEditLessonTitle] = useState('');
  const [editLessonSummary, setEditLessonSummary] = useState('');
  const [editLessonNumber, setEditLessonNumber] = useState(1);
  const [editLessonDuration, setEditLessonDuration] = useState(10);
  const [replaceVideoFile, setReplaceVideoFile] = useState<File | null>(null);
  const [replaceProgress, setReplaceProgress] = useState(0);
  const [savingLessonEdit, setSavingLessonEdit] = useState(false);

  // Community announcement state
  const [announceTitle, setAnnounceTitle] = useState('');
  const [announceBody, setAnnounceBody] = useState('');
  const [postingAnnouncement, setPostingAnnouncement] = useState(false);

  const showNotice = useCallback((type: 'success' | 'error', message: string) => {
    setNotice({ type, message });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [coursesData, studentsData, postsData] = await Promise.all([
        adminApi.listCoursesWithLessons(),
        adminApi.listStudents(),
        adminApi.listCommunityPostsForAdmin(),
      ]);
      setCourses(coursesData);
      setStudents(studentsData);
      setPosts(postsData);

      const totalLessons = coursesData.reduce((sum, c) => sum + c.lessonCount, 0);
      const totalUploadedVideos = coursesData.reduce((sum, c) => sum + c.videoCount, 0);
      setStats({
        totalStudents: studentsData.length,
        totalCourses: coursesData.length,
        totalLessons,
        totalUploadedVideos,
        recentStudents: [...studentsData].slice(0, 6),
        recentCourses: [...coursesData].slice(0, 6),
      });

      if (!uploadCourseId && coursesData.length > 0) {
        setUploadCourseId(coursesData[0].id);
        setUploadLessonNumber(coursesData[0].lessons.length + 1);
      }
    } catch (error) {
      showNotice(
        'error',
        error instanceof Error
          ? error.message
          : 'Could not load admin data from Firebase. Please verify your admin permissions.'
      );
    } finally {
      setLoading(false);
    }
  }, [showNotice, uploadCourseId]);

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openNewCourseModal = () => {
    setEditingCourse(null);
    setCourseTitle('');
    setCourseCategory('Web Development');
    setCourseLevel('Beginner');
    setCourseDuration('4 Weeks');
    setCourseDescription('');
    setCourseObjectivesText('');
    setCourseInstructorName(adminUser.fullName || 'Zamfara Skills Hub Mentor');
    setCoursePublished(true);
    setCourseThumbnailFile(null);
    setCourseThumbnailUrl('');
    setCourseThumbnailPath('');
    setCourseThumbProgress(0);
    setCourseModalOpen(true);
  };

  const openEditCourseModal = (course: AdminCourseRecord) => {
    setEditingCourse(course);
    setCourseTitle(course.title);
    setCourseCategory(course.category);
    setCourseLevel(course.level);
    setCourseDuration(course.duration);
    setCourseDescription(course.description);
    setCourseObjectivesText(course.objectives.join('\n'));
    setCourseInstructorName(course.instructor.name);
    setCoursePublished(course.published !== false);
    setCourseThumbnailFile(null);
    setCourseThumbnailUrl(course.imageUrl || '');
    setCourseThumbnailPath(course.imageStoragePath || '');
    setCourseThumbProgress(0);
    setCourseModalOpen(true);
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseTitle.trim() || !courseDescription.trim()) {
      showNotice('error', 'Course title and description are required.');
      return;
    }
    setSavingCourse(true);
    setCourseThumbProgress(0);
    try {
      let imageUrl = courseThumbnailUrl;
      let imageStoragePath = courseThumbnailPath;

      const targetId = editingCourse?.id || `course_${Date.now()}`;
      if (courseThumbnailFile) {
        const uploaded = await adminApi.uploadCourseThumbnail(
          targetId,
          courseThumbnailFile,
          (pct) => setCourseThumbProgress(pct)
        );
        imageUrl = uploaded.imageUrl;
        imageStoragePath = uploaded.imageStoragePath;
      }

      await adminApi.saveCourse({
        id: editingCourse?.id,
        title: courseTitle,
        category: courseCategory,
        level: courseLevel,
        duration: courseDuration,
        description: courseDescription,
        objectives: courseObjectivesText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        imageUrl,
        imageStoragePath,
        published: coursePublished,
        instructorName: courseInstructorName || 'Zamfara Skills Hub Mentor',
      });

      setCourseModalOpen(false);
      await loadAll();
      onCatalogChanged();
      showNotice(
        'success',
        editingCourse
          ? 'Course updated successfully.'
          : 'New course created successfully.'
      );
    } catch (error) {
      showNotice(
        'error',
        error instanceof Error ? error.message : 'Unable to save course.'
      );
    } finally {
      setSavingCourse(false);
    }
  };

  const handleSyncStarterCourses = async () => {
    setSyncingStarter(true);
    try {
      const { imported } = await adminApi.syncStarterCoursesToFirestore();
      await loadAll();
      onCatalogChanged();
      showNotice(
        'success',
        imported > 0
          ? `Synced ${imported} starter course${imported === 1 ? '' : 's'} into Firestore.`
          : 'All starter courses are already synced in Firestore.'
      );
    } catch (error) {
      showNotice(
        'error',
        error instanceof Error ? error.message : 'Could not sync starter courses.'
      );
    } finally {
      setSyncingStarter(false);
    }
  };

  const handleTogglePublished = async (course: AdminCourseRecord) => {
    const next = !(course.published !== false);
    try {
      await adminApi.toggleCoursePublished(course.id, next);
      await loadAll();
      onCatalogChanged();
      showNotice(
        'success',
        `"${course.title}" is now ${next ? 'published' : 'unpublished'}.`
      );
    } catch (error) {
      showNotice(
        'error',
        error instanceof Error ? error.message : 'Unable to update course status.'
      );
    }
  };

  const handleUploadLessonVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetCourse = courses.find((c) => c.id === uploadCourseId);
    if (!targetCourse) {
      showNotice('error', 'Please select a course before uploading a video.');
      return;
    }
    if (!uploadLessonTitle.trim()) {
      showNotice('error', 'Please enter a lesson title.');
      return;
    }
    if (!uploadFile) {
      showNotice('error', 'Please select an MP4, WebM, or MOV video file to upload.');
      return;
    }

    setUploadingVideo(true);
    setUploadProgress(0);
    try {
      const uploaded = await adminApi.uploadLessonVideo({
        courseCategory: targetCourse.category,
        lessonNumber: uploadLessonNumber,
        file: uploadFile,
        onProgress: (pct) => setUploadProgress(pct),
      });

      await adminApi.saveLesson({
        courseId: targetCourse.id,
        lessonNumber: uploadLessonNumber,
        title: uploadLessonTitle,
        summary: uploadLessonDescription || uploadLessonTitle,
        description: uploadLessonDescription || uploadLessonTitle,
        durationMinutes: uploadDurationMinutes || 10,
        type: 'video',
        videoUrl: uploaded.videoUrl,
        videoStoragePath: uploaded.videoStoragePath,
        videoFileName: uploaded.videoFileName,
      });

      setUploadLessonTitle('');
      setUploadLessonDescription('');
      setUploadFile(null);
      setUploadProgress(0);
      setUploadLessonNumber((n) => n + 1);
      if (videoInputRef.current) videoInputRef.current.value = '';

      await loadAll();
      onCatalogChanged();
      showNotice(
        'success',
        `Uploaded "${uploaded.videoFileName}" to ${uploaded.videoStoragePath} and linked it to "${targetCourse.title}".`
      );
    } catch (error) {
      showNotice(
        'error',
        error instanceof Error ? error.message : 'Video upload failed. Please try again.'
      );
    } finally {
      setUploadingVideo(false);
    }
  };

  const openEditLessonModal = (course: AdminCourseRecord, lesson: Lesson) => {
    setEditingLesson({ course, lesson });
    setEditLessonTitle(lesson.title);
    setEditLessonSummary(lesson.summary);
    setEditLessonNumber(lesson.lessonNumber ?? 1);
    setEditLessonDuration(lesson.durationMinutes || 10);
    setReplaceVideoFile(null);
    setReplaceProgress(0);
  };

  const handleSaveLessonEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLesson) return;
    setSavingLessonEdit(true);
    setReplaceProgress(0);
    try {
      let videoUrl = editingLesson.lesson.videoUrl;
      let videoStoragePath = editingLesson.lesson.videoStoragePath;
      let videoFileName = editingLesson.lesson.videoFileName;

      if (replaceVideoFile) {
        const replaced = await adminApi.replaceLessonVideo({
          courseId: editingLesson.course.id,
          lessonId: editingLesson.lesson.id,
          courseCategory: editingLesson.course.category,
          lessonNumber: editLessonNumber,
          oldStoragePath: editingLesson.lesson.videoStoragePath,
          file: replaceVideoFile,
          onProgress: (pct) => setReplaceProgress(pct),
        });
        videoUrl = replaced.videoUrl;
        videoStoragePath = replaced.videoStoragePath;
        videoFileName = replaced.videoFileName;
      }

      await adminApi.saveLesson({
        id: editingLesson.lesson.id,
        courseId: editingLesson.course.id,
        lessonNumber: editLessonNumber,
        title: editLessonTitle,
        summary: editLessonSummary,
        description: editLessonSummary,
        durationMinutes: editLessonDuration,
        type: videoUrl ? 'video' : editingLesson.lesson.type,
        videoUrl,
        videoStoragePath,
        videoFileName,
        keyTakeaways: editingLesson.lesson.keyTakeaways,
      });

      setEditingLesson(null);
      await loadAll();
      onCatalogChanged();
      showNotice('success', 'Lesson updated successfully.');
    } catch (error) {
      showNotice(
        'error',
        error instanceof Error ? error.message : 'Unable to update lesson.'
      );
    } finally {
      setSavingLessonEdit(false);
    }
  };

  const handleToggleStudentStatus = async (student: UserProfile) => {
    const nextStatus = student.accountStatus === 'suspended' ? 'active' : 'suspended';
    try {
      await adminApi.setStudentAccountStatus(student.id, nextStatus);
      await loadAll();
      showNotice(
        'success',
        `${student.fullName} is now ${nextStatus === 'active' ? 'active' : 'suspended'}.`
      );
    } catch (error) {
      showNotice(
        'error',
        error instanceof Error ? error.message : 'Unable to update student account status.'
      );
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!announceTitle.trim() || !announceBody.trim()) {
      showNotice('error', 'Please enter an announcement title and message.');
      return;
    }
    setPostingAnnouncement(true);
    try {
      await adminApi.createAnnouncement(announceTitle, announceBody);
      setAnnounceTitle('');
      setAnnounceBody('');
      await loadAll();
      showNotice('success', 'Announcement published to the Tech Community.');
    } catch (error) {
      showNotice(
        'error',
        error instanceof Error ? error.message : 'Unable to publish announcement.'
      );
    } finally {
      setPostingAnnouncement(false);
    }
  };

  const handleToggleAnnouncement = async (post: CommunityPost) => {
    try {
      await adminApi.toggleAnnouncement(post.id, !post.isAnnouncement);
      await loadAll();
      showNotice(
        'success',
        post.isAnnouncement
          ? 'Removed announcement pin from post.'
          : 'Pinned post as an official announcement.'
      );
    } catch (error) {
      showNotice(
        'error',
        error instanceof Error ? error.message : 'Unable to update post status.'
      );
    }
  };

  const runConfirmedAction = async () => {
    if (!confirmDialog) return;
    setConfirmBusy(true);
    try {
      await confirmDialog.onConfirm();
      setConfirmDialog(null);
    } catch (error) {
      showNotice(
        'error',
        error instanceof Error ? error.message : 'Action failed. Please try again.'
      );
    } finally {
      setConfirmBusy(false);
    }
  };

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.lga || '').toLowerCase().includes(q)
    );
  }, [students, studentSearch]);

  const flattenedLessons = useMemo(() => {
    const list: Array<{ course: AdminCourseRecord; lesson: Lesson }> = [];
    courses.forEach((course) => {
      if (lessonFilterCourseId !== 'all' && course.id !== lessonFilterCourseId) return;
      course.lessons.forEach((lesson) => {
        list.push({ course, lesson });
      });
    });
    return list;
  }, [courses, lessonFilterCourseId]);

  const selectedUploadCourse = courses.find((c) => c.id === uploadCourseId);
  const previewStoragePath = selectedUploadCourse
    ? `course-videos/${slugifyCategory(selectedUploadCourse.category)}/lesson-${padLessonNumber(uploadLessonNumber)}.mp4`
    : 'course-videos/{category}/lesson-01.mp4';

  const navItems: Array<{
    id: AdminSection;
    label: string;
    icon: typeof LayoutDashboard;
  }> = [
    { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
    { id: 'courses', label: 'Manage Courses', icon: BookOpen },
    { id: 'upload', label: 'Upload Video Lessons', icon: UploadCloud },
    { id: 'lessons', label: 'Manage Lessons', icon: ListVideo },
    { id: 'students', label: 'Manage Students', icon: Users },
    { id: 'community', label: 'Community Management', icon: Megaphone },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const selectSection = (next: AdminSection) => {
    setSection(next);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 lg:hidden"
              aria-label="Open admin menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2">
              <HubLogo size={28} />
              <div className="leading-tight">
                <p className="font-display text-sm font-bold text-[#05573C]">
                  Zamfara Skills Hub
                </p>
                <p className="text-[11px] font-medium text-slate-500">Admin Dashboard</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadAll()}
              className="hidden sm:inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={onBackToPortal}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden xs:inline">Learner Portal</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl">
            <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4">
              <div className="flex items-center gap-2">
                <HubLogo size={26} />
                <span className="font-display text-sm font-bold text-[#05573C]">Admin Menu</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectSection(item.id)}
                    className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition-colors ${
                      active
                        ? 'bg-[#05573C] text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-slate-200 p-3">
              <button
                type="button"
                onClick={() => void onLogout()}
                className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 text-sm font-semibold text-red-700 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="mx-auto flex max-w-[1440px]">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between border-r border-slate-200 bg-white min-h-[calc(100vh-3.5rem)] p-4">
          <div className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectSection(item.id)}
                  className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-[#05573C] text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-3 pt-4 border-t border-slate-200">
            <div className="flex items-center gap-2.5 rounded-xl bg-[#EFF7F2] p-3">
              <AvatarBadge name={adminUser.fullName} avatar={adminUser.avatar} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-slate-900">{adminUser.fullName}</p>
                <p className="truncate text-[11px] text-[#05573C] font-medium">Administrator</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void onLogout()}
              className="flex min-h-[42px] w-full items-center gap-2.5 rounded-xl px-3.5 text-sm font-semibold text-red-700 hover:bg-red-50 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
          {notice && (
            <div
              role="status"
              className={`flex items-start justify-between gap-3 rounded-2xl border p-4 text-sm ${
                notice.type === 'success'
                  ? 'border-emerald-200 bg-[#EFF7F2] text-emerald-950'
                  : 'border-red-200 bg-red-50 text-red-900'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {notice.type === 'success' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#05573C]" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                )}
                <span>{notice.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="text-slate-500 hover:text-slate-800"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-slate-500">
              <Loader2 className="h-7 w-7 animate-spin text-[#05573C]" />
              <p className="mt-3 text-sm font-medium">Loading live Firebase data...</p>
            </div>
          ) : section === 'overview' ? (
            <div className="space-y-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h1 className="font-display text-2xl font-bold text-slate-900">
                    Dashboard Overview
                  </h1>
                  <p className="text-sm text-slate-600">
                    Monitor students, courses, video lessons, and community activity from Firebase.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => selectSection('upload')}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#05573C] px-4 text-xs font-semibold text-white hover:bg-[#044530]"
                  >
                    <UploadCloud className="h-4 w-4" />
                    <span>Upload Video</span>
                  </button>
                  <button
                    type="button"
                    onClick={openNewCourseModal}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <Plus className="h-4 w-4" />
                    <span>New Course</span>
                  </button>
                </div>
              </div>

              {/* KPI Cards */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    label: 'Registered Students',
                    value: stats?.totalStudents ?? 0,
                    icon: Users,
                    hint: 'Accounts in Firestore',
                  },
                  {
                    label: 'Total Courses',
                    value: stats?.totalCourses ?? 0,
                    icon: BookOpen,
                    hint: 'Managed in Firestore',
                  },
                  {
                    label: 'Total Lessons',
                    value: stats?.totalLessons ?? 0,
                    icon: ListVideo,
                    hint: 'Across all courses',
                  },
                  {
                    label: 'Uploaded Videos',
                    value: stats?.totalUploadedVideos ?? 0,
                    icon: Video,
                    hint: 'Stored in Cloud Storage',
                  },
                ].map((card) => {
                  const Icon = card.icon;
                  return (
                    <div
                      key={card.label}
                      className="rounded-2xl border border-slate-200 bg-white p-5"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-slate-500">{card.label}</p>
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF7F2] text-[#05573C]">
                          <Icon className="h-4 w-4" />
                        </div>
                      </div>
                      <p className="mt-3 font-mono text-3xl font-bold text-slate-900 tabular-nums">
                        {card.value}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">{card.hint}</p>
                    </div>
                  );
                })}
              </div>

              {courses.length === 0 && (
                <div className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-[#EFF7F2] p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Import Starter Courses into Firestore
                    </h2>
                    <p className="mt-1 text-sm text-slate-700">
                      No courses exist in Firestore yet. Import the existing 6 Zamfara Skills Hub courses so you can edit them and attach video lessons.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={syncingStarter}
                    onClick={() => void handleSyncStarterCourses()}
                    className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#05573C] px-4 text-xs font-semibold text-white hover:bg-[#044530] disabled:opacity-60"
                  >
                    {syncingStarter && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>Sync Starter Courses</span>
                  </button>
                </div>
              )}

              <div className="grid gap-6 lg:grid-cols-2">
                {/* Recent Students */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Recently Registered Students
                    </h2>
                    <button
                      type="button"
                      onClick={() => selectSection('students')}
                      className="text-xs font-semibold text-[#05573C] hover:underline"
                    >
                      View all
                    </button>
                  </div>
                  <div className="mt-4 divide-y divide-slate-100">
                    {(stats?.recentStudents ?? []).length === 0 ? (
                      <p className="py-6 text-center text-sm text-slate-500">
                        No registered students found yet.
                      </p>
                    ) : (
                      (stats?.recentStudents ?? []).map((student) => (
                        <div
                          key={student.id}
                          className="flex items-center justify-between gap-3 py-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <AvatarBadge
                              name={student.fullName}
                              avatar={student.avatar}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-slate-900">
                                {student.fullName}
                              </p>
                              <p className="truncate text-xs text-slate-500">{student.email}</p>
                            </div>
                          </div>
                          <span className="shrink-0 text-xs text-slate-500 tabular-nums">
                            {formatDate(student.createdAt)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </section>

                {/* Recent Courses */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Recently Added Courses
                    </h2>
                    <button
                      type="button"
                      onClick={() => selectSection('courses')}
                      className="text-xs font-semibold text-[#05573C] hover:underline"
                    >
                      Manage courses
                    </button>
                  </div>
                  <div className="mt-4 divide-y divide-slate-100">
                    {(stats?.recentCourses ?? []).length === 0 ? (
                      <p className="py-6 text-center text-sm text-slate-500">
                        No courses in Firestore yet.
                      </p>
                    ) : (
                      (stats?.recentCourses ?? []).map((course) => (
                        <div
                          key={course.id}
                          className="flex items-center justify-between gap-3 py-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {course.title}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              {course.category} · {course.lessonCount} lessons · {course.videoCount} videos
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              course.published !== false
                                ? 'bg-[#EFF7F2] text-[#05573C]'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {course.published !== false ? 'Published' : 'Draft'}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </div>
            </div>
          ) : section === 'courses' ? (
            <div className="space-y-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h1 className="font-display text-2xl font-bold text-slate-900">
                    Manage Courses
                  </h1>
                  <p className="text-sm text-slate-600">
                    Create, edit, publish, upload thumbnails, and organize course curricula.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={syncingStarter}
                    onClick={() => void handleSyncStarterCourses()}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
                  >
                    {syncingStarter && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>Sync Starter Courses</span>
                  </button>
                  <button
                    type="button"
                    onClick={openNewCourseModal}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#05573C] px-4 text-xs font-semibold text-white hover:bg-[#044530]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Create Course</span>
                  </button>
                </div>
              </div>

              {courses.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
                  <BookOpen className="mx-auto h-10 w-10 text-slate-300" />
                  <p className="mt-3 font-display text-base font-bold text-slate-900">
                    No courses in Firestore yet
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    Create a new course or sync the 6 starter courses from the catalog.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {courses.map((course) => (
                    <div
                      key={course.id}
                      className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white"
                    >
                      <div className="relative h-36 bg-slate-100">
                        {course.imageUrl ? (
                          <img
                            src={course.imageUrl}
                            alt={course.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-slate-400">
                            <ImageIcon className="h-8 w-8" />
                          </div>
                        )}
                        <span
                          className={`absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            course.published !== false
                              ? 'bg-[#05573C] text-white'
                              : 'bg-slate-800/80 text-white'
                          }`}
                        >
                          {course.published !== false ? 'Published' : 'Draft'}
                        </span>
                      </div>
                      <div className="flex flex-1 flex-col p-4">
                        <p className="text-xs font-semibold text-[#05573C]">{course.category}</p>
                        <h3 className="mt-1 font-display text-base font-bold text-slate-900">
                          {course.title}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                          {course.description}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500 tabular-nums">
                          <span>{course.level}</span>
                          <span>{course.duration}</span>
                          <span>{course.lessonCount} lessons</span>
                          <span>{course.videoCount} videos</span>
                        </div>
                        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                          <button
                            type="button"
                            onClick={() => openEditCourseModal(course)}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleTogglePublished(course)}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            {course.published !== false ? (
                              <>
                                <EyeOff className="h-3.5 w-3.5" />
                                <span>Unpublish</span>
                              </>
                            ) : (
                              <>
                                <Eye className="h-3.5 w-3.5" />
                                <span>Publish</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDialog({
                                title: 'Delete course?',
                                description: `This will permanently delete "${course.title}" and all ${course.lessonCount} of its lessons from Firestore (plus any uploaded videos in Storage).`,
                                confirmLabel: 'Delete Course',
                                onConfirm: async () => {
                                  await adminApi.deleteCourse(course);
                                  await loadAll();
                                  onCatalogChanged();
                                  showNotice('success', `Deleted "${course.title}".`);
                                },
                              })
                            }
                            className="ml-auto inline-flex min-h-[36px] items-center justify-center rounded-lg border border-red-200 px-2.5 text-red-700 hover:bg-red-50"
                            aria-label={`Delete ${course.title}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : section === 'upload' ? (
            <div className="max-w-3xl space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-slate-900">
                  Upload Video Lessons
                </h1>
                <p className="text-sm text-slate-600">
                  Upload MP4, WebM, or MOV video files directly to Firebase Cloud Storage and link them to course lessons in Firestore.
                </p>
              </div>

              {courses.length === 0 ? (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
                  <p className="font-semibold">No courses available yet.</p>
                  <p className="mt-1">
                    Please create a course or sync the starter courses in{' '}
                    <button
                      type="button"
                      onClick={() => selectSection('courses')}
                      className="font-semibold underline"
                    >
                      Manage Courses
                    </button>{' '}
                    before uploading videos.
                  </p>
                </div>
              ) : (
                <form
                  onSubmit={(e) => void handleUploadLessonVideo(e)}
                  className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6"
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Select Course
                      </label>
                      <select
                        value={uploadCourseId}
                        onChange={(e) => {
                          const nextId = e.target.value;
                          setUploadCourseId(nextId);
                          const c = courses.find((x) => x.id === nextId);
                          if (c) setUploadLessonNumber(c.lessons.length + 1);
                        }}
                        className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#05573C] focus:outline-none"
                      >
                        {courses.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.title} ({c.category})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Lesson Number
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={500}
                          value={uploadLessonNumber}
                          onChange={(e) => setUploadLessonNumber(Number(e.target.value) || 1)}
                          className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm tabular-nums focus:border-[#05573C] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">
                          Duration (min)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={600}
                          value={uploadDurationMinutes}
                          onChange={(e) => setUploadDurationMinutes(Number(e.target.value) || 10)}
                          className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm tabular-nums focus:border-[#05573C] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Lesson Title
                    </label>
                    <input
                      type="text"
                      required
                      value={uploadLessonTitle}
                      onChange={(e) => setUploadLessonTitle(e.target.value)}
                      placeholder="e.g., Introduction to HTML Structure"
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-[#05573C] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Lesson Description
                    </label>
                    <textarea
                      rows={3}
                      value={uploadLessonDescription}
                      onChange={(e) => setUploadLessonDescription(e.target.value)}
                      placeholder="Summarize what students will learn in this video lesson..."
                      className="mt-1.5 w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-[#05573C] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Video File (MP4, WebM, or MOV · max 500 MB)
                    </label>
                    <label className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center hover:border-[#05573C] hover:bg-[#EFF7F2]/50 transition-colors">
                      <Film className="h-8 w-8 text-[#05573C]" />
                      <p className="mt-2 text-sm font-semibold text-slate-900">
                        {uploadFile ? uploadFile.name : 'Click to select video from device'}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {uploadFile
                          ? `${formatFileSize(uploadFile.size)} · Ready to upload`
                          : 'Destination path: '}
                        {!uploadFile && (
                          <span className="font-mono text-slate-700">{previewStoragePath}</span>
                        )}
                      </p>
                      <input
                        ref={videoInputRef}
                        type="file"
                        accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                        onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  {uploadingVideo && (
                    <div className="space-y-2 rounded-xl bg-[#EFF7F2] p-4">
                      <div className="flex items-center justify-between text-xs font-semibold text-[#05573C]">
                        <span>Uploading to Firebase Cloud Storage...</span>
                        <span className="font-mono tabular-nums">{uploadProgress}%</span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-white">
                        <div
                          className="h-full rounded-full bg-[#05573C] transition-all"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="submit"
                      disabled={uploadingVideo}
                      className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#05573C] px-6 text-sm font-semibold text-white hover:bg-[#044530] disabled:opacity-60"
                    >
                      {uploadingVideo ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <UploadCloud className="h-4 w-4" />
                      )}
                      <span>{uploadingVideo ? 'Uploading...' : 'Upload Video Lesson'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : section === 'lessons' ? (
            <div className="space-y-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h1 className="font-display text-2xl font-bold text-slate-900">
                    Manage Lessons
                  </h1>
                  <p className="text-sm text-slate-600">
                    Edit lesson details, replace uploaded MP4 videos, or remove videos and lessons.
                  </p>
                </div>
                <select
                  value={lessonFilterCourseId}
                  onChange={(e) => setLessonFilterCourseId(e.target.value)}
                  className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800"
                >
                  <option value="all">All courses ({flattenedLessons.length} lessons)</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({c.lessons.length})
                    </option>
                  ))}
                </select>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <tr>
                        <th className="px-4 py-3">#</th>
                        <th className="px-4 py-3">Lesson</th>
                        <th className="px-4 py-3">Course</th>
                        <th className="px-4 py-3">Video Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {flattenedLessons.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                            No lessons found for the selected filter.
                          </td>
                        </tr>
                      ) : (
                        flattenedLessons.map(({ course, lesson }) => (
                          <tr key={`${course.id}-${lesson.id}`} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums">
                              {padLessonNumber(lesson.lessonNumber ?? 1)}
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-semibold text-slate-900">{lesson.title}</p>
                              <p className="text-xs text-slate-500 tabular-nums">
                                {lesson.type} · {lesson.durationMinutes} min
                              </p>
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-700">{course.title}</td>
                            <td className="px-4 py-3">
                              {lesson.videoUrl ? (
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF7F2] px-2.5 py-0.5 text-xs font-semibold text-[#05573C]">
                                  <FileVideo className="h-3.5 w-3.5" />
                                  <span>Video uploaded</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                                  No video yet
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openEditLessonModal(course, lesson)}
                                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                >
                                  <Pencil className="h-3 w-3" />
                                  <span>Edit / Replace</span>
                                </button>
                                {lesson.videoUrl && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfirmDialog({
                                        title: 'Remove video from lesson?',
                                        description: `The video file for "${lesson.title}" will be deleted from Firebase Storage. The lesson itself will remain.`,
                                        confirmLabel: 'Remove Video',
                                        onConfirm: async () => {
                                          await adminApi.deleteLessonVideo(
                                            course.id,
                                            lesson.id,
                                            lesson.videoStoragePath
                                          );
                                          await loadAll();
                                          onCatalogChanged();
                                          showNotice('success', 'Lesson video removed.');
                                        },
                                      })
                                    }
                                    className="inline-flex min-h-[34px] items-center rounded-lg border border-amber-200 px-2.5 text-xs font-semibold text-amber-800 hover:bg-amber-50"
                                  >
                                    Remove Video
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmDialog({
                                      title: 'Delete lesson?',
                                      description: `Permanently delete "${lesson.title}" from "${course.title}"?`,
                                      confirmLabel: 'Delete Lesson',
                                      onConfirm: async () => {
                                        await adminApi.deleteLesson(
                                          course.id,
                                          lesson.id,
                                          lesson.videoStoragePath
                                        );
                                        await loadAll();
                                        onCatalogChanged();
                                        showNotice('success', 'Lesson deleted.');
                                      },
                                    })
                                  }
                                  className="inline-flex min-h-[34px] items-center justify-center rounded-lg border border-red-200 px-2 text-red-700 hover:bg-red-50"
                                  aria-label={`Delete ${lesson.title}`}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : section === 'students' ? (
            <div className="space-y-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h1 className="font-display text-2xl font-bold text-slate-900">
                    Manage Students
                  </h1>
                  <p className="text-sm text-slate-600">
                    View registered learners and manage account status. Passwords and credentials are never displayed.
                  </p>
                </div>
                <input
                  type="search"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="Search by name, email, or LGA..."
                  className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm sm:w-72 focus:border-[#05573C] focus:outline-none"
                />
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <tr>
                        <th className="px-4 py-3">Student</th>
                        <th className="px-4 py-3">LGA</th>
                        <th className="px-4 py-3">Enrolled</th>
                        <th className="px-4 py-3">Joined</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredStudents.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                            No students match your search.
                          </td>
                        </tr>
                      ) : (
                        filteredStudents.map((student) => {
                          const suspended = student.accountStatus === 'suspended';
                          return (
                            <tr key={student.id} className="hover:bg-slate-50/70">
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2.5">
                                  <AvatarBadge
                                    name={student.fullName}
                                    avatar={student.avatar}
                                    size="sm"
                                  />
                                  <div>
                                    <p className="font-semibold text-slate-900">
                                      {student.fullName}
                                    </p>
                                    <p className="text-xs text-slate-500">{student.email}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-xs text-slate-700">
                                {student.lga || 'Gusau'}
                              </td>
                              <td className="px-4 py-3 font-mono text-xs text-slate-700 tabular-nums">
                                {student.enrolledCourseIds.length}
                              </td>
                              <td className="px-4 py-3 text-xs text-slate-600 tabular-nums">
                                {formatDate(student.createdAt)}
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                    suspended
                                      ? 'bg-red-50 text-red-700'
                                      : 'bg-[#EFF7F2] text-[#05573C]'
                                  }`}
                                >
                                  {suspended ? 'Suspended' : 'Active'}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => void handleToggleStudentStatus(student)}
                                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                                    suspended
                                      ? 'border-emerald-200 text-[#05573C] hover:bg-[#EFF7F2]'
                                      : 'border-red-200 text-red-700 hover:bg-red-50'
                                  }`}
                                >
                                  {suspended ? (
                                    <>
                                      <UserCheck className="h-3.5 w-3.5" />
                                      <span>Reactivate</span>
                                    </>
                                  ) : (
                                    <>
                                      <UserX className="h-3.5 w-3.5" />
                                      <span>Suspend</span>
                                    </>
                                  )}
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : section === 'community' ? (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-slate-900">
                  Community Management
                </h1>
                <p className="text-sm text-slate-600">
                  Publish official announcements, pin important posts, and remove inappropriate discussions.
                </p>
              </div>

              <form
                onSubmit={(e) => void handleCreateAnnouncement(e)}
                className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Megaphone className="h-4 w-4 text-[#05573C]" />
                  <span>Post Official Announcement</span>
                </div>
                <input
                  type="text"
                  required
                  value={announceTitle}
                  onChange={(e) => setAnnounceTitle(e.target.value)}
                  placeholder="Announcement title"
                  className="min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-[#05573C] focus:outline-none"
                />
                <textarea
                  rows={3}
                  required
                  value={announceBody}
                  onChange={(e) => setAnnounceBody(e.target.value)}
                  placeholder="Share updates, training cohorts, or career deadlines with learners..."
                  className="w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-[#05573C] focus:outline-none"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={postingAnnouncement}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#05573C] px-5 text-xs font-semibold text-white hover:bg-[#044530] disabled:opacity-60"
                  >
                    {postingAnnouncement && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>Publish Announcement</span>
                  </button>
                </div>
              </form>

              <div className="space-y-3">
                {posts.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                    No community posts yet.
                  </div>
                ) : (
                  posts.map((post) => (
                    <div
                      key={post.id}
                      className="rounded-2xl border border-slate-200 bg-white p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {post.isAnnouncement && (
                              <span className="rounded-full bg-[#EFF7F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#05573C]">
                                Announcement
                              </span>
                            )}
                            <span className="text-xs text-slate-500">
                              {post.authorName} · {formatDate(post.createdAt)}
                            </span>
                          </div>
                          <h3 className="mt-1.5 font-display text-base font-bold text-slate-900">
                            {post.title}
                          </h3>
                          <p className="mt-1 text-sm text-slate-700 whitespace-pre-line">
                            {post.body}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => void handleToggleAnnouncement(post)}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Megaphone className="h-3.5 w-3.5" />
                            <span>{post.isAnnouncement ? 'Unpin' : 'Pin'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDialog({
                                title: 'Delete community post?',
                                description: `Permanently delete "${post.title}" from Tech Community?`,
                                confirmLabel: 'Delete Post',
                                onConfirm: async () => {
                                  await adminApi.deleteCommunityPost(post.id);
                                  await loadAll();
                                  showNotice('success', 'Community post deleted.');
                                },
                              })
                            }
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-red-200 px-3 text-xs font-semibold text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : (
            <div className="max-w-3xl space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-slate-900">
                  Admin Settings
                </h1>
                <p className="text-sm text-slate-600">
                  Firebase backend details, Cloud Storage paths, and administrator access configuration.
                </p>
              </div>

              <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="h-5 w-5 text-[#05573C]" />
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Connected Firebase Project
                  </h2>
                </div>
                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <dt className="text-xs font-semibold text-slate-500">Project ID</dt>
                    <dd className="mt-1 font-mono text-xs text-slate-900">
                      {firebaseConfig.projectId}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <dt className="text-xs font-semibold text-slate-500">Storage Bucket</dt>
                    <dd className="mt-1 font-mono text-xs text-slate-900 break-all">
                      {firebaseConfig.storageBucket}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5 sm:col-span-2">
                    <dt className="text-xs font-semibold text-slate-500">Firestore Database ID</dt>
                    <dd className="mt-1 font-mono text-xs text-slate-900 break-all">
                      {firebaseConfig.firestoreDatabaseId}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3.5 sm:col-span-2">
                    <dt className="text-xs font-semibold text-slate-500">
                      Video Upload Path Convention
                    </dt>
                    <dd className="mt-1 font-mono text-xs text-slate-900">
                      course-videos/{'{category-slug}'}/lesson-{'{01}'}.mp4
                    </dd>
                  </div>
                  <div className="rounded-xl bg-[#EFF7F2] p-3.5 sm:col-span-2">
                    <dt className="text-xs font-semibold text-[#05573C]">Admin Authorization</dt>
                    <dd className="mt-1 text-xs text-slate-700">
                      Signed in as <span className="font-semibold">{adminUser.email}</span>. Primary verified admin email:{' '}
                      <span className="font-mono">{BOOTSTRAPPED_ADMIN_EMAIL}</span>. Additional admins can be added by creating a document at{' '}
                      <span className="font-mono">/admins/{'{uid}'}</span> in Firestore Console.
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Course Create / Edit Modal */}
      {courseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">
                {editingCourse ? 'Edit Course' : 'Create New Course'}
              </h2>
              <button
                type="button"
                onClick={() => setCourseModalOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveCourse(e)} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Course Title</label>
                <input
                  type="text"
                  required
                  value={courseTitle}
                  onChange={(e) => setCourseTitle(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm focus:border-[#05573C] focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Category</label>
                  <select
                    value={courseCategory}
                    onChange={(e) => setCourseCategory(e.target.value as SkillCategory)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-2.5 text-sm"
                  >
                    {SKILL_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Level</label>
                  <select
                    value={courseLevel}
                    onChange={(e) => setCourseLevel(e.target.value as CourseLevel)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-2.5 text-sm"
                  >
                    {COURSE_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Duration</label>
                  <input
                    type="text"
                    value={courseDuration}
                    onChange={(e) => setCourseDuration(e.target.value)}
                    placeholder="4 Weeks"
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Description</label>
                <textarea
                  rows={3}
                  required
                  value={courseDescription}
                  onChange={(e) => setCourseDescription(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-[#05573C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Learning Objectives (one per line)
                </label>
                <textarea
                  rows={3}
                  value={courseObjectivesText}
                  onChange={(e) => setCourseObjectivesText(e.target.value)}
                  placeholder={'Build responsive pages\nDeploy your first project'}
                  className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-[#05573C] focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Instructor Name
                  </label>
                  <input
                    type="text"
                    value={courseInstructorName}
                    onChange={(e) => setCourseInstructorName(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Thumbnail Image (JPG/PNG/WebP)
                  </label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setCourseThumbnailFile(e.target.files?.[0] ?? null)}
                    className="mt-1 block w-full text-xs text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-[#EFF7F2] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#05573C]"
                  />
                </div>
              </div>

              {savingCourse && courseThumbnailFile && (
                <div className="text-xs font-medium text-[#05573C]">
                  Uploading thumbnail: {courseThumbProgress}%
                </div>
              )}

              <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
                <input
                  type="checkbox"
                  checked={coursePublished}
                  onChange={(e) => setCoursePublished(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#05573C]"
                />
                <span>Published (visible to learners)</span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCourseModalOpen(false)}
                  className="min-h-[42px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCourse}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#05573C] px-5 text-xs font-semibold text-white hover:bg-[#044530] disabled:opacity-60"
                >
                  {savingCourse && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{editingCourse ? 'Save Changes' : 'Create Course'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Lesson / Replace Video Modal */}
      {editingLesson && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Edit Lesson / Replace Video
              </h2>
              <button
                type="button"
                onClick={() => setEditingLesson(null)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={(e) => void handleSaveLessonEdit(e)} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Lesson Title</label>
                <input
                  type="text"
                  required
                  value={editLessonTitle}
                  onChange={(e) => setEditLessonTitle(e.target.value)}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Lesson Number
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={editLessonNumber}
                    onChange={(e) => setEditLessonNumber(Number(e.target.value) || 1)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Duration (min)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={600}
                    value={editLessonDuration}
                    onChange={(e) => setEditLessonDuration(Number(e.target.value) || 10)}
                    className="mt-1 min-h-[42px] w-full rounded-xl border border-slate-300 px-3 text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Description</label>
                <textarea
                  rows={3}
                  value={editLessonSummary}
                  onChange={(e) => setEditLessonSummary(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Replace Video File (optional)
                </label>
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                  onChange={(e) => setReplaceVideoFile(e.target.files?.[0] ?? null)}
                  className="mt-1 block w-full text-xs text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-[#EFF7F2] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#05573C]"
                />
                {savingLessonEdit && replaceVideoFile && (
                  <p className="mt-2 text-xs font-semibold text-[#05573C] tabular-nums">
                    Uploading replacement video: {replaceProgress}%
                  </p>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingLesson(null)}
                  className="min-h-[42px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingLessonEdit}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#05573C] px-5 text-xs font-semibold text-white hover:bg-[#044530] disabled:opacity-60"
                >
                  {savingLessonEdit && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Save Lesson</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      {confirmDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="font-display text-lg font-bold text-slate-900">
              {confirmDialog.title}
            </h2>
            <p className="mt-2 text-sm text-slate-600">{confirmDialog.description}</p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmDialog(null)}
                className="min-h-[40px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => void runConfirmedAction()}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-red-600 px-4 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {confirmBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{confirmDialog.confirmLabel}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
