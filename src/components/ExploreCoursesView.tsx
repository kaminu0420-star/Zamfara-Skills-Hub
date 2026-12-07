import { useState } from 'react';
import { Search } from 'lucide-react';
import { SKILL_CATEGORIES } from '../data/catalog.ts';
import type { Course, CourseLevel, SkillCategory, UserProfile } from '../types.ts';
import { CourseCoverVisual } from './BrandMark.tsx';

export function ExploreCoursesView({
  courses,
  user,
  selectedCategory,
  onSelectCategory,
  onSelectCourse,
  onStartLearning,
}: {
  courses: Course[];
  user: UserProfile;
  selectedCategory: SkillCategory | 'All';
  onSelectCategory: (cat: SkillCategory | 'All') => void;
  onSelectCourse: (course: Course) => void;
  onStartLearning: (course: Course) => void;
}) {
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<CourseLevel | 'All'>('All');

  const filtered = courses.filter((course) => {
    const matchesCategory =
      selectedCategory === 'All' || course.category === selectedCategory;
    const matchesLevel = levelFilter === 'All' || course.level === levelFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      course.title.toLowerCase().includes(q) ||
      course.description.toLowerCase().includes(q) ||
      course.category.toLowerCase().includes(q);
    return matchesCategory && matchesLevel && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Explore Digital Skills
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse curated courses across six core technology and career categories.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search courses or topics..."
            aria-label="Search courses"
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
          />
        </div>
      </div>

      {/* Category Filter Buttons */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="Skill categories">
        <button
          type="button"
          role="tab"
          aria-selected={selectedCategory === 'All'}
          onClick={() => onSelectCategory('All')}
          className={`min-h-[42px] rounded-xl px-4 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
            selectedCategory === 'All'
              ? 'bg-slate-900 text-white'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          All Skills
        </button>
        {SKILL_CATEGORIES.map((cat) => (
          <button
            key={cat.name}
            type="button"
            role="tab"
            aria-selected={selectedCategory === cat.name}
            onClick={() => onSelectCategory(cat.name)}
            className={`min-h-[42px] rounded-xl px-4 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              selectedCategory === cat.name
                ? 'bg-[#05573C] text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Level Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-xl bg-slate-200/70 p-1">
          {(['All', 'Beginner', 'Intermediate'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevelFilter(lvl)}
              className={`min-h-[36px] rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                levelFilter === lvl
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {lvl === 'All' ? 'All Levels' : lvl}
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-500 tabular-nums">
          Showing {filtered.length} course{filtered.length === 1 ? '' : 's'}
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="font-display text-base font-bold text-slate-900">
            No matching courses found
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Try clearing your search filter or switching to another skill category.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              onSelectCategory('All');
              setLevelFilter('All');
            }}
            className="mt-4 min-h-[44px] rounded-xl border border-slate-300 px-5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {filtered.map((course) => {
            const isEnrolled = user.enrolledCourseIds.includes(course.id);
            const completedCount = user.completedLessonIds[course.id]?.length ?? 0;
            const pct = Math.round((completedCount / course.lessons.length) * 100);

            return (
              <article
                key={course.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-shadow hover:shadow-sm"
              >
                <CourseCoverVisual course={course} className="h-44 w-full" />
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span>{course.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{course.level}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{course.duration}</span>
                  </div>
                  <h2 className="mt-1.5 font-display text-lg font-bold text-slate-900">
                    {course.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600 line-clamp-3">
                    {course.description}
                  </p>
                  <p className="mt-3 text-xs text-slate-500">
                    Instructor: {course.instructor.name}
                  </p>

                  <div className="mt-auto pt-4 flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onSelectCourse(course)}
                      className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-900 hover:bg-slate-50 transition-colors"
                    >
                      Details
                    </button>
                    {isEnrolled && (
                      <button
                        type="button"
                        onClick={() => onStartLearning(course)}
                        className="min-h-[44px] flex-1 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors"
                      >
                        {pct === 100 ? 'Review' : 'Continue'}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
