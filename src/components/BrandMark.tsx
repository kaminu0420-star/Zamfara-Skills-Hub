import { useState } from 'react';
import {
  BarChart3,
  Code2,
  Megaphone,
  Palette,
  PenTool,
  ShieldCheck,
} from 'lucide-react';
import type { Course, SkillCategory } from '../types.ts';

export function HubLogo({ size = 40 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      {/* Gold star above graduation cap */}
      <path
        d="M32 3L34.2 8.2L39.8 8.7L35.5 12.4L36.8 18L32 15L27.2 18L28.5 12.4L24.2 8.7L29.8 8.2L32 3Z"
        fill="#FBBF24"
      />
      {/* Graduation cap */}
      <path d="M32 16L49 22.5L32 29L15 22.5L32 16Z" fill="#05573C" />
      <path
        d="M22 25.5V31.5C22 31.5 26.5 34.5 32 34.5C37.5 34.5 42 31.5 42 31.5V25.5"
        fill="#047857"
      />
      <path d="M46 23.5V31.5" stroke="#05573C" strokeWidth="2" strokeLinecap="round" />
      <circle cx="46" cy="32.5" r="1.5" fill="#FBBF24" />
      {/* Scholar head */}
      <circle cx="32" cy="34.5" r="3" fill="#05573C" />
      {/* Gold inner page arc */}
      <path
        d="M14 35C21.5 35 27.5 39 32 45C36.5 39 42.5 35 50 35"
        stroke="#F59E0B"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Open green book leaves */}
      <path
        d="M11 38C18.5 38 25.5 42.5 31 50.5V56C25 49 18 46.5 11 46.5V38Z"
        fill="#05573C"
      />
      <path
        d="M53 38C45.5 38 38.5 42.5 33 50.5V56C39 49 46 46.5 53 46.5V38Z"
        fill="#047857"
      />
      {/* Book spine outer strokes */}
      <path
        d="M8 40V51.5C15.5 51.5 23.5 54 32 59.5C40.5 54 48.5 51.5 56 51.5V40"
        stroke="#05573C"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CategoryIcon({
  category,
  className = 'w-5 h-5',
}: {
  category: SkillCategory;
  className?: string;
}) {
  switch (category) {
    case 'UI/UX Design':
      return <PenTool className={className} />;
    case 'Web Development':
      return <Code2 className={className} />;
    case 'Graphic Design':
      return <Palette className={className} />;
    case 'Data Analysis':
      return <BarChart3 className={className} />;
    case 'Digital Marketing':
      return <Megaphone className={className} />;
    case 'Cybersecurity':
      return <ShieldCheck className={className} />;
  }
}

export function CourseCoverVisual({
  course,
  className = 'h-40 w-full',
}: {
  course: Course;
  className?: string;
}) {
  const [imgError, setImgError] = useState(false);

  if (course.imageUrl && !imgError) {
    return (
      <div className={`relative overflow-hidden bg-slate-100 ${className}`}>
        <img
          src={course.imageUrl}
          alt={course.title}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  // Bespoke editorial vector artwork for non-photo categories and fallback resilience
  const theme =
    course.category === 'Graphic Design'
      ? { bg: 'bg-amber-50', accent: '#B45309', soft: '#FDE68A' }
      : course.category === 'Digital Marketing'
      ? { bg: 'bg-sky-50', accent: '#0369A1', soft: '#BAE6FD' }
      : course.category === 'Cybersecurity'
      ? { bg: 'bg-slate-900', accent: '#10B981', soft: '#1E293B' }
      : { bg: 'bg-emerald-50', accent: '#047857', soft: '#A7F3D0' };

  const isDark = course.category === 'Cybersecurity';

  return (
    <div
      className={`relative flex items-center justify-between overflow-hidden px-6 ${theme.bg} ${className}`}
    >
      <svg
        viewBox="0 0 280 140"
        fill="none"
        className="absolute inset-0 h-full w-full opacity-90"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <circle cx="235" cy="25" r="54" fill={theme.soft} opacity="0.65" />
        <rect
          x="180"
          y="46"
          width="74"
          height="74"
          rx="16"
          stroke={theme.accent}
          strokeWidth="2"
          opacity="0.35"
        />
        <path
          d="M20 118 C 75 74, 130 124, 210 66"
          stroke={theme.accent}
          strokeWidth="2.5"
          strokeDasharray="6 5"
          opacity="0.45"
        />
      </svg>
      <div className="relative z-10 flex items-center gap-3">
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl border ${
            isDark
              ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-400'
              : 'border-slate-200/80 bg-white text-slate-900 shadow-xs'
          }`}
        >
          <CategoryIcon category={course.category} className="h-5 w-5" />
        </div>
        <div>
          <p
            className={`text-xs font-medium ${
              isDark ? 'text-emerald-300' : 'text-slate-600'
            }`}
          >
            {course.category}
          </p>
          <p
            className={`font-display text-sm font-semibold ${
              isDark ? 'text-white' : 'text-slate-900'
            }`}
          >
            {course.level} Track
          </p>
        </div>
      </div>
    </div>
  );
}

const AVATAR_PRESETS: Record<string, { bg: string; text: string }> = {
  'preset:emerald': { bg: 'bg-emerald-700', text: 'text-white' },
  'preset:slate': { bg: 'bg-slate-800', text: 'text-white' },
  'preset:amber': { bg: 'bg-amber-600', text: 'text-white' },
  'preset:sky': { bg: 'bg-sky-700', text: 'text-white' },
};

export function AvatarBadge({
  name,
  avatar,
  size = 'md',
}: {
  name: string;
  avatar?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const [imgErr, setImgErr] = useState(false);
  const sizeCls =
    size === 'sm'
      ? 'h-9 w-9 text-xs'
      : size === 'lg'
      ? 'h-16 w-16 text-xl'
      : 'h-11 w-11 text-sm';

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const isImageUrl =
    Boolean(avatar) &&
    !imgErr &&
    (avatar!.startsWith('data:image/') ||
      avatar!.startsWith('https://') ||
      avatar!.startsWith('http://'));

  if (isImageUrl) {
    return (
      <img
        src={avatar}
        alt={name}
        onError={() => setImgErr(true)}
        className={`${sizeCls} shrink-0 rounded-full object-cover border border-slate-200`}
      />
    );
  }

  const preset = AVATAR_PRESETS[avatar || 'preset:emerald'] || AVATAR_PRESETS['preset:emerald'];

  return (
    <div
      className={`${sizeCls} ${preset.bg} ${preset.text} flex shrink-0 items-center justify-center rounded-full font-display font-semibold tracking-tight`}
      aria-label={name}
    >
      {initials || 'ZS'}
    </div>
  );
}
