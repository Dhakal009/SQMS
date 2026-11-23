import React, { useState } from 'react';
import { FileCheck2, Info, Download, CalendarClock, CheckCircle2, Circle, Banknote, Timer } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { OFFICE_INFO } from '../../assets/officeInfo.js';

export default function DocumentChecklist({ activeChecklist, activeChecklistKey, onDownloadToast }) {
  const { t, L, num, pick, isNe } = useLanguage();

  const [checkedDocs, setCheckedDocs] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('sqms_checked_docs') || '{}');
    } catch {
      return {};
    }
  });

  const documents = activeChecklist?.documents || [];
  const checkedForCategory = checkedDocs[activeChecklistKey] || {};
  const checkedCount = documents.filter((_, idx) => Boolean(checkedForCategory[idx])).length;
  const pct = documents.length > 0 ? Math.round((checkedCount / documents.length) * 100) : 0;

  const feeNpr = Number(activeChecklist?.feeNpr || 0);
  const feeLabel =
    feeNpr === 0
      ? L('Free (NPR 0)', 'निःशुल्क (रु. ०)')
      : L(`NPR ${feeNpr}`, `रु. ${num(feeNpr)}`);
  const slaLabel = activeChecklist?.turnaroundTimeSla || '—';
  const formattedRevisionDate = activeChecklist?.updatedAt
    ? new Date(activeChecklist.updatedAt).toLocaleDateString(isNe ? 'ne-NP' : 'en-GB', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      })
    : null;
  const sectionLabel =
    activeChecklistKey === 'nid'
      ? L(OFFICE_INFO.rooms.nidEn, OFFICE_INFO.rooms.nidNe)
      : L(OFFICE_INFO.rooms.citizenshipEn, OFFICE_INFO.rooms.citizenshipNe);

  const toggleDoc = (idx) => {
    setCheckedDocs((prev) => {
      const current = prev[activeChecklistKey] || {};
      const updated = {
        ...prev,
        [activeChecklistKey]: { ...current, [idx]: !current[idx] }
      };
      localStorage.setItem('sqms_checked_docs', JSON.stringify(updated));
      return updated;
    });
  };

  const handleDownloadForm = (e) => {
    e.preventDefault();
    const title = pick(activeChecklist?.categoryTitle) || 'Citizenship Service';
    const lines = [
      'GOVERNMENT OF NEPAL',
      'MINISTRY OF HOME AFFAIRS',
      'DISTRICT ADMINISTRATION OFFICE, KATHMANDU',
      '============================================================',
      `SERVICE CHECKLIST & WARD RECOMMENDATION TEMPLATE — ${title.toUpperCase()}`,
      `Official Fee: ${feeNpr === 0 ? 'Free (NPR 0)' : `NPR ${feeNpr}`} | Expected Turnaround: ${slaLabel}`,
      '',
      `Compliance Note: ${pick(activeChecklist?.complianceNote)}`,
      '',
      'Required Documents (Bring Originals + 1 Photocopy Set):',
      ...documents.map((d, i) => `  ${i + 1}. [ ] ${isNe ? d.ne : d.en}`),
      '',
      'Applicant Full Name: _______________________________________',
      'Permanent Address (Municipality / Ward No.): _______________',
      'Ward Chairperson Signature & Official Seal: ________________'
    ].join('\n');

    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DAO_Kathmandu_Checklist_${activeChecklistKey}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    if (onDownloadToast) {
      onDownloadToast(L('Ward Recommendation Template downloaded.', 'वडा सिफारिस फारम डाउनलोड गरियो।'));
    }
  };

  return (
    <div id="checklistCard" className="card bg-base-100 border border-base-300 rounded-2xl shadow-xs overflow-hidden">
      {/* Header Bar */}
      <div className="bg-base-100 text-base-content border-b border-base-300 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 font-bold text-xs sm:text-sm">
          <FileCheck2 className="size-4 text-primary shrink-0" />
          <span>
            {`${L('Document Checklist — ', 'कागजात जाँचसूची — ')}${pick(activeChecklist?.categoryTitle)}`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="badge badge-sm bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 py-2.5 px-3 font-semibold gap-1.5">
            <Banknote className="size-3.5 shrink-0" />
            <span>
              {L('Fee:', 'शुल्क:')} {feeLabel}
            </span>
          </span>
          <span className="badge badge-sm bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/25 py-2.5 px-3 font-semibold gap-1.5">
            <Timer className="size-3.5 shrink-0" />
            <span>
              {L('SLA:', 'समय:')} {slaLabel}
            </span>
          </span>
          {documents.length > 0 && (
            <div className="flex items-center gap-2">
              <progress
                className="progress progress-success w-20 h-2 bg-base-300 hidden sm:inline-block"
                value={checkedCount}
                max={documents.length}
              />
              <span className="badge badge-sm bg-base-200 text-base-content/70 border border-base-300 py-2.5 px-3 font-semibold tabular-nums">
                {isNe
                  ? `${num(checkedCount)} / ${num(documents.length)} तयार (${num(pct)}%)`
                  : `${checkedCount} / ${documents.length} Ready (${pct}%)`}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="p-5 space-y-5">
        {/* Compliance Note */}
        <div className="flex items-start gap-3 p-4 rounded-xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs sm:text-sm text-blue-950 dark:text-blue-200">
          <Info className="size-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
          <span className="leading-relaxed">{pick(activeChecklist?.complianceNote)}</span>
        </div>

        {/* Interactive Checklist Items (2-Column Responsive Grid) */}
        <ol className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {documents.map((doc, idx) => {
            const isChecked = Boolean(checkedForCategory[idx]);
            const docText = isNe ? doc.ne || doc.en : doc.en;
            return (
              <li
                key={doc.id || idx}
                onClick={() => toggleDoc(idx)}
                className={`flex items-center justify-between gap-3.5 p-3.5 sm:p-4 rounded-xl border cursor-pointer select-none transition-all duration-200 active:scale-[0.99] ${
                  isChecked
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800'
                    : 'bg-base-200/40 hover:bg-base-200 hover:border-base-content/20 border-base-300'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`size-6 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 tabular-nums transition-colors duration-200 ${
                      isChecked
                        ? 'bg-emerald-600 text-white'
                        : 'bg-base-300/80 text-base-content/70'
                    }`}
                  >
                    {num(idx + 1)}
                  </span>
                  <span
                    className={`text-xs sm:text-sm font-medium leading-snug transition-opacity duration-200 ${
                      isChecked ? 'line-through opacity-75' : ''
                    }`}
                  >
                    {docText}
                  </span>
                </div>

                {isChecked ? (
                  <CheckCircle2 className="animate-pop-in size-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : (
                  <Circle className="size-5 text-base-content/30 shrink-0 transition-transform duration-150" />
                )}
              </li>
            );
          })}
        </ol>

        {/* Footer & Download Action */}
        <div className="pt-3 border-t border-base-300 flex flex-wrap items-center justify-between gap-3 text-xs text-base-content/70">
          <div className="inline-flex items-center gap-1.5">
            <CalendarClock className="size-4 text-primary shrink-0" />
            <span>
              {formattedRevisionDate
                ? L(
                    `Last revised: ${formattedRevisionDate} · ${sectionLabel}`,
                    `अन्तिम संशोधन: ${num(formattedRevisionDate)} · ${sectionLabel}`
                  )
                : sectionLabel}
            </span>
          </div>
          <button
            type="button"
            onClick={handleDownloadForm}
            className="btn btn-sm btn-outline border-base-300 hover:bg-primary hover:text-primary-content rounded-xl gap-2 font-semibold"
          >
            <Download className="size-4" />
            <span>{t('Download Recommendation Form')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
