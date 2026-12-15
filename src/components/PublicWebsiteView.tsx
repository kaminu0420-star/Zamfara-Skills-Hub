import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Globe,
  MapPin,
  Menu,
  Users,
  X,
} from 'lucide-react';
import { SKILL_CATEGORIES } from '../data/catalog.ts';
import type { Course, Opportunity, SkillCategory } from '../types.ts';
import { CategoryIcon, CourseCoverVisual, HubLogo } from './BrandMark.tsx';
import heroSkillsImage from '../assets/images/onboarding_skills_1796650708887.jpg';
import communityCareerImage from '../assets/images/onboarding_career_1796650709099.jpg';

export function PublicWebsiteView({
  courses,
  opportunities,
  onLogin,
  onGetStarted,
  onDemoLogin,
  onOpenWalkthrough,
  onOpenDesignStudio,
}: {
  courses: Course[];
  opportunities: Opportunity[];
  onLogin: () => void;
  onGetStarted: () => void;
  onDemoLogin: () => void;
  onOpenWalkthrough?: () => void;
  onOpenDesignStudio?: () => void;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedSkill, setSelectedSkill] = useState<SkillCategory | 'All'>('All');
  const [previewCourse, setPreviewCourse] = useState<Course | null>(null);
  const [previewOpp, setPreviewOpp] = useState<Opportunity | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (previewCourse) setPreviewCourse(null);
        if (previewOpp) setPreviewOpp(null);
        if (mobileMenuOpen) setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewCourse, previewOpp, mobileMenuOpen]);

  const navLinks = [
    { label: 'Home', href: '#home' },
    { label: 'About Us', href: '#about' },
    { label: 'Explore Skills', href: '#skills' },
    { label: 'Courses', href: '#courses' },
    { label: 'Opportunities', href: '#opportunities' },
    { label: 'Community', href: '#community' },
  ];

  const filteredCourses =
    selectedSkill === 'All'
      ? courses.slice(0, 6)
      : courses.filter((c) => c.category === selectedSkill);

  const scrollToSection = (href: string) => {
    setMobileMenuOpen(false);
    const id = href.replace('#', '');
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Sticky Website Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('#home');
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <HubLogo size={34} />
            <span className="font-display text-base font-bold tracking-tight text-[#05573C] sm:text-lg">
              Zamfara Skills Hub
            </span>
          </a>

          {/* Desktop Navigation Links */}
          <nav
            aria-label="Primary website navigation"
            className="hidden items-center gap-5 xl:gap-7 lg:flex"
          >
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(link.href);
                }}
                className="text-sm font-medium text-slate-700 hover:text-[#05573C] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Desktop Auth Actions */}
          <div className="hidden items-center gap-2.5 lg:flex shrink-0">
            <button
              type="button"
              onClick={onLogin}
              className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Login
            </button>
            <button
              type="button"
              onClick={onGetStarted}
              className="min-h-[42px] rounded-xl bg-[#05573C] px-5 text-sm font-semibold text-white hover:bg-[#044731] transition-colors whitespace-nowrap shrink-0"
            >
              Get Started
            </button>
          </div>

          {/* Mobile & Tablet Hamburger Trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-800 hover:bg-slate-50 lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile / Tablet Hamburger Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-lg lg:hidden">
            <nav aria-label="Mobile navigation" className="space-y-1">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection(link.href);
                  }}
                  className="flex min-h-[44px] items-center justify-between rounded-xl px-3 text-sm font-semibold text-slate-800 hover:bg-[#EFF7F2] hover:text-[#05573C]"
                >
                  <span>{link.label}</span>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </a>
              ))}
            </nav>
            <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onLogin();
                }}
                className="min-h-[46px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onGetStarted();
                }}
                className="min-h-[46px] rounded-xl bg-[#05573C] px-4 text-sm font-semibold text-white hover:bg-[#044731]"
              >
                Get Started
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section
        id="home"
        className="relative overflow-hidden bg-gradient-to-b from-sky-100/75 via-[#EFF7F2]/75 to-white"
      >
        <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-20">
          {/* Left Hero Copy */}
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold tracking-wide text-[#05573C] sm:text-sm">
              Zamfara State, Nigeria · Digital Skills & Career Platform
            </p>
            <h1 className="mt-3 font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-[#05573C] sm:text-5xl lg:text-[3.35rem] text-balance">
              Your Digital Skills, A Brighter{' '}
              <span className="relative inline-block">
                <span style={{ fontFamily: "'Caveat', cursive" }} className="text-[1.18em]">
                  Future
                </span>
                <svg
                  viewBox="0 0 180 14"
                  fill="none"
                  className="absolute -bottom-1 left-0 h-3 w-full"
                  aria-hidden="true"
                >
                  <path
                    d="M4 9.5C52 3.5 128 3.5 176 7"
                    stroke="#EAB308"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-700 sm:text-lg">
              Discover digital skills, access learning opportunities, and build the knowledge you
              need to prepare for tomorrow&apos;s digital world.
            </p>

            <div className="mt-8 flex flex-col gap-3 xs:flex-row xs:flex-wrap xs:items-center">
              <button
                type="button"
                onClick={onGetStarted}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-[#05573C] px-7 text-base font-semibold text-white shadow-sm hover:bg-[#044731] active:scale-[0.99] transition-all whitespace-nowrap"
              >
                <span>Get Started</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('#courses')}
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-[#05573C]/35 bg-white px-7 text-base font-semibold text-[#05573C] hover:bg-[#EFF7F2] transition-colors whitespace-nowrap"
              >
                <span>Explore Courses</span>
              </button>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
              <span>6 Digital Skill Tracks</span>
              <span aria-hidden="true">·</span>
              <span>Self-Paced Mobile & Desktop Learning</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onDemoLogin}
                className="font-semibold text-[#05573C] hover:underline"
              >
                Preview Demo Learner Portal
              </button>
              {onOpenWalkthrough && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={onOpenWalkthrough}
                    className="font-semibold text-slate-700 hover:text-[#05573C] hover:underline"
                  >
                    App Walkthrough
                  </button>
                </>
              )}
              {onOpenDesignStudio && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={onOpenDesignStudio}
                    className="font-semibold text-slate-700 hover:text-[#05573C] hover:underline"
                  >
                    Design Studio
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Right Hero Technology & Learning Visual (Below text on mobile, right on desktop) */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-lg">
              <img
                src={heroSkillsImage}
                alt="Young people in Zamfara learning digital design and programming together"
                referrerPolicy="no-referrer"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* About Us & SDG Alignment */}
      <section id="about" className="border-t border-slate-100 bg-slate-50 py-14 sm:py-20">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6">
              <p className="text-xs font-semibold text-[#05573C]">About Zamfara Skills Hub</p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
                Practical digital education built for youth across Zamfara State
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-600">
                Many aspiring students and young professionals face barriers to structured tech
                training and reliable career information. Zamfara Skills Hub brings beginner-friendly
                courses, progress tracking, peer mentorship, and verified job listings together in
                one lightweight platform designed to work smoothly even on mobile networks.
              </p>

              <div className="mt-6 grid grid-cols-3 gap-4 border-t border-slate-200 pt-6">
                <div>
                  <p className="font-mono text-2xl font-bold text-[#05573C] tabular-nums">6</p>
                  <p className="mt-0.5 text-xs text-slate-600">Core Skill Categories</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-bold text-[#05573C] tabular-nums">
                    {courses.length}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">Guided Courses</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-bold text-[#05573C] tabular-nums">14</p>
                  <p className="mt-0.5 text-xs text-slate-600">Zamfara LGAs Reached</p>
                </div>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-6">
              {[
                {
                  sdg: 'SDG 8',
                  title: 'Decent Work and Economic Growth',
                  desc: 'Connects practical digital skills directly to internships, entry-level roles, and local SME growth opportunities.',
                },
                {
                  sdg: 'SDG 4',
                  title: 'Quality Education',
                  desc: 'Delivers clear, structured lessons, knowledge checks, and rule-verified certificates accessible at your own pace.',
                },
                {
                  sdg: 'SDG 9',
                  title: 'Industry, Innovation and Infrastructure',
                  desc: 'Strengthens regional tech talent in UI/UX, web engineering, data analysis, and cybersecurity across Northern Nigeria.',
                },
              ].map((item) => (
                <div
                  key={item.sdg}
                  className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex h-11 w-14 shrink-0 items-center justify-center rounded-xl bg-[#EFF7F2] font-mono text-xs font-bold text-[#05573C]">
                    {item.sdg}
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Explore Digital Skills */}
      <section id="skills" className="bg-white py-14 sm:py-20">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-[#05573C]">Explore Skills</p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Six high-demand digital learning tracks
              </h2>
            </div>
            <p className="max-w-md text-sm text-slate-600">
              Select any skill category below to filter our structured courses and curriculum.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SKILL_CATEGORIES.map((cat) => {
              const active = selectedSkill === cat.name;
              return (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => {
                    setSelectedSkill(active ? 'All' : cat.name);
                    scrollToSection('#courses');
                  }}
                  className={`flex items-start gap-4 rounded-2xl border p-5 text-left transition-all ${
                    active
                      ? 'border-[#05573C] bg-[#EFF7F2]/60'
                      : 'border-slate-200 bg-white hover:border-[#05573C]/40 hover:bg-slate-50/70'
                  }`}
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EFF7F2] text-[#05573C]">
                    <CategoryIcon category={cat.name} className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-base font-bold text-slate-900">
                        {cat.name}
                      </h3>
                      <span className="text-xs text-slate-500 tabular-nums">
                        · {cat.courseCount} course{cat.courseCount > 1 ? 's' : ''}
                      </span>
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">{cat.shortDesc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Courses Section */}
      <section id="courses" className="border-t border-slate-100 bg-slate-50 py-14 sm:py-20">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-semibold text-[#05573C]">Courses</p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Start learning with step-by-step modules
              </h2>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={selectedSkill === 'All'}
                onClick={() => setSelectedSkill('All')}
                className={`min-h-[40px] rounded-xl px-4 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  selectedSkill === 'All'
                    ? 'bg-[#05573C] text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                All Courses
              </button>
              {SKILL_CATEGORIES.map((cat) => (
                <button
                  key={cat.name}
                  type="button"
                  role="tab"
                  aria-selected={selectedSkill === cat.name}
                  onClick={() => setSelectedSkill(cat.name)}
                  className={`min-h-[40px] rounded-xl px-4 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    selectedSkill === cat.name
                      ? 'bg-[#05573C] text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredCourses.map((course) => (
              <article
                key={course.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-shadow hover:shadow-sm"
              >
                <CourseCoverVisual course={course} className="h-44 w-full" />
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-medium text-[#05573C]">{course.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{course.level}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{course.duration}</span>
                  </div>
                  <h3 className="mt-1.5 font-display text-lg font-bold text-slate-900">
                    {course.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 line-clamp-2">
                    {course.description}
                  </p>
                  <p className="mt-3 text-xs text-slate-500">
                    Instructor: {course.instructor.name} · {course.lessons.length} Lessons
                  </p>

                  <div className="mt-auto pt-4 flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPreviewCourse(course)}
                      className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-900 hover:bg-slate-50 transition-colors"
                    >
                      Syllabus
                    </button>
                    <button
                      type="button"
                      onClick={onGetStarted}
                      className="min-h-[44px] flex-1 rounded-xl bg-[#05573C] px-4 text-sm font-semibold text-white hover:bg-[#044731] transition-colors"
                    >
                      Enroll Free
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Opportunities Section */}
      <section id="opportunities" className="bg-white py-14 sm:py-20">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-[#05573C]">Opportunities</p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Internships, jobs, fellowships & scholarships
              </h2>
            </div>
            <button
              type="button"
              onClick={onLogin}
              className="inline-flex min-h-[44px] items-center gap-1.5 self-start text-sm font-semibold text-[#05573C] hover:underline sm:self-auto"
            >
              <span>Sign in to save & apply</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {opportunities.slice(0, 6).map((opp) => (
              <article
                key={opp.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-sm"
              >
                <div>
                  <p className="text-xs text-slate-500">
                    <span className="font-semibold text-[#05573C]">{opp.type}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{opp.category}</span>
                  </p>
                  <h3 className="mt-1.5 font-display text-lg font-bold text-slate-900">
                    {opp.title}
                  </h3>
                  <p className="text-sm font-medium text-slate-700">{opp.organization}</p>
                  <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {opp.location}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Calendar className="h-3.5 w-3.5" />
                      Deadline {opp.deadline}
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-slate-600 line-clamp-2">{opp.description}</p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <span className="text-xs font-medium text-slate-700 truncate">
                    {opp.compensation || 'Verified listing'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewOpp(opp)}
                    className="min-h-[42px] rounded-xl border border-slate-300 px-3.5 text-xs font-semibold text-slate-900 hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    View Details
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Community Section */}
      <section id="community" className="border-t border-slate-100 bg-[#EFF7F2]/65 py-14 sm:py-20">
        <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
              <img
                src={communityCareerImage}
                alt="Tech learner presenting a prototype and collaborating with mentors"
                referrerPolicy="no-referrer"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-6">
            <p className="text-xs font-semibold text-[#05573C]">Tech Community</p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
              Learn alongside peers and mentors across Zamfara
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-700">
              Ask technical questions, share project milestones, join weekly Saturday study
              clinics in Gusau and Kaura Namoda, and collaborate in a moderated, respectful learner
              community.
            </p>

            <div className="mt-6 space-y-3 text-sm text-slate-800">
              <div className="flex items-center gap-3">
                <Users className="h-5 w-5 text-[#05573C] shrink-0" />
                <span>Peer Q&A threads with instructors and cohort mentors</span>
              </div>
              <div className="flex items-center gap-3">
                <BookOpen className="h-5 w-5 text-[#05573C] shrink-0" />
                <span>Course announcements and study clinic schedules</span>
              </div>
              <div className="flex items-center gap-3">
                <Briefcase className="h-5 w-5 text-[#05573C] shrink-0" />
                <span>Portfolio reviews and internship preparation guidance</span>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onGetStarted}
                className="min-h-[48px] rounded-xl bg-[#05573C] px-6 text-sm font-semibold text-white hover:bg-[#044731] transition-colors"
              >
                Create Free Account
              </button>
              <button
                type="button"
                onClick={onDemoLogin}
                className="min-h-[48px] rounded-xl border border-slate-300 bg-white px-6 text-sm font-semibold text-slate-900 hover:bg-slate-50 transition-colors"
              >
                Open Demo Learner Portal
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Professional Footer */}
      <footer className="border-t border-slate-200 bg-slate-950 py-12 text-slate-300">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2 lg:col-span-1">
              <div className="flex items-center gap-2.5">
                <div className="rounded-lg bg-white p-1">
                  <HubLogo size={26} />
                </div>
                <span className="font-display text-base font-bold text-white">
                  Zamfara Skills Hub
                </span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-400">
                Digital education, practical skill tracks, and career pathways for young people in
                Zamfara State, Nigeria.
              </p>
            </div>

            <div>
              <h3 className="font-display text-xs font-semibold text-white">Platform</h3>
              <ul className="mt-3 space-y-2 text-xs">
                {navLinks.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      onClick={(e) => {
                        e.preventDefault();
                        scrollToSection(link.href);
                      }}
                      className="hover:text-white transition-colors"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-display text-xs font-semibold text-white">SDG Alignment</h3>
              <ul className="mt-3 space-y-2 text-xs text-slate-400">
                <li>SDG 8 · Decent Work & Economic Growth</li>
                <li>SDG 4 · Quality Education</li>
                <li>SDG 9 · Industry, Innovation & Infrastructure</li>
              </ul>
            </div>

            <div>
              <h3 className="font-display text-xs font-semibold text-white">Contact</h3>
              <ul className="mt-3 space-y-2 text-xs text-slate-400">
                <li className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  <span>Gusau, Zamfara State, Nigeria</span>
                </li>
                <li className="flex items-center gap-2">
                  <Globe className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  <span>support@zamfaraskills.ng</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} Zamfara Skills Hub. All rights reserved.</p>
            <div className="flex flex-wrap items-center gap-4">
              {onOpenDesignStudio && (
                <button type="button" onClick={onOpenDesignStudio} className="hover:text-slate-300">
                  Design Studio
                </button>
              )}
              {onOpenWalkthrough && (
                <button type="button" onClick={onOpenWalkthrough} className="hover:text-slate-300">
                  App Walkthrough
                </button>
              )}
              <button type="button" onClick={onLogin} className="hover:text-slate-300">
                Learner Login
              </button>
              <button type="button" onClick={onGetStarted} className="hover:text-slate-300">
                Register
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Course Syllabus Preview Modal */}
      {previewCourse && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Course syllabus preview"
        >
          <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl sm:rounded-2xl">
            <div className="relative">
              <CourseCoverVisual course={previewCourse} className="h-44 w-full" />
              <button
                type="button"
                onClick={() => setPreviewCourse(null)}
                aria-label="Close syllabus"
                className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-800 shadow-sm"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <p className="text-xs font-medium text-[#05573C]">
                {previewCourse.category} · {previewCourse.level} · {previewCourse.duration}
              </p>
              <h3 className="font-display text-xl font-bold text-slate-900">
                {previewCourse.title}
              </h3>
              <p className="text-sm text-slate-600">{previewCourse.description}</p>
              <div>
                <p className="font-display text-sm font-bold text-slate-900">
                  Included Lessons ({previewCourse.lessons.length})
                </p>
                <ul className="mt-2 space-y-2">
                  {previewCourse.lessons.map((l, idx) => (
                    <li
                      key={l.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                    >
                      <span className="font-medium text-slate-900">
                        {idx + 1}. {l.title}
                      </span>
                      <span className="text-xs text-slate-500 tabular-nums">
                        {l.durationMinutes} min
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              {previewCourse.certificationEnabled && (
                <div className="flex items-center gap-2.5 rounded-xl bg-[#EFF7F2] p-3.5 text-xs text-[#05573C]">
                  <Award className="h-4 w-4 shrink-0" />
                  <span>{previewCourse.certificationRule}</span>
                </div>
              )}
            </div>
            <div className="border-t border-slate-200 p-4 sm:px-6">
              <button
                type="button"
                onClick={() => {
                  setPreviewCourse(null);
                  onGetStarted();
                }}
                className="min-h-[48px] w-full rounded-xl bg-[#05573C] px-5 text-sm font-semibold text-white hover:bg-[#044731]"
              >
                Create Account to Enroll Free
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Opportunity Preview Modal */}
      {previewOpp && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Opportunity details"
        >
          <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl sm:rounded-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 p-5">
              <div>
                <p className="text-xs font-semibold text-[#05573C]">
                  {previewOpp.type} · {previewOpp.category}
                </p>
                <h3 className="mt-1 font-display text-xl font-bold text-slate-900">
                  {previewOpp.title}
                </h3>
                <p className="text-sm text-slate-600">
                  {previewOpp.organization} · {previewOpp.location}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpp(null)}
                aria-label="Close opportunity details"
                className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <p className="text-sm leading-relaxed text-slate-700">{previewOpp.description}</p>
              <div>
                <p className="font-display text-sm font-bold text-slate-900">Requirements</p>
                <ul className="mt-2 space-y-1.5">
                  {previewOpp.requirements.map((req) => (
                    <li key={req} className="flex items-start gap-2 text-sm text-slate-700">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#05573C]" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <p className="text-xs text-slate-500 tabular-nums">
                Application deadline: {previewOpp.deadline}
              </p>
            </div>
            <div className="border-t border-slate-200 p-4 sm:px-6">
              <button
                type="button"
                onClick={() => {
                  setPreviewOpp(null);
                  onGetStarted();
                }}
                className="min-h-[48px] w-full rounded-xl bg-[#05573C] px-5 text-sm font-semibold text-white hover:bg-[#044731]"
              >
                Sign Up to Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
