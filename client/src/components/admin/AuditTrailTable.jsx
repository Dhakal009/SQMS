import React from 'react';
import { History } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';

const ACTION_BADGE_MAP = {
  CALL_NEXT: { cls: 'bg-primary/15 text-primary border-primary/30', en: 'Called', ne: 'बोलाइयो' },
  COMPLETE_TOKEN: { cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30', en: 'Completed', ne: 'सम्पन्न' },
  ISSUE_TOKEN: { cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30', en: 'Issued', ne: 'जारी' },
  BOOK_ONLINE: { cls: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30', en: 'Online Booked', ne: 'अनलाइन बुक' },
  CHECK_IN: { cls: 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30', en: 'Checked In', ne: 'उपस्थित' },
  CANCEL_TOKEN: { cls: 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30', en: 'Cancelled', ne: 'रद्द' },
  PAYMENT_VERIFIED: { cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30', en: 'Paid', ne: 'भुक्तानी' },
  RECALL: { cls: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30', en: 'Recalled', ne: 'पुनः बोलाइयो' },
  SKIP_TOKEN: { cls: 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30', en: 'Skipped', ne: 'छोडियो' },
  TRANSFER_TOKEN: { cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30', en: 'Transferred', ne: 'स्थानान्तरित' },
  MANUAL_OVERRIDE: { cls: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30', en: 'Override', ne: 'म्यानुअल' },
  COUNTER_UPDATE: { cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30', en: 'Counter', ne: 'काउन्टर' },
  REQUIREMENT_UPDATE: { cls: 'bg-primary/15 text-primary border-primary/30', en: 'Charter', ne: 'बडापत्र' },
  UPDATE_NOTICE: { cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30', en: 'Notice', ne: 'सूचना' },
  DELETE_NOTICE: { cls: 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30', en: 'Deleted', ne: 'हटाइयो' },
  INQUIRY_REPLY: { cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30', en: 'Replied', ne: 'जवाफ' },
  LOGIN: { cls: 'bg-slate-500/15 text-slate-700 dark:text-slate-200 border-slate-500/30', en: 'Signed In', ne: 'लगइन' },
  PASSWORD_RESET: { cls: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30', en: 'Auth Reset', ne: 'पासवर्ड' }
};

export default function AuditTrailTable({ department, auditLogs }) {
  const { L, num, isNe } = useLanguage();
  const isNid = department === 'nid';

  const formatTime = (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    const h = d.getHours();
    const m = d.getMinutes();
    const ampm = h >= 12 ? 'PM' : 'AM';
    return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${ampm}`;
  };

  return (
    <div className="card bg-base-100 border border-base-300 rounded-2xl shadow-xs overflow-hidden">
      <div className="bg-base-100 text-base-content border-b border-base-300 px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5 font-bold text-xs sm:text-sm">
          <History className="size-4 text-primary" />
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
        <span className="badge badge-sm bg-base-200 text-base-content/70 border border-base-300 py-2.5 px-3 tabular-nums">
          {num(auditLogs.length)} {L('Entries', 'अभिलेख')}
        </span>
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
            {auditLogs.map((log, idx) => {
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
                    <span className={`badge badge-sm border font-bold whitespace-nowrap py-2.5 px-2.5 ${badgeCfg.cls}`}>
                      {L(badgeCfg.en, badgeCfg.ne)}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
