import React, { useState, useMemo } from 'react';
import { History, Search, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';

const ACTION_BADGE_MAP = {
  CALL_NEXT: { cls: 'bg-primary/15 text-primary border-primary/30', en: 'Called', ne: 'बोलाइयो', group: 'QUEUE' },
  COMPLETE_TOKEN: { cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30', en: 'Completed', ne: 'सम्पन्न', group: 'QUEUE' },
  ISSUE_TOKEN: { cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30', en: 'Issued', ne: 'जारी', group: 'BOOKING' },
  BOOK_ONLINE: { cls: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30', en: 'Online Booked', ne: 'अनलाइन बुक', group: 'BOOKING' },
  CHECK_IN: { cls: 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30', en: 'Checked In', ne: 'उपस्थित', group: 'BOOKING' },
  CANCEL_TOKEN: { cls: 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30', en: 'Cancelled', ne: 'रद्द', group: 'BOOKING' },
  EXPIRE_TOKEN: { cls: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30', en: 'Expired', ne: 'म्याद समाप्त', group: 'BOOKING' },
  PAYMENT_VERIFIED: { cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30', en: 'Paid', ne: 'भुक्तानी', group: 'BOOKING' },
  RECALL: { cls: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30', en: 'Recalled', ne: 'पुनः बोलाइयो', group: 'QUEUE' },
  SKIP_TOKEN: { cls: 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30', en: 'Skipped', ne: 'छोडियो', group: 'QUEUE' },
  TRANSFER_TOKEN: { cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30', en: 'Transferred', ne: 'स्थानान्तरित', group: 'QUEUE' },
  MANUAL_OVERRIDE: { cls: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30', en: 'Override', ne: 'म्यानुअल', group: 'ADMIN' },
  COUNTER_UPDATE: { cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30', en: 'Counter', ne: 'काउन्टर', group: 'ADMIN' },
  REQUIREMENT_UPDATE: { cls: 'bg-primary/15 text-primary border-primary/30', en: 'Charter', ne: 'बडापत्र', group: 'ADMIN' },
  UPDATE_NOTICE: { cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30', en: 'Notice', ne: 'सूचना', group: 'ADMIN' },
  DELETE_NOTICE: { cls: 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30', en: 'Deleted', ne: 'हटाइयो', group: 'ADMIN' },
  INQUIRY_REPLY: { cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30', en: 'Replied', ne: 'जवाफ', group: 'ADMIN' },
  LOGIN: { cls: 'bg-slate-500/15 text-slate-700 dark:text-slate-200 border-slate-500/30', en: 'Signed In', ne: 'लगइन', group: 'ADMIN' },
  PASSWORD_RESET: { cls: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30', en: 'Auth Reset', ne: 'पासवर्ड', group: 'ADMIN' }
};

export default function AuditTrailTable({ department, auditLogs }) {
  const { L, num, isNe } = useLanguage();
  const isNid = department === 'nid';
  const [groupFilter, setGroupFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const formatTime = (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    const h = d.getHours();
    const m = d.getMinutes();
    const ampm = h >= 12 ? 'PM' : 'AM';
    return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${ampm}`;
  };

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return auditLogs.filter((log) => {
      const cfg = ACTION_BADGE_MAP[log.action];
      if (groupFilter !== 'ALL' && cfg?.group !== groupFilter) return false;
      if (!q) return true;
      return (
        String(log.details || '').toLowerCase().includes(q) ||
        String(log.detailsNe || '').toLowerCase().includes(q) ||
        String(log.officerName || '').toLowerCase().includes(q) ||
        String(log.tokenString || '').toLowerCase().includes(q)
      );
    });
  }, [auditLogs, groupFilter, searchQuery]);

  const filterTabs = [
    { key: 'ALL', label: L('All', 'सबै') },
    { key: 'QUEUE', label: L('Queue', 'लाम') },
    { key: 'BOOKING', label: L('Tickets', 'टोकन') },
    { key: 'ADMIN', label: L('Admin', 'प्रशासन') }
  ];

  return (
    <div className="card bg-base-100 border border-base-300/85 rounded-2xl shadow-xs overflow-hidden">
      <div className="bg-base-100 text-base-content border-b border-base-300/80 px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 font-bold text-xs sm:text-sm">
          <div className="size-8 rounded-lg bg-primary/10 text-primary border border-primary/20 grid place-items-center shrink-0">
            <History className="size-4" />
          </div>
          <span>
            {isNid
              ? L(
                  'Daily Operations & Audit Trail — National ID (NID)',
                  'दैनिक कार्य सम्पादन तथा अडिट दर्ता — राष्ट्रिय परिचयपत्र'
                )
              : L(
                  'Daily Operations & Audit Trail — Citizenship Service',
                  'दैनिक कार्य सम्पादन तथा अडिट दर्ता — नागरिकता सेवा'
                )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-base-200/70 border border-base-300/80">
            {filterTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setGroupFilter(tab.key)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                  groupFilter === tab.key
                    ? 'bg-base-100 text-base-content shadow-2xs border border-base-300/80'
                    : 'text-base-content/65 hover:text-base-content'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 h-8 px-2.5 rounded-xl bg-base-200/60 border border-base-300/80 focus-within:border-primary/50 focus-within:bg-base-100 transition-colors flex-1 sm:flex-none sm:w-48">
            <Search className="size-3.5 text-base-content/45 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={L('Filter logs...', 'अभिलेख खोज्नुहोस्...')}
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

          <span className="badge badge-sm bg-base-200 text-base-content/70 border border-base-300 py-2.5 px-3 tabular-nums font-semibold">
            {num(filteredLogs.length)} {L('Entries', 'अभिलेख')}
          </span>
        </div>
      </div>

      <div className="max-h-96 overflow-y-auto overflow-x-auto">
        <table className="table table-zebra text-xs sm:text-sm [&_:is(th,td):first-child]:pl-5 [&_:is(th,td):last-child]:pr-5">
          <thead className="sticky top-0 z-10 bg-base-200">
            <tr className="bg-base-200 text-base-content/70">
              <th>{L('Time', 'समय')}</th>
              <th>{L('Operation Detail', 'कार्य विवरण')}</th>
              <th>{L('Responsible Officer', 'जिम्मेवार अधिकृत')}</th>
              <th>{L('Status', 'स्थिति')}</th>
            </tr>
          </thead>
          <tbody id="auditTableBody">
            {filteredLogs.length === 0 ? (
              <tr>
                <td colSpan={4} className="text-center py-8 text-base-content/55">
                  {L('No matching audit records found.', 'मिल्दो अडिट अभिलेख फेला परेन।')}
                </td>
              </tr>
            ) : (
              filteredLogs.map((log, idx) => {
                const badgeCfg = ACTION_BADGE_MAP[log.action] || {
                  cls: 'bg-base-200 text-base-content/80 border-base-300',
                  en: log.action || 'Logged',
                  ne: log.action || 'दर्ता'
                };
                return (
                  <tr key={log._id || idx}>
                    <td className="font-mono whitespace-nowrap tabular-nums">
                      {formatTime(log.timestamp || log.createdAt)}
                    </td>
                    <td>{isNe ? log.detailsNe || log.details : log.details}</td>
                    <td>
                      {log.officerName === 'Counter Dispenser'
                        ? L('Counter Dispenser', 'काउन्टर डिस्पेन्सर')
                        : log.officerName || '—'}
                    </td>
                    <td>
                      <span className={`badge badge-sm border font-semibold whitespace-nowrap py-2.5 px-2.5 ${badgeCfg.cls}`}>
                        {L(badgeCfg.en, badgeCfg.ne)}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
