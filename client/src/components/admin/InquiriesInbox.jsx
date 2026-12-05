import React, { useState, useMemo } from 'react';
import {
  MessageSquare,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Bot,
  Reply,
  Search,
  X
} from 'lucide-react';
import { api } from '../../services/api.js';
import { useLanguage } from '../../context/LanguageContext.jsx';

export default function InquiriesInbox({ inquiries, setInquiries, showToast }) {
  const { L, num, timeAgo } = useLanguage();
  const [openTicketId, setOpenTicketId] = useState(null);
  const [replyDrafts, setReplyDrafts] = useState({});
  const [filter, setFilter] = useState('ALL'); // ALL | PENDING | ANSWERED | AI
  const [searchQuery, setSearchQuery] = useState('');

  const pendingCount = inquiries.filter((q) => q.status === 'PENDING').length;
  const answeredCount = inquiries.filter((q) => q.status === 'ANSWERED').length;
  const chatbotCount = inquiries.filter((q) => q.channel === 'ai_chat').length;

  const filteredInquiries = useMemo(() => {
    const qStr = searchQuery.trim().toLowerCase();
    return inquiries.filter((q) => {
      if (filter === 'PENDING' && q.status !== 'PENDING') return false;
      if (filter === 'ANSWERED' && q.status !== 'ANSWERED') return false;
      if (filter === 'AI' && q.channel !== 'ai_chat') return false;
      if (!qStr) return true;
      return (
        String(q.ticketId || '').toLowerCase().includes(qStr) ||
        String(q.citizenName || '').toLowerCase().includes(qStr) ||
        String(q.queryText || '').toLowerCase().includes(qStr)
      );
    });
  }, [inquiries, filter, searchQuery]);

  const filterTabs = [
    { key: 'ALL', label: L('All', 'सबै'), count: inquiries.length },
    { key: 'PENDING', label: L('Pending', 'प्रतीक्षामा'), count: pendingCount },
    { key: 'ANSWERED', label: L('Answered', 'जवाफ दिइयो'), count: answeredCount },
    { key: 'AI', label: L('AI Chat', 'एआई च्याट'), count: chatbotCount }
  ];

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
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setFilter(filter === 'PENDING' ? 'ALL' : 'PENDING')}
          className={`card bg-base-100 border rounded-2xl p-4 sm:p-5 flex-row items-center justify-between gap-3 shadow-xs text-left transition-colors cursor-pointer ${
            filter === 'PENDING'
              ? 'border-warning/50 ring-1 ring-warning/25'
              : 'border-base-300/85 hover:border-primary/35'
          }`}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="size-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 grid place-items-center shrink-0">
              <Clock className="size-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase text-base-content/55 truncate">
                {L('PENDING INQUIRIES', 'बाँकी सोधपुछ')}
              </div>
              <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-0.5 tabular-nums leading-none">
                {num(pendingCount)}
              </div>
            </div>
          </div>
          <span className="badge badge-soft badge-warning border border-warning/25 font-semibold py-2.5 px-3 shrink-0">
            {L('Active', 'सक्रिय')}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setFilter(filter === 'ANSWERED' ? 'ALL' : 'ANSWERED')}
          className={`card bg-base-100 border rounded-2xl p-4 sm:p-5 flex-row items-center justify-between gap-3 shadow-xs text-left transition-colors cursor-pointer ${
            filter === 'ANSWERED'
              ? 'border-success/50 ring-1 ring-success/25'
              : 'border-base-300/85 hover:border-primary/35'
          }`}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="size-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 grid place-items-center shrink-0">
              <CheckCircle2 className="size-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase text-base-content/55 truncate">
                {L('ANSWERED', 'जवाफ दिइएका')}
              </div>
              <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5 tabular-nums leading-none">
                {num(answeredCount)}
              </div>
            </div>
          </div>
          <span className="badge badge-soft badge-success border border-success/25 font-semibold py-2.5 px-3 shrink-0">
            {L('Cleared', 'सम्पन्न')}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setFilter(filter === 'AI' ? 'ALL' : 'AI')}
          className={`card bg-base-100 border rounded-2xl p-4 sm:p-5 flex-row items-center justify-between gap-3 shadow-xs text-left transition-colors cursor-pointer ${
            filter === 'AI'
              ? 'border-info/50 ring-1 ring-info/25'
              : 'border-base-300/85 hover:border-primary/35'
          }`}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="size-10 rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20 grid place-items-center shrink-0">
              <Bot className="size-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase text-base-content/55 truncate">
                {L('AI CHAT ESCALATIONS', 'एआई च्याट सोधपुछ')}
              </div>
              <div className="text-2xl font-extrabold text-primary mt-0.5 tabular-nums leading-none">
                {num(chatbotCount)}
              </div>
            </div>
          </div>
          <span className="badge badge-soft badge-info border border-info/25 font-semibold py-2.5 px-3 shrink-0">
            {L('Escalated', 'पठाइएका')}
          </span>
        </button>
      </div>

      {/* Inquiries List Card */}
      <div className="card bg-base-100 border border-base-300/85 rounded-2xl shadow-xs overflow-hidden">
        <div className="bg-base-100 text-base-content border-b border-base-300/80 px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 font-bold text-xs sm:text-sm">
            <div className="size-8 rounded-lg bg-primary/10 text-primary border border-primary/20 grid place-items-center shrink-0">
              <MessageSquare className="size-4" />
            </div>
            <span>{L('Citizen Queries & Grievances Register', 'नागरिक सोधपुछ तथा गुनासो दर्ता')}</span>
          </div>

          {/* Filter Pills + Search */}
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-base-200/70 border border-base-300/80">
              {filterTabs.map((tab) => {
                const active = filter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFilter(tab.key)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer tabular-nums ${
                      active
                        ? 'bg-base-100 text-base-content shadow-2xs border border-base-300/80'
                        : 'text-base-content/65 hover:text-base-content'
                    }`}
                  >
                    {tab.label} <span className="opacity-60">({num(tab.count)})</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 h-8 px-2.5 rounded-xl bg-base-200/60 border border-base-300/80 focus-within:border-primary/50 focus-within:bg-base-100 transition-colors flex-1 sm:flex-none sm:w-52">
              <Search className="size-3.5 text-base-content/45 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={L('Search ticket or query...', 'टिकट वा प्रश्न खोज्नुहोस्...')}
                className="w-full min-w-0 bg-transparent text-xs placeholder:text-base-content/40 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                  className="text-base-content/45 hover:text-base-content cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-3.5">
          {filteredInquiries.length === 0 ? (
            <div className="text-center py-10 space-y-2.5">
              <div className="text-sm text-base-content/60">
                {inquiries.length === 0
                  ? L('No citizen queries found.', 'कुनै नागरिक सोधपुछ फेला परेन।')
                  : L('No queries match the current filter.', 'यस फिल्टरमा कुनै सोधपुछ फेला परेन।')}
              </div>
              {(filter !== 'ALL' || searchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setFilter('ALL');
                    setSearchQuery('');
                  }}
                  className="btn btn-xs btn-soft btn-primary border border-primary/25 rounded-lg font-semibold"
                >
                  {L('Reset Filters', 'फिल्टर हटाउनुहोस्')}
                </button>
              )}
            </div>
          ) : (
            filteredInquiries.map((q) => {
              const isAnswered = q.status === 'ANSWERED';
              const isOpen = openTicketId === q.ticketId;
              const replyText = q.officerReply?.replyText || '';

              return (
                <div
                  key={q.ticketId}
                  className="animate-msg-in p-4 rounded-xl bg-base-200/45 hover:bg-base-200/65 border border-base-300/80 transition-colors space-y-3 text-xs sm:text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="badge badge-xs badge-soft badge-primary border border-primary/25 font-mono font-semibold py-2 px-2.5">
                        {q.ticketId}
                      </span>
                      <strong className="font-semibold text-base-content">
                        {q.citizenName || L('Anonymous Citizen', 'अज्ञात नागरिक')}
                      </strong>
                      <span className="text-xs text-base-content/55">· {timeAgo(q.createdAt)}</span>
                      {q.channel === 'ai_chat' && (
                        <span className="badge badge-xs badge-soft badge-info border border-info/25 font-semibold gap-1 py-2 px-2">
                          <Bot className="size-3" />
                          <span>AI Chat</span>
                        </span>
                      )}
                    </div>

                    <span
                      className={`badge badge-sm badge-soft border font-semibold gap-1 py-2.5 px-2.5 ${
                        isAnswered
                          ? 'badge-success border-success/25'
                          : 'badge-warning border-warning/25'
                      }`}
                    >
                      {isAnswered ? <CheckCircle2 className="size-3" /> : <Clock className="size-3" />}
                      <span>{isAnswered ? L('ANSWERED', 'जवाफ दिइयो') : L('PENDING', 'प्रतीक्षामा')}</span>
                    </span>
                  </div>

                  <p className="text-base-content/90 font-medium leading-relaxed text-pretty">{q.queryText}</p>

                  {replyText && (
                    <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/80 text-xs space-y-1">
                      <div className="inline-flex items-center gap-1.5 font-semibold text-emerald-800 dark:text-emerald-300">
                        <ShieldCheck className="size-3.5" />
                        <span>
                          {q.officerReply?.officerName || L('Information Officer', 'सूचना अधिकृत')} ·{' '}
                          {timeAgo(q.officerReply?.repliedAt)}
                        </span>
                      </div>
                      <p className="leading-relaxed text-pretty">{replyText}</p>
                    </div>
                  )}

                  <div className="pt-0.5">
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
                      className="btn btn-xs h-8 px-3 btn-soft btn-primary border border-primary/25 rounded-lg font-semibold gap-1.5"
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
                          className="btn btn-sm btn-soft btn-success border border-success/30 rounded-xl font-semibold"
                        >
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
