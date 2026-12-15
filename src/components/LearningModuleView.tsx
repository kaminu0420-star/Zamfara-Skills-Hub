import { useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Circle,
  Video,
} from 'lucide-react';
import type { CertificateRecord, Course, UserProfile } from '../types.ts';

export function LearningModuleView({
  course,
  user,
  onBack,
  onToggleLesson,
}: {
  course: Course;
  user: UserProfile;
  onBack: () => void;
  onToggleLesson: (
    courseId: string,
    lessonId: string,
    completed: boolean
  ) => Promise<CertificateRecord | null>;
}) {
  const completedIds = user.completedLessonIds[course.id] ?? [];
  const firstIncompleteIndex = course.lessons.findIndex(
    (l) => !completedIds.includes(l.id)
  );
  const [activeIndex, setActiveIndex] = useState(
    firstIncompleteIndex >= 0 ? firstIncompleteIndex : 0
  );
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizChecked, setQuizChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [earnedCertBanner, setEarnedCertBanner] = useState<CertificateRecord | null>(
    null
  );

  const lesson = course.lessons[activeIndex] ?? course.lessons[0];
  const isLessonComplete = completedIds.includes(lesson.id);
  const progressPct = Math.round((completedIds.length / course.lessons.length) * 100);

  const selectLesson = (idx: number) => {
    setActiveIndex(idx);
    setSelectedOption(null);
    setQuizChecked(false);
    setPlaybackRate(1);
  };

  const handleSpeedChange = (speed: number) => {
    setPlaybackRate(speed);
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  };

  const handleMarkComplete = async () => {
    setSaving(true);
    try {
      const cert = await onToggleLesson(course.id, lesson.id, !isLessonComplete);
      if (cert) {
        setEarnedCertBanner(cert);
      } else if (!isLessonComplete && activeIndex < course.lessons.length - 1) {
        selectLesson(activeIndex + 1);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 self-start text-sm font-semibold text-slate-700 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to My Learning</span>
        </button>

        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500">Course Progress</span>
          <div className="h-2 w-32 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-emerald-700 transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
            {progressPct}%
          </span>
        </div>
      </div>

      {earnedCertBanner && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <Award className="mt-0.5 h-6 w-6 text-amber-700 shrink-0" />
            <div>
              <p className="font-display text-base font-bold text-slate-900">
                Course Completed — Certificate Issued
              </p>
              <p className="text-sm text-slate-700">
                Certificate ID <span className="font-mono font-semibold">{earnedCertBanner.certificateCode}</span> is now saved in your My Learning profile.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            View Certificate
          </button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Lesson Stage */}
        <div className="space-y-5 lg:col-span-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-medium text-emerald-700">{course.title}</span>
              <span aria-hidden="true">·</span>
              <span>
                Lesson {activeIndex + 1} of {course.lessons.length}
              </span>
              <span aria-hidden="true">·</span>
              <span className="capitalize tabular-nums">
                {lesson.type} · {lesson.durationMinutes} min
              </span>
            </div>

            <h1 className="mt-2 font-display text-2xl font-bold text-slate-900">
              {lesson.title}
            </h1>
            <p className="mt-2 text-sm font-medium text-slate-600">{lesson.summary}</p>

            {/* Real HTML5 Video Lesson Player or Clean Placeholder */}
            {lesson.videoUrl ? (
              <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-slate-950 text-white">
                <div className="relative aspect-video w-full bg-black">
                  <video
                    ref={videoRef}
                    key={lesson.videoUrl}
                    src={lesson.videoUrl}
                    controls
                    playsInline
                    preload="metadata"
                    onLoadedMetadata={() => {
                      if (videoRef.current) videoRef.current.playbackRate = playbackRate;
                    }}
                    className="h-full w-full"
                  >
                    Your browser does not support HTML5 video playback.
                  </video>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-900 px-4 py-2.5 text-xs">
                  <span className="truncate text-slate-300">
                    {lesson.videoFileName || 'Lesson Video'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-400">Speed:</span>
                    {[0.75, 1, 1.25, 1.5, 2].map((speed) => (
                      <button
                        key={speed}
                        type="button"
                        onClick={() => handleSpeedChange(speed)}
                        className={`rounded-md px-2 py-1 font-mono text-[11px] font-semibold transition-colors ${
                          playbackRate === speed
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {speed}x
                      </button>
                    ))}
                  </div>
                </div>
                {lesson.videoHighlights && lesson.videoHighlights.length > 0 && (
                  <div className="border-t border-slate-800 bg-slate-900/90 px-5 py-3">
                    <p className="text-xs font-medium text-slate-400">Chapters</p>
                    <ul className="mt-1.5 space-y-1 text-xs text-slate-200 font-mono">
                      {lesson.videoHighlights.map((hl) => (
                        <li key={hl}>{hl}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : lesson.type === 'video' ? (
              <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-200 text-slate-500">
                    <Video className="h-5 w-5" />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-slate-800">
                    No video uploaded for this lesson yet
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Read the lesson guide below while the instructor uploads the video walkthrough.
                  </p>
                </div>
                {lesson.videoHighlights && lesson.videoHighlights.length > 0 && (
                  <div className="border-t border-slate-200 bg-white px-5 py-3.5">
                    <p className="text-xs font-semibold text-slate-600">Planned Chapters</p>
                    <ul className="mt-1.5 space-y-1 text-xs text-slate-700 font-mono">
                      {lesson.videoHighlights.map((hl) => (
                        <li key={hl}>{hl}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : null}

            {/* Reading Material */}
            <div className="mt-6 space-y-4 text-base leading-relaxed text-slate-700">
              {lesson.content.map((para) => (
                <p key={para}>{para}</p>
              ))}
            </div>

            {/* Key Takeaways */}
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <BookOpen className="h-4 w-4 text-emerald-700" />
                <span>Key Takeaways</span>
              </div>
              <ul className="mt-2.5 space-y-2">
                {lesson.keyTakeaways.map((tip) => (
                  <li key={tip} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Knowledge Check Quiz */}
            {lesson.quizQuestion && (
              <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-medium text-emerald-700">Quick Knowledge Check</p>
                <p className="mt-1 font-display text-base font-bold text-slate-900">
                  {lesson.quizQuestion.prompt}
                </p>
                <div className="mt-3 space-y-2">
                  {lesson.quizQuestion.options.map((opt, idx) => {
                    const isSelected = selectedOption === idx;
                    const isCorrect = idx === lesson.quizQuestion!.correctIndex;
                    let cls =
                      'border-slate-200 bg-white text-slate-800 hover:bg-slate-50';
                    if (quizChecked) {
                      if (isCorrect) {
                        cls = 'border-emerald-700 bg-emerald-50 text-emerald-950';
                      } else if (isSelected) {
                        cls = 'border-red-400 bg-red-50 text-red-900';
                      }
                    } else if (isSelected) {
                      cls = 'border-slate-900 bg-slate-50 text-slate-900';
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setSelectedOption(idx);
                          setQuizChecked(false);
                        }}
                        className={`flex min-h-[46px] w-full items-center justify-between rounded-xl border px-4 py-2.5 text-left text-sm font-medium transition-colors ${cls}`}
                      >
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={selectedOption === null}
                    onClick={() => setQuizChecked(true)}
                    className="min-h-[42px] rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
                  >
                    Check Answer
                  </button>
                  {quizChecked && (
                    <p className="text-xs font-medium text-slate-700">
                      {selectedOption === lesson.quizQuestion.correctIndex
                        ? `Correct: ${lesson.quizQuestion.explanation}`
                        : `Review hint: ${lesson.quizQuestion.explanation}`}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Complete Lesson CTA */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
              <div className="flex items-center gap-2">
                {activeIndex > 0 && (
                  <button
                    type="button"
                    onClick={() => selectLesson(activeIndex - 1)}
                    className="min-h-[46px] rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Previous
                  </button>
                )}
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={handleMarkComplete}
                className={`min-h-[48px] rounded-xl px-6 text-sm font-semibold transition-colors ${
                  isLessonComplete
                    ? 'border border-emerald-700 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                    : 'bg-emerald-700 text-white hover:bg-emerald-800'
                }`}
              >
                {saving
                  ? 'Saving progress...'
                  : isLessonComplete
                  ? 'Completed (Click to Undo)'
                  : 'Mark Lesson Complete'}
              </button>
            </div>
          </div>
        </div>

        {/* Lesson Curriculum Sidebar */}
        <aside className="lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="px-2 font-display text-sm font-bold text-slate-900">
              Course Curriculum
            </h2>
            <p className="px-2 text-xs text-slate-500 tabular-nums">
              {completedIds.length} of {course.lessons.length} lessons completed
            </p>
            <div className="mt-3 space-y-1.5">
              {course.lessons.map((item, idx) => {
                const done = completedIds.includes(item.id);
                const active = idx === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectLesson(idx)}
                    className={`flex min-h-[54px] w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                      active
                        ? 'bg-emerald-50 text-emerald-950'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium leading-snug">
                        {idx + 1}. {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 capitalize tabular-nums">
                        {item.type} · {item.durationMinutes} min
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
