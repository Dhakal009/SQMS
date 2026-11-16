import React from 'react';
import { History } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';

export default function AuditTrailTable({ department, auditLogs }) {
  const { L, isNe } = useLanguage();
  const isNid = department === 'nid';

  const formatTime = (iso) => {
    if (!iso) return '12:18 PM';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '12:18 PM';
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
        <span className="badge badge-sm bg-base-200 text-base-content/70 border border-base-300 py-2.5 px-3">DAO-KTM-2083</span>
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
            {auditLogs.map((log, idx) => (
              <tr key={log._id || idx}>
                <td className="font-mono whitespace-nowrap tabular-nums">
                  {formatTime(log.timestamp || log.createdAt)}
                </td>
                <td>{isNe ? log.detailsNe || log.details : log.details}</td>
                <td>
                  {log.officerName === 'Counter Dispenser'
                    ? L('Counter Dispenser', 'काउन्टर डिस्पेन्सर')
                    : log.officerName || (isNid ? 'M. Rijal' : 'K. Bhusal')}
                </td>
                <td>
                  <span
                    className={`badge badge-sm font-bold whitespace-nowrap py-2.5 px-2.5 ${
                      log.action === 'RECALL'
                        ? 'badge-warning text-amber-950'
                        : 'badge-success text-white'
                    }`}
                  >
                    {log.action === 'ISSUE_TOKEN'
                      ? L('Issued', 'जारी')
                      : log.action === 'RECALL'
                      ? L('Recalled', 'पुनः बोलाइयो')
                      : L('Verified', 'प्रमाणित')}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
