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

  return (
    <div id="queryCard" className="card bg-base-100 border border-base-300 rounded-2xl shadow-xs overflow-hidden">
      {/* Header Bar */}
      <div className="bg-base-100 text-base-content border-b border-base-300 px-5 py-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 font-bold text-xs sm:text-sm">
          <MessageSquareText className="size-4 text-primary shrink-0" />
          <span>{t('Ask a Question')}</span>
        </div>
        <div className="flex items-center gap-2">
          {receipt && (
            <span className="animate-pop-in badge badge-sm badge-success text-white font-semibold gap-1 py-2.5 px-3">
              <CheckCircle2 className="size-3.5" />
              <span>{L(`Ticket ${receipt} Submitted`, `टिकट ${receipt} दर्ता भयो`)}</span>
            </span>
          )}
          <span className="badge badge-sm bg-base-200 text-base-content/70 border border-base-300 py-2.5 px-3 font-semibold tabular-nums">
            {num(visibleInquiries.length)} {L('Threads', 'प्रश्नहरू')}
          </span>
        </div>
      </div>

      <div className="p-5 space-y-5">
        {/* Single-Line Ask a Question Form */}
        <form
          onSubmit={handleSubmit}
          className="p-3 sm:p-3.5 rounded-2xl bg-base-200/70 border border-base-300 flex flex-col md:flex-row items-stretch md:items-center gap-3"
        >
          {/* Question Input (Main Single Line) */}
          <label className="input bg-base-100 border-base-300 rounded-xl flex items-center gap-2.5 flex-1 h-11 px-3.5 focus-within:outline-none focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 transition-all duration-150">
            <MessageCircleQuestion className="size-4 text-primary shrink-0" />
            <input
              type="text"
              id="queryText"
              placeholder={t('Type your question…')}
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              className="grow text-sm focus:outline-none"
              required
            />
          </label>

          {/* Optional Name Input */}
          <label className="input bg-base-100 border-base-300 rounded-xl flex items-center gap-2 md:w-56 h-11 px-3.5 focus-within:outline-none focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 transition-all duration-150">
            <User className="size-4 text-base-content/50 shrink-0" />
            <input
              type="text"
              id="queryName"
              placeholder={t('Your name (optional)')}
              value={citizenName}
              onChange={(e) => setCitizenName(e.target.value)}
              className="grow text-sm focus:outline-none"
            />
          </label>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={posting}
            className="btn btn-primary h-11 px-6 rounded-xl font-bold shrink-0 shadow-md shadow-primary/20 hover:shadow-lg transition-all duration-150"
          >
            {posting ? (
              <span className="loading loading-spinner loading-xs" />
            ) : (
              <span>{t('Post')}</span>
            )}
          </button>
        </form>

        {/* Recent Questions List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-base-content/60 px-1">
            <span>{t('Recent Questions')}</span>
            <span className="text-[11px] font-medium normal-case text-base-content/50">
              {L('Verified responses by Information Officer', 'सूचना अधिकृतद्वारा प्रमाणित जवाफहरू')}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 max-h-80 overflow-y-auto pr-1">
            {visibleInquiries.length === 0 ? (
              <div className="text-center py-6 text-xs sm:text-sm text-base-content/55 border border-dashed border-base-300 rounded-xl">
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
                  className="animate-msg-in p-4 rounded-xl bg-base-200/40 hover:bg-base-200/70 border border-base-300 transition-colors space-y-2.5 text-xs sm:text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="size-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 font-bold">
                        <HelpCircle className="size-4" />
                      </span>
                      <span className="font-semibold text-base-content truncate">
                        {inq.queryText || inq.text}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs text-base-content/60">
                        {inq.citizenName || inq.author || 'Anonymous Citizen'} · {timeAgo(inq.createdAt)}
                      </span>
                      {isAnswered ? (
                        <span className="badge badge-xs badge-success text-white font-semibold gap-1 py-2 px-2.5">
                          <CheckCircle2 className="size-3" />
                          <span>{L('Answered', 'जवाफ दिइयो')}</span>
                        </span>
                      ) : (
                        <span className="badge badge-xs badge-warning text-amber-950 font-semibold gap-1 py-2 px-2.5">
                          <Clock className="size-3" />
                          <span>{t('awaiting reply')}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {isAnswered && replyText && (
                    <div className="ml-9 p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/80 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <p className="text-base-content/90 leading-relaxed">{replyText}</p>
                      <div className="inline-flex items-center gap-1.5 font-semibold text-emerald-800 dark:text-emerald-300 shrink-0 text-[11px]">
                        <ShieldCheck className="size-3.5" />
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
