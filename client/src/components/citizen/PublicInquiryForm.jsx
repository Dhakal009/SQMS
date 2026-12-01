import React, { useState } from 'react';
import {
  MessageSquareText,
  CheckCircle2,
  Clock,
  ShieldCheck,
  HelpCircle,
  User,
  MessageCircleQuestion
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useLanguage } from '../../context/LanguageContext.jsx';

export default function PublicInquiryForm({
  service,
  activeChecklistKey,
  inquiries,
  setInquiries,
  onSubmittedToast
}) {
  const { t, L, num, timeAgo } = useLanguage();
  const [queryText, setQueryText] = useState('');
  const [citizenName, setCitizenName] = useState('');
  const [posting, setPosting] = useState(false);
  const [receipt, setReceipt] = useState(null);

  const visibleInquiries = (inquiries || []).filter(
    (q) => q.departmentCode === service && q.channel === 'public_form'
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!queryText.trim() || posting) return;

    setPosting(true);
    try {
      const created = await api.post('/queries', {
        citizenName: citizenName.trim() || 'Anonymous Citizen',
        queryText: queryText.trim(),
        channel: 'public_form',
        departmentCode: service,
        category: activeChecklistKey
      });
      setInquiries((prev) => {
        if (prev.some((i) => i.ticketId === created.ticketId)) return prev;
        return [created, ...prev];
      });
      setReceipt(created.ticketId);
      setQueryText('');
      setCitizenName('');
      if (onSubmittedToast) {
        onSubmittedToast(
          L(
            `Question submitted (${created.ticketId}) · Forwarded to Information Officer`,
            `प्रश्न दर्ता भयो (${created.ticketId}) · सूचना अधिकृतकहाँ पठाइयो`
          )
        );
      }
      setTimeout(() => setReceipt(null), 6000);
    } catch (err) {
      if (onSubmittedToast) onSubmittedToast(err.message);
    } finally {
      setPosting(false);
    }
  };

  const MAX_LEN = 300;

  return (
    <div id="queryCard" className="card bg-base-100 border border-base-300/80 rounded-2xl shadow-xs overflow-hidden flex flex-col">
      {/* Header Bar */}
      <div className="px-4 sm:px-5 py-4 border-b border-base-300/80 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="size-9 rounded-xl bg-primary/10 text-primary grid place-items-center shrink-0">
            <MessageSquareText className="size-[18px]" />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-sm sm:text-base leading-tight">{t('Ask a Question')}</h3>
            <p className="text-[11px] text-base-content/55 leading-tight mt-0.5">
              {L('Answered by the Information Officer', 'सूचना अधिकृतद्वारा जवाफ')}
            </p>
          </div>
        </div>
        <span className="badge badge-sm bg-base-200 text-base-content/70 border border-base-300 py-2.5 px-3 font-semibold tabular-nums shrink-0">
          {num(visibleInquiries.length)} {L('Threads', 'प्रश्नहरू')}
        </span>
      </div>

      <div className="p-4 sm:p-5 space-y-5 flex-1">
        {receipt && (
          <div role="status" className="animate-pop-in flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-3 text-xs sm:text-sm text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 className="size-4 mt-0.5 shrink-0" />
            <span className="font-semibold">{L(`Ticket ${receipt} submitted`, `टिकट ${receipt} दर्ता भयो`)}</span>
          </div>
        )}

        {/* Ask form */}
        <form onSubmit={handleSubmit} className="rounded-2xl bg-base-200/60 border border-base-300 p-3.5 sm:p-4 space-y-3">
          <div>
            <label htmlFor="queryText" className="block text-xs font-semibold text-base-content/75 mb-1.5">
              {L('Your question', 'तपाईंको प्रश्न')}
            </label>
            <textarea
              id="queryText"
              rows={3}
              maxLength={MAX_LEN}
              required
              placeholder={t('Type your question…')}
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              className="textarea w-full min-h-24 resize-none bg-base-100 border border-base-300 rounded-xl text-base sm:text-sm leading-relaxed placeholder:text-base-content/35 focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/15 transition"
            />
            <div className="text-right text-[11px] text-base-content/45 tabular-nums mt-1">
              {queryText.length}/{MAX_LEN}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1 min-w-0">
              <label htmlFor="queryName" className="block text-xs font-semibold text-base-content/75 mb-1.5">
                {L('Name', 'नाम')} <span className="font-normal text-base-content/45">({L('optional', 'ऐच्छिक')})</span>
              </label>
              <div className="relative">
                <User className="size-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-base-content/40 pointer-events-none" />
                <input
                  type="text"
                  id="queryName"
                  autoComplete="name"
                  placeholder={t('Your name (optional)')}
                  value={citizenName}
                  onChange={(e) => setCitizenName(e.target.value)}
                  className="input w-full h-12 pl-10 bg-base-100 border border-base-300 rounded-xl text-base sm:text-sm placeholder:text-base-content/35 focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/15 transition"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={posting || !queryText.trim()}
              className="btn btn-primary h-12 w-full sm:w-auto px-7 rounded-xl font-bold gap-2 shadow-md shadow-primary/25 active:scale-[0.98] transition-all"
            >
              {posting && <span className="loading loading-spinner loading-xs" />}
              <span>{L('Post Question', 'प्रश्न पठाउनुहोस्')}</span>
            </button>
          </div>
        </form>

        {/* Recent Questions */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 px-1">
            <span className="text-xs font-bold uppercase tracking-wide text-base-content/60">{t('Recent Questions')}</span>
            <span className="text-[11px] text-base-content/50">
              {L('Verified responses by Information Officer', 'सूचना अधिकृतद्वारा प्रमाणित जवाफहरू')}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 max-h-[26rem] overflow-y-auto pr-0.5 sm:pr-1">
            {visibleInquiries.length === 0 ? (
              <div className="text-center py-8 px-4 text-xs sm:text-sm text-base-content/55 border border-dashed border-base-300 rounded-xl">
                <MessageCircleQuestion className="size-6 mx-auto mb-2 text-base-content/30" />
                {L(
                  'No public questions yet for this service division. Be the first to ask!',
                  'यस सेवा शाखाका लागि हाल कुनै सार्वजनिक प्रश्न छैन। पहिलो प्रश्न सोध्नुहोस्!'
                )}
              </div>
            ) : (
              visibleInquiries.map((inq) => {
                const isAnswered = inq.status === 'ANSWERED' || inq.status === 'replied';
                const replyText = inq.officerReply?.replyText || inq.reply;
                return (
                  <div
                    key={inq.ticketId || inq._id}
                    className="animate-msg-in p-3.5 sm:p-4 rounded-xl bg-base-200/40 hover:bg-base-200/70 border border-base-300 transition-colors space-y-3 text-xs sm:text-sm"
                  >
                    <div className="flex items-start gap-3">
                      <span className="size-8 rounded-lg bg-primary/10 text-primary grid place-items-center shrink-0">
                        <HelpCircle className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-base-content leading-snug break-words">{inq.queryText || inq.text}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                          <span className="text-[11px] text-base-content/55">
                            {inq.citizenName || inq.author || 'Anonymous Citizen'} · {timeAgo(inq.createdAt)}
                          </span>
                          {isAnswered ? (
                            <span className="badge badge-xs badge-success text-white font-semibold gap-1 py-2 px-2">
                              <CheckCircle2 className="size-3" />
                              <span>{L('Answered', 'जवाफ दिइयो')}</span>
                            </span>
                          ) : (
                            <span className="badge badge-xs badge-warning text-amber-950 font-semibold gap-1 py-2 px-2">
                              <Clock className="size-3" />
                              <span>{t('awaiting reply')}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {isAnswered && replyText && (
                      <div className="sm:ml-11 p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/80 text-xs space-y-2">
                        <p className="text-base-content/90 leading-relaxed break-words">{replyText}</p>
                        <div className="inline-flex items-center gap-1.5 font-semibold text-emerald-800 dark:text-emerald-300 text-[11px]">
                          <ShieldCheck className="size-3.5 shrink-0" />
                          <span>
                            {t(inq.officerReply?.officerName || 'Information Officer')} ·{' '}
                            {timeAgo(inq.officerReply?.repliedAt || inq.updatedAt)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}