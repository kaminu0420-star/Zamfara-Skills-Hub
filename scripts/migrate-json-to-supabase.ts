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

async function run() {
  const { dryRun, filePath } = parseArgs();
  if (!fs.existsSync(filePath)) {
    console.error(`Legacy JSON store not found at: ${filePath}`);
    process.exit(1);
  }

  const raw = fs.readFileSync(filePath, 'utf8');
  const store = JSON.parse(raw) as LegacyStore;
  const users = store.users || [];
  const posts = store.posts || [];
  const notifications = store.notifications || [];

  console.log(
    `Found ${users.length} user(s), ${posts.length} post(s), and ${notifications.length} notification(s) in ${filePath}.`
  );

  if (dryRun) {
    console.log('Dry-run complete. No database changes were written.');
    return;
  }

  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (!supabaseUrl || !serviceRoleKey) {
    console.error(
      'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.'
    );
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // 1. Notifications
  for (const n of notifications) {
    const { error } = await supabase.from('notifications').upsert(
      {
        id: n.id,
        title: n.title,
        message: n.message,
        type: n.type,
        target_tab: n.targetTab || null,
        created_at: n.createdAt,
      },
      { onConflict: 'id' }
    );
    if (error) {
      throw new Error(`Failed migrating notification ${n.id}: ${error.message}`);
    }
  }

  // 2. Users -> Auth + Profiles + Enrollments + Lesson Progress + Certificates + Opportunities
  const legacyToUuid = new Map<string, string>();
  const { data: listedAuth } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const authByEmail = new Map<string, string>();
  for (const au of listedAuth?.users || []) {
    if (au.email) authByEmail.set(au.email.toLowerCase(), au.id);
  }

  for (const u of users) {
    const email = u.email.trim().toLowerCase();
    let userId = authByEmail.get(email);

    if (!userId) {
      const { data: created, error: createErr } = await supabase.auth.admin.createUser({
        email,
        email_confirm: true,
        user_metadata: {
          full_name: u.fullName,
          phone: u.phone || null,
          lga: u.lga || 'Gusau',
        },
      });
      if (createErr || !created.user) {
        throw new Error(`Failed provisioning auth user ${email}: ${createErr?.message}`);
      }
      userId = created.user.id;
      authByEmail.set(email, userId);
    }

    legacyToUuid.set(u.id, userId);

    const { error: profErr } = await supabase.from('profiles').upsert(
      {
        id: userId,
        legacy_id: u.id,
        full_name: u.fullName,
        email,
        phone: u.phone || null,
        lga: u.lga || 'Gusau',
        bio: u.bio || '',
        avatar_url: u.avatar || 'preset:emerald',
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
        u.enrolledCourseIds.map((courseId) => ({ user_id: userId!, course_id: courseId })),
        { onConflict: 'user_id,course_id' }
      );
      if (error) throw new Error(`Failed migrating enrollments for ${email}: ${error.message}`);
    }

    const progressRows: Array<{ user_id: string; course_id: string; lesson_id: string }> = [];
    for (const [courseId, lessonIds] of Object.entries(u.completedLessonIds || {})) {
      for (const lessonId of lessonIds) {
        progressRows.push({ user_id: userId, course_id: courseId, lesson_id: lessonId });
      }
    }
    if (progressRows.length) {
      const { error } = await supabase
        .from('lesson_progress')
        .upsert(progressRows, { onConflict: 'user_id,course_id,lesson_id' });
      if (error) throw new Error(`Failed migrating lesson progress for ${email}: ${error.message}`);
    }

    if (u.certificates?.length) {
      const { error } = await supabase.from('certificates').upsert(
        u.certificates.map((cert) => ({
          user_id: userId!,
          course_id: cert.courseId,
          course_title: cert.courseTitle,
          category: cert.category,
          certificate_code: cert.certificateCode,
          issued_at: cert.issuedAt,
        })),
        { onConflict: 'user_id,course_id' }
      );
      if (error) throw new Error(`Failed migrating certificates for ${email}: ${error.message}`);
    }

    if (u.savedOpportunityIds?.length) {
      const { error } = await supabase.from('saved_opportunities').upsert(
        u.savedOpportunityIds.map((oppId) => ({ user_id: userId!, opportunity_id: oppId })),
        { onConflict: 'user_id,opportunity_id' }
      );
      if (error) throw new Error(`Failed migrating saved opportunities for ${email}: ${error.message}`);
    }

    if (u.appliedOpportunityIds?.length) {
      const { error } = await supabase.from('opportunity_applications').upsert(
        u.appliedOpportunityIds.map((oppId) => ({ user_id: userId!, opportunity_id: oppId })),
        { onConflict: 'user_id,opportunity_id' }
      );
      if (error) throw new Error(`Failed migrating applications for ${email}: ${error.message}`);
    }

    if (u.readNotificationIds?.length) {
      const { error } = await supabase.from('notification_reads').upsert(
        u.readNotificationIds.map((nid) => ({ user_id: userId!, notification_id: nid })),
        { onConflict: 'user_id,notification_id' }
      );
      if (error) throw new Error(`Failed migrating read notifications for ${email}: ${error.message}`);
    }
  }

  // 3. Community Posts, Replies, Likes & Reports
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

  console.log('Migration to Supabase PostgreSQL completed successfully.');
}

run().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
