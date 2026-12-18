import { Bell, CheckCheck } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { notificationsApi } from "../lib/api";
import type { AppNotification } from "../types/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export function NotificationMenu() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const reducedMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    void notificationsApi.list().then((result) => {
      if (cancelled) return;
      setItems(result.notifications);
      setUnreadCount(result.unreadCount);
    }).catch(() => {
      // Notifications are a convenience; don't interrupt the authenticated shell.
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [user]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  const markRead = async (item: AppNotification) => {
    if (item.isRead) return;
    try {
      const updated = await notificationsApi.markRead(item.id);
      setItems((current) => current.map((notification) => notification.id === item.id ? updated : notification));
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch {
      showToast("Could not update this notification", "error");
    }
  };

  const markAllRead = async () => {
    if (unreadCount === 0) return;
    try {
      await notificationsApi.markAllRead();
      setItems((current) => current.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
    } catch {
      showToast("Could not update notifications", "error");
    }
  };

  if (!user) return null;

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
        aria-expanded={open}
        aria-controls="hallbook-notification-panel"
        onClick={() => setOpen((value) => !value)}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D9D2C5] text-[#5C5850] transition-colors hover:border-[#A18B68] hover:bg-[#F3F0E9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A18B68] dark:border-[#2E2F29] dark:text-[#B8B2A6] dark:hover:border-[#C5B08B] dark:hover:bg-[#262722]"
      >
        <Bell className="h-4 w-4" />
        <AnimatePresence initial={false}>
          {unreadCount > 0 ? (
            <motion.span
              key={unreadCount}
              initial={reducedMotion ? false : { scale: 0.65, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: reducedMotion ? 1 : 0.65, opacity: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.18 }}
              className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#8C3B3B] px-1 text-[9px] font-semibold leading-none text-white"
            >{unreadCount > 99 ? "99+" : unreadCount}</motion.span>
          ) : null}
        </AnimatePresence>
      </button>

      <AnimatePresence>
        {open ? (
          <motion.section
            id="hallbook-notification-panel"
            aria-label="Notifications"
            initial={reducedMotion ? false : { opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: reducedMotion ? 0 : -4, scale: reducedMotion ? 1 : 0.99 }}
            transition={{ duration: reducedMotion ? 0 : 0.16, ease: "easeOut" }}
            className="absolute right-0 top-12 z-50 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-[#D9D2C5] bg-[#FAF8F4] shadow-xl dark:border-[#2E2F29] dark:bg-[#1E1F1B]"
          >
            <header className="flex items-center justify-between border-b border-[#D9D2C5]/70 px-4 py-3 dark:border-[#2E2F29]">
              <div>
                <h2 className="font-serif text-lg text-[#242522] dark:text-[#F3F0E9]">Notifications</h2>
                <p className="text-[11px] text-[#6E6A61] dark:text-[#9E998E]">{unreadCount} unread</p>
              </div>
              <button type="button" onClick={() => void markAllRead()} disabled={!unreadCount} className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[10px] font-medium uppercase tracking-wide text-[#6E6A61] transition-colors hover:bg-[#EAE4D8] disabled:opacity-40 dark:text-[#B8B2A6] dark:hover:bg-[#262722]">
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
            </header>
            <div className="max-h-[min(65vh,28rem)] overflow-y-auto">
              {loading ? <p className="px-4 py-6 text-center text-xs text-[#6E6A61] dark:text-[#9E998E]">Loading notifications…</p> : null}
              {!loading && items.length === 0 ? <p className="px-4 py-8 text-center text-xs text-[#6E6A61] dark:text-[#9E998E]">You’re all caught up.</p> : null}
              {!loading ? items.map((item) => (
                <button key={item.id} type="button" onClick={() => void markRead(item)} className={`block w-full border-b border-[#D9D2C5]/50 px-4 py-3 text-left transition-colors last:border-b-0 hover:bg-[#F3F0E9] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#A18B68] dark:border-[#2E2F29] dark:hover:bg-[#262722] ${item.isRead ? "opacity-70" : ""}`}>
                  <span className="flex items-start gap-2.5">
                    {!item.isRead ? <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#A18B68] dark:bg-[#C5B08B]" /> : <span className="w-1.5 shrink-0" />}
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-medium text-[#242522] dark:text-[#F3F0E9]">{item.title}</span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-[#6E6A61] dark:text-[#9E998E]">{item.message}</span>
                      <time className="mt-1.5 block text-[10px] text-[#9E998E]" dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString()}</time>
                    </span>
                  </span>
                </button>
              )) : null}
            </div>
          </motion.section>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
