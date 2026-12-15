import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Code2,
  Compass,
  Layout,
  Lock,
  Monitor,
  Palette,
  Smartphone,
  Tablet,
  Type,
  Users,
} from 'lucide-react';
import { HubLogo, CategoryIcon } from './BrandMark.tsx';
import type { SkillCategory } from '../types.ts';

type StudioPageId =
  | 'cover'
  | 'design-system'
  | 'user-flow'
  | 'wireframes'
  | 'mobile'
  | 'tablet'
  | 'desktop'
  | 'prototype'
  | 'handoff';

const STUDIO_PAGES: Array<{ id: StudioPageId; index: string; label: string }> = [
  { id: 'cover', index: '01', label: 'Cover & Overview' },
  { id: 'design-system', index: '02', label: 'Design System' },
  { id: 'user-flow', index: '03', label: 'User Flow' },
  { id: 'wireframes', index: '04', label: 'Wireframes' },
  { id: 'mobile', index: '05', label: 'Mobile Screens' },
  { id: 'tablet', index: '06', label: 'Tablet Layout' },
  { id: 'desktop', index: '07', label: 'Desktop Layout' },
  { id: 'prototype', index: '08', label: 'Interactive Prototype' },
  { id: 'handoff', index: '09', label: 'Developer Handoff' },
];

const COLOR_TOKENS = [
  {
    name: 'Primary Dark Green',
    hex: '#05573C',
    role: 'Primary actions, headers, active nav states, brand identity',
    swatch: 'bg-[#05573C]',
    textOn: 'text-white',
  },
  {
    name: 'Soft Green Tint',
    hex: '#EFF7F2',
    role: 'Input fills, active highlights, secondary containers',
    swatch: 'bg-[#EFF7F2] border border-slate-200',
    textOn: 'text-[#05573C]',
  },
  {
    name: 'Supporting Light Blue',
    hex: '#E0F2FE',
    role: 'Hero atmospheric surfaces and illustration backdrops',
    swatch: 'bg-sky-100 border border-slate-200',
    textOn: 'text-slate-900',
  },
  {
    name: 'Clean Canvas White',
    hex: '#FFFFFF',
    role: 'Primary cards, forms, and high-legibility content surfaces',
    swatch: 'bg-white border border-slate-200',
    textOn: 'text-slate-900',
  },
  {
    name: 'Accent Yellow',
    hex: '#EAB308',
    role: 'Brand star, hero underline accents, subtle highlights',
    swatch: 'bg-[#EAB308]',
    textOn: 'text-slate-950',
  },
  {
    name: 'Neutral Surface Slate',
    hex: '#F8FAFC',
    role: 'App shell backdrop and secondary table/section fields',
    swatch: 'bg-slate-50 border border-slate-200',
    textOn: 'text-slate-900',
  },
];

const SCREEN_INVENTORY: Array<{
  num: string;
  name: string;
  group: string;
  target: 'splash' | 'onboarding' | 'login' | 'register' | 'forgot' | 'demo';
  note: string;
}> = [
  { num: '01', name: 'Splash Screen', group: 'Entry', target: 'splash', note: 'Brand logo, tagline, Get Started CTA' },
  { num: '02', name: 'Onboarding Screen 1', group: 'Entry', target: 'onboarding', note: 'Learn in-demand digital skills' },
  { num: '03', name: 'Onboarding Screen 2', group: 'Entry', target: 'onboarding', note: 'Access training & job opportunities' },
  { num: '04', name: 'Onboarding Screen 3', group: 'Entry', target: 'onboarding', note: 'Grow your future & track progress' },
  { num: '05', name: 'Login Screen', group: 'Auth', target: 'login', note: 'Email/phone + password with visibility toggle' },
  { num: '06', name: 'Registration Screen', group: 'Auth', target: 'register', note: 'Full name, email, phone, password' },
  { num: '07', name: 'Forgot Password Screen', group: 'Auth', target: 'forgot', note: 'Reset code request & password recovery' },
  { num: '08', name: 'Profile Setup Screen', group: 'Auth', target: 'register', note: 'Zamfara LGA, interests, and learning goal' },
  { num: '09', name: 'Home Dashboard', group: 'Core App', target: 'demo', note: 'Welcome, search, progress, recommendations, announcements' },
  { num: '10', name: 'Explore Skills Screen', group: 'Core App', target: 'demo', note: '6 digital skill tracks with category filtering' },
  { num: '11', name: 'Course Categories Screen', group: 'Core App', target: 'demo', note: 'Filterable catalog across 6 categories' },
  { num: '12', name: 'Course Details Screen', group: 'Learning', target: 'demo', note: 'Overview, objectives, syllabus, instructor' },
  { num: '13', name: 'Course Enrollment Screen', group: 'Learning', target: 'demo', note: 'One-tap free enrollment confirmation' },
  { num: '14', name: 'My Learning Screen', group: 'Learning', target: 'demo', note: 'Enrolled courses, completion status, certificates' },
  { num: '15', name: 'Learning Content Screen', group: 'Learning', target: 'demo', note: 'Lesson reading/video highlights & quiz check' },
  { num: '16', name: 'Learning Progress Screen', group: 'Learning', target: 'demo', note: 'Lesson check-offs and percentage progress bars' },
  { num: '17', name: 'Job & Internship Opportunities', group: 'Career', target: 'demo', note: 'Filterable jobs, internships, fellowships, scholarships' },
  { num: '18', name: 'Opportunity Details Screen', group: 'Career', target: 'demo', note: 'Requirements, deadline, application instructions' },
  { num: '19', name: 'Community Screen', group: 'Community', target: 'demo', note: 'Learner discussions, announcements, peer Q&A' },
  { num: '20', name: 'Notifications Screen', group: 'Core App', target: 'demo', note: 'Course updates, reminders, opportunities drawer' },
  { num: '21', name: 'User Profile Screen', group: 'Account', target: 'demo', note: 'Avatar, personal info, LGA, interests, achievements' },
  { num: '22', name: 'Settings Screen', group: 'Account', target: 'demo', note: 'Edit profile, password, notification prefs, help, logout' },
];

const WIREFRAME_ASSETS = [
  { src: '/assets/aistudio/G1_f3ee459d.png', label: 'Splash Wireframe' },
  { src: '/assets/aistudio/G2_f7510870.png', label: 'Onboarding 1 — Build Skills' },
  { src: '/assets/aistudio/G3_9bb79fb2.png', label: 'Onboarding 2 — Opportunities' },
  { src: '/assets/aistudio/G4_b6630e99.png', label: 'Onboarding 3 — Grow Future' },
  { src: '/assets/aistudio/G5_545f0cb5.png', label: 'Login Wireframe' },
  { src: '/assets/aistudio/G7_5e589f00.png', label: 'Sign Up Wireframe' },
  { src: '/assets/aistudio/Group_112_88792212.png', label: 'Home Dashboard Wireframe' },
  { src: '/assets/aistudio/Group_110_720aaf07.png', label: 'Courses List Wireframe' },
  { src: '/assets/aistudio/Group_115_87cd753d.png', label: 'Job Listings Wireframe' },
];

const HIFI_ASSETS = [
  { src: '/assets/aistudio/F1_19c27bbd.png', label: 'Splash Screen (F1)' },
  { src: '/assets/aistudio/F2_0a1308ea.png', label: 'Onboarding 1 (F2)' },
  { src: '/assets/aistudio/F3_2403427b.png', label: 'Onboarding 2 (F3)' },
  { src: '/assets/aistudio/Frame_109_93a8f953.png', label: 'Auth Entry' },
  { src: '/assets/aistudio/Group_54_0121b780.png', label: 'Welcome Back (Login)' },
  { src: '/assets/aistudio/Group_96_8e485679.png', label: 'Create Account' },
  { src: '/assets/aistudio/Group_107_f37d18c8.png', label: 'Forgot Password' },
];

const JOURNEYS = [
  {
    title: 'Registration Journey',
    steps: ['Splash Screen', 'Onboarding (1–3)', 'Sign Up', 'Profile Setup', 'Home Dashboard'],
    ctaLabel: 'Run Registration Flow',
    target: 'splash' as const,
  },
  {
    title: 'Login Journey',
    steps: ['Splash Screen', 'Login', 'Home Dashboard'],
    ctaLabel: 'Open Login Screen',
    target: 'login' as const,
  },
  {
    title: 'Learning Journey',
    steps: ['Dashboard', 'Explore Skills', 'Course Details', 'Enroll', 'Start Learning', 'Track Progress'],
    ctaLabel: 'Launch Learner Portal',
    target: 'demo' as const,
  },
  {
    title: 'Career Journey',
    steps: ['Dashboard', 'Opportunities', 'Opportunity Details', 'Application Instructions'],
    ctaLabel: 'Explore Opportunities',
    target: 'demo' as const,
  },
];

const SKILL_LIST: SkillCategory[] = [
  'UI/UX Design',
  'Web Development',
  'Graphic Design',
  'Data Analysis',
  'Digital Marketing',
  'Cybersecurity',
];

export function DesignStudioView({
  onBackToWebsite,
  onLaunchTarget,
}: {
  onBackToWebsite: () => void;
  onLaunchTarget: (target: 'splash' | 'onboarding' | 'login' | 'register' | 'forgot' | 'demo') => void;
}) {
  const [activePage, setActivePage] = useState<StudioPageId>('cover');

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Compact Sticky Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToWebsite}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Site</span>
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <HubLogo size={26} />
              <span className="truncate font-display text-sm font-bold text-[#05573C] sm:text-base">
                Zamfara Skills Hub — Design Studio
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onLaunchTarget('demo')}
            className="min-h-[38px] rounded-xl bg-[#05573C] px-4 text-xs font-semibold text-white hover:bg-[#044731] whitespace-nowrap shrink-0"
          >
            Open Live App
          </button>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1440px] flex-col lg:flex-row">
        {/* 9-Page Organization Sidebar */}
        <aside className="border-b border-slate-200 bg-white lg:min-h-[calc(100vh-3.5rem)] lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
          <nav
            aria-label="Design studio pages"
            className="flex gap-1.5 overflow-x-auto no-scrollbar p-3 lg:flex-col lg:p-4"
          >
            {STUDIO_PAGES.map((page) => {
              const active = activePage === page.id;
              return (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => setActivePage(page.id)}
                  className={`flex min-h-[42px] items-center gap-2.5 rounded-xl px-3.5 py-2 text-left text-xs font-semibold whitespace-nowrap transition-colors shrink-0 lg:w-full ${
                    active
                      ? 'bg-[#05573C] text-white'
                      : 'text-slate-700 hover:bg-[#EFF7F2] hover:text-[#05573C]'
                  }`}
                >
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      active ? 'text-amber-300' : 'text-slate-400'
                    }`}
                  >
                    {page.index}
                  </span>
                  <span>{page.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Active Page Canvas */}
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          {activePage === 'cover' && (
            <div className="space-y-6">
              <section className="overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-[#EFF7F2] via-white to-sky-50 p-6 sm:p-10">
                <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
                  <div className="lg:col-span-7 space-y-4">
                    <div className="flex items-center gap-3">
                      <HubLogo size={52} />
                      <div>
                        <p className="font-display text-2xl font-extrabold text-[#05573C]">
                          Zamfara Skills Hub
                        </p>
                        <p className="text-xs font-medium text-slate-600">
                          Digital Learning & Career Development Platform
                        </p>
                      </div>
                    </div>
                    <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl text-balance">
                      Organized 9-Page UI/UX System & Interactive Prototype
                    </h1>
                    <p className="max-w-2xl text-sm leading-relaxed text-slate-700 sm:text-base">
                      Built directly around the original Zamfara Skills Hub brand identity and
                      attached Figma wireframes and mockups, supporting SDG 8 (Decent Work and
                      Economic Growth), SDG 4, and SDG 9 across mobile, tablet, and desktop.
                    </p>
                    <div className="flex flex-wrap gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => onLaunchTarget('splash')}
                        className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#05573C] px-5 text-sm font-semibold text-white hover:bg-[#044731]"
                      >
                        <span>Start App Walkthrough</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setActivePage('design-system')}
                        className="min-h-[46px] rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-900 hover:bg-slate-50"
                      >
                        Inspect Design System
                      </button>
                    </div>
                  </div>
                  <div className="lg:col-span-5">
                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                      <img
                        src="/assets/aistudio/thumbnail_9fcd69cc.png"
                        alt="Zamfara Skills Hub project overview banner"
                        className="w-full object-cover"
                      />
                    </div>
                  </div>
                </div>
              </section>

              <section className="grid gap-4 sm:grid-cols-3">
                {[
                  { label: 'Organized Pages', value: '09', desc: 'Cover to Developer Handoff' },
                  { label: 'Core App Screens', value: '22', desc: 'Splash, Auth, Learning, Career, Settings' },
                  { label: 'Digital Skill Tracks', value: '06', desc: 'UI/UX, Web, Graphic, Data, Marketing, Security' },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-slate-200 bg-white p-5"
                  >
                    <p className="text-xs text-slate-500">{stat.label}</p>
                    <p className="mt-1 font-mono text-2xl font-bold text-[#05573C] tabular-nums">
                      {stat.value}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">{stat.desc}</p>
                  </div>
                ))}
              </section>
            </div>
          )}

          {activePage === 'design-system' && (
            <div className="space-y-8">
              <div>
                <p className="text-xs font-semibold text-[#05573C]">Page 02 · Design System</p>
                <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
                  Color Tokens, Typography, Spacing & Components
                </h1>
              </div>

              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <Palette className="h-4 w-4 text-[#05573C]" />
                  <h2 className="font-display text-lg font-bold text-slate-900">Brand Palette</h2>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {COLOR_TOKENS.map((c) => (
                    <div
                      key={c.hex}
                      className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
                    >
                      <div className={`flex h-20 items-end justify-between p-3.5 ${c.swatch} ${c.textOn}`}>
                        <span className="font-mono text-xs font-semibold">{c.hex}</span>
                      </div>
                      <div className="p-4">
                        <p className="font-display text-sm font-bold text-slate-900">{c.name}</p>
                        <p className="mt-1 text-xs text-slate-600">{c.role}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <Type className="h-4 w-4 text-[#05573C]" />
                  <h2 className="font-display text-lg font-bold text-slate-900">Typography Scale</h2>
                </div>
                <div className="divide-y divide-slate-100">
                  {[
                    { role: 'Display / Hero', spec: 'Plus Jakarta Sans · Bold · 32–48px', sample: 'Your Digital Skills, A Brighter Future', cls: 'font-display text-2xl font-bold text-[#05573C]' },
                    { role: 'Section Heading', spec: 'Plus Jakarta Sans · Bold · 20–28px', sample: 'Explore High-Demand Digital Tracks', cls: 'font-display text-xl font-bold text-slate-900' },
                    { role: 'Body Copy', spec: 'DM Sans · Regular · 15–16px / 1.6', sample: 'Discover digital skills, monitor learning progress, and explore career opportunities.', cls: 'text-sm text-slate-700' },
                    { role: 'Data / Progress Metrics', spec: 'IBM Plex Mono · Tabular Numerals', sample: '68% Complete · 06 Tracks · 14 LGAs', cls: 'font-mono text-sm font-semibold text-slate-900 tabular-nums' },
                  ].map((t) => (
                    <div key={t.role} className="grid gap-2 py-4 sm:grid-cols-12 sm:items-center">
                      <div className="sm:col-span-4">
                        <p className="text-sm font-semibold text-slate-900">{t.role}</p>
                        <p className="text-xs text-slate-500">{t.spec}</p>
                      </div>
                      <p className={`sm:col-span-8 ${t.cls}`}>{t.sample}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                  <h2 className="font-display text-lg font-bold text-slate-900">Buttons & Inputs</h2>
                  <div className="flex flex-wrap gap-3">
                    <button type="button" className="min-h-[44px] rounded-xl bg-[#05573C] px-5 text-sm font-semibold text-white">
                      Primary Action
                    </button>
                    <button type="button" className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-900">
                      Secondary
                    </button>
                    <button type="button" className="min-h-[44px] rounded-xl bg-[#EFF7F2] px-5 text-sm font-semibold text-[#05573C]">
                      Soft Highlight
                    </button>
                  </div>
                  <div className="space-y-3 pt-2">
                    <input
                      type="text"
                      readOnly
                      value="Email or phone input field"
                      aria-label="Sample input field"
                      className="min-h-[48px] w-full rounded-xl border border-[#05573C]/50 bg-[#EFF7F2] px-4 text-sm text-slate-800"
                    />
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                      Spacing scale: 4px · 8px · 12px · 16px · 24px · 32px · Minimum touch target: 44px
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                  <h2 className="font-display text-lg font-bold text-slate-900">Skill Category Icons</h2>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {SKILL_LIST.map((cat) => (
                      <div
                        key={cat}
                        className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EFF7F2] text-[#05573C]">
                          <CategoryIcon category={cat} className="h-4 w-4" />
                        </div>
                        <span className="text-xs font-semibold text-slate-800">{cat}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          )}

          {activePage === 'user-flow' && (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold text-[#05573C]">Page 03 · User Flow</p>
                <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
                  Core Learner Journeys
                </h1>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                {JOURNEYS.map((j) => (
                  <div
                    key={j.title}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6"
                  >
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900">{j.title}</h2>
                      <ol className="mt-4 space-y-2">
                        {j.steps.map((step, idx) => (
                          <li key={step} className="flex items-center gap-3 text-sm text-slate-700">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EFF7F2] font-mono text-xs font-bold text-[#05573C] tabular-nums">
                              {idx + 1}
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                    <button
                      type="button"
                      onClick={() => onLaunchTarget(j.target)}
                      className="mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#05573C] px-4 text-sm font-semibold text-white hover:bg-[#044731]"
                    >
                      <span>{j.ctaLabel}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activePage === 'wireframes' && (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold text-[#05573C]">Page 04 · Low-Fidelity Wireframes</p>
                <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
                  Original Figma Wireframes
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Preserved reference wireframes from the initial Zamfara Skills Hub Figma file.
                </p>
              </div>
              <div className="grid gap-4 xs:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {WIREFRAME_ASSETS.map((wf) => (
                  <figure
                    key={wf.src}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
                  >
                    <div className="aspect-[9/16] bg-slate-100 p-2">
                      <img
                        src={wf.src}
                        alt={wf.label}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <figcaption className="border-t border-slate-100 px-3 py-2.5 text-xs font-semibold text-slate-700">
                      {wf.label}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          )}

          {activePage === 'mobile' && (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold text-[#05573C]">Page 05 · High-Fidelity Mobile Designs</p>
                <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
                  22-Screen Inventory & Original Mockups
                </h1>
              </div>

              <div className="grid gap-4 xs:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {HIFI_ASSETS.map((asset) => (
                  <figure
                    key={asset.src}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
                  >
                    <div className="aspect-[9/16] bg-slate-100 p-2">
                      <img
                        src={asset.src}
                        alt={asset.label}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <figcaption className="border-t border-slate-100 px-3 py-2.5 text-xs font-semibold text-slate-700">
                      {asset.label}
                    </figcaption>
                  </figure>
                ))}
              </div>

              <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
                <div className="border-b border-slate-100 px-5 py-4">
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Complete 22-Screen Checklist
                  </h2>
                </div>
                <div className="divide-y divide-slate-100">
                  {SCREEN_INVENTORY.map((scr) => (
                    <div
                      key={scr.num}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums">
                          {scr.num}
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900">{scr.name}</p>
                          <p className="text-xs text-slate-500">
                            {scr.group} · {scr.note}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onLaunchTarget(scr.target)}
                        className="min-h-[36px] rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-[#05573C] hover:bg-[#EFF7F2] whitespace-nowrap shrink-0"
                      >
                        Open Screen
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {activePage === 'tablet' && (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold text-[#05573C]">Page 06 · Tablet Designs</p>
                <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
                  Adaptive Two-Column Tablet Layout (768px–1023px)
                </h1>
              </div>
              <div className="grid gap-5 md:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
                  <div className="flex items-center gap-2 text-[#05573C]">
                    <Tablet className="h-5 w-5" />
                    <h2 className="font-display text-base font-bold text-slate-900">Navigation Rail</h2>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-600">
                    Switches automatically from the mobile bottom tab bar to a compact 80px left
                    navigation rail so portrait and landscape tablets keep maximum content width.
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
                  <div className="flex items-center gap-2 text-[#05573C]">
                    <Layout className="h-5 w-5" />
                    <h2 className="font-display text-base font-bold text-slate-900">Two-Column Card Grids</h2>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-600">
                    Recommended courses, digital skill categories, opportunities, and community
                    announcements arrange in balanced 2-column grids with consistent 20–24px gutters.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activePage === 'desktop' && (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold text-[#05573C]">Page 07 · Desktop Designs</p>
                <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
                  Full Multi-Column Desktop Experience (1024px–1440px+)
                </h1>
              </div>
              <div className="grid gap-5 md:grid-cols-3">
                {[
                  {
                    icon: Monitor,
                    title: 'Persistent Sidebar',
                    desc: '256px left sidebar displays primary tabs, Tech Community shortcut, and learner progress context.',
                  },
                  {
                    icon: Compass,
                    title: '3-Column Catalog',
                    desc: 'Course cards and opportunity listings expand cleanly into 3-column rows inside a 1440px max container.',
                  },
                  {
                    icon: Users,
                    title: 'Split Focus Views',
                    desc: 'Auth screens, Popular Skills vs. Latest Opportunities, and Profile/Settings use balanced 2-column splits.',
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3"
                    >
                      <Icon className="h-5 w-5 text-[#05573C]" />
                      <h2 className="font-display text-base font-bold text-slate-900">{item.title}</h2>
                      <p className="text-sm leading-relaxed text-slate-600">{item.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activePage === 'prototype' && (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold text-[#05573C]">Page 08 · Interactive Prototype</p>
                <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
                  Launch Live Screens & Flows
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Every screen below is interactive with working navigation, state transitions, and forms.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  { icon: Smartphone, title: 'Splash Screen', desc: 'Open the full-screen branded welcome experience.', target: 'splash' as const },
                  { icon: ArrowRight, title: 'Onboarding (3 Slides)', desc: 'Step through Skills, Opportunities, and Future.', target: 'onboarding' as const },
                  { icon: Lock, title: 'Login Screen', desc: 'Test email/phone login with password toggle.', target: 'login' as const },
                  { icon: CheckCircle2, title: 'Registration Screen', desc: 'Create a learner account and set up profile.', target: 'register' as const },
                  { icon: Lock, title: 'Forgot Password', desc: 'Walk through password reset instructions.', target: 'forgot' as const },
                  { icon: Monitor, title: 'Demo Learner Portal', desc: 'Explore dashboard, courses, progress, jobs, community & settings.', target: 'demo' as const },
                ].map((card) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.title}
                      type="button"
                      onClick={() => onLaunchTarget(card.target)}
                      className="flex flex-col items-start rounded-2xl border border-slate-200 bg-white p-5 text-left hover:border-[#05573C]/50 hover:bg-[#EFF7F2]/30 transition-colors"
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF7F2] text-[#05573C]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h2 className="mt-3 font-display text-base font-bold text-slate-900">
                        {card.title}
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">{card.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activePage === 'handoff' && (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold text-[#05573C]">Page 09 · Developer Handoff</p>
                <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
                  Breakpoints, Accessibility & UI States
                </h1>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
                  <div className="flex items-center gap-2 text-[#05573C]">
                    <Code2 className="h-5 w-5" />
                    <h2 className="font-display text-base font-bold text-slate-900">Responsive Breakpoints</h2>
                  </div>
                  <div className="divide-y divide-slate-100 text-sm">
                    {[
                      { bp: 'xs', width: '375px', layout: 'Single-column mobile, bottom 5-tab bar' },
                      { bp: 'md', width: '768px', layout: '2-column grids, compact 80px left rail' },
                      { bp: 'lg', width: '1024px', layout: '3-column catalogs, 256px sidebar' },
                      { bp: '2xl', width: '1440px', layout: 'Max-width centered app & website shell' },
                    ].map((row) => (
                      <div key={row.bp} className="flex items-center justify-between gap-4 py-2.5">
                        <span className="font-mono text-xs font-semibold text-[#05573C]">{row.bp} · {row.width}</span>
                        <span className="text-xs text-slate-600 text-right">{row.layout}</span>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
                  <h2 className="font-display text-base font-bold text-slate-900">Quality & State Checklist</h2>
                  <ul className="space-y-2 text-sm text-slate-700">
                    {[
                      'WCAG AA contrast across dark green, white, and soft green surfaces',
                      'Visible focus-visible rings on all interactive elements',
                      'Minimum 44px touch targets on mobile controls',
                      'Tabular numerals on progress percentages and counts',
                      'Explicit empty, loading, error, and success states across forms & views',
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#05573C]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
