import { useState } from 'react';
import { Award, BookOpen, CheckCircle2, Compass, PlayCircle, X } from 'lucide-react';
import type { CertificateRecord, Course, UserProfile } from '../types.ts';
import { CourseCoverVisual, HubLogo } from './BrandMark.tsx';

export function MyLearningView({
  user,
  courses,
  onStartLearning,
  onExploreCourses,
}: {
  user: UserProfile;
  courses: Course[];
  onStartLearning: (course: Course) => void;
  onExploreCourses: () => void;
}) {
  const [activeCertificate, setActiveCertificate] = useState<CertificateRecord | null>(null);

  const enrolledCourses = courses.filter((c) => user.enrolledCourseIds.includes(c.id));
  const totalCompletedLessons = enrolledCourses.reduce(
    (sum, c) => sum + (user.completedLessonIds[c.id]?.length ?? 0),
    0
  );
  const completedCoursesCount = enrolledCourses.filter(
    (c) => (user.completedLessonIds[c.id]?.length ?? 0) === c.lessons.length
  ).length;

  const milestones = [
    {
      label: 'First Enrollment',
      achieved: enrolledCourses.length >= 1,
      detail: 'Enroll in any skill track',
    },
    {
      label: 'Lesson Explorer',
      achieved: totalCompletedLessons >= 3,
      detail: 'Complete 3 lessons',
    },
    {
      label: 'Track Finisher',
      achieved: completedCoursesCount >= 1,
      detail: 'Finish 100% of a course',
    },
    {
      label: 'Certified Learner',
      achieved: user.certificates.length >= 1,
      detail: 'Earn a configured course certificate',
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          My Learning
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Monitor your enrolled courses, lesson completion progress, milestones, and certificates.
        </p>
      </div>

      {/* Progress Metrics */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Enrolled Courses</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {enrolledCourses.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Lessons Completed</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {totalCompletedLessons}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Courses Completed</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {completedCoursesCount}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Certificates</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {user.certificates.length}
          </p>
        </div>
      </div>

      {/* Enrolled Courses List */}
      <section>
        <h2 className="mb-4 font-display text-lg font-bold text-slate-900">
          Enrolled Courses
        </h2>
        {enrolledCourses.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <BookOpen className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-3 font-display text-base font-bold text-slate-900">
              You have not enrolled in any courses yet
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Discover beginner-friendly digital skills and start your first lesson.
            </p>
            <button
              type="button"
              onClick={onExploreCourses}
              className="mt-5 inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-emerald-700 px-5 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              <Compass className="h-4 w-4" />
              <span>Explore Courses</span>
            </button>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {enrolledCourses.map((course) => {
              const doneCount = user.completedLessonIds[course.id]?.length ?? 0;
              const pct = Math.round((doneCount / course.lessons.length) * 100);
              return (
                <article
                  key={course.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white sm:flex-row"
                >
                  <CourseCoverVisual
                    course={course}
                    className="h-36 w-full sm:h-auto sm:w-44 shrink-0"
                  />
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="text-xs text-slate-500">
                        {course.category} · {course.level}
                      </p>
                      <h3 className="mt-1 font-display text-base font-bold text-slate-900">
                        {course.title}
                      </h3>
                      <div className="mt-3 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-600 tabular-nums">
                            {doneCount} / {course.lessons.length} lessons
                          </span>
                          <span className="font-mono font-semibold text-slate-900 tabular-nums">
                            {pct}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-emerald-700 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onStartLearning(course)}
                      className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
                    >
                      <PlayCircle className="h-4 w-4" />
                      <span>{pct === 100 ? 'Review Lessons' : 'Continue Learning'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Milestones & Certificates */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Learning Milestones
          </h2>
          <div className="mt-4 divide-y divide-slate-100">
            {milestones.map((m) => (
              <div key={m.label} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                <div className="flex items-center gap-3">
                  <CheckCircle2
                    className={`h-5 w-5 shrink-0 ${
                      m.achieved ? 'text-emerald-700' : 'text-slate-300'
                    }`}
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{m.label}</p>
                    <p className="text-xs text-slate-500">{m.detail}</p>
                  </div>
                </div>
                <span
                  className={`text-xs font-medium ${
                    m.achieved ? 'text-emerald-700' : 'text-slate-400'
                  }`}
                >
                  {m.achieved ? 'Unlocked' : 'In Progress'}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Certificates
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Certificates are issued automatically when all lessons in a certified course are completed.
          </p>

          {user.certificates.length === 0 ? (
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-6 text-center">
              <Award className="mx-auto h-7 w-7 text-slate-400" />
              <p className="mt-2 text-sm font-medium text-slate-700">
                No certificates earned yet
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Complete all lessons in an eligible course to unlock your certificate.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {user.certificates.map((cert) => (
                <div
                  key={cert.certificateCode}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <Award className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                    <div className="min-w-0">
                      <p className="font-display text-sm font-bold text-slate-900 truncate">
                        {cert.courseTitle}
                      </p>
                      <p className="text-xs text-slate-500 font-mono">
                        {cert.certificateCode} · {new Date(cert.issuedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveCertificate(cert)}
                    className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-100 shrink-0"
                  >
                    View
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Certificate Modal */}
      {activeCertificate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Course certificate"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <HubLogo size={32} />
                <span className="font-display text-sm font-bold text-slate-900">
                  Zamfara Skills Hub
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveCertificate(null)}
                aria-label="Close certificate"
                className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 rounded-xl border border-emerald-700/25 bg-emerald-50/40 p-6 text-center">
              <p className="text-xs font-medium text-emerald-700">
                Certificate of Completion
              </p>
              <p className="mt-3 text-sm text-slate-600">This certifies that</p>
              <h3 className="mt-1 font-display text-2xl font-bold text-slate-900">
                {user.fullName}
              </h3>
              <p className="mt-3 text-sm text-slate-600">
                has completed all required modules in
              </p>
              <p className="mt-1 font-display text-lg font-bold text-emerald-800">
                {activeCertificate.courseTitle}
              </p>
              <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4 text-xs text-slate-500 font-mono">
                <span>ID: {activeCertificate.certificateCode}</span>
                <span>{new Date(activeCertificate.issuedAt).toLocaleDateString()}</span>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[44px] rounded-xl bg-emerald-700 px-5 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
