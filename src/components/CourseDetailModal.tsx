import { useState } from 'react';
import { Award, CheckCircle2, Clock, PlayCircle, UserCheck, X } from 'lucide-react';
import type { Course, UserProfile } from '../types.ts';
import { CourseCoverVisual } from './BrandMark.tsx';

export function CourseDetailModal({
  course,
  user,
  onClose,
  onEnroll,
  onStartLearning,
}: {
  course: Course;
  user: UserProfile;
  onClose: () => void;
  onEnroll: (courseId: string) => Promise<void>;
  onStartLearning: (course: Course) => void;
}) {
  const [enrolling, setEnrolling] = useState(false);
  const isEnrolled = user.enrolledCourseIds.includes(course.id);
  const completedLessons = user.completedLessonIds[course.id] ?? [];

  const handleEnroll = async () => {
    setEnrolling(true);
    try {
      await onEnroll(course.id);
    } finally {
      setEnrolling(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-detail-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl sm:rounded-2xl">
        <div className="relative">
          <CourseCoverVisual course={course} className="h-48 w-full" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close course details"
            className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-slate-800 shadow-sm hover:bg-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-medium text-emerald-700">{course.category}</span>
              <span aria-hidden="true">·</span>
              <span>{course.level}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="h-3.5 w-3.5" />
                {course.duration}
              </span>
            </div>
            <h2
              id="course-detail-title"
              className="mt-2 font-display text-2xl font-bold text-slate-900"
            >
              {course.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{course.description}</p>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <UserCheck className="mt-0.5 h-5 w-5 text-emerald-700 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-slate-900">{course.instructor.name}</p>
              <p className="text-xs text-slate-600">{course.instructor.role}</p>
              <p className="mt-1 text-xs text-slate-600">{course.instructor.bio}</p>
            </div>
          </div>

          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Learning Objectives
            </h3>
            <ul className="mt-2.5 space-y-2">
              {course.objectives.map((obj) => (
                <li key={obj} className="flex items-start gap-2.5 text-sm text-slate-700">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Course Lessons ({course.lessons.length})
            </h3>
            <div className="mt-2.5 divide-y divide-slate-100 rounded-xl border border-slate-200">
              {course.lessons.map((lesson, idx) => {
                const done = completedLessons.includes(lesson.id);
                return (
                  <div
                    key={lesson.id}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900">
                        {idx + 1}. {lesson.title}
                      </p>
                      <p className="text-xs text-slate-500 capitalize tabular-nums">
                        {lesson.type} · {lesson.durationMinutes} min
                      </p>
                    </div>
                    {done && (
                      <span className="text-xs font-medium text-emerald-700 shrink-0">
                        Completed
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <Award
              className={`mt-0.5 h-5 w-5 shrink-0 ${
                course.certificationEnabled ? 'text-amber-600' : 'text-slate-400'
              }`}
            />
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {course.certificationEnabled
                  ? 'Certificate of Completion Eligible'
                  : 'Non-Certificate Track'}
              </p>
              <p className="text-xs text-slate-600">{course.certificationRule}</p>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200 bg-white p-4 sm:px-6">
          {isEnrolled ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onStartLearning(course);
              }}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors"
            >
              <PlayCircle className="h-4 w-4" />
              <span>Start / Continue Learning</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={enrolling}
              onClick={handleEnroll}
              className="min-h-[48px] w-full rounded-xl bg-emerald-700 px-5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 transition-colors"
            >
              {enrolling ? 'Enrolling...' : 'Enroll in This Course'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
