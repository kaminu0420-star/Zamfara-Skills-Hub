import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import { COURSES, OPPORTUNITIES, SKILL_CATEGORIES } from './src/data/catalog.ts';
import type {
  CommunityPost,
  NotificationItem,
  NotificationPrefs,
  SkillCategory,
  UserProfile,
} from './src/types.ts';

interface StoredUser extends UserProfile {
  passwordHash: string;
  readNotificationIds: string[];
}

interface StoredPost {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  isAnnouncement?: boolean;
  category: string;
  title: string;
  body: string;
  createdAt: string;
  likes: string[];
  replies: Array<{
    id: string;
    authorId: string;
    authorName: string;
    authorRole: string;
    body: string;
    createdAt: string;
  }>;
  reports: Array<{
    reporterId: string;
    reason: string;
    createdAt: string;
  }>;
  hiddenByModeration?: boolean;
}

interface StoreData {
  users: StoredUser[];
  posts: StoredPost[];
  notifications: Array<Omit<NotificationItem, 'read'>>;
}

interface AuthRequest extends Request {
  authUser?: StoredUser;
}

const PORT = 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'hub-store.json');
const RESET_CODES = new Map<string, { code: string; expiresAt: number }>();

const VALID_CATEGORIES = new Set<string>(SKILL_CATEGORIES.map((c) => c.name));

function createInitialStore(): StoreData {
  return {
    users: [],
    posts: [
      {
        id: 'post-announce-1',
        authorId: 'system-hub',
        authorName: 'Zamfara Skills Hub Team',
        authorRole: 'Hub Coordinator · Gusau',
        isAnnouncement: true,
        category: 'Announcement',
        title: 'Cohort 4 Digital Skills Mentorship Clinics Open in Gusau & Kaura Namoda',
        body: 'Weekly peer study circles and portfolio reviews run every Saturday from 10:00 AM. Bring your course notes or questions—beginners across all six skill tracks are welcome.',
        createdAt: '2026-12-05T09:00:00.000Z',
        likes: ['seed-1', 'seed-2'],
        replies: [
          {
            id: 'rep-1',
            authorId: 'seed-1',
            authorName: 'Yusuf Lawali',
            authorRole: 'Web Development Learner',
            body: 'Attended last Saturday in Gusau—the TypeScript layout walkthrough really helped me fix my responsive grid.',
            createdAt: '2026-12-05T12:30:00.000Z',
          },
        ],
        reports: [],
      },
      {
        id: 'post-question-1',
        authorId: 'seed-2',
        authorName: 'Maryam Garba',
        authorRole: 'UI/UX Design Track · Talata Mafara',
        category: 'Question',
        title: 'Tips for testing mobile prototypes on slower 3G connections?',
        body: 'I am designing a market price tracker for farmers around Talata Mafara. What image sizes and font weights keep screens fast for learners using basic Android phones?',
        createdAt: '2026-12-06T14:20:00.000Z',
        likes: ['seed-3'],
        replies: [
          {
            id: 'rep-2',
            authorId: 'seed-3',
            authorName: 'Amina Bello',
            authorRole: 'UI/UX Instructor',
            body: 'Keep hero assets under 120KB, avoid heavy custom icon packs, and use system-friendly spacing with clear text labels so pages remain usable even before images finish loading.',
            createdAt: '2026-12-06T15:10:00.000Z',
          },
        ],
        reports: [],
      },
      {
        id: 'post-share-1',
        authorId: 'seed-4',
        authorName: 'Bashir Abubakar',
        authorRole: 'Data Analysis Learner · Bungudu',
        category: 'Experience',
        title: 'Completed my first regional produce spreadsheet cleanup',
        body: 'Applied the raw-tab backup rule and GROUP BY summaries from the Data Analysis track to organize 400 cooperative receipts. Ready to tackle the SQL check next!',
        createdAt: '2026-12-06T18:45:00.000Z',
        likes: ['seed-1', 'seed-2', 'seed-3'],
        replies: [],
        reports: [],
      },
    ],
    notifications: [
      {
        id: 'notif-1',
        title: 'New Course Added: Design Systems & Figma Libraries',
        message: 'Build reusable tokens and accessible component variants in our new intermediate UI/UX track.',
        type: 'course',
        createdAt: '2026-12-06T08:00:00.000Z',
        targetTab: 'explore',
      },
      {
        id: 'notif-2',
        title: 'Opportunity Deadline Approaching',
        message: 'Applications for the Northern Nigeria Web Engineering Fellowship close on January 30.',
        type: 'opportunity',
        createdAt: '2026-12-06T10:30:00.000Z',
        targetTab: 'opportunities',
      },
      {
        id: 'notif-3',
        title: 'Daily Learning Reminder',
        message: 'Set aside 20 minutes today to complete your next lesson and keep your streak moving.',
        type: 'reminder',
        createdAt: '2026-12-07T06:00:00.000Z',
        targetTab: 'learning',
      },
      {
        id: 'notif-4',
        title: 'Community Announcement',
        message: 'Saturday mentorship clinics in Gusau and Kaura Namoda are now open for learners.',
        type: 'announcement',
        createdAt: '2026-12-05T09:15:00.000Z',
        targetTab: 'home',
      },
    ],
  };
}

function loadStore(): StoreData {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      const initial = createInitialStore();
      fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
      return initial;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as StoreData;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      posts: Array.isArray(parsed.posts) ? parsed.posts : createInitialStore().posts,
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications
        : createInitialStore().notifications,
    };
  } catch {
    return createInitialStore();
  }
}

function saveStore(store: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function signToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ userId, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 })
  ).toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${signature}`;
}

function verifyToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  const expected = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      userId?: string;
      exp?: number;
    };
    if (!data.userId || !data.exp || data.exp < Date.now()) {
      return null;
    }
    return data.userId;
  } catch {
    return null;
  }
}

function sanitizeUser(user: StoredUser): UserProfile {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    lga: user.lga,
    bio: user.bio,
    avatar: user.avatar,
    interests: user.interests,
    onboardingCompleted: user.onboardingCompleted,
    notificationPrefs: user.notificationPrefs,
    enrolledCourseIds: user.enrolledCourseIds,
    completedLessonIds: user.completedLessonIds,
    certificates: user.certificates,
    savedOpportunityIds: user.savedOpportunityIds,
    appliedOpportunityIds: user.appliedOpportunityIds,
    createdAt: user.createdAt,
  };
}

function sanitizePost(post: StoredPost, viewerId?: string): CommunityPost {
  return {
    id: post.id,
    authorId: post.authorId,
    authorName: post.authorName,
    authorRole: post.authorRole,
    isAnnouncement: post.isAnnouncement,
    category: post.category,
    title: post.title,
    body: post.body,
    createdAt: post.createdAt,
    likes: post.likes,
    replies: post.replies,
    reportCount: post.reports.length,
    reportedByMe: viewerId ? post.reports.some((r) => r.reporterId === viewerId) : false,
  };
}

function normalizePhone(phone?: string): string | undefined {
  if (!phone || typeof phone !== 'string') return undefined;
  const cleaned = phone.replace(/[\s\-()]/g, '').trim();
  return cleaned.length > 0 ? cleaned : undefined;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isSafeAvatar(avatar?: string): boolean {
  if (!avatar) return true;
  if (avatar.startsWith('preset:')) return avatar.length < 40;
  return /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(avatar) && avatar.length < 400_000;
}

function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const userId = verifyToken(token);
  if (!userId) {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  const store = loadStore();
  const user = store.users.find((u) => u.id === userId);
  if (!user) {
    res.status(401).json({ error: 'Account not found. Please sign in again.' });
    return;
  }
  req.authUser = user;
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  // Public catalog endpoints
  app.get('/api/catalog', (_req, res) => {
    res.json({
      categories: SKILL_CATEGORIES,
      courses: COURSES,
      opportunities: OPPORTUNITIES,
    });
  });

  // Auth: Register
  app.post('/api/auth/register', (req, res) => {
    const body = req.body ?? {};
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const phone = normalizePhone(body.phone);
    const password = typeof body.password === 'string' ? body.password : '';
    const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword : '';

    if (fullName.length < 2 || fullName.length > 80) {
      res.status(400).json({ error: 'Please enter your full name (2–80 characters).' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (phone && !/^\+?[0-9]{7,15}$/.test(phone)) {
      res.status(400).json({ error: 'Please enter a valid phone number or leave it blank.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters long.' });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }

    const store = loadStore();
    if (store.users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    if (phone && store.users.some((u) => u.phone === phone)) {
      res.status(409).json({ error: 'An account with this phone number already exists.' });
      return;
    }

    const newUser: StoredUser = {
      id: `usr_${crypto.randomUUID()}`,
      fullName,
      email,
      phone,
      lga: 'Gusau',
      bio: '',
      avatar: 'preset:emerald',
      interests: ['UI/UX Design', 'Web Development'],
      onboardingCompleted: false,
      notificationPrefs: {
        newCourses: true,
        learningReminders: true,
        opportunities: true,
        communityUpdates: true,
      },
      enrolledCourseIds: [],
      completedLessonIds: {},
      certificates: [],
      savedOpportunityIds: [],
      appliedOpportunityIds: [],
      readNotificationIds: [],
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };

    store.users.push(newUser);
    saveStore(store);

    const token = signToken(newUser.id);
    res.status(201).json({ token, user: sanitizeUser(newUser) });
  });

  // Auth: Login with Email or Phone
  app.post('/api/auth/login', (req, res) => {
    const body = req.body ?? {};
    const identifierRaw = typeof body.identifier === 'string' ? body.identifier.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!identifierRaw || !password) {
      res.status(400).json({ error: 'Email or phone number and password are required.' });
      return;
    }

    const identifierLower = identifierRaw.toLowerCase();
    const normalizedPhone = normalizePhone(identifierRaw);

    const store = loadStore();
    const user = store.users.find(
      (u) => u.email === identifierLower || (normalizedPhone && u.phone === normalizedPhone)
    );

    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid credentials. Check your email/phone and password.' });
      return;
    }

    const token = signToken(user.id);
    res.json({ token, user: sanitizeUser(user) });
  });

  // Auth: One-tap Demo Learner Session (no hardcoded client credentials)
  app.post('/api/auth/demo', (_req, res) => {
    const store = loadStore();
    const demoEmail = 'kaminu0420@gmail.com';
    let demoUser = store.users.find(
      (u) => u.id === 'usr_demo_hafsat' || u.email === demoEmail
    );
    if (!demoUser) {
      demoUser = {
        id: 'usr_demo_hafsat',
        fullName: 'Khadija Aminu',
        email: demoEmail,
        phone: '+2349066740420',
        lga: 'Gusau',
        bio: 'Computer science student exploring mobile interface design and frontend web engineering.',
        avatar: 'preset:emerald',
        interests: ['UI/UX Design', 'Web Development', 'Data Analysis'],
        onboardingCompleted: true,
        notificationPrefs: {
          newCourses: true,
          learningReminders: true,
          opportunities: true,
          communityUpdates: true,
        },
        enrolledCourseIds: ['uiux-foundations', 'webdev-html-css-ts'],
        completedLessonIds: {
          'uiux-foundations': ['uiux-1', 'uiux-2'],
          'webdev-html-css-ts': ['web-1'],
        },
        certificates: [],
        savedOpportunityIds: ['opp-gusau-uiux-intern'],
        appliedOpportunityIds: [],
        readNotificationIds: ['notif-4'],
        passwordHash: hashPassword(crypto.randomBytes(16).toString('hex')),
        createdAt: new Date().toISOString(),
      };
      store.users.push(demoUser);
      saveStore(store);
    }
    const token = signToken(demoUser.id);
    res.json({ token, user: sanitizeUser(demoUser) });
  });

  // Auth: Forgot Password (issues reset code)
  app.post('/api/auth/forgot-password', (req, res) => {
    const body = req.body ?? {};
    const identifierRaw = typeof body.identifier === 'string' ? body.identifier.trim() : '';
    if (!identifierRaw) {
      res.status(400).json({ error: 'Enter your registered email or phone number.' });
      return;
    }
    const store = loadStore();
    const normalizedPhone = normalizePhone(identifierRaw);
    const user = store.users.find(
      (u) =>
        u.email === identifierRaw.toLowerCase() ||
        (normalizedPhone && u.phone === normalizedPhone)
    );
    if (!user) {
      res.status(404).json({ error: 'No account found matching that email or phone number.' });
      return;
    }
    const code = String(crypto.randomInt(100000, 999999));
    RESET_CODES.set(user.id, { code, expiresAt: Date.now() + 10 * 60 * 1000 });
    res.json({
      message: 'A 6-digit reset code has been generated for your account.',
      resetCodePreview: code,
    });
  });

  // Auth: Reset Password
  app.post('/api/auth/reset-password', (req, res) => {
    const body = req.body ?? {};
    const identifierRaw = typeof body.identifier === 'string' ? body.identifier.trim() : '';
    const code = typeof body.code === 'string' ? body.code.trim() : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

    if (!identifierRaw || !code || newPassword.length < 6) {
      res.status(400).json({ error: 'Valid account, 6-digit code, and new password (6+ chars) are required.' });
      return;
    }
    const store = loadStore();
    const normalizedPhone = normalizePhone(identifierRaw);
    const user = store.users.find(
      (u) =>
        u.email === identifierRaw.toLowerCase() ||
        (normalizedPhone && u.phone === normalizedPhone)
    );
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const entry = RESET_CODES.get(user.id);
    if (!entry || entry.expiresAt < Date.now() || entry.code !== code) {
      res.status(400).json({ error: 'Invalid or expired reset code.' });
      return;
    }
    user.passwordHash = hashPassword(newPassword);
    saveStore(store);
    RESET_CODES.delete(user.id);
    res.json({ message: 'Password updated successfully. You can now sign in.' });
  });

  // Auth: Change Password (authenticated)
  app.post('/api/auth/change-password', requireAuth, (req: AuthRequest, res) => {
    const body = req.body ?? {};
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

    if (newPassword.length < 6) {
      res.status(400).json({ error: 'New password must be at least 6 characters.' });
      return;
    }
    const store = loadStore();
    const user = store.users.find((u) => u.id === req.authUser!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (!verifyPassword(currentPassword, user.passwordHash)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }
    user.passwordHash = hashPassword(newPassword);
    saveStore(store);
    res.json({ message: 'Password updated successfully.' });
  });

  // Profile: Get current user
  app.get('/api/profile', requireAuth, (req: AuthRequest, res) => {
    res.json({ user: sanitizeUser(req.authUser!) });
  });

  // Profile: Update personal info, avatar, interests, or notification prefs
  app.patch('/api/profile', requireAuth, (req: AuthRequest, res) => {
    const body = req.body ?? {};
    const store = loadStore();
    const user = store.users.find((u) => u.id === req.authUser!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    if (typeof body.fullName === 'string') {
      const trimmed = body.fullName.trim();
      if (trimmed.length < 2 || trimmed.length > 80) {
        res.status(400).json({ error: 'Full name must be 2–80 characters.' });
        return;
      }
      user.fullName = trimmed;
    }
    if (typeof body.email === 'string') {
      const nextEmail = body.email.trim().toLowerCase();
      if (!isValidEmail(nextEmail)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (store.users.some((u) => u.id !== user.id && u.email === nextEmail)) {
        res.status(409).json({ error: 'Another account already uses this email address.' });
        return;
      }
      user.email = nextEmail;
    }
    if (body.phone !== undefined) {
      const normalized = normalizePhone(body.phone);
      if (normalized && !/^\+?[0-9]{7,15}$/.test(normalized)) {
        res.status(400).json({ error: 'Invalid phone number format.' });
        return;
      }
      user.phone = normalized;
    }
    if (typeof body.lga === 'string') {
      user.lga = body.lga.trim().slice(0, 50);
    }
    if (typeof body.bio === 'string') {
      user.bio = body.bio.trim().slice(0, 300);
    }
    if (typeof body.avatar === 'string') {
      if (!isSafeAvatar(body.avatar)) {
        res.status(400).json({ error: 'Avatar image must be PNG/JPEG/WEBP under 300KB.' });
        return;
      }
      user.avatar = body.avatar;
    }
    if (Array.isArray(body.interests)) {
      user.interests = body.interests.filter(
        (item: unknown): item is SkillCategory =>
          typeof item === 'string' && VALID_CATEGORIES.has(item)
      );
    }
    if (typeof body.onboardingCompleted === 'boolean') {
      user.onboardingCompleted = body.onboardingCompleted;
    }
    if (body.notificationPrefs && typeof body.notificationPrefs === 'object') {
      const prefs = body.notificationPrefs as Partial<NotificationPrefs>;
      user.notificationPrefs = {
        newCourses: typeof prefs.newCourses === 'boolean' ? prefs.newCourses : user.notificationPrefs.newCourses,
        learningReminders:
          typeof prefs.learningReminders === 'boolean'
            ? prefs.learningReminders
            : user.notificationPrefs.learningReminders,
        opportunities:
          typeof prefs.opportunities === 'boolean' ? prefs.opportunities : user.notificationPrefs.opportunities,
        communityUpdates:
          typeof prefs.communityUpdates === 'boolean'
            ? prefs.communityUpdates
            : user.notificationPrefs.communityUpdates,
      };
    }

    saveStore(store);
    res.json({ user: sanitizeUser(user) });
  });

  // Courses: Enroll
  app.post('/api/courses/:courseId/enroll', requireAuth, (req: AuthRequest, res) => {
    const course = COURSES.find((c) => c.id === req.params.courseId);
    if (!course) {
      res.status(404).json({ error: 'Course not found.' });
      return;
    }
    const store = loadStore();
    const user = store.users.find((u) => u.id === req.authUser!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (!user.enrolledCourseIds.includes(course.id)) {
      user.enrolledCourseIds.push(course.id);
      if (!user.completedLessonIds[course.id]) {
        user.completedLessonIds[course.id] = [];
      }
      saveStore(store);
    }
    res.json({ user: sanitizeUser(user) });
  });

  // Courses: Toggle lesson completion & issue certificate if configured & complete
  app.post('/api/courses/:courseId/lessons/:lessonId/complete', requireAuth, (req: AuthRequest, res) => {
    const course = COURSES.find((c) => c.id === req.params.courseId);
    if (!course) {
      res.status(404).json({ error: 'Course not found.' });
      return;
    }
    const lesson = course.lessons.find((l) => l.id === req.params.lessonId);
    if (!lesson) {
      res.status(404).json({ error: 'Lesson not found.' });
      return;
    }

    const store = loadStore();
    const user = store.users.find((u) => u.id === req.authUser!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    if (!user.enrolledCourseIds.includes(course.id)) {
      user.enrolledCourseIds.push(course.id);
    }

    const current = new Set(user.completedLessonIds[course.id] ?? []);
    const completedFlag = req.body?.completed !== false;
    if (completedFlag) {
      current.add(lesson.id);
    } else {
      current.delete(lesson.id);
    }
    user.completedLessonIds[course.id] = Array.from(current);

    let newlyIssuedCertificate = null;
    const allCompleted = course.lessons.every((l) => current.has(l.id));
    if (allCompleted && course.certificationEnabled) {
      const alreadyIssued = user.certificates.some((c) => c.courseId === course.id);
      if (!alreadyIssued) {
        const cert = {
          courseId: course.id,
          courseTitle: course.title,
          category: course.category,
          issuedAt: new Date().toISOString(),
          certificateCode: `ZSH-${course.id.slice(0, 4).toUpperCase()}-${crypto
            .randomBytes(3)
            .toString('hex')
            .toUpperCase()}`,
        };
        user.certificates.push(cert);
        newlyIssuedCertificate = cert;
      }
    }

    saveStore(store);
    res.json({ user: sanitizeUser(user), newlyIssuedCertificate });
  });

  // Opportunities: Toggle Save
  app.post('/api/opportunities/:id/save', requireAuth, (req: AuthRequest, res) => {
    const opp = OPPORTUNITIES.find((o) => o.id === req.params.id);
    if (!opp) {
      res.status(404).json({ error: 'Opportunity not found.' });
      return;
    }
    const store = loadStore();
    const user = store.users.find((u) => u.id === req.authUser!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const exists = user.savedOpportunityIds.includes(opp.id);
    if (exists) {
      user.savedOpportunityIds = user.savedOpportunityIds.filter((id) => id !== opp.id);
    } else {
      user.savedOpportunityIds.push(opp.id);
    }
    saveStore(store);
    res.json({ user: sanitizeUser(user) });
  });

  // Opportunities: Record application
  app.post('/api/opportunities/:id/apply', requireAuth, (req: AuthRequest, res) => {
    const opp = OPPORTUNITIES.find((o) => o.id === req.params.id);
    if (!opp) {
      res.status(404).json({ error: 'Opportunity not found.' });
      return;
    }
    const store = loadStore();
    const user = store.users.find((u) => u.id === req.authUser!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (!user.appliedOpportunityIds.includes(opp.id)) {
      user.appliedOpportunityIds.push(opp.id);
      saveStore(store);
    }
    res.json({ user: sanitizeUser(user) });
  });

  // Community: List visible posts
  app.get('/api/community/posts', requireAuth, (req: AuthRequest, res) => {
    const store = loadStore();
    const visible = store.posts
      .filter((p) => !p.hiddenByModeration)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map((p) => sanitizePost(p, req.authUser!.id));
    res.json({ posts: visible });
  });

  // Community: Create post
  app.post('/api/community/posts', requireAuth, (req: AuthRequest, res) => {
    const body = req.body ?? {};
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const postBody = typeof body.body === 'string' ? body.body.trim() : '';
    const category =
      typeof body.category === 'string' && ['Question', 'Experience', 'Showcase'].includes(body.category)
        ? body.category
        : 'Experience';

    if (title.length < 4 || title.length > 120) {
      res.status(400).json({ error: 'Title must be 4–120 characters.' });
      return;
    }
    if (postBody.length < 10 || postBody.length > 1000) {
      res.status(400).json({ error: 'Post content must be 10–1000 characters.' });
      return;
    }

    const store = loadStore();
    const user = req.authUser!;
    const newPost: StoredPost = {
      id: `post_${crypto.randomUUID()}`,
      authorId: user.id,
      authorName: user.fullName,
      authorRole: `Learner · ${user.lga || 'Zamfara'}`,
      category,
      title,
      body: postBody,
      createdAt: new Date().toISOString(),
      likes: [],
      replies: [],
      reports: [],
    };
    store.posts.unshift(newPost);
    saveStore(store);
    res.status(201).json({ post: sanitizePost(newPost, user.id) });
  });

  // Community: Like post
  app.post('/api/community/posts/:id/like', requireAuth, (req: AuthRequest, res) => {
    const store = loadStore();
    const post = store.posts.find((p) => p.id === req.params.id && !p.hiddenByModeration);
    if (!post) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    const uid = req.authUser!.id;
    if (post.likes.includes(uid)) {
      post.likes = post.likes.filter((id) => id !== uid);
    } else {
      post.likes.push(uid);
    }
    saveStore(store);
    res.json({ post: sanitizePost(post, uid) });
  });

  // Community: Reply to post
  app.post('/api/community/posts/:id/reply', requireAuth, (req: AuthRequest, res) => {
    const text = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
    if (text.length < 2 || text.length > 600) {
      res.status(400).json({ error: 'Reply must be 2–600 characters.' });
      return;
    }
    const store = loadStore();
    const post = store.posts.find((p) => p.id === req.params.id && !p.hiddenByModeration);
    if (!post) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    const user = req.authUser!;
    post.replies.push({
      id: `rep_${crypto.randomUUID()}`,
      authorId: user.id,
      authorName: user.fullName,
      authorRole: `Learner · ${user.lga || 'Zamfara'}`,
      body: text,
      createdAt: new Date().toISOString(),
    });
    saveStore(store);
    res.status(201).json({ post: sanitizePost(post, user.id) });
  });

  // Community: Report post (Moderation & Reporting Control)
  app.post('/api/community/posts/:id/report', requireAuth, (req: AuthRequest, res) => {
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
    if (reason.length < 3 || reason.length > 250) {
      res.status(400).json({ error: 'Please select or describe a reason for reporting.' });
      return;
    }
    const store = loadStore();
    const post = store.posts.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    const uid = req.authUser!.id;
    if (!post.reports.some((r) => r.reporterId === uid)) {
      post.reports.push({
        reporterId: uid,
        reason,
        createdAt: new Date().toISOString(),
      });
    }
    // Auto-moderate if flagged by multiple learners
    if (post.reports.length >= 2 && !post.isAnnouncement) {
      post.hiddenByModeration = true;
    }
    saveStore(store);
    res.json({
      message: 'Report submitted to community moderators. Thank you for keeping discussions respectful.',
      hidden: Boolean(post.hiddenByModeration),
      post: sanitizePost(post, uid),
    });
  });

  // Notifications: List & Mark Read
  app.get('/api/notifications', requireAuth, (req: AuthRequest, res) => {
    const store = loadStore();
    const user = store.users.find((u) => u.id === req.authUser!.id)!;
    const readSet = new Set(user.readNotificationIds || []);
    const items: NotificationItem[] = store.notifications.map((n) => ({
      ...n,
      read: readSet.has(n.id),
    }));
    res.json({ notifications: items });
  });

  app.post('/api/notifications/read', requireAuth, (req: AuthRequest, res) => {
    const store = loadStore();
    const user = store.users.find((u) => u.id === req.authUser!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const targetId = typeof req.body?.id === 'string' ? req.body.id : null;
    const readSet = new Set(user.readNotificationIds || []);
    if (targetId) {
      readSet.add(targetId);
    } else {
      for (const n of store.notifications) {
        readSet.add(n.id);
      }
    }
    user.readNotificationIds = Array.from(readSet);
    saveStore(store);
    res.json({ readNotificationIds: user.readNotificationIds });
  });

  // Vite / Static serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Zamfara Skills Hub server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
