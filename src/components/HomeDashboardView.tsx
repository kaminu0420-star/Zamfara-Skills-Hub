import { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  ChevronRight,
  Compass,
  Megaphone,
  Search,
  Users,
  X,
} from 'lucide-react';
import { SKILL_CATEGORIES } from '../data/catalog.ts';
import type { AppTab, Course, Opportunity, SkillCategory, UserProfile } from '../types.ts';
import { AvatarBadge, CategoryIcon, CourseCoverVisual } from './BrandMark.tsx';

export function HomeDashboardView({
  user,
  courses,
  opportunities,
  onNavigateTab,
  onOpenCommunity,
  onSelectCourse,
  onStartLearning,
  onSelectCategory,
  onSelectOpportunity,
}: {
  user: UserProfile;
  courses: Course[];
  opportunities: Opportunity[];
  onNavigateTab: (tab: AppTab) => void;
  onOpenCommunity: () => void;
  onSelectCourse: (course: Course) => void;
  onStartLearning: (course: Course) => void;
  onSelectCategory: (category: SkillCategory) => void;
  onSelectOpportunity: (opp: Opportunity) => void;
}) {
  const enrolledCourses = courses.filter((c) => user.enrolledCourseIds.includes(c.id));
  const totalEnrolledLessons = enrolledCourses.reduce((acc, c) => acc + c.lessons.length, 0);
  const completedLessonsCount = enrolledCourses.reduce(
    (acc, c) => acc + (user.completedLessonIds[c.id]?.length ?? 0),
    0
  );
  const overallProgress =
    totalEnrolledLessons > 0
      ? Math.round((completedLessonsCount / totalEnrolledLessons) * 100)
      : 0;

  // Recommend courses matching learner interests first, excluding already completed
  const recommended = [...courses]
    .sort((a, b) => {
      const aInterest = user.interests.includes(a.category) ? 1 : 0;
      const bInterest = user.interests.includes(b.category) ? 1 : 0;
      if (aInterest !== bInterest) return bInterest - aInterest;
      return b.popularity - a.popularity;
    })
    .slice(0, 3);

  const [searchQuery, setSearchQuery] = useState('');
  const trimmedQuery = searchQuery.trim().toLowerCase();

  const matchedCourses = trimmedQuery
    ? courses.filter(
        (c) =>
          c.title.toLowerCase().includes(trimmedQuery) ||
          c.category.toLowerCase().includes(trimmedQuery) ||
          c.description.toLowerCase().includes(trimmedQuery)
      )
    : [];

  const matchedOpportunities = trimmedQuery
    ? opportunities.filter(
        (o) =>
          o.title.toLowerCase().includes(trimmedQuery) ||
          o.category.toLowerCase().includes(trimmedQuery) ||
          o.organization.toLowerCase().includes(trimmedQuery) ||
          o.location.toLowerCase().includes(trimmedQuery)
      )
    : [];

  const latestOpportunities = opportunities.slice(0, 3);

  const announcements = [
    {
      id: 'ann-1',
      title: 'Weekend Study Clinics Open in Gusau',
      detail: 'Bring your laptop or phone for peer feedback on UI/UX and web projects.',
      tag: 'Announcement',
    },
    {
      id: 'ann-2',
      title: 'Portfolio Review Thread Now Live',
      detail: 'Share a link to your coursework inside the Tech Community for mentor notes.',
      tag: 'Community',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Search Bar */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
          aria-hidden="true"
        />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search courses, digital skills, internships, or jobs..."
          aria-label="Search dashboard"
          className="min-h-[48px] w-full rounded-2xl border border-slate-200 bg-white pl-11 pr-11 text-sm text-slate-900 placeholder:text-slate-500 focus:border-[#05573C] focus:outline-none focus:ring-2 focus:ring-[#05573C]/15"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {trimmedQuery && (
        <section
          aria-label="Search results"
          className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-slate-900">
              Search Results for &ldquo;{searchQuery.trim()}&rdquo;
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {matchedCourses.length + matchedOpportunities.length} matches
            </span>
          </div>
          {matchedCourses.length === 0 && matchedOpportunities.length === 0 ? (
            <p className="text-sm text-slate-600">
              No matching courses or opportunities found. Try searching for &ldquo;UI/UX&rdquo;,
              &ldquo;Web&rdquo;, &ldquo;Data&rdquo;, or &ldquo;Internship&rdquo;.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {matchedCourses.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#05573C]">Courses</p>
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {matchedCourses.slice(0, 3).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onSelectCourse(c)}
                        className="flex w-full items-center justify-between gap-3 p-3 text-left hover:bg-slate-50 first:rounded-t-xl last:rounded-b-xl"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">{c.title}</p>
                          <p className="text-xs text-slate-500">
                            {c.category} · {c.level}
                          </p>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {matchedOpportunities.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#05573C]">Opportunities</p>
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {matchedOpportunities.slice(0, 3).map((opp) => (
                      <button
                        key={opp.id}
                        type="button"
                        onClick={() => onSelectOpportunity(opp)}
                        className="flex w-full items-center justify-between gap-3 p-3 text-left hover:bg-slate-50 first:rounded-t-xl last:rounded-b-xl"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {opp.title}
                          </p>
                          <p className="text-xs text-slate-500">
                            {opp.type} · {opp.location}
                          </p>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}
      {/* Welcome & Progress Summary */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 xs:p-5 sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5 xs:gap-4">
            <AvatarBadge name={user.fullName} avatar={user.avatar} size="lg" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#05573C]">
                {user.lga ? `${user.lga}, Zamfara State` : 'Zamfara State'}
              </p>
              <h1 className="mt-0.5 font-display text-xl font-bold tracking-tight text-slate-900 xs:text-2xl sm:text-3xl">
                Welcome back, {user.fullName.split(' ')[0]}
              </h1>
              <p className="mt-1 max-w-xl text-sm text-slate-600">
                {enrolledCourses.length > 0
                  ? `You are enrolled in ${enrolledCourses.length} course${enrolledCourses.length > 1 ? 's' : ''} with ${completedLessonsCount} lesson${completedLessonsCount === 1 ? '' : 's'} completed.`
                  : 'Explore digital skill tracks below and enroll in your first course today.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4 lg:border-t-0 lg:pt-0">
            <div className="min-w-[92px] xs:min-w-[116px]">
              <p className="text-xs text-slate-500">Course Progress</p>
              <p className="mt-0.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {overallProgress}%
              </p>
            </div>
            <div className="h-9 w-px bg-slate-200 hidden sm:block" aria-hidden="true" />
            <div className="min-w-[84px] xs:min-w-[100px]">
              <p className="text-xs text-slate-500">Certificates</p>
              <p className="mt-0.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {user.certificates.length}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                enrolledCourses.length > 0
                  ? onStartLearning(enrolledCourses[0])
                  : onNavigateTab('explore')
              }
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#05573C] px-5 text-sm font-semibold text-white hover:bg-[#044731] transition-colors whitespace-nowrap shrink-0 sm:ml-auto sm:w-auto"
            >
              <span>{enrolledCourses.length > 0 ? 'Continue Learning' : 'Browse Courses'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Quick Navigation Menu */}
        <div className="mt-6 grid grid-cols-1 gap-2.5 border-t border-slate-100 pt-5 xs:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => onNavigateTab('explore')}
            className="flex min-h-[48px] items-center gap-3 rounded-xl border border-slate-200 bg-[#EFF7F2]/50 px-3.5 py-2.5 text-left hover:bg-[#EFF7F2] transition-colors"
          >
            <Compass className="h-4 w-4 text-[#05573C] shrink-0" />
            <span className="text-sm font-medium text-slate-800 truncate">Explore Skills</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('learning')}
            className="flex min-h-[48px] items-center gap-3 rounded-xl border border-slate-200 bg-[#EFF7F2]/50 px-3.5 py-2.5 text-left hover:bg-[#EFF7F2] transition-colors"
          >
            <BookOpen className="h-4 w-4 text-[#05573C] shrink-0" />
            <span className="text-sm font-medium text-slate-800 truncate">My Learning</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('opportunities')}
            className="flex min-h-[48px] items-center gap-3 rounded-xl border border-slate-200 bg-[#EFF7F2]/50 px-3.5 py-2.5 text-left hover:bg-[#EFF7F2] transition-colors"
          >
            <Briefcase className="h-4 w-4 text-[#05573C] shrink-0" />
            <span className="text-sm font-medium text-slate-800 truncate">Opportunities</span>
          </button>
          <button
            type="button"
            onClick={onOpenCommunity}
            className="flex min-h-[48px] items-center gap-3 rounded-xl border border-slate-200 bg-[#EFF7F2]/50 px-3.5 py-2.5 text-left hover:bg-[#EFF7F2] transition-colors"
          >
            <Users className="h-4 w-4 text-[#05573C] shrink-0" />
            <span className="text-sm font-medium text-slate-800 truncate">Tech Community</span>
          </button>
        </div>
      </section>

      {/* Recommended Courses */}
      <section>
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Recommended for You
            </h2>
            <p className="text-sm text-slate-600">
              Matched to your selected interests and foundational skill goals
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('explore')}
            className="inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap shrink-0"
          >
            <span>View all</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {recommended.map((course) => {
            const isEnrolled = user.enrolledCourseIds.includes(course.id);
            const completedCount = user.completedLessonIds[course.id]?.length ?? 0;
            const pct = Math.round((completedCount / course.lessons.length) * 100);

            return (
              <article
                key={course.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-shadow hover:shadow-sm"
              >
                <CourseCoverVisual course={course} className="h-40 w-full" />
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span>{course.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{course.level}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{course.lessons.length} Lessons</span>
                  </div>
                  <h3 className="mt-1.5 font-display text-base font-bold text-slate-900 line-clamp-2">
                    {course.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 line-clamp-2">
                    {course.description}
                  </p>

                  <div className="mt-auto pt-4">
                    {isEnrolled ? (
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-emerald-700">Enrolled</span>
                          <span className="font-mono text-slate-600 tabular-nums">{pct}%</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-emerald-700 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => onStartLearning(course)}
                          className="min-h-[44px] w-full rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
                        >
                          {pct === 100 ? 'Review Course' : 'Resume Learning'}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectCourse(course)}
                        className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-900 hover:bg-slate-50 transition-colors"
                      >
                        View Course Details
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Popular Digital Skills & Latest Opportunities */}
      <div className="grid gap-8 lg:grid-cols-12">
        <section className="lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-slate-900">
              Popular Digital Skills
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">6 Categories</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {SKILL_CATEGORIES.map((cat) => (
              <button
                key={cat.name}
                type="button"
                onClick={() => onSelectCategory(cat.name)}
                className="flex min-h-[76px] items-start gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 text-left hover:border-emerald-700/40 hover:bg-emerald-50/20 transition-colors"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <CategoryIcon category={cat.name} className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-sm font-bold text-slate-900 truncate">
                      {cat.name}
                    </h3>
                    <span className="text-xs text-slate-400 tabular-nums">
                      ({cat.courseCount})
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600 line-clamp-2">
                    {cat.shortDesc}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-slate-900">
              Latest Opportunities
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('opportunities')}
              className="inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
            >
              <span>All</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
            {latestOpportunities.map((opp) => (
              <button
                key={opp.id}
                type="button"
                onClick={() => onSelectOpportunity(opp)}
                className="flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-slate-50 transition-colors first:rounded-t-2xl last:rounded-b-2xl"
              >
                <div className="min-w-0">
                  <p className="text-xs text-slate-500">
                    {opp.type} · {opp.location}
                  </p>
                  <p className="mt-0.5 font-display text-sm font-bold text-slate-900 truncate">
                    {opp.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 truncate">
                    {opp.organization} · Deadline {opp.deadline}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
              </button>
            ))}
          </div>

          {user.certificates.length > 0 && (
            <div className="mt-4 flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-3">
                <Award className="h-5 w-5 text-amber-600 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {user.certificates.length} Earned Certificate
                    {user.certificates.length > 1 ? 's' : ''}
                  </p>
                  <p className="text-xs text-slate-500">View and download in My Learning</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('learning')}
                className="min-h-[40px] px-3 text-xs font-semibold text-emerald-700 hover:underline"
              >
                View
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Community Announcements */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Megaphone className="h-5 w-5 text-[#05573C] shrink-0" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Community Announcements
            </h2>
          </div>
          <button
            type="button"
            onClick={onOpenCommunity}
            className="inline-flex min-h-[40px] items-center gap-1 text-sm font-semibold text-[#05573C] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Open Community</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {announcements.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-200 bg-[#EFF7F2]/45 p-4"
            >
              <p className="text-xs font-medium text-[#05573C]">{item.tag}</p>
              <h3 className="mt-1 font-display text-sm font-bold text-slate-900">
                {item.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
