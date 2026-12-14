import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import dotenv from 'dotenv';
import { COURSES, OPPORTUNITIES, SKILL_CATEGORIES } from '../src/data/catalog.ts';

dotenv.config();

function verifyMigrationFiles() {
  const migrationsDir = path.resolve(process.cwd(), 'supabase', 'migrations');
  const expected = [
    '0001_initial_schema.sql',
    '0002_rls_and_functions.sql',
    '0003_storage_buckets.sql',
    '0004_seed_catalog_and_community.sql',
  ];
  for (const file of expected) {
    const full = path.join(migrationsDir, file);
    assert.ok(fs.existsSync(full), `Missing migration file: ${file}`);
  }

  const schemaSql = fs.readFileSync(path.join(migrationsDir, '0001_initial_schema.sql'), 'utf8');
  const requiredTables = [
    'profiles',
    'courses',
    'course_modules',
    'enrollments',
    'lesson_progress',
    'certificates',
    'opportunities',
    'saved_opportunities',
    'notifications',
    'ai_conversations',
    'ai_messages',
  ];
  for (const table of requiredTables) {
    assert.ok(
      schemaSql.includes(`CREATE TABLE IF NOT EXISTS public.${table}`),
      `Missing table definition in 0001_initial_schema.sql: ${table}`
    );
  }

  const rlsSql = fs.readFileSync(path.join(migrationsDir, '0002_rls_and_functions.sql'), 'utf8');
  for (const table of requiredTables) {
    assert.ok(
      rlsSql.includes(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`),
      `RLS not enabled for table: ${table}`
    );
  }

  const storageSql = fs.readFileSync(path.join(migrationsDir, '0003_storage_buckets.sql'), 'utf8');
  for (const bucket of ['profile-pictures', 'course-thumbnails', 'learning-materials', 'certificates']) {
    assert.ok(storageSql.includes(`'${bucket}'`), `Missing Storage bucket in 0003: ${bucket}`);
  }
}

function verifyCatalogAndLegacyData() {
  assert.ok(SKILL_CATEGORIES.length === 6, 'Expected 6 skill categories.');
  assert.ok(COURSES.length >= 6, 'Expected seeded courses.');
  for (const course of COURSES) {
    assert.ok(course.lessons.length > 0, `Course ${course.id} must have modules.`);
  }
  const oppTypes = new Set(OPPORTUNITIES.map((o) => o.type));
  for (const expectedType of ['Internship', 'Employment', 'Fellowship', 'Training Programme', 'Scholarship']) {
    assert.ok(oppTypes.has(expectedType as (typeof OPPORTUNITIES)[number]['type']), `Missing opportunity type ${expectedType}`);
  }

  const jsonPath = path.resolve(process.cwd(), 'data', 'hub-store.json');
  assert.ok(fs.existsSync(jsonPath), 'Legacy data/hub-store.json must remain preserved on disk.');
  const store = JSON.parse(fs.readFileSync(jsonPath, 'utf8')) as {
    users?: Array<{ email: string }>;
  };
  assert.ok(
    store.users?.some((u) => u.email.toLowerCase() === 'kaminu0420@gmail.com'),
    'Expected existing learner record kaminu0420@gmail.com in hub-store.json.'
  );
}

function verifyBundleContainsNoSecrets() {
  const distDir = path.resolve(process.cwd(), 'dist');
  if (!fs.existsSync(distDir)) {
    console.log('Skipping dist/ secret scan because dist/ has not been built yet.');
    return;
  }
  const assetsDir = path.join(distDir, 'assets');
  if (!fs.existsSync(assetsDir)) return;
  for (const file of fs.readdirSync(assetsDir)) {
    if (!file.endsWith('.js')) continue;
    const content = fs.readFileSync(path.join(assetsDir, file), 'utf8');
    assert.ok(!content.includes('SUPABASE_SERVICE_ROLE_KEY'), `Secret leak found in ${file}: SUPABASE_SERVICE_ROLE_KEY`);
    assert.ok(!content.includes('GEMINI_API_KEY'), `Secret leak found in ${file}: GEMINI_API_KEY`);
    assert.ok(!content.includes('DEMO_LEARNER_PASSWORD'), `Secret leak found in ${file}: DEMO_LEARNER_PASSWORD`);
    assert.ok(!/sb_secret_[A-Za-z0-9_]{8,}/.test(content), `Real secret key leak found in ${file}`);
    const secretVal = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
    if (secretVal) {
      assert.ok(
        !content.includes(secretVal),
        `Service role / secret key value leaked in ${file}`
      );
    }
    if (process.env.DEMO_LEARNER_PASSWORD) {
      assert.ok(
        !content.includes(process.env.DEMO_LEARNER_PASSWORD),
        `Demo learner password leaked in ${file}`
      );
    }
    if (process.env.GEMINI_API_KEY) {
      assert.ok(
        !content.includes(process.env.GEMINI_API_KEY),
        `Gemini API key value leaked in ${file}`
      );
    }
  }
}

verifyMigrationFiles();
verifyCatalogAndLegacyData();
verifyBundleContainsNoSecrets();
console.log('All local schema, RLS, catalog, legacy preservation, and secret-safety checks passed.');
