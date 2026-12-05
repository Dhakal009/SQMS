import React, { useEffect, useRef } from 'react';
import { Megaphone, CheckCheck, Check } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';

export default function NoticesPage({
  announcements = [],
  readIds = [],
  onMarkAllRead
}) {
  const { t, L, pick, timeAgo, num, isNe } = useLanguage();

  // Snapshot which notices were unread right as the user opened the page
  const initialUnreadRef = useRef(
    new Set(announcements.filter((a) => !readIds.includes(a._id)).map((a) => a._id))
  );

  // Automatically mark all visible notices as read when the Notices page is opened
  useEffect(() => {
    if (!announcements.length) return;
    const unreadIds = announcements
      .map((a) => a._id)
      .filter((id) => id && !readIds.includes(id));
    if (unreadIds.length > 0) {
      onMarkAllRead?.(unreadIds);
    }
  }, [announcements, readIds, onMarkAllRead]);

  return (
    <div className="animate-fade-up space-y-5">
      <div className="card bg-base-100 border border-base-300/80 rounded-2xl shadow-xs overflow-hidden">
        <div className="bg-base-100 text-base-content border-b border-base-300/80 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-xl bg-primary/10 text-primary grid place-items-center shrink-0">
              <Megaphone className="size-4.5" />
            </div>
            <div>
              <h2 className="font-bold text-sm sm:text-base text-base-content leading-tight">
                {t('Official Notices & Circulars')}
              </h2>
              <p className="text-[11px] text-base-content/60 mt-0.5">
                {L(
                  'All active notices are marked as read automatically when opened.',
                  'यो पृष्ठ खोल्नासाथ सबै सक्रिय सूचनाहरू पढिएको रूपमा चिन्हित हुन्छन्।'
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {announcements.length > 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 rounded-lg">
                <CheckCheck className="size-3.5" />
                <span>{L('All Read', 'सबै पढियो')}</span>
              </span>
            )}
            <span className="badge badge-sm bg-base-200 text-base-content/70 border border-base-300 py-2 px-2.5 font-semibold tabular-nums">
              {isNe ? num(announcements.length) : announcements.length}
            </span>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-3">
          {announcements.length === 0 ? (
            <div className="text-center py-8 text-xs sm:text-sm text-base-content/55 border border-dashed border-base-300 rounded-xl">
              {L(
                'No active official circulars at the moment.',
                'हाल कुनै सक्रिय आधिकारिक परिपत्र छैन।'
              )}
            </div>
          ) : (
            announcements.map((ann) => {
              const priorityCls =
                ann.priority === 'CRITICAL'
                  ? 'badge-error text-white'
                  : ann.priority === 'URGENT'
                  ? 'badge-warning text-amber-950'
                  : 'badge-info text-white';
              const wasJustUnread = initialUnreadRef.current.has(ann._id);

              return (
                <article
                  key={ann._id}
                  className={`p-4 rounded-xl border space-y-2 text-xs sm:text-sm transition-colors ${
                    wasJustUnread
                      ? 'bg-primary/[0.04] border-primary/30'
                      : 'bg-base-200/35 border-base-300/80'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`badge badge-xs font-bold py-2 px-2 ${priorityCls}`}>
                        {ann.priority || 'ROUTINE'}
                      </span>
                      {ann.dispatchNo && (
                        <span className="font-mono text-[11px] text-base-content/60 font-semibold">
                          {ann.dispatchNo}
                        </span>
                      )}
                      <span className="font-bold text-base-content">{pick(ann.title)}</span>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-base-content/55">
                      <span>
                        {ann.signatoryName || 'DAO Kathmandu'} · {timeAgo(ann.publishedAt || ann.createdAt)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                        <Check className="size-3" />
                        <span>{L('Read', 'पढियो')}</span>
                      </span>
                    </div>
                  </div>
                  <p className="text-xs sm:text-[13px] text-base-content/80 leading-relaxed">
                    {pick(ann.body)}
                  </p>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
