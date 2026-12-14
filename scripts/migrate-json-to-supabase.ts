import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

interface LegacyUser {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  lga?: string;
  bio?: string;
  educationLevel?: string;
  avatar?: string;
  interests?: string[];
  onboardingCompleted?: boolean;
  notificationPrefs?: Record<string, boolean>;
  enrolledCourseIds?: string[];
  completedLessonIds?: Record<string, string[]>;
  certificates?: Array<{
    courseId: string;
    courseTitle: string;
    category: string;
    issuedAt: string;
    certificateCode: string;
  }>;
  savedOpportunityIds?: string[];
  appliedOpportunityIds?: string[];
  readNotificationIds?: string[];
  createdAt?: string;
}

interface LegacyPost {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  isAnnouncement?: boolean;
  category: string;
  title: string;
  body: string;
  createdAt: string;
  likes?: string[];
  replies?: Array<{
    id: string;
    authorId: string;
    authorName: string;
    authorRole: string;
    body: string;
    createdAt: string;
  }>;
  reports?: Array<{
    reporterId: string;
    reason: string;
    createdAt: string;
  }>;
  hiddenByModeration?: boolean;
}

interface LegacyNotification {
  id: string;
  title: string;
  message: string;
  type: string;
  createdAt: string;
  targetTab?: string;
}

interface LegacyStore {
  users?: LegacyUser[];
  posts?: LegacyPost[];
  notifications?: LegacyNotification[];
}

function parseArgs() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const fileIdx = args.indexOf('--file');
  const filePath =
    fileIdx !== -1 && args[fileIdx + 1]
      ? path.resolve(process.cwd(), args[fileIdx + 1])
      : path.resolve(process.cwd(), 'data', 'hub-store.json');
  return { dryRun, filePath };
}

function normalizePhone(phone?: string): string | null {
  if (!phone || typeof phone !== 'string') return null;
  const cleaned = phone.replace(/[\s\-()]/g, '').trim();
  return cleaned.length > 0 ? cleaned : null;
}

function validateStore(store: LegacyStore) {
  const errors: string[] = [];
  for (const u of store.users || []) {
    if (!u.email || !u.email.includes('@')) {
      errors.push(`Invalid user email for legacy ID "${u.id}": ${u.email}`);
    }
    if (!u.fullName || u.fullName.trim().length < 2) {
      errors.push(`Invalid user fullName for legacy ID "${u.id}"`);
    }
  }
  for (const p of store.posts || []) {
    if (!p.id || !p.title || !p.body) {
      errors.push(`Incomplete community post record: ${p.id}`);
    }
  }
  if (errors.length > 0) {
    throw new Error(`Legacy store validation failed:\n- ${errors.join('\n- ')}`);
  }
}

async function run() {
  const { dryRun, filePath } = parseArgs();
  if (!fs.existsSync(filePath)) {
    console.error(`Legacy JSON store not found at: ${filePath}`);
    process.exit(1);
  }

  const raw = fs.readFileSync(filePath, 'utf8');
  const store = JSON.parse(raw) as LegacyStore;
  validateStore(store);

  const users = store.users || [];
  const posts = store.posts || [];
  const notifications = store.notifications || [];

  const summary = {
    usersProcessed: users.length,
    enrollmentsMigrated: 0,
    modulesCompletedMigrated: 0,
    certificatesMigrated: 0,
    savedOpportunitiesMigrated: 0,
    applicationsMigrated: 0,
    notificationsMigrated: 0,
    postsMigrated: posts.length,
    repliesMigrated: 0,
  };

  for (const u of users) {
    summary.enrollmentsMigrated += u.enrolledCourseIds?.length || 0;
    for (const ids of Object.values(u.completedLessonIds || {})) {
      summary.modulesCompletedMigrated += ids.length;
    }
    summary.certificatesMigrated += u.certificates?.length || 0;
    summary.savedOpportunitiesMigrated += u.savedOpportunityIds?.length || 0;
    summary.applicationsMigrated += u.appliedOpportunityIds?.length || 0;
    summary.notificationsMigrated += notifications.length;
  }
  for (const p of posts) {
    summary.repliesMigrated += p.replies?.length || 0;
  }

  console.log(
    `Validated legacy store (${filePath}): ${users.length} user(s), ${posts.length} post(s), ${notifications.length} template notification(s).`
  );
  console.log('Migration plan summary:', JSON.stringify(summary));

  if (dryRun) {
    console.log('Dry-run complete. No database changes were written and hub-store.json remains untouched.');
    return;
  }

  const normalizeUrl = (raw?: string) =>
    (raw || '')
      .trim()
      .replace(/\/(rest|auth|storage|functions)\/v1\/?$/i, '')
      .replace(/\/+$/, '');
  const normalizeKey = (raw?: string) =>
    (raw || '')
      .trim()
      .replace(/^(key|bearer)\s+/i, '')
      .trim();

  const supabaseUrl = normalizeUrl(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);
  const serviceRoleKey = normalizeKey(
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY
  );
  const demoPassword = (process.env.DEMO_LEARNER_PASSWORD || '').trim();

  if (!supabaseUrl || !serviceRoleKey) {
    console.error(
      'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY / SUPABASE_SECRET_KEY environment variables.'
    );
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // 1. Users -> Auth + Profiles + Enrollments + Lesson Progress + Certificates + Opportunities + Notifications
  const legacyToUuid = new Map<string, string>();
  const { data: listedAuth } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const authByEmail = new Map<string, string>();
  for (const au of listedAuth?.users || []) {
    if (au.email) authByEmail.set(au.email.toLowerCase(), au.id);
  }

  for (const u of users) {
    const email = u.email.trim().toLowerCase();
    const cleanedPhone = normalizePhone(u.phone);
    let userId = authByEmail.get(email);
    const isDemoAccount = email === 'kaminu0420@gmail.com' || u.id === 'usr_demo_hafsat';

    if (!userId) {
      const { data: created, error: createErr } = await supabase.auth.admin.createUser({
        email,
        ...(isDemoAccount && demoPassword ? { password: demoPassword } : {}),
        email_confirm: true,
        user_metadata: {
          full_name: u.fullName.trim(),
          phone_number: cleanedPhone,
          location: u.lga || 'Gusau',
        },
      });
      if (createErr || !created.user) {
        throw new Error(`Failed provisioning auth user ${email}: ${createErr?.message}`);
      }
      userId = created.user.id;
      authByEmail.set(email, userId);
    } else if (isDemoAccount && demoPassword) {
      await supabase.auth.admin.updateUserById(userId, {
        password: demoPassword,
        email_confirm: true,
      });
    }

    legacyToUuid.set(u.id, userId);

    const { error: profErr } = await supabase.from('profiles').upsert(
      {
        id: userId,
        legacy_id: u.id,
        full_name: u.fullName.trim(),
        email,
        phone_number: cleanedPhone,
        location: u.lga || 'Gusau',
        bio: u.bio || '',
        education_level: u.educationLevel || '',
        profile_picture: u.avatar || 'preset:emerald',
        interests: u.interests || ['UI/UX Design', 'Web Development'],
        onboarding_completed: Boolean(u.onboardingCompleted),
        notification_prefs: u.notificationPrefs || {
          newCourses: true,
          learningReminders: true,
          opportunities: true,
          communityUpdates: true,
        },
        created_at: u.createdAt || new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
    if (profErr) {
      throw new Error(`Failed migrating profile ${email}: ${profErr.message}`);
    }

    if (u.enrolledCourseIds?.length) {
      const { error } = await supabase.from('enrollments').upsert(
        u.enrolledCourseIds.map((courseId) => ({
          learner_id: userId!,
          course_id: courseId,
          enrollment_status: 'active',
        })),
        { onConflict: 'learner_id,course_id' }
      );
      if (error) throw new Error(`Failed migrating enrollments for ${email}: ${error.message}`);
    }

    const progressRows: Array<{
      learner_id: string;
      course_id: string;
      module_id: string;
      completion_status: string;
    }> = [];
    for (const [courseId, lessonIds] of Object.entries(u.completedLessonIds || {})) {
      for (const moduleId of lessonIds) {
        progressRows.push({
          learner_id: userId,
          course_id: courseId,
          module_id: moduleId,
          completion_status: 'completed',
        });
      }
    }
    if (progressRows.length) {
      const { error } = await supabase
        .from('lesson_progress')
        .upsert(progressRows, { onConflict: 'learner_id,course_id,module_id' });
      if (error) throw new Error(`Failed migrating lesson progress for ${email}: ${error.message}`);
    }

    if (u.certificates?.length) {
      const { error } = await supabase.from('certificates').upsert(
        u.certificates.map((cert) => ({
          learner_id: userId!,
          course_id: cert.courseId,
          course_title: cert.courseTitle,
          category: cert.category,
          certificate_number: cert.certificateCode,
          verification_status: 'verified',
          issued_at: cert.issuedAt,
        })),
        { onConflict: 'learner_id,course_id' }
      );
      if (error) throw new Error(`Failed migrating certificates for ${email}: ${error.message}`);
    }

    if (u.savedOpportunityIds?.length) {
      const { error } = await supabase.from('saved_opportunities').upsert(
        u.savedOpportunityIds.map((oppId) => ({ learner_id: userId!, opportunity_id: oppId })),
        { onConflict: 'learner_id,opportunity_id' }
      );
      if (error) throw new Error(`Failed migrating saved opportunities for ${email}: ${error.message}`);
    }

    if (u.appliedOpportunityIds?.length) {
      const { error } = await supabase.from('opportunity_applications').upsert(
        u.appliedOpportunityIds.map((oppId) => ({
          learner_id: userId!,
          opportunity_id: oppId,
          status: 'submitted',
        })),
        { onConflict: 'learner_id,opportunity_id' }
      );
      if (error) throw new Error(`Failed migrating applications for ${email}: ${error.message}`);
    }

    if (notifications.length) {
      const readSet = new Set(u.readNotificationIds || []);
      const { error } = await supabase.from('notifications').upsert(
        notifications.map((n) => ({
          user_id: userId!,
          legacy_id: n.id,
          title: n.title,
          message: n.message,
          notification_type: n.type,
          is_read: readSet.has(n.id),
          target_tab: n.targetTab || null,
          created_at: n.createdAt,
        })),
        { onConflict: 'user_id,legacy_id' }
      );
      if (error) throw new Error(`Failed migrating notifications for ${email}: ${error.message}`);
    }
  }

  // 2. Community Posts, Replies, Likes & Reports
  for (const p of posts) {
    const authorUuid = legacyToUuid.get(p.authorId) || null;
    const { data: upsertedPost, error: postErr } = await supabase
      .from('community_posts')
      .upsert(
        {
          legacy_id: p.id,
          author_id: authorUuid,
          author_name: p.authorName,
          author_role: p.authorRole,
          is_announcement: Boolean(p.isAnnouncement),
          category: p.category,
          title: p.title,
          body: p.body,
          hidden_by_moderation: Boolean(p.hiddenByModeration),
          created_at: p.createdAt,
        },
        { onConflict: 'legacy_id' }
      )
      .select('id')
      .single();

    if (postErr || !upsertedPost) {
      throw new Error(`Failed migrating post ${p.id}: ${postErr?.message}`);
    }

    for (const r of p.replies || []) {
      const replyAuthorUuid = legacyToUuid.get(r.authorId) || null;
      const { error: repErr } = await supabase.from('community_replies').upsert(
        {
          legacy_id: r.id,
          post_id: upsertedPost.id,
          author_id: replyAuthorUuid,
          author_name: r.authorName,
          author_role: r.authorRole,
          body: r.body,
          created_at: r.createdAt,
        },
        { onConflict: 'legacy_id' }
      );
      if (repErr) throw new Error(`Failed migrating reply ${r.id}: ${repErr.message}`);
    }

    for (const likerLegacyId of p.likes || []) {
      const likerUuid = legacyToUuid.get(likerLegacyId);
      if (likerUuid) {
        await supabase
          .from('community_likes')
          .upsert({ post_id: upsertedPost.id, user_id: likerUuid }, { onConflict: 'post_id,user_id' });
      }
    }

    for (const rep of p.reports || []) {
      const reporterUuid = legacyToUuid.get(rep.reporterId);
      if (reporterUuid) {
        await supabase.from('community_reports').upsert(
          {
            post_id: upsertedPost.id,
            reporter_id: reporterUuid,
            reason: rep.reason,
            created_at: rep.createdAt,
          },
          { onConflict: 'post_id,reporter_id' }
        );
      }
    }
  }

  console.log('Migration to Supabase PostgreSQL completed cleanly without duplicates.');
}

run().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
