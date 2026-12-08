import { Award, Bell, BookOpen, Briefcase, Megaphone, Sparkles, X } from 'lucide-react';
import type { AppTab, NotificationItem } from '../types.ts';

export function NotificationsSheet({
  notifications,
  onClose,
  onMarkRead,
  onMarkAllRead,
  onNavigateTab,
}: {
  notifications: NotificationItem[];
  onClose: () => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onNavigateTab: (tab: AppTab) => void;
}) {
  const unreadCount = notifications.filter((n) => !n.read).length;

  const getIcon = (type: NotificationItem['type']) => {
    switch (type) {
      case 'course':
        return <BookOpen className="h-4 w-4 text-emerald-700" />;
      case 'opportunity':
        return <Briefcase className="h-4 w-4 text-sky-700" />;
      case 'announcement':
        return <Megaphone className="h-4 w-4 text-amber-700" />;
      case 'certificate':
        return <Award className="h-4 w-4 text-amber-700" />;
      case 'reminder':
      default:
        return <Sparkles className="h-4 w-4 text-emerald-700" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Notifications"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Bell className="h-5 w-5 text-slate-900" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Notifications
            </h2>
            {unreadCount > 0 && (
              <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                ({unreadCount} unread)
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-2.5">
          <span className="text-xs text-slate-500">Course updates, reminders & alerts</span>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="min-h-[36px] text-xs font-semibold text-emerald-700 hover:underline"
            >
              Mark all read
            </button>
          )}
        </div>

        <div className="flex-1 divide-y divide-slate-100 overflow-y-auto">
          {notifications.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (!item.read) onMarkRead(item.id);
                if (item.targetTab) {
                  onNavigateTab(item.targetTab);
                  onClose();
                }
              }}
              className={`flex w-full items-start gap-3.5 px-5 py-4 text-left transition-colors hover:bg-slate-50 ${
                item.read ? 'bg-white' : 'bg-emerald-50/40'
              }`}
            >
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100">
                {getIcon(item.type)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                  {!item.read && (
                    <span className="text-[11px] font-semibold text-emerald-700 shrink-0">
                      New
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {item.message}
                </p>
                <p className="mt-1.5 text-[11px] text-slate-400">
                  {new Date(item.createdAt).toLocaleDateString()}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
