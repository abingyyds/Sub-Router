import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, CheckCheck, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSite } from '../context/SiteContext';
import { useAuth } from '../context/AuthContext';
import { getDistNotifications, markDistNotificationsRead } from '../api';

export default function NotificationBell() {
  const { t } = useTranslation();
  const { site } = useSite();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [personalItems, setPersonalItems] = useState([]);
  const [personalUnreadCount, setPersonalUnreadCount] = useState(0);
  const [personalLatestId, setPersonalLatestId] = useState(0);
  const [markingRead, setMarkingRead] = useState(false);

  const notifications = useMemo(() => {
    if (!Array.isArray(site?.notifications)) return [];
    return site.notifications
      .filter((item) => item?.content)
      .slice(0, 20);
  }, [site?.notifications]);

  const loadPersonalNotifications = useCallback(async () => {
    if (!user?.id) {
      setPersonalItems([]);
      setPersonalUnreadCount(0);
      setPersonalLatestId(0);
      return;
    }
    try {
      const res = await getDistNotifications(
        { page: 1, page_size: 20 },
        { skipErrorHandler: true },
      );
      if (res.data?.success && res.data.data) {
        const feed = res.data.data;
        setPersonalItems(Array.isArray(feed.items) ? feed.items : []);
        setPersonalUnreadCount(Number(feed.unread_counts?.payout ?? 0));
        setPersonalLatestId(Number(feed.latest_id || 0));
      }
    } catch {
      /* silent */
    }
  }, [user?.id]);

  useEffect(() => {
    loadPersonalNotifications();
  }, [loadPersonalNotifications]);

  useEffect(() => {
    if (open) {
      loadPersonalNotifications();
    }
  }, [open, loadPersonalNotifications]);

  const handleMarkPersonalRead = async () => {
    if (markingRead || personalUnreadCount <= 0 || personalLatestId <= 0) return;
    setMarkingRead(true);
    try {
      const res = await markDistNotificationsRead(
        { before_id: personalLatestId },
        { skipErrorHandler: true },
      );
      if (res.data?.success) {
        const now = Math.floor(Date.now() / 1000);
        setPersonalUnreadCount(0);
        setPersonalItems((prev) =>
          prev.map((item) => (item.read_time ? item : { ...item, read_time: now })),
        );
      }
    } catch {
      /* silent */
    } finally {
      setMarkingRead(false);
    }
  };

  const formatTime = (ts) => {
    if (!ts) return '';
    return new Date(ts * 1000).toLocaleString();
  };

  const badgeCount = personalUnreadCount > 0 ? personalUnreadCount + notifications.length : notifications.length;

  if (notifications.length === 0 && personalItems.length === 0) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full border border-brand-500/30 bg-brand-500 text-white shadow-2xl shadow-brand-500/30 transition hover:scale-105 hover:bg-brand-600 hover:opacity-50 focus:outline-none focus:ring-2 focus:ring-brand-400"
        aria-label={t('notifications.open')}
      >
        <Bell size={22} />
        {badgeCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold text-white ring-2 ring-[var(--page-bg)]">
            {badgeCount > 9 ? '9+' : badgeCount}
          </span>
        )}
      </button>

      {open && (
        <div className="modal-overlay fixed inset-0 z-[90] flex items-end justify-center px-4 py-6 sm:items-center" onClick={() => setOpen(false)}>
          <div
            className="flex max-h-[calc(100dvh-2rem)] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-page-card-border bg-[var(--page-bg)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-page-card-border bg-page-surface px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-500/15 text-page-link">
                  <Bell size={20} />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-page">{t('notifications.title')}</h2>
                  <p className="text-xs text-page-muted">{t('notifications.subtitle')}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full p-2 text-page-muted transition hover:bg-page-surface-hover hover:text-page"
                aria-label={t('common.close')}
              >
                <X size={18} />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
              {personalItems.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-page-secondary">
                      {t('notifications.payoutSection')}
                    </h3>
                    {personalUnreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkPersonalRead}
                        disabled={markingRead}
                        className="inline-flex items-center gap-1 text-xs font-medium text-page-link hover:underline disabled:opacity-50"
                      >
                        <CheckCheck size={14} />
                        {t('notifications.markAllRead')}
                      </button>
                    )}
                  </div>
                  {personalItems.map((item) => (
                    <div
                      key={`payout-${item.id}`}
                      className={`rounded-2xl border p-4 ${
                        item.read_time
                          ? 'border-page-card-border bg-page-surface'
                          : 'border-red-500/30 bg-red-500/5'
                      }`}
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-page">{item.title}</span>
                        {!item.read_time && (
                          <span className="shrink-0 rounded-full bg-red-500/15 px-2 py-0.5 text-[11px] font-medium text-red-500">
                            {t('notifications.unread')}
                          </span>
                        )}
                      </div>
                      <p className="whitespace-pre-wrap text-sm leading-6 text-page-secondary">
                        {item.content}
                      </p>
                      {item.created_time > 0 && (
                        <p className="mt-2 text-xs text-page-muted">{formatTime(item.created_time)}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {notifications.length > 0 && (
                <div className="space-y-3">
                  {personalItems.length > 0 && (
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-page-secondary">
                      {t('notifications.siteSection')}
                    </h3>
                  )}
                  {notifications.map((item, index) => (
                    <div key={`${item.publish_date || 'notice'}-${index}`} className="rounded-2xl border border-page-card-border bg-page-surface p-4">
                      <div className="mb-2 inline-flex rounded-full bg-brand-500/10 px-3 py-1 text-xs font-medium text-page-link">
                        {item.publish_date || t('notifications.notice')}
                      </div>
                      <p className="whitespace-pre-wrap text-sm leading-6 text-page-secondary">
                        {item.content}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
