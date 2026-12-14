import crypto from 'node:crypto';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { GoogleGenAI } from '@google/genai';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createServer as createViteServer } from 'vite';
import { COURSES, OPPORTUNITIES, SKILL_CATEGORIES } from './src/data/catalog.ts';
import type {
  CommunityPost,
  NotificationItem,
  NotificationPrefs,
  SkillCategory,
  UserProfile,
} from './src/types.ts';

dotenv.config();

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
  supabaseUserId?: string;
}

const PORT = 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const RESET_CODES = new Map<string, { code: string; expiresAt: number }>();
const VALID_CATEGORIES = new Set<string>(SKILL_CATEGORIES.map((c) => c.name));

function normalizeSupabaseUrl(raw?: string): string {
  return (raw || '')
    .trim()
    .replace(/\/(rest|auth|storage|functions)\/v1\/?$/i, '')
    .replace(/\/+$/, '');
}

function normalizeSupabaseKey(raw?: string): string {
  return (raw || '')
    .trim()
    .replace(/^(key|bearer)\s+/i, '')
    .trim();
}

const SUPABASE_URL = normalizeSupabaseUrl(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
);
const SUPABASE_SERVICE_ROLE_KEY = normalizeSupabaseKey(
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY
);
const SUPABASE_ANON_KEY = normalizeSupabaseKey(
  process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY
);
const DEMO_LEARNER_PASSWORD = (process.env.DEMO_LEARNER_PASSWORD || '').trim();

const supabaseAdmin: SupabaseClient | null =
  SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY
    ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
        auth: { autoRefreshToken: false, persistSession: false },
      })
    : null;

const supabasePublic: SupabaseClient | null =
  SUPABASE_URL && SUPABASE_ANON_KEY
    ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { autoRefreshToken: false, persistSession: false },
      })
    : null;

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

// Ephemeral in-memory fallback used only when Supabase env vars are absent in preview mode.
// Persistent production storage uses Supabase PostgreSQL (no JSON-file persistence).
const MEMORY_STORE: StoreData = createInitialStore();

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
    educationLevel: user.educationLevel,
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
  if (avatar.startsWith('https://') || avatar.startsWith('http://')) {
    return avatar.length < 2048;
  }
  return /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(avatar) && avatar.length < 400_000;
}

async function hydrateSupabaseProfile(userId: string): Promise<UserProfile | null> {
  if (!supabaseAdmin) return null;

  const [profileRes, enrollmentsRes, progressRes, certsRes, savedRes, appliedRes] =
    await Promise.all([
      supabaseAdmin.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabaseAdmin.from('enrollments').select('course_id').eq('learner_id', userId),
      supabaseAdmin
        .from('lesson_progress')
        .select('course_id, module_id, completion_status')
        .eq('learner_id', userId)
        .eq('completion_status', 'completed'),
      supabaseAdmin.from('certificates').select('*').eq('learner_id', userId),
      supabaseAdmin.from('saved_opportunities').select('opportunity_id').eq('learner_id', userId),
      supabaseAdmin.from('opportunity_applications').select('opportunity_id').eq('learner_id', userId),
    ]);

  if (!profileRes.data) return null;
  const profile = profileRes.data;
  const completedLessonIds: Record<string, string[]> = {};
  for (const row of progressRes.data || []) {
    const cid = row.course_id as string;
    if (!completedLessonIds[cid]) completedLessonIds[cid] = [];
    completedLessonIds[cid].push(row.module_id as string);
  }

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
    interests: (profile.interests as SkillCategory[]) || ['UI/UX Design', 'Web Development'],
    onboardingCompleted: Boolean(profile.onboarding_completed),
    notificationPrefs: (profile.notification_prefs as NotificationPrefs) || {
      newCourses: true,
      learningReminders: true,
      opportunities: true,
      communityUpdates: true,
    },
    enrolledCourseIds: (enrollmentsRes.data || []).map((e) => e.course_id as string),
    completedLessonIds,
    certificates: (certsRes.data || []).map((c) => ({
      courseId: c.course_id as string,
      courseTitle: c.course_title as string,
      category: c.category as SkillCategory,
      issuedAt: c.issued_at as string,
      certificateCode: c.certificate_number as string,
      certificateUrl: (c.certificate_url as string | null) || undefined,
      verificationStatus: (c.verification_status as 'verified' | 'revoked') || 'verified',
    })),
    savedOpportunityIds: (savedRes.data || []).map((s) => s.opportunity_id as string),
    appliedOpportunityIds: (appliedRes.data || []).map((a) => a.opportunity_id as string),
    createdAt: profile.created_at as string,
  };
}

async function requireAuth(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();

  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data.user) {
      res.status(401).json({ error: 'Session expired. Please sign in again.' });
      return;
    }
    req.supabaseUserId = data.user.id;
    next();
    return;
  }

  const userId = verifyToken(token);
  if (!userId) {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  const user = MEMORY_STORE.users.find((u) => u.id === userId);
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

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      persistence: supabaseAdmin ? 'supabase-postgres' : 'memory-preview',
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      timestamp: new Date().toISOString(),
    });
  });

  // Public catalog endpoints (reads Supabase PostgreSQL when configured, falls back to bundled catalog)
  app.get('/api/catalog', async (_req, res) => {
    if (supabaseAdmin) {
      try {
        const [coursesRes, oppsRes] = await Promise.all([
          supabaseAdmin
            .from('courses')
            .select('*, course_modules(*)')
            .eq('published_status', 'published')
            .order('popularity', { ascending: false }),
          supabaseAdmin.from('opportunities').select('*').eq('status', 'active').order('deadline'),
        ]);
        if (!coursesRes.error && coursesRes.data?.length && !oppsRes.error && oppsRes.data?.length) {
          res.json({
            categories: SKILL_CATEGORIES,
            courses: coursesRes.data.map((c) => ({
              id: c.id,
              title: c.title,
              category: c.category,
              level: c.difficulty_level,
              duration: c.duration,
              instructor: c.instructor,
              description: c.description,
              objectives: c.objectives,
              imageUrl: c.thumbnail_url || undefined,
              certificationEnabled: c.certification_enabled,
              certificationRule: c.certification_rule,
              popularity: c.popularity,
              lessons: [...(c.course_modules || [])]
                .sort((a, b) => a.module_order - b.module_order)
                .map((m) => ({
                  id: m.id,
                  title: m.title,
                  durationMinutes: m.duration_minutes,
                  type: m.module_type,
                  summary: m.description,
                  content: m.content,
                  keyTakeaways: m.key_takeaways,
                  videoHighlights: m.video_highlights || undefined,
                  quizQuestion: m.quiz_question || undefined,
                })),
            })),
            opportunities: oppsRes.data.map((o) => ({
              id: o.id,
              title: o.title,
              organization: o.organization,
              location: o.location,
              type: o.opportunity_type,
              category: o.category,
              deadline: o.deadline,
              compensation: o.compensation || undefined,
              eligibility: o.eligibility || undefined,
              applicationUrl: o.application_url || undefined,
              description: o.description,
              requirements: o.requirements,
              applicationInstructions: o.application_instructions,
              applyContact: o.apply_contact,
            })),
          });
          return;
        }
      } catch {
        // Fall through to bundled catalog
      }
    }

    res.json({
      categories: SKILL_CATEGORIES,
      courses: COURSES,
      opportunities: OPPORTUNITIES,
    });
  });

  // Server-side Gemini AI Study Helper (API key stays strictly on server)
  const aiRateWindow = new Map<string, number[]>();
  app.post('/api/ai/study-helper', requireAuth, async (req: AuthRequest, res) => {
    const apiKey = process.env.GEMINI_API_KEY || '';
    if (!apiKey) {
      res.status(503).json({ error: 'Gemini AI API key is not configured on the server.' });
      return;
    }

    const callerId = req.supabaseUserId || req.authUser!.id;
    const now = Date.now();
    const recent = (aiRateWindow.get(callerId) || []).filter((ts) => ts >= now - 3600_000);
    if (recent.length >= 20) {
      res.status(429).json({
        error: 'Hourly study helper limit reached. Please wait a few minutes before asking again.',
      });
      return;
    }

    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    const courseTitle = typeof req.body?.courseTitle === 'string' ? req.body.courseTitle.trim() : '';
    const lessonTitle = typeof req.body?.lessonTitle === 'string' ? req.body.lessonTitle.trim() : '';

    if (question.length < 3 || question.length > 600) {
      res.status(400).json({ error: 'Question must be 3–600 characters.' });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: { 'User-Agent': 'aistudio-build' },
        },
      });
      const contextLine = [courseTitle, lessonTitle].filter(Boolean).join(' — ');
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: contextLine
          ? `Course context: ${contextLine}\nLearner question: ${question}`
          : question,
        config: {
          systemInstruction:
            'You are a concise, encouraging digital skills tutor for youth in Zamfara State, Nigeria. Keep answers practical, beginner-friendly, and under 180 words.',
        },
      });

      const answer = (response.text || '').trim();
      recent.push(now);
      aiRateWindow.set(callerId, recent);

      let conversationId: string | undefined;
      if (supabaseAdmin && req.supabaseUserId && answer) {
        const title = courseTitle ? `${courseTitle} Study Help` : 'Digital Skills Study Session';
        const { data: newConv } = await supabaseAdmin
          .from('ai_conversations')
          .insert({
            user_id: req.supabaseUserId,
            conversation_title: title.slice(0, 120),
          })
          .select('id')
          .single();
        if (newConv?.id) {
          conversationId = newConv.id as string;
          await supabaseAdmin.from('ai_messages').insert([
            { conversation_id: conversationId, role: 'user', message_content: question },
            { conversation_id: conversationId, role: 'assistant', message_content: answer },
          ]);
        }
      }

      res.json({ answer, conversationId });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to generate AI study guidance.',
      });
    }
  });

  // Auth: Register
  app.post('/api/auth/register', async (req, res) => {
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

    if (supabaseAdmin && supabasePublic) {
      const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: fullName, phone_number: phone || null, location: 'Gusau' },
      });
      if (createErr || !created.user) {
        res.status(400).json({ error: createErr?.message || 'Unable to register account.' });
        return;
      }
      const { data: signed, error: signErr } = await supabasePublic.auth.signInWithPassword({
        email,
        password,
      });
      if (signErr || !signed.session) {
        res.status(500).json({ error: signErr?.message || 'Account created, sign in failed.' });
        return;
      }
      const profile = await hydrateSupabaseProfile(created.user.id);
      res.status(201).json({ token: signed.session.access_token, user: profile });
      return;
    }

    if (MEMORY_STORE.users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    if (phone && MEMORY_STORE.users.some((u) => u.phone === phone)) {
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
      educationLevel: '',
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

    MEMORY_STORE.users.push(newUser);
    const token = signToken(newUser.id);
    res.status(201).json({ token, user: sanitizeUser(newUser) });
  });

  // Auth: Login with Email or Phone
  app.post('/api/auth/login', async (req, res) => {
    const body = req.body ?? {};
    const identifierRaw = typeof body.identifier === 'string' ? body.identifier.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!identifierRaw || !password) {
      res.status(400).json({ error: 'Email or phone number and password are required.' });
      return;
    }

    if (supabaseAdmin && supabasePublic) {
      let targetEmail = identifierRaw.toLowerCase();
      if (!targetEmail.includes('@')) {
        const cleanedPhone = normalizePhone(identifierRaw);
        const { data: prof } = await supabaseAdmin
          .from('profiles')
          .select('email')
          .eq('phone_number', cleanedPhone)
          .maybeSingle();
        if (!prof?.email) {
          res.status(401).json({ error: 'Invalid credentials. Check your email/phone and password.' });
          return;
        }
        targetEmail = (prof.email as string).toLowerCase();
      }

      const { data: signed, error: signErr } = await supabasePublic.auth.signInWithPassword({
        email: targetEmail,
        password,
      });
      if (signErr || !signed.session || !signed.user) {
        res.status(401).json({ error: 'Invalid credentials. Check your email/phone and password.' });
        return;
      }
      const profile = await hydrateSupabaseProfile(signed.user.id);
      res.json({ token: signed.session.access_token, user: profile });
      return;
    }

    const identifierLower = identifierRaw.toLowerCase();
    const normalizedPhone = normalizePhone(identifierRaw);
    const user = MEMORY_STORE.users.find(
      (u) => u.email === identifierLower || (normalizedPhone && u.phone === normalizedPhone)
    );

    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid credentials. Check your email/phone and password.' });
      return;
    }

    const token = signToken(user.id);
    res.json({ token, user: sanitizeUser(user) });
  });

  // Auth: One-tap Demo Learner Session
  app.post('/api/auth/demo', async (_req, res) => {
    const demoEmail = 'kaminu0420@gmail.com';

    if (supabaseAdmin && supabasePublic) {
      const { data: existing } = await supabaseAdmin
        .from('profiles')
        .select('id')
        .eq('email', demoEmail)
        .maybeSingle();
      let userId = existing?.id as string | undefined;
      if (!userId) {
        const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
          email: demoEmail,
          ...(DEMO_LEARNER_PASSWORD ? { password: DEMO_LEARNER_PASSWORD } : {}),
          email_confirm: true,
          user_metadata: {
            full_name: 'Khadija Aminu',
            phone_number: '+2349066740420',
            location: 'Gusau',
          },
        });
        if (createErr || !created.user) {
          res.status(500).json({ error: createErr?.message || 'Unable to provision demo user.' });
          return;
        }
        userId = created.user.id;
        await supabaseAdmin
          .from('profiles')
          .update({
            bio: 'Computer science student exploring mobile interface design and frontend web engineering.',
            education_level: 'Undergraduate',
            interests: ['UI/UX Design', 'Web Development', 'Cybersecurity'],
            onboarding_completed: true,
          })
          .eq('id', userId);
        await supabaseAdmin.from('enrollments').upsert([
          { learner_id: userId, course_id: 'uiux-foundations', enrollment_status: 'active' },
          { learner_id: userId, course_id: 'webdev-html-css-ts', enrollment_status: 'active' },
        ]);
        await supabaseAdmin.from('lesson_progress').upsert([
          { learner_id: userId, course_id: 'uiux-foundations', module_id: 'uiux-1', completion_status: 'completed' },
          { learner_id: userId, course_id: 'uiux-foundations', module_id: 'uiux-2', completion_status: 'completed' },
          { learner_id: userId, course_id: 'webdev-html-css-ts', module_id: 'web-1', completion_status: 'completed' },
        ]);
      }

      const { data: linkData, error: linkErr } = await supabaseAdmin.auth.admin.generateLink({
        type: 'magiclink',
        email: demoEmail,
      });
      const hashedToken = linkData?.properties?.hashed_token;
      if (linkErr || !hashedToken) {
        res.status(500).json({ error: 'Unable to initiate demo session.' });
        return;
      }
      const { data: verified, error: verifyErr } = await supabasePublic.auth.verifyOtp({
        token_hash: hashedToken,
        type: 'magiclink',
      });
      if (verifyErr || !verified.session || !verified.user) {
        res.status(500).json({ error: 'Unable to verify demo session.' });
        return;
      }
      const profile = await hydrateSupabaseProfile(verified.user.id);
      res.json({ token: verified.session.access_token, user: profile });
      return;
    }

    let demoUser = MEMORY_STORE.users.find(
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
        interests: ['UI/UX Design', 'Web Development', 'Cybersecurity'],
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
      MEMORY_STORE.users.push(demoUser);
    }
    const token = signToken(demoUser.id);
    res.json({ token, user: sanitizeUser(demoUser) });
  });

  // Auth: Forgot Password
  app.post('/api/auth/forgot-password', async (req, res) => {
    const identifierRaw = typeof req.body?.identifier === 'string' ? req.body.identifier.trim() : '';
    if (!identifierRaw) {
      res.status(400).json({ error: 'Enter your registered email or phone number.' });
      return;
    }
    if (supabasePublic && identifierRaw.includes('@')) {
      const { error } = await supabasePublic.auth.resetPasswordForEmail(identifierRaw.toLowerCase());
      if (error) {
        res.status(400).json({ error: error.message });
        return;
      }
      res.json({ message: 'A password reset link has been sent to your email address.' });
      return;
    }

    const normalizedPhone = normalizePhone(identifierRaw);
    const user = MEMORY_STORE.users.find(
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

  // Auth: Reset Password (preview fallback)
  app.post('/api/auth/reset-password', (req, res) => {
    const body = req.body ?? {};
    const identifierRaw = typeof body.identifier === 'string' ? body.identifier.trim() : '';
    const code = typeof body.code === 'string' ? body.code.trim() : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

    if (!identifierRaw || !code || newPassword.length < 6) {
      res.status(400).json({ error: 'Valid account, 6-digit code, and new password (6+ chars) are required.' });
      return;
    }
    const normalizedPhone = normalizePhone(identifierRaw);
    const user = MEMORY_STORE.users.find(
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
    RESET_CODES.delete(user.id);
    res.json({ message: 'Password updated successfully. You can now sign in.' });
  });

  // Auth: Change Password
  app.post('/api/auth/change-password', requireAuth, async (req: AuthRequest, res) => {
    const body = req.body ?? {};
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

    if (newPassword.length < 6) {
      res.status(400).json({ error: 'New password must be at least 6 characters.' });
      return;
    }

    if (supabaseAdmin && req.supabaseUserId) {
      const { error } = await supabaseAdmin.auth.admin.updateUserById(req.supabaseUserId, {
        password: newPassword,
      });
      if (error) {
        res.status(400).json({ error: error.message });
        return;
      }
      res.json({ message: 'Password updated successfully.' });
      return;
    }

    const user = MEMORY_STORE.users.find((u) => u.id === req.authUser!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (!verifyPassword(currentPassword, user.passwordHash)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }
    user.passwordHash = hashPassword(newPassword);
    res.json({ message: 'Password updated successfully.' });
  });

  // Profile: Get current user
  app.get('/api/profile', requireAuth, async (req: AuthRequest, res) => {
    if (supabaseAdmin && req.supabaseUserId) {
      const user = await hydrateSupabaseProfile(req.supabaseUserId);
      res.json({ user });
      return;
    }
    res.json({ user: sanitizeUser(req.authUser!) });
  });

  // Profile: Update personal info, avatar, interests, or notification prefs
  app.patch('/api/profile', requireAuth, async (req: AuthRequest, res) => {
    const body = req.body ?? {};

    if (supabaseAdmin && req.supabaseUserId) {
      const updates: Record<string, unknown> = {};
      if (typeof body.fullName === 'string') updates.full_name = body.fullName.trim();
      if (typeof body.email === 'string') updates.email = body.email.trim().toLowerCase();
      if (body.phone !== undefined) updates.phone_number = normalizePhone(body.phone) || null;
      if (typeof body.lga === 'string') updates.location = body.lga.trim().slice(0, 50);
      if (typeof body.bio === 'string') updates.bio = body.bio.trim().slice(0, 300);
      if (typeof body.educationLevel === 'string') {
        updates.education_level = body.educationLevel.trim().slice(0, 80);
      }
      if (typeof body.avatar === 'string') {
        if (!isSafeAvatar(body.avatar)) {
          res.status(400).json({ error: 'Invalid avatar format.' });
          return;
        }
        updates.profile_picture = body.avatar;
      }
      if (Array.isArray(body.interests)) {
        updates.interests = body.interests.filter(
          (item: unknown): item is SkillCategory =>
            typeof item === 'string' && VALID_CATEGORIES.has(item)
        );
      }
      if (typeof body.onboardingCompleted === 'boolean') {
        updates.onboarding_completed = body.onboardingCompleted;
      }
      if (body.notificationPrefs && typeof body.notificationPrefs === 'object') {
        updates.notification_prefs = body.notificationPrefs;
      }

      const { error } = await supabaseAdmin
        .from('profiles')
        .update(updates)
        .eq('id', req.supabaseUserId);
      if (error) {
        res.status(400).json({ error: error.message });
        return;
      }
      const user = await hydrateSupabaseProfile(req.supabaseUserId);
      res.json({ user });
      return;
    }

    const user = MEMORY_STORE.users.find((u) => u.id === req.authUser!.id);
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
      if (MEMORY_STORE.users.some((u) => u.id !== user.id && u.email === nextEmail)) {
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
    if (typeof body.educationLevel === 'string') {
      user.educationLevel = body.educationLevel.trim().slice(0, 80);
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

    res.json({ user: sanitizeUser(user) });
  });

  // Courses: Enroll
  app.post('/api/courses/:courseId/enroll', requireAuth, async (req: AuthRequest, res) => {
    const course = COURSES.find((c) => c.id === req.params.courseId);
    if (!course) {
      res.status(404).json({ error: 'Course not found.' });
      return;
    }

    if (supabaseAdmin && req.supabaseUserId) {
      await supabaseAdmin
        .from('enrollments')
        .upsert(
          { learner_id: req.supabaseUserId, course_id: course.id, enrollment_status: 'active' },
          { onConflict: 'learner_id,course_id' }
        );
      const user = await hydrateSupabaseProfile(req.supabaseUserId);
      res.json({ user });
      return;
    }

    const user = MEMORY_STORE.users.find((u) => u.id === req.authUser!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (!user.enrolledCourseIds.includes(course.id)) {
      user.enrolledCourseIds.push(course.id);
      if (!user.completedLessonIds[course.id]) {
        user.completedLessonIds[course.id] = [];
      }
    }
    res.json({ user: sanitizeUser(user) });
  });

  // Courses: Complete lesson
  app.post('/api/courses/:courseId/lessons/:lessonId/complete', requireAuth, async (req: AuthRequest, res) => {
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

    if (supabaseAdmin && req.supabaseUserId) {
      const completedFlag = req.body?.completed !== false;
      await supabaseAdmin
        .from('enrollments')
        .upsert(
          { learner_id: req.supabaseUserId, course_id: course.id, enrollment_status: 'active' },
          { onConflict: 'learner_id,course_id' }
        );
      if (completedFlag) {
        await supabaseAdmin
          .from('lesson_progress')
          .upsert(
            {
              learner_id: req.supabaseUserId,
              course_id: course.id,
              module_id: lesson.id,
              completion_status: 'completed',
            },
            { onConflict: 'learner_id,course_id,module_id' }
          );
      } else {
        await supabaseAdmin
          .from('lesson_progress')
          .delete()
          .eq('learner_id', req.supabaseUserId)
          .eq('course_id', course.id)
          .eq('module_id', lesson.id);
      }

      let newlyIssuedCertificate = null;
      const { data: progressRows } = await supabaseAdmin
        .from('lesson_progress')
        .select('module_id')
        .eq('learner_id', req.supabaseUserId)
        .eq('course_id', course.id)
        .eq('completion_status', 'completed');
      const completedSet = new Set((progressRows || []).map((r) => r.module_id as string));
      const allCompleted = course.lessons.every((l) => completedSet.has(l.id));
      await supabaseAdmin
        .from('enrollments')
        .update({
          enrollment_status: allCompleted ? 'completed' : 'active',
          completed_at: allCompleted ? new Date().toISOString() : null,
        })
        .eq('learner_id', req.supabaseUserId)
        .eq('course_id', course.id);

      if (completedFlag && course.certificationEnabled && allCompleted) {
        const { data: existingCert } = await supabaseAdmin
          .from('certificates')
          .select('*')
          .eq('learner_id', req.supabaseUserId)
          .eq('course_id', course.id)
          .maybeSingle();
        if (!existingCert) {
          const certNumber = `ZSH-${course.id.slice(0, 4).toUpperCase()}-${crypto
            .randomBytes(3)
            .toString('hex')
            .toUpperCase()}`;
          const { data: insertedCert } = await supabaseAdmin
            .from('certificates')
            .insert({
              learner_id: req.supabaseUserId,
              course_id: course.id,
              course_title: course.title,
              category: course.category,
              certificate_number: certNumber,
              verification_status: 'verified',
            })
            .select('*')
            .single();
          if (insertedCert) {
            await supabaseAdmin.from('notifications').insert({
              user_id: req.supabaseUserId,
              title: `Certificate Earned: ${course.title}`,
              message: `Congratulations! Your verified certificate (${insertedCert.certificate_number}) is ready in My Learning.`,
              notification_type: 'certificate',
              target_tab: 'learning',
            });
            newlyIssuedCertificate = {
              courseId: insertedCert.course_id,
              courseTitle: insertedCert.course_title,
              category: insertedCert.category,
              issuedAt: insertedCert.issued_at,
              certificateCode: insertedCert.certificate_number,
            };
          }
        }
      }
      const user = await hydrateSupabaseProfile(req.supabaseUserId);
      res.json({ user, newlyIssuedCertificate });
      return;
    }

    const user = MEMORY_STORE.users.find((u) => u.id === req.authUser!.id);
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

    res.json({ user: sanitizeUser(user), newlyIssuedCertificate });
  });

  // Opportunities: Toggle Save
  app.post('/api/opportunities/:id/save', requireAuth, async (req: AuthRequest, res) => {
    const opp = OPPORTUNITIES.find((o) => o.id === req.params.id);
    if (!opp) {
      res.status(404).json({ error: 'Opportunity not found.' });
      return;
    }

    if (supabaseAdmin && req.supabaseUserId) {
      const { data: existing } = await supabaseAdmin
        .from('saved_opportunities')
        .select('id')
        .eq('learner_id', req.supabaseUserId)
        .eq('opportunity_id', opp.id)
        .maybeSingle();
      if (existing) {
        await supabaseAdmin.from('saved_opportunities').delete().eq('id', existing.id);
      } else {
        await supabaseAdmin
          .from('saved_opportunities')
          .insert({ learner_id: req.supabaseUserId, opportunity_id: opp.id });
      }
      const user = await hydrateSupabaseProfile(req.supabaseUserId);
      res.json({ user });
      return;
    }

    const user = MEMORY_STORE.users.find((u) => u.id === req.authUser!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const exists = user.savedOpportunityIds.includes(opp.id);
    user.savedOpportunityIds = exists
      ? user.savedOpportunityIds.filter((id) => id !== opp.id)
      : [...user.savedOpportunityIds, opp.id];
    res.json({ user: sanitizeUser(user) });
  });

  // Opportunities: Apply
  app.post('/api/opportunities/:id/apply', requireAuth, async (req: AuthRequest, res) => {
    const opp = OPPORTUNITIES.find((o) => o.id === req.params.id);
    if (!opp) {
      res.status(404).json({ error: 'Opportunity not found.' });
      return;
    }

    if (supabaseAdmin && req.supabaseUserId) {
      await supabaseAdmin
        .from('opportunity_applications')
        .upsert(
          { learner_id: req.supabaseUserId, opportunity_id: opp.id, status: 'submitted' },
          { onConflict: 'learner_id,opportunity_id' }
        );
      const user = await hydrateSupabaseProfile(req.supabaseUserId);
      res.json({ user });
      return;
    }

    const user = MEMORY_STORE.users.find((u) => u.id === req.authUser!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (!user.appliedOpportunityIds.includes(opp.id)) {
      user.appliedOpportunityIds.push(opp.id);
    }
    res.json({ user: sanitizeUser(user) });
  });

  // Community: List visible posts
  app.get('/api/community/posts', requireAuth, async (req: AuthRequest, res) => {
    const viewerId = req.supabaseUserId || req.authUser!.id;
    if (supabaseAdmin && req.supabaseUserId) {
      const { data: posts, error } = await supabaseAdmin
        .from('community_posts')
        .select('*, community_replies(*), community_likes(user_id), community_reports(reporter_id)')
        .eq('hidden_by_moderation', false)
        .order('created_at', { ascending: false });
      if (error) {
        res.status(500).json({ error: error.message });
        return;
      }
      res.json({
        posts: (posts || []).map((p) => ({
          id: p.id,
          authorId: p.author_id || 'system-hub',
          authorName: p.author_name,
          authorRole: p.author_role,
          isAnnouncement: Boolean(p.is_announcement),
          category: p.category,
          title: p.title,
          body: p.body,
          createdAt: p.created_at,
          likes: (p.community_likes || []).map((l: { user_id: string }) => l.user_id),
          replies: [...(p.community_replies || [])]
            .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
            .map((r) => ({
              id: r.id,
              authorId: r.author_id || 'system-hub',
              authorName: r.author_name,
              authorRole: r.author_role,
              body: r.body,
              createdAt: r.created_at,
            })),
          reportCount: (p.community_reports || []).length,
          reportedByMe: (p.community_reports || []).some(
            (r: { reporter_id: string }) => r.reporter_id === viewerId
          ),
        })),
      });
      return;
    }

    const visible = MEMORY_STORE.posts
      .filter((p) => !p.hiddenByModeration)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map((p) => sanitizePost(p, viewerId));
    res.json({ posts: visible });
  });

  // Community: Create post
  app.post('/api/community/posts', requireAuth, async (req: AuthRequest, res) => {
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

    if (supabaseAdmin && req.supabaseUserId) {
      const { data: prof } = await supabaseAdmin
        .from('profiles')
        .select('full_name, location')
        .eq('id', req.supabaseUserId)
        .single();
      const { data: created, error } = await supabaseAdmin
        .from('community_posts')
        .insert({
          author_id: req.supabaseUserId,
          author_name: prof?.full_name || 'Learner',
          author_role: `Learner · ${prof?.location || 'Zamfara'}`,
          category,
          title,
          body: postBody,
        })
        .select('*')
        .single();
      if (error || !created) {
        res.status(400).json({ error: error?.message || 'Unable to publish post.' });
        return;
      }
      res.status(201).json({
        post: {
          id: created.id,
          authorId: created.author_id,
          authorName: created.author_name,
          authorRole: created.author_role,
          isAnnouncement: false,
          category: created.category,
          title: created.title,
          body: created.body,
          createdAt: created.created_at,
          likes: [],
          replies: [],
          reportCount: 0,
          reportedByMe: false,
        },
      });
      return;
    }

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
    MEMORY_STORE.posts.unshift(newPost);
    res.status(201).json({ post: sanitizePost(newPost, user.id) });
  });

  // Community: Like post
  app.post('/api/community/posts/:id/like', requireAuth, async (req: AuthRequest, res) => {
    if (supabaseAdmin && req.supabaseUserId) {
      const postId = req.params.id;
      const uid = req.supabaseUserId;
      const { data: existing } = await supabaseAdmin
        .from('community_likes')
        .select('post_id')
        .eq('post_id', postId)
        .eq('user_id', uid)
        .maybeSingle();
      if (existing) {
        await supabaseAdmin.from('community_likes').delete().eq('post_id', postId).eq('user_id', uid);
      } else {
        await supabaseAdmin.from('community_likes').insert({ post_id: postId, user_id: uid });
      }
      const { data: p } = await supabaseAdmin
        .from('community_posts')
        .select('*, community_replies(*), community_likes(user_id), community_reports(reporter_id)')
        .eq('id', postId)
        .single();
      if (!p) {
        res.status(404).json({ error: 'Post not found.' });
        return;
      }
      res.json({
        post: {
          id: p.id,
          authorId: p.author_id || 'system-hub',
          authorName: p.author_name,
          authorRole: p.author_role,
          isAnnouncement: Boolean(p.is_announcement),
          category: p.category,
          title: p.title,
          body: p.body,
          createdAt: p.created_at,
          likes: (p.community_likes || []).map((l: { user_id: string }) => l.user_id),
          replies: (p.community_replies || []).map((r: Record<string, string>) => ({
            id: r.id,
            authorId: r.author_id || 'system-hub',
            authorName: r.author_name,
            authorRole: r.author_role,
            body: r.body,
            createdAt: r.created_at,
          })),
          reportCount: (p.community_reports || []).length,
          reportedByMe: (p.community_reports || []).some(
            (r: { reporter_id: string }) => r.reporter_id === uid
          ),
        },
      });
      return;
    }

    const post = MEMORY_STORE.posts.find((p) => p.id === req.params.id && !p.hiddenByModeration);
    if (!post) {
      res.status(404).json({ error: 'Post not found.' });
      return;
    }
    const uid = req.authUser!.id;
    post.likes = post.likes.includes(uid)
      ? post.likes.filter((id) => id !== uid)
      : [...post.likes, uid];
    res.json({ post: sanitizePost(post, uid) });
  });

  // Community: Reply to post
  app.post('/api/community/posts/:id/reply', requireAuth, async (req: AuthRequest, res) => {
    const text = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
    if (text.length < 2 || text.length > 600) {
      res.status(400).json({ error: 'Reply must be 2–600 characters.' });
      return;
    }

    if (supabaseAdmin && req.supabaseUserId) {
      const postId = req.params.id;
      const uid = req.supabaseUserId;
      const { data: prof } = await supabaseAdmin
        .from('profiles')
        .select('full_name, location')
        .eq('id', uid)
        .single();
      await supabaseAdmin.from('community_replies').insert({
        post_id: postId,
        author_id: uid,
        author_name: prof?.full_name || 'Learner',
        author_role: `Learner · ${prof?.location || 'Zamfara'}`,
        body: text,
      });
      const { data: p } = await supabaseAdmin
        .from('community_posts')
        .select('*, community_replies(*), community_likes(user_id), community_reports(reporter_id)')
        .eq('id', postId)
        .single();
      if (!p) {
        res.status(404).json({ error: 'Post not found.' });
        return;
      }
      res.status(201).json({
        post: {
          id: p.id,
          authorId: p.author_id || 'system-hub',
          authorName: p.author_name,
          authorRole: p.author_role,
          isAnnouncement: Boolean(p.is_announcement),
          category: p.category,
          title: p.title,
          body: p.body,
          createdAt: p.created_at,
          likes: (p.community_likes || []).map((l: { user_id: string }) => l.user_id),
          replies: [...(p.community_replies || [])]
            .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
            .map((r) => ({
              id: r.id,
              authorId: r.author_id || 'system-hub',
              authorName: r.author_name,
              authorRole: r.author_role,
              body: r.body,
              createdAt: r.created_at,
            })),
          reportCount: (p.community_reports || []).length,
          reportedByMe: (p.community_reports || []).some(
            (r: { reporter_id: string }) => r.reporter_id === uid
          ),
        },
      });
      return;
    }

    const post = MEMORY_STORE.posts.find((p) => p.id === req.params.id && !p.hiddenByModeration);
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
    res.status(201).json({ post: sanitizePost(post, user.id) });
  });

  // Community: Report post
  app.post('/api/community/posts/:id/report', requireAuth, async (req: AuthRequest, res) => {
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
    if (reason.length < 3 || reason.length > 250) {
      res.status(400).json({ error: 'Please select or describe a reason for reporting.' });
      return;
    }

    if (supabaseAdmin && req.supabaseUserId) {
      const postId = req.params.id;
      const uid = req.supabaseUserId;
      await supabaseAdmin.from('community_reports').upsert(
        { post_id: postId, reporter_id: uid, reason },
        { onConflict: 'post_id,reporter_id' }
      );
      const { data: reports } = await supabaseAdmin
        .from('community_reports')
        .select('id')
        .eq('post_id', postId);
      const { data: postRow } = await supabaseAdmin
        .from('community_posts')
        .select('*')
        .eq('id', postId)
        .single();
      let hidden = Boolean(postRow?.hidden_by_moderation);
      if ((reports?.length || 0) >= 2 && postRow && !postRow.is_announcement) {
        await supabaseAdmin
          .from('community_posts')
          .update({ hidden_by_moderation: true })
          .eq('id', postId);
        hidden = true;
      }
      res.json({
        message: 'Report submitted to community moderators. Thank you for keeping discussions respectful.',
        hidden,
        post: {
          id: postId,
          authorId: postRow?.author_id || 'system-hub',
          authorName: postRow?.author_name || '',
          authorRole: postRow?.author_role || '',
          category: postRow?.category || 'Question',
          title: postRow?.title || '',
          body: postRow?.body || '',
          createdAt: postRow?.created_at || new Date().toISOString(),
          likes: [],
          replies: [],
          reportCount: reports?.length || 1,
          reportedByMe: true,
        },
      });
      return;
    }

    const post = MEMORY_STORE.posts.find((p) => p.id === req.params.id);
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
    if (post.reports.length >= 2 && !post.isAnnouncement) {
      post.hiddenByModeration = true;
    }
    res.json({
      message: 'Report submitted to community moderators. Thank you for keeping discussions respectful.',
      hidden: Boolean(post.hiddenByModeration),
      post: sanitizePost(post, uid),
    });
  });

  // Notifications: List & Mark Read
  app.get('/api/notifications', requireAuth, async (req: AuthRequest, res) => {
    if (supabaseAdmin && req.supabaseUserId) {
      const { data } = await supabaseAdmin
        .from('notifications')
        .select('*')
        .eq('user_id', req.supabaseUserId)
        .order('created_at', { ascending: false });
      res.json({
        notifications: (data || []).map((n) => ({
          id: n.id,
          title: n.title,
          message: n.message,
          type: n.notification_type,
          createdAt: n.created_at,
          targetTab: n.target_tab || undefined,
          read: Boolean(n.is_read),
        })),
      });
      return;
    }

    const user = MEMORY_STORE.users.find((u) => u.id === req.authUser!.id);
    const readSet = new Set(user?.readNotificationIds || []);
    const items: NotificationItem[] = MEMORY_STORE.notifications.map((n) => ({
      ...n,
      read: readSet.has(n.id),
    }));
    res.json({ notifications: items });
  });

  app.post('/api/notifications/read', requireAuth, async (req: AuthRequest, res) => {
    const targetId = typeof req.body?.id === 'string' ? req.body.id : null;

    if (supabaseAdmin && req.supabaseUserId) {
      let query = supabaseAdmin
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', req.supabaseUserId);
      if (targetId) {
        query = query.eq('id', targetId);
      } else {
        query = query.eq('is_read', false);
      }
      const { data } = await query.select('id');
      res.json({ readNotificationIds: (data || []).map((n) => n.id as string) });
      return;
    }

    const user = MEMORY_STORE.users.find((u) => u.id === req.authUser!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const readSet = new Set(user.readNotificationIds || []);
    if (targetId) {
      readSet.add(targetId);
    } else {
      for (const n of MEMORY_STORE.notifications) {
        readSet.add(n.id);
      }
    }
    user.readNotificationIds = Array.from(readSet);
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
