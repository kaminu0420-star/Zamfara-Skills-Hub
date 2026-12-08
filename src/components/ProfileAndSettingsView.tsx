import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronRight,
  HelpCircle,
  Lock,
  LogOut,
  Shield,
  Sliders,
  Upload,
  User,
} from 'lucide-react';
import { SKILL_CATEGORIES, ZAMFARA_LGAS } from '../data/catalog.ts';
import { api } from '../lib/api.ts';
import { uploadLearnerAvatar } from '../lib/storage.ts';
import type { Course, NotificationPrefs, SkillCategory, UserProfile } from '../types.ts';
import { AvatarBadge } from './BrandMark.tsx';

type SettingsSection =
  | 'overview'
  | 'edit-profile'
  | 'password'
  | 'notifications'
  | 'support'
  | 'legal';

export function ProfileAndSettingsView({
  user,
  token,
  courses,
  onUserUpdated,
  onLogout,
}: {
  user: UserProfile;
  token: string;
  courses: Course[];
  onUserUpdated: (updated: UserProfile) => void;
  onLogout: () => void;
}) {
  const [section, setSection] = useState<SettingsSection>('overview');
  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone || '');
  const [lga, setLga] = useState(user.lga || 'Gusau');
  const [educationLevel, setEducationLevel] = useState(user.educationLevel || '');
  const [bio, setBio] = useState(user.bio || '');
  const [avatar, setAvatar] = useState(user.avatar || 'preset:emerald');
  const [interests, setInterests] = useState<SkillCategory[]>(user.interests);
  const [prefs, setPrefs] = useState<NotificationPrefs>(user.notificationPrefs);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const completedCourses = courses.filter(
    (c) => (user.completedLessonIds[c.id]?.length ?? 0) === c.lessons.length
  );

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setErrorMsg(null);
    try {
      const nextUrl = await uploadLearnerAvatar(user.id, file);
      setAvatar(nextUrl);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not upload photo.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await api.updateProfile(token, {
        fullName,
        email,
        phone,
        lga,
        educationLevel,
        bio,
        avatar,
        interests,
      });
      onUserUpdated(res.user);
      setStatusMsg('Profile updated successfully.');
      setSection('overview');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePrefs = async (nextPrefs: NotificationPrefs) => {
    setPrefs(nextPrefs);
    setErrorMsg(null);
    try {
      const res = await api.updateProfile(token, { notificationPrefs: nextPrefs });
      onUserUpdated(res.user);
      setStatusMsg('Notification preferences updated.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update preferences.');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    if (newPassword !== confirmNewPassword) {
      setErrorMsg('New passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      const res = await api.changePassword(token, { currentPassword, newPassword });
      setStatusMsg(res.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setSection('overview');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to change password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Profile & Settings
          </h1>
          <p className="text-sm text-slate-600">
            Manage your learner profile, interests, account security, and preferences.
          </p>
        </div>
        {section !== 'overview' && (
          <button
            type="button"
            onClick={() => {
              setSection('overview');
              setErrorMsg(null);
            }}
            className="min-h-[42px] self-start rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back to Profile
          </button>
        )}
      </div>

      {statusMsg && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {errorMsg}
        </div>
      )}

      {section === 'overview' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Profile Summary Card */}
          <div className="space-y-6 lg:col-span-7">
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <AvatarBadge name={user.fullName} avatar={user.avatar} size="lg" />
                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-900">
                      {user.fullName}
                    </h2>
                    <p className="text-sm text-slate-600">{user.email}</p>
                    <p className="text-xs text-slate-500">
                      {user.lga || 'Gusau'}, Zamfara State
                      {user.phone ? ` · ${user.phone}` : ''}
                      {user.educationLevel ? ` · ${user.educationLevel}` : ''}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSection('edit-profile')}
                  className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  Edit Profile
                </button>
              </div>

              {user.bio && (
                <p className="mt-4 border-t border-slate-100 pt-4 text-sm text-slate-700">
                  {user.bio}
                </p>
              )}

              <div className="mt-5 border-t border-slate-100 pt-4">
                <p className="text-xs font-medium text-slate-500">Learning Interests</p>
                <p className="mt-1 text-sm font-medium text-slate-900">
                  {user.interests.length > 0
                    ? user.interests.join(' · ')
                    : 'No skill interests selected yet'}
                </p>
              </div>
            </section>

            {/* Completed Courses & Achievements */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="font-display text-base font-bold text-slate-900">
                Completed Courses & Achievements
              </h3>
              <div className="mt-4 grid grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">Courses Completed</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                    {completedCourses.length}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">Certificates Issued</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                    {user.certificates.length}
                  </p>
                </div>
              </div>

              {completedCourses.length > 0 && (
                <ul className="mt-4 divide-y divide-slate-100">
                  {completedCourses.map((c) => (
                    <li key={c.id} className="flex items-center justify-between py-2.5 text-sm">
                      <span className="font-medium text-slate-900">{c.title}</span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                        <Award className="h-3.5 w-3.5" />
                        Completed
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Settings Navigation Menu */}
          <aside className="lg:col-span-5">
            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white overflow-hidden">
              {[
                {
                  id: 'edit-profile' as const,
                  label: 'Edit Profile & Avatar',
                  desc: 'Update name, phone, LGA, photo, and skill interests',
                  icon: <User className="h-4 w-4 text-emerald-700" />,
                },
                {
                  id: 'password' as const,
                  label: 'Change Password',
                  desc: 'Update your account sign-in password',
                  icon: <Lock className="h-4 w-4 text-emerald-700" />,
                },
                {
                  id: 'notifications' as const,
                  label: 'Notification Preferences',
                  desc: 'Choose alerts for courses, reminders, and jobs',
                  icon: <Sliders className="h-4 w-4 text-emerald-700" />,
                },
                {
                  id: 'support' as const,
                  label: 'Help & Support',
                  desc: 'Learner FAQs and Gusau hub contact channels',
                  icon: <HelpCircle className="h-4 w-4 text-emerald-700" />,
                },
                {
                  id: 'legal' as const,
                  label: 'Privacy Policy & Terms',
                  desc: 'Data handling and community terms of use',
                  icon: <Shield className="h-4 w-4 text-emerald-700" />,
                },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className="flex min-h-[64px] w-full items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50">
                      {item.icon}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">{item.label}</p>
                      <p className="text-xs text-slate-500 truncate">{item.desc}</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                </button>
              ))}

              <button
                type="button"
                onClick={onLogout}
                className="flex min-h-[60px] w-full items-center gap-3.5 px-5 py-3.5 text-left text-red-700 hover:bg-red-50 transition-colors"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50">
                  <LogOut className="h-4 w-4 text-red-700" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Log Out</p>
                  <p className="text-xs text-red-600/80">End your current session securely</p>
                </div>
              </button>
            </div>
          </aside>
        </div>
      )}

      {section === 'edit-profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 space-y-5"
        >
          <h2 className="font-display text-lg font-bold text-slate-900">Edit Profile</h2>

          <div className="flex flex-wrap items-center gap-4">
            <AvatarBadge name={fullName || user.fullName} avatar={avatar} size="lg" />
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                {(['preset:emerald', 'preset:slate', 'preset:amber', 'preset:sky'] as const).map(
                  (preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAvatar(preset)}
                      className={`min-h-[38px] rounded-lg border px-3 text-xs font-medium capitalize ${
                        avatar === preset
                          ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      {preset.replace('preset:', '')}
                    </button>
                  )
                )}
              </div>
              <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                <Upload className="h-3.5 w-3.5" />
                <span>{uploadingAvatar ? 'Uploading...' : 'Upload Photo'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={uploadingAvatar}
                  onChange={handleAvatarUpload}
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="edit-name" className="mb-1.5 block text-sm font-medium text-slate-800">
                Full Name
              </label>
              <input
                id="edit-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="edit-email" className="mb-1.5 block text-sm font-medium text-slate-800">
                Email Address
              </label>
              <input
                id="edit-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="edit-phone" className="mb-1.5 block text-sm font-medium text-slate-800">
                Phone Number
              </label>
              <input
                id="edit-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+23480..."
                className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3.5 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="edit-lga" className="mb-1.5 block text-sm font-medium text-slate-800">
                Local Government Area
              </label>
              <select
                id="edit-lga"
                value={lga}
                onChange={(e) => setLga(e.target.value)}
                className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm"
              >
                {ZAMFARA_LGAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="edit-education" className="mb-1.5 block text-sm font-medium text-slate-800">
                Education Level <span className="font-normal text-slate-500">(Optional)</span>
              </label>
              <select
                id="edit-education"
                value={educationLevel}
                onChange={(e) => setEducationLevel(e.target.value)}
                className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm"
              >
                <option value="">Prefer not to say</option>
                <option value="Secondary School">Secondary School</option>
                <option value="ND / NCE">ND / NCE</option>
                <option value="Undergraduate">Undergraduate</option>
                <option value="HND / B.Sc.">HND / B.Sc.</option>
                <option value="Postgraduate">Postgraduate</option>
                <option value="Self-Taught / Bootcamp">Self-Taught / Bootcamp</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="edit-bio" className="mb-1.5 block text-sm font-medium text-slate-800">
              Bio & Career Focus
            </label>
            <textarea
              id="edit-bio"
              rows={3}
              maxLength={300}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-3 text-sm"
            />
          </div>

          <div>
            <span className="mb-2 block text-sm font-medium text-slate-800">
              Learning Interests
            </span>
            <div className="grid gap-2 sm:grid-cols-2">
              {SKILL_CATEGORIES.map((cat) => {
                const selected = interests.includes(cat.name);
                return (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() =>
                      setInterests((prev) =>
                        prev.includes(cat.name)
                          ? prev.filter((x) => x !== cat.name)
                          : [...prev, cat.name]
                      )
                    }
                    className={`flex min-h-[44px] items-center justify-between rounded-xl border px-3.5 text-sm font-medium ${
                      selected
                        ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                        : 'border-slate-200 text-slate-700'
                    }`}
                  >
                    <span>{cat.name}</span>
                    {selected && <CheckCircle2 className="h-4 w-4 text-emerald-700" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[46px] rounded-xl bg-emerald-700 px-6 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      )}

      {section === 'password' && (
        <form
          onSubmit={handleChangePassword}
          className="max-w-lg rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-slate-900">Change Password</h2>
          <div>
            <label htmlFor="cur-pw" className="mb-1.5 block text-sm font-medium text-slate-800">
              Current Password
            </label>
            <input
              id="cur-pw"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="new-pw" className="mb-1.5 block text-sm font-medium text-slate-800">
              New Password
            </label>
            <input
              id="new-pw"
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="conf-pw" className="mb-1.5 block text-sm font-medium text-slate-800">
              Confirm New Password
            </label>
            <input
              id="conf-pw"
              type="password"
              required
              minLength={6}
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3.5 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="min-h-[46px] rounded-xl bg-emerald-700 px-6 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            {saving ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      )}

      {section === 'notifications' && (
        <div className="max-w-xl rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Notification Preferences
          </h2>
          <div className="divide-y divide-slate-100">
            {(
              [
                {
                  key: 'newCourses',
                  label: 'New Courses & Tracks',
                  desc: 'Alerts when new digital skill modules are published',
                },
                {
                  key: 'learningReminders',
                  label: 'Learning Reminders',
                  desc: 'Gentle reminders to finish enrolled lessons',
                },
                {
                  key: 'opportunities',
                  label: 'Jobs, Internships & Scholarships',
                  desc: 'Notifications for upcoming deadlines and openings',
                },
                {
                  key: 'communityUpdates',
                  label: 'Tech Community Replies',
                  desc: 'Updates when mentors or peers reply to your posts',
                },
              ] as const
            ).map((item) => (
              <label
                key={item.key}
                className="flex min-h-[60px] cursor-pointer items-center justify-between gap-4 py-3"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{item.label}</p>
                  <p className="text-xs text-slate-500">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs[item.key]}
                  onChange={(e) =>
                    handleSavePrefs({ ...prefs, [item.key]: e.target.checked })
                  }
                  className="h-5 w-5 rounded border-slate-300 text-emerald-700 focus:ring-emerald-700"
                />
              </label>
            ))}
          </div>
        </div>
      )}

      {section === 'support' && (
        <div className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">Help & Support</h2>
          <div className="space-y-3 text-sm text-slate-700">
            <div>
              <p className="font-semibold text-slate-900">How do I earn a certificate?</p>
              <p className="mt-0.5 text-slate-600">
                Complete 100% of lessons inside a course with certification enabled. Your verified certificate code appears immediately in My Learning.
              </p>
            </div>
            <div>
              <p className="font-semibold text-slate-900">Can I learn on slower mobile networks?</p>
              <p className="mt-0.5 text-slate-600">
                Yes. All reading lessons and chapter highlights are structured in lightweight text so you can study with minimal mobile data.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="font-semibold text-slate-900">Learner Support Desk</p>
              <p className="mt-0.5 text-xs text-slate-600">
                Gusau Innovation Centre, Sokoto Road, Gusau · support@zamfaraskills.ng
              </p>
            </div>
          </div>
        </div>
      )}

      {section === 'legal' && (
        <div className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 space-y-5 text-sm text-slate-700">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">Privacy Policy</h2>
            <p className="mt-1.5 leading-relaxed text-slate-600">
              Zamfara Skills Hub stores only the personal details needed to manage your learning account, track lesson completion, and issue course certificates. Passwords are cryptographically hashed on the server and never shared with third parties.
            </p>
          </div>
          <div className="border-t border-slate-100 pt-4">
            <h2 className="font-display text-lg font-bold text-slate-900">Terms & Conditions</h2>
            <p className="mt-1.5 leading-relaxed text-slate-600">
              Learners agree to maintain respectful, constructive discussions in the Tech Community and avoid posting misleading job offers or spam. Community posts flagged by learners undergo moderation review.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
