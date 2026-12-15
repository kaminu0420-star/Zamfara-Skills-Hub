import { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { HubLogo } from './BrandMark.tsx';
import heroSkillsImage from '../assets/images/onboarding_skills_1796650708887.jpg';

export function SplashScreen({
  onComplete,
  onBack,
}: {
  onComplete: () => void;
  onBack?: () => void;
}) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-gradient-to-b from-sky-300/80 via-sky-100/75 to-emerald-50">
      {/* Subtle sunlit clouds / atmospheric backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_15%,rgba(255,255,255,0.8),transparent_45%),radial-gradient(circle_at_85%_25%,rgba(255,255,255,0.65),transparent_40%)]"
      />

      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col justify-between px-6 py-8 sm:py-12 lg:grid lg:grid-cols-12 lg:items-center lg:gap-10">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="absolute left-4 top-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white/80 px-3.5 text-xs font-semibold text-[#05573C] shadow-xs hover:bg-white transition-colors lg:left-6 lg:top-6"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </button>
        )}
        {/* Left / Top Brand & Hero Copy (matches F1 layout) */}
        <div className="flex flex-col items-center text-center lg:col-span-6 lg:items-start lg:text-left">
          <div className="flex items-center gap-3.5">
            <HubLogo size={64} />
            <div className="h-14 w-[2px] bg-[#05573C]" aria-hidden="true" />
            <div className="text-left font-display text-2xl font-extrabold leading-[1.08] tracking-tight text-[#05573C] sm:text-3xl">
              <span className="block">Zamfara</span>
              <span className="block">Skills Hub</span>
            </div>
          </div>

          <div className="mt-8 sm:mt-10">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#05573C] sm:text-4xl text-balance">
              Your Digital Skills, A Brighter
            </h1>
            <div className="relative mt-1 inline-block">
              <span
                className="block text-5xl font-bold text-[#05573C] sm:text-6xl"
                style={{ fontFamily: "'Caveat', cursive" }}
              >
                Future
              </span>
              <svg
                viewBox="0 0 180 14"
                fill="none"
                className="mx-auto -mt-1 h-3 w-36 lg:mx-0"
                aria-hidden="true"
              >
                <path
                  d="M4 9.5C52 3.5 128 3.5 176 7"
                  stroke="#EAB308"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>

          <div className="mt-8 hidden w-full max-w-xs lg:block">
            <button
              type="button"
              onClick={onComplete}
              className="flex min-h-[54px] w-full items-center justify-center gap-3 rounded-full bg-[#05573C] px-7 text-base font-semibold text-white shadow-md hover:bg-[#044731] active:scale-[0.99] transition-all"
            >
              <span>Get started</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Right / Center Student Visual */}
        <div className="mt-6 flex flex-col items-center lg:col-span-6 lg:mt-0">
          <div className="w-full max-w-md overflow-hidden rounded-3xl border border-white/80 bg-white/70 shadow-lg backdrop-blur-xs">
            <img
              src={heroSkillsImage}
              alt="Young learners developing digital skills at Zamfara Skills Hub"
              referrerPolicy="no-referrer"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        </div>

        {/* Mobile Bottom CTA matching F1 */}
        <div className="mt-6 w-full pb-2 lg:hidden">
          <button
            type="button"
            onClick={onComplete}
            className="mx-auto flex min-h-[54px] w-full max-w-sm items-center justify-center gap-3 rounded-full bg-[#05573C] px-7 text-base font-semibold text-white shadow-md hover:bg-[#044731] active:scale-[0.99] transition-all"
          >
            <span>Get started</span>
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      </main>
    </div>
  );
}

function OnboardingDeveloperScene({
  variant,
}: {
  variant: 'skills' | 'opportunities' | 'future';
}) {
  return (
    <svg
      viewBox="0 0 360 280"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="mx-auto w-full max-w-[320px] sm:max-w-[360px]"
      aria-hidden="true"
    >
      <circle cx="180" cy="142" r="118" fill="#EFF6FF" />
      <circle cx="180" cy="142" r="88" fill="#E0F2FE" opacity="0.65" />

      {/* Floating skill badges */}
      <g>
        <rect x="48" y="42" width="46" height="36" rx="10" fill="#0284C7" />
        <text
          x="71"
          y="66"
          textAnchor="middle"
          fill="white"
          fontSize="15"
          fontWeight="700"
          fontFamily="monospace"
        >
          {'</>'}
        </text>
      </g>

      <g>
        <rect x="266" y="46" width="46" height="36" rx="10" fill="#05573C" />
        {variant === 'skills' ? (
          <path
            d="M281 70L288 60L294 66L301 56"
            stroke="white"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : variant === 'opportunities' ? (
          <rect
            x="279"
            y="56"
            width="20"
            height="15"
            rx="3"
            stroke="white"
            strokeWidth="2.5"
          />
        ) : (
          <path
            d="M289 54L292 60.5L299 61.5L294 66.5L295.2 73.5L289 70.2L282.8 73.5L284 66.5L279 61.5L286 60.5L289 54Z"
            fill="#FBBF24"
          />
        )}
      </g>

      <g>
        <rect x="24" y="132" width="42" height="34" rx="9" fill="#F97316" />
        <text
          x="45"
          y="154"
          textAnchor="middle"
          fill="white"
          fontSize="14"
          fontWeight="700"
          fontFamily="sans-serif"
        >
          UI
        </text>
      </g>

      <g>
        <rect x="292" y="140" width="44" height="34" rx="9" fill="#0369A1" />
        <circle cx="314" cy="157" r="7" stroke="white" strokeWidth="2.2" />
      </g>

      {/* Desk & Chair */}
      <rect x="128" y="140" width="104" height="72" rx="18" fill="#1E3A5F" />
      {/* Learner silhouette */}
      <circle cx="180" cy="108" r="24" fill="#8D5524" />
      <path
        d="M158 100C158 86 168 78 181 78C194 78 203 86 203 100C196 94 166 94 158 100Z"
        fill="#0F172A"
      />
      <path
        d="M142 186C142 154 158 138 180 138C202 138 218 154 218 186H142Z"
        fill="#4E8B7A"
      />
      {/* Arms */}
      <path
        d="M145 170L132 192L152 196"
        stroke="#C68642"
        strokeWidth="11"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M215 170L228 192L208 196"
        stroke="#C68642"
        strokeWidth="11"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Laptop */}
      <rect x="136" y="160" width="88" height="56" rx="7" fill="#0F2942" />
      <circle cx="180" cy="188" r="4" fill="#94A3B8" />
      {/* Desk surface */}
      <rect x="68" y="214" width="224" height="7" rx="3.5" fill="#0F2942" />
    </svg>
  );
}

const SLIDES = [
  {
    variant: 'skills' as const,
    title: 'Learn in Demand Digital Skills',
    description:
      'Access quality training in UI/UX design, web development, graphic design, digital marketing, data analysis, and cybersecurity.',
  },
  {
    variant: 'opportunities' as const,
    title: 'Access Training & Job Opportunities',
    description:
      'Find verified training programmes, scholarships, internships, and job listings in Zamfara State and beyond.',
  },
  {
    variant: 'future' as const,
    title: 'Grow Your Future',
    description:
      'Track every lesson you complete, connect with peers and mentors, and build practical work toward your career goals.',
  },
];

export function OnboardingScreen({
  onFinish,
  onBack,
}: {
  onFinish: () => void;
  onBack?: () => void;
}) {
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];
  const isLast = index === SLIDES.length - 1;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 xs:px-6">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 text-left"
        >
          <HubLogo size={32} />
          <span className="font-display text-sm font-bold text-[#05573C] xs:text-base">
            Zamfara Skills Hub
          </span>
        </button>
        <button
          type="button"
          onClick={onFinish}
          className="min-h-[44px] px-3 text-sm font-medium text-slate-500 hover:text-[#05573C] transition-colors"
        >
          Skip
        </button>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 py-6 xs:px-6 md:grid md:grid-cols-12 md:items-center md:gap-10 lg:gap-14">
        <div className="w-full md:col-span-6 lg:col-span-7">
          <div className="mx-auto max-w-sm rounded-3xl bg-slate-50/70 p-4 md:max-w-lg md:p-8">
            <OnboardingDeveloperScene variant={slide.variant} />
          </div>
        </div>

        <div className="mt-6 flex w-full max-w-md flex-col items-center text-center md:col-span-6 md:mt-0 md:items-start md:text-left lg:col-span-5">
          <p className="hidden text-xs font-semibold text-[#05573C] md:block">
            Step {index + 1} of {SLIDES.length}
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#05573C] sm:text-3xl lg:text-4xl text-balance">
            {slide.title}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-700 xs:text-base">
            {slide.description}
          </p>

          {/* 2 pagination dots matching F2 and F3 */}
          <div
            className="mt-7 flex items-center justify-center gap-3 md:justify-start"
            role="tablist"
            aria-label="Onboarding slides"
          >
            {SLIDES.map((s, idx) => (
              <button
                key={s.title}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                onClick={() => setIndex(idx)}
                className={`h-3.5 w-3.5 rounded-full transition-colors ${
                  idx === index ? 'bg-[#05573C]' : 'bg-slate-300 hover:bg-slate-400'
                }`}
              />
            ))}
          </div>

          <div className="mt-7 flex w-full max-w-sm items-center gap-3 md:max-w-xs">
            {index > 0 && (
              <button
                type="button"
                onClick={() => setIndex((i) => i - 1)}
                className="hidden min-h-[52px] rounded-full border border-slate-300 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50 md:inline-flex md:items-center md:justify-center"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => (isLast ? onFinish() : setIndex((i) => i + 1))}
              className="min-h-[54px] w-full rounded-full bg-[#05573C] px-6 text-base font-semibold text-white hover:bg-[#044731] active:scale-[0.99] transition-all"
            >
              {isLast ? 'Get Started' : 'Next'}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
