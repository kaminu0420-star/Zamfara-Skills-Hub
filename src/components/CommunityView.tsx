import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Flag,
  Heart,
  MessageSquare,
  Plus,
  Send,
  ShieldAlert,
  X,
} from 'lucide-react';
import { api } from '../lib/api.ts';
import type { CommunityPost, UserProfile } from '../types.ts';
import { AvatarBadge } from './BrandMark.tsx';

export function CommunityView({
  token,
  user,
  onBack,
}: {
  token: string;
  user: UserProfile;
  onBack: () => void;
}) {
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'All' | 'Announcement' | 'Question' | 'Experience'>('All');

  // New post form
  const [composerOpen, setComposerOpen] = useState(false);
  const [newCategory, setNewCategory] = useState<'Question' | 'Experience' | 'Showcase'>('Question');
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Reply state
  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  // Report moderation modal state
  const [reportingPost, setReportingPost] = useState<CommunityPost | null>(null);
  const [reportReason, setReportReason] = useState('Spam or promotional link');
  const [reportNotice, setReportNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getCommunityPosts(token)
      .then((res) => {
        if (active) setPosts(res.posts);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load discussions.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.createCommunityPost(token, {
        category: newCategory,
        title: newTitle,
        body: newBody,
      });
      setPosts((prev) => [res.post, ...prev]);
      setNewTitle('');
      setNewBody('');
      setComposerOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not publish post.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLike = async (postId: string) => {
    try {
      const res = await api.likeCommunityPost(token, postId);
      setPosts((prev) => prev.map((p) => (p.id === postId ? res.post : p)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update like.');
    }
  };

  const handleReply = async (e: React.FormEvent, postId: string) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    try {
      const res = await api.replyCommunityPost(token, postId, replyText);
      setPosts((prev) => prev.map((p) => (p.id === postId ? res.post : p)));
      setReplyText('');
      setReplyOpenId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send reply.');
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportingPost) return;
    try {
      const res = await api.reportCommunityPost(token, reportingPost.id, reportReason);
      setReportNotice(res.message);
      if (res.hidden) {
        setPosts((prev) => prev.filter((p) => p.id !== reportingPost.id));
      } else {
        setPosts((prev) => prev.map((p) => (p.id === reportingPost.id ? res.post : p)));
      }
      setReportingPost(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit report.');
    }
  };

  const visiblePosts = posts.filter((p) =>
    filter === 'All' ? true : p.category === filter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="mb-1 inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Home</span>
          </button>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Tech Community
          </h1>
          <p className="text-sm text-slate-600">
            Announcements, peer questions, and project updates across Zamfara State.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setComposerOpen((o) => !o)}
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 text-sm font-semibold text-white hover:bg-emerald-800 shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Share Post or Question</span>
        </button>
      </div>

      {reportNotice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>{reportNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setReportNotice(null)}
            className="text-xs font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {composerOpen && (
        <form
          onSubmit={handleCreatePost}
          className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-900">
              New Community Post
            </h2>
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              className="text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              Cancel
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="post-cat" className="mb-1 block text-xs font-medium text-slate-700">
                Topic
              </label>
              <select
                id="post-cat"
                value={newCategory}
                onChange={(e) =>
                  setNewCategory(e.target.value as 'Question' | 'Experience' | 'Showcase')
                }
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900"
              >
                <option value="Question">Question</option>
                <option value="Experience">Experience</option>
                <option value="Showcase">Showcase</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="post-title" className="mb-1 block text-xs font-medium text-slate-700">
                Headline
              </label>
              <input
                id="post-title"
                type="text"
                required
                minLength={4}
                maxLength={120}
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Ask a question or share what you built..."
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900"
              />
            </div>
          </div>
          <div>
            <label htmlFor="post-body" className="mb-1 block text-xs font-medium text-slate-700">
              Details
            </label>
            <textarea
              id="post-body"
              rows={3}
              required
              minLength={10}
              maxLength={1000}
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              placeholder="Write clearly so fellow learners and mentors can help..."
              className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] rounded-xl bg-emerald-700 px-5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              {submitting ? 'Publishing...' : 'Publish Post'}
            </button>
          </div>
        </form>
      )}

      {/* Category Filter */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1" role="tablist">
        {(['All', 'Announcement', 'Question', 'Experience'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={filter === tab}
            onClick={() => setFilter(tab)}
            className={`min-h-[40px] rounded-xl px-4 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              filter === tab
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading community discussions...
        </div>
      ) : (
        <div className="space-y-4">
          {visiblePosts.map((post) => {
            const likedByMe = post.likes.includes(user.id);
            return (
              <article
                key={post.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <AvatarBadge name={post.authorName} size="sm" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {post.authorName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {post.authorRole} · {post.category} ·{' '}
                        {new Date(post.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  {!post.isAnnouncement && (
                    <button
                      type="button"
                      onClick={() => setReportingPost(post)}
                      title="Report post for moderation"
                      aria-label="Report post"
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-red-600"
                    >
                      <Flag className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <h2 className="mt-3 font-display text-lg font-bold text-slate-900">
                  {post.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{post.body}</p>

                <div className="mt-4 flex items-center gap-4 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => handleLike(post.id)}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                      likedByMe
                        ? 'text-emerald-700 bg-emerald-50'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${likedByMe ? 'fill-current' : ''}`} />
                    <span className="tabular-nums">{post.likes.length} Helpful</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setReplyOpenId((id) => (id === post.id ? null : post.id))
                    }
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    <MessageSquare className="h-4 w-4" />
                    <span className="tabular-nums">{post.replies.length} Replies</span>
                  </button>
                </div>

                {post.replies.length > 0 && (
                  <div className="mt-3 space-y-2.5 border-t border-slate-100 pt-3">
                    {post.replies.map((rep) => (
                      <div key={rep.id} className="rounded-xl bg-slate-50 px-4 py-3">
                        <p className="text-xs font-semibold text-slate-900">
                          {rep.authorName}{' '}
                          <span className="font-normal text-slate-500">
                            · {rep.authorRole}
                          </span>
                        </p>
                        <p className="mt-1 text-sm text-slate-700">{rep.body}</p>
                      </div>
                    ))}
                  </div>
                )}

                {replyOpenId === post.id && (
                  <form
                    onSubmit={(e) => handleReply(e, post.id)}
                    className="mt-3 flex items-center gap-2"
                  >
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write a helpful reply..."
                      className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900"
                    />
                    <button
                      type="submit"
                      aria-label="Send reply"
                      className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-700 text-white hover:bg-emerald-800 shrink-0"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </form>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Moderation & Reporting Modal */}
      {reportingPost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Report community post"
        >
          <form
            onSubmit={handleReportSubmit}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Report Content for Review
              </h2>
              <button
                type="button"
                onClick={() => setReportingPost(null)}
                aria-label="Close report modal"
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm text-slate-600">
              Select why &ldquo;{reportingPost.title}&rdquo; violates community guidelines. Posts flagged by multiple learners are automatically hidden pending review.
            </p>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900"
            >
              <option value="Spam or promotional link">Spam or promotional link</option>
              <option value="Harassment or disrespectful language">
                Harassment or disrespectful language
              </option>
              <option value="Misleading career or scholarship claim">
                Misleading career or scholarship claim
              </option>
              <option value="Off-topic content">Off-topic content</option>
            </select>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setReportingPost(null)}
                className="min-h-[44px] rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700"
              >
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
