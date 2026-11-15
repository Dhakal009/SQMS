import React, { useState } from 'react';
import {
  MessageSquare,
  CheckCircle2,
  Clock,
  Send,
  ShieldCheck,
  Bot,
  Reply
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useLanguage } from '../../context/LanguageContext.jsx';

export default function InquiriesInbox({ inquiries, setInquiries, showToast }) {
  const { L, num, timeAgo } = useLanguage();
  const [openTicketId, setOpenTicketId] = useState(null);
  const [replyDrafts, setReplyDrafts] = useState({});

  const pendingCount = inquiries.filter((q) => q.status === 'PENDING').length;
  const answeredCount = inquiries.filter((q) => q.status === 'ANSWERED').length;
  const chatbotCount = inquiries.filter((q) => q.channel === 'ai_chat').length;

  const handleSendReply = async (ticketId) => {
    const replyText = (replyDrafts[ticketId] || '').trim();
    if (!replyText) return;

    try {
      const updated = await api.put(`/queries/${ticketId}/reply`, { replyText });
      setInquiries((prev) => prev.map((q) => (q.ticketId === ticketId ? updated : q)));
      setOpenTicketId(null);
      showToast(L('Official response sent to citizen.', 'नागरिकलाई आधिकारिक जवाफ पठाइयो।'));
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      {/* 3 Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="card bg-base-100 border border-base-300 rounded-2xl p-5 flex-row items-center justify-between shadow-2xs">
          <div>
            <div className="text-xs font-bold uppercase text-base-content/60">
              {L('PENDING INQUIRIES', 'बाँकी सोधपुछ')}
            </div>
            <div className="text-2xl font-extrabold text-amber-600 mt-1 tabular-nums">{num(pendingCount)}</div>
          </div>
          <span className="badge badge-warning text-amber-950 font-bold py-2.5 px-3">{L('Active', 'सक्रिय')}</span>
        </div>

        <div className="card bg-base-100 border border-base-300 rounded-2xl p-5 flex-row items-center justify-between shadow-2xs">
          <div>
            <div className="text-xs font-bold uppercase text-base-content/60">
              {L('RESOLVED TODAY', 'आज सुनुवाइ गरिएको')}
            </div>
            <div className="text-2xl font-extrabold text-emerald-600 mt-1 tabular-nums">{num(answeredCount)}</div>
          </div>
          <span className="badge badge-success text-white font-bold py-2.5 px-3">{L('Cleared', 'सम्पन्न')}</span>
        </div>

        <div className="card bg-base-100 border border-base-300 rounded-2xl p-5 flex-row items-center justify-between shadow-2xs">
          <div>
            <div className="text-xs font-bold uppercase text-base-content/60">
              {L('PORTAL & CHATBOT', 'डिजिटल इनटेक')}
            </div>
            <div className="text-2xl font-extrabold text-primary mt-1 tabular-nums">{num(chatbotCount)}</div>
          </div>
          <span className="badge badge-info text-white font-bold py-2.5 px-3">{L('Online', 'अनलाइन')}</span>
        </div>
      </div>

      {/* Inquiries List Card */}
      <div className="card bg-base-100 border border-base-300 rounded-2xl shadow-xs overflow-hidden">
        <div className="bg-base-100 text-base-content border-b border-base-300 px-5 py-4 flex items-center gap-2.5 font-bold text-xs sm:text-sm">
          <MessageSquare className="size-4 text-primary" />
          <span>{L('Citizen Queries & Grievances Register', 'नागरिक सोधपुछ तथा गुनासो दर्ता')}</span>
        </div>

        <div className="p-5 space-y-4">
          {inquiries.length === 0 ? (
            <div className="text-center py-8 text-sm text-base-content/60">
              {L('No citizen queries found.', 'कुनै नागरिक सोधपुछ फेला परेन।')}
            </div>
          ) : (
            inquiries.map((q) => {
              const isAnswered = q.status === 'ANSWERED';
              const isOpen = openTicketId === q.ticketId;
              const replyText = q.officerReply?.replyText || '';

              return (
                <div
                  key={q.ticketId}
                  className="p-4 rounded-xl bg-base-200/60 border border-base-300 space-y-2.5 text-xs sm:text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="badge badge-xs badge-primary font-bold py-2 px-2.5">
                        {q.ticketId}
                      </span>
                      <strong className="font-bold">
                        {q.citizenName || L('Anonymous Citizen', 'अज्ञात नागरिक')}
                      </strong>
                      <span className="text-xs text-base-content/60">· {timeAgo(q.createdAt)}</span>
                      {q.channel === 'ai_chat' && (
                        <span className="badge badge-xs badge-info text-white font-semibold gap-1 py-2 px-2">
                          <Bot className="size-3" />
                          <span>AI Chat</span>
                        </span>
                      )}
                    </div>

                    <span
                      className={`badge badge-sm font-bold gap-1 py-2.5 px-2.5 ${
                        isAnswered ? 'badge-success text-white' : 'badge-warning text-amber-950'
                      }`}
                    >
                      {isAnswered ? <CheckCircle2 className="size-3" /> : <Clock className="size-3" />}
                      <span>{isAnswered ? L('ANSWERED', 'जवाफ दिइयो') : L('PENDING', 'प्रतीक्षामा')}</span>
                    </span>
                  </div>

                  <p className="text-base-content/90 font-medium leading-relaxed">{q.queryText}</p>

                  {replyText && (
                    <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs space-y-1">
                      <div className="inline-flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300">
                        <ShieldCheck className="size-3.5" />
                        <span>
                          {q.officerReply?.officerName || L('Information Officer', 'सूचना अधिकृत')} ·{' '}
                          {timeAgo(q.officerReply?.repliedAt)}
                        </span>
                      </div>
                      <p className="leading-relaxed">{replyText}</p>
                    </div>
                  )}

                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (isOpen) {
                          setOpenTicketId(null);
                        } else {
                          setOpenTicketId(q.ticketId);
                          setReplyDrafts((p) => ({ ...p, [q.ticketId]: replyText }));
                        }
                      }}
                      className="btn btn-xs btn-primary rounded-lg font-semibold gap-1.5"
                    >
                      <Reply className="size-3.5" />
                      <span>
                        {isAnswered ? L('Edit Reply', 'जवाफ सम्पादन') : L('Reply to Citizen', 'जवाफ दिनुहोस्')}
                      </span>
                    </button>
                  </div>

                  {isOpen && (
                    <div className="pt-2 space-y-2.5">
                      <textarea
                        rows={2}
                        value={replyDrafts[q.ticketId] || ''}
                        onChange={(e) =>
                          setReplyDrafts((p) => ({ ...p, [q.ticketId]: e.target.value }))
                        }
                        placeholder={L(
                          'Write official department response to citizen...',
                          'नागरिकका लागि आधिकारिक जवाफ लेख्नुहोस्...'
                        )}
                        className="textarea textarea-bordered w-full bg-base-100 border-base-300 rounded-xl text-xs sm:text-sm"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSendReply(q.ticketId)}
                          className="btn btn-sm btn-success text-white rounded-xl font-bold gap-1.5"
                        >
                          <Send className="size-3.5" />
                          <span>{L('Send Reply', 'जवाफ पठाउनुहोस्')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setOpenTicketId(null)}
                          className="btn btn-sm btn-ghost rounded-xl"
                        >
                          {L('Cancel', 'रद्द गर्नुहोस्')}
                        </button>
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
  );
}
