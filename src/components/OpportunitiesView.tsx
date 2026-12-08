import { useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Briefcase,
  Calendar,
  CheckCircle2,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import type { Opportunity, OpportunityType, UserProfile } from '../types.ts';

const TYPE_FILTERS: Array<OpportunityType | 'All'> = [
  'All',
  'Internship',
  'Employment',
  'Fellowship',
  'Training Programme',
  'Scholarship',
];

export function OpportunitiesView({
  opportunities,
  user,
  selectedOpportunity,
  onSelectOpportunity,
  onToggleSave,
  onApply,
}: {
  opportunities: Opportunity[];
  user: UserProfile;
  selectedOpportunity: Opportunity | null;
  onSelectOpportunity: (opp: Opportunity | null) => void;
  onToggleSave: (id: string) => Promise<void>;
  onApply: (id: string) => Promise<void>;
}) {
  const [typeFilter, setTypeFilter] = useState<OpportunityType | 'All'>('All');
  const [search, setSearch] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = opportunities.filter((opp) => {
    const matchesType = typeFilter === 'All' || opp.type === typeFilter;
    const matchesSaved = !savedOnly || user.savedOpportunityIds.includes(opp.id);
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      opp.title.toLowerCase().includes(q) ||
      opp.organization.toLowerCase().includes(q) ||
      opp.category.toLowerCase().includes(q) ||
      opp.location.toLowerCase().includes(q);
    return matchesType && matchesSaved && matchesSearch;
  });

  const handleSave = async (id: string) => {
    setBusyId(id);
    try {
      await onToggleSave(id);
    } finally {
      setBusyId(null);
    }
  };

  const handleApply = async (id: string) => {
    setBusyId(id);
    try {
      await onApply(id);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Jobs & Opportunities
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Internships, entry-level roles, fellowships, and scholarships for learners in Zamfara.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search role, org, or town..."
            aria-label="Search opportunities"
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
          />
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1" role="tablist">
          {TYPE_FILTERS.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={typeFilter === t}
              onClick={() => setTypeFilter(t)}
              className={`min-h-[42px] rounded-xl px-4 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                typeFilter === t
                  ? 'bg-emerald-700 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {t === 'All' ? 'All Opportunities' : t}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setSavedOnly((s) => !s)}
          className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            savedOnly
              ? 'border-slate-900 bg-slate-900 text-white'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Bookmark className="h-3.5 w-3.5" />
          <span>Saved ({user.savedOpportunityIds.length})</span>
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <Briefcase className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 font-display text-base font-bold text-slate-900">
            No matching opportunities
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Adjust your category filter or search terms to see available listings.
          </p>
        </div>
      ) : (
        <div className="lg:grid lg:grid-cols-12 lg:items-start lg:gap-6">
          <div className="grid gap-4 md:grid-cols-2 lg:col-span-7 lg:grid-cols-1 xl:grid-cols-2">
            {filtered.map((opp) => {
              const isSaved = user.savedOpportunityIds.includes(opp.id);
              const isApplied = user.appliedOpportunityIds.includes(opp.id);
              const activeOpp = selectedOpportunity?.id === opp.id;

              return (
                <article
                  key={opp.id}
                  className={`flex flex-col justify-between rounded-2xl border bg-white p-5 transition-all hover:shadow-sm ${
                    activeOpp ? 'border-[#05573C] ring-1 ring-[#05573C]/30' : 'border-slate-200'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="text-xs text-slate-500">
                        <span className="font-medium text-[#05573C]">{opp.type}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{opp.category}</span>
                      </div>
                      <button
                        type="button"
                        disabled={busyId === opp.id}
                        onClick={() => handleSave(opp.id)}
                        aria-label={isSaved ? 'Remove from saved' : 'Save opportunity'}
                        className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
                      >
                        {isSaved ? (
                          <BookmarkCheck className="h-4 w-4 text-[#05573C]" />
                        ) : (
                          <Bookmark className="h-4 w-4" />
                        )}
                      </button>
                    </div>

                    <h2 className="mt-1 font-display text-lg font-bold text-slate-900">
                      {opp.title}
                    </h2>
                    <p className="text-sm font-medium text-slate-700">{opp.organization}</p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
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
                      {opp.compensation || 'Details inside'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectOpportunity(opp)}
                      className={`min-h-[44px] rounded-xl px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        isApplied
                          ? 'border border-[#05573C] bg-[#EFF7F2] text-[#05573C]'
                          : 'bg-[#05573C] text-white hover:bg-[#044731]'
                      }`}
                    >
                      {isApplied ? 'Applied · View' : 'View & Apply'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop Persistent Master-Detail Panel (>= 1024px) */}
          {(() => {
            const desktopOpp = selectedOpportunity ?? filtered[0];
            if (!desktopOpp) return null;
            const isSavedDesktop = user.savedOpportunityIds.includes(desktopOpp.id);
            const isAppliedDesktop = user.appliedOpportunityIds.includes(desktopOpp.id);

            return (
              <aside className="hidden lg:sticky lg:top-20 lg:col-span-5 lg:block">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
                  <div>
                    <p className="text-xs font-semibold text-[#05573C]">
                      {desktopOpp.type} · {desktopOpp.category}
                    </p>
                    <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
                      {desktopOpp.title}
                    </h2>
                    <p className="text-sm text-slate-600">
                      {desktopOpp.organization} · {desktopOpp.location}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                    <div>
                      <span className="block text-slate-500">Deadline</span>
                      <span className="font-mono font-semibold text-slate-900">
                        {desktopOpp.deadline}
                      </span>
                    </div>
                    {desktopOpp.compensation && (
                      <div>
                        <span className="block text-slate-500">Support / Pay</span>
                        <span className="font-semibold text-slate-900">
                          {desktopOpp.compensation}
                        </span>
                      </div>
                    )}
                  </div>

                  <div>
                    <h3 className="font-display text-sm font-bold text-slate-900">
                      Description
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                      {desktopOpp.description}
                    </p>
                  </div>

                  <div>
                    <h3 className="font-display text-sm font-bold text-slate-900">
                      Requirements
                    </h3>
                    <ul className="mt-2 space-y-2">
                      {desktopOpp.requirements.map((req) => (
                        <li key={req} className="flex items-start gap-2.5 text-sm text-slate-700">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#05573C]" />
                          <span>{req}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-[#EFF7F2]/60 p-4">
                    <h3 className="font-display text-sm font-bold text-slate-900">
                      How to Apply
                    </h3>
                    <p className="mt-1 text-sm text-slate-700">
                      {desktopOpp.applicationInstructions}
                    </p>
                    <p className="mt-2 font-mono text-xs font-semibold text-[#05573C]">
                      Contact: {desktopOpp.applyContact}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      disabled={busyId === desktopOpp.id}
                      onClick={() => handleSave(desktopOpp.id)}
                      className="min-h-[46px] rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      {isSavedDesktop ? 'Saved' : 'Save'}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === desktopOpp.id || isAppliedDesktop}
                      onClick={() => handleApply(desktopOpp.id)}
                      className="min-h-[46px] flex-1 rounded-xl bg-[#05573C] px-5 text-sm font-semibold text-white hover:bg-[#044731] disabled:bg-[#05573C]/80 transition-colors"
                    >
                      {isAppliedDesktop ? 'Application Recorded' : 'Submit Interest / Mark Applied'}
                    </button>
                  </div>
                </div>
              </aside>
            );
          })()}
        </div>
      )}

      {/* Mobile & Tablet Opportunity Detail Modal (< 1024px) */}
      {selectedOpportunity && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-6 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="opp-modal-title"
        >
          <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl sm:rounded-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 p-5 sm:px-6">
              <div>
                <p className="text-xs font-medium text-[#05573C]">
                  {selectedOpportunity.type} · {selectedOpportunity.category}
                </p>
                <h2
                  id="opp-modal-title"
                  className="mt-1 font-display text-xl font-bold text-slate-900"
                >
                  {selectedOpportunity.title}
                </h2>
                <p className="text-sm text-slate-600">
                  {selectedOpportunity.organization} · {selectedOpportunity.location}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectOpportunity(null)}
                aria-label="Close opportunity details"
                className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="flex flex-wrap gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                <div>
                  <span className="text-slate-500 block">Deadline</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {selectedOpportunity.deadline}
                  </span>
                </div>
                {selectedOpportunity.compensation && (
                  <div>
                    <span className="text-slate-500 block">Support / Pay</span>
                    <span className="font-semibold text-slate-900">
                      {selectedOpportunity.compensation}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <h3 className="font-display text-sm font-bold text-slate-900">Description</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                  {selectedOpportunity.description}
                </p>
              </div>

              <div>
                <h3 className="font-display text-sm font-bold text-slate-900">Requirements</h3>
                <ul className="mt-2 space-y-2">
                  {selectedOpportunity.requirements.map((req) => (
                    <li key={req} className="flex items-start gap-2.5 text-sm text-slate-700">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  How to Apply
                </h3>
                <p className="mt-1 text-sm text-slate-700">
                  {selectedOpportunity.applicationInstructions}
                </p>
                <p className="mt-2 font-mono text-xs font-medium text-emerald-800">
                  Contact: {selectedOpportunity.applyContact}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 border-t border-slate-200 bg-white p-4 sm:px-6">
              <button
                type="button"
                disabled={busyId === selectedOpportunity.id}
                onClick={() => handleSave(selectedOpportunity.id)}
                className="min-h-[48px] rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                {user.savedOpportunityIds.includes(selectedOpportunity.id) ? 'Saved' : 'Save'}
              </button>
              <button
                type="button"
                disabled={
                  busyId === selectedOpportunity.id ||
                  user.appliedOpportunityIds.includes(selectedOpportunity.id)
                }
                onClick={() => handleApply(selectedOpportunity.id)}
                className="min-h-[48px] flex-1 rounded-xl bg-emerald-700 px-5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:bg-emerald-900/80 transition-colors"
              >
                {user.appliedOpportunityIds.includes(selectedOpportunity.id)
                  ? 'Application Recorded'
                  : 'Submit Interest / Mark Applied'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
