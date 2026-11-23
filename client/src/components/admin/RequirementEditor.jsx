import React, { useState } from 'react';
import { FileCheck2, Edit3, Save, X, Loader2 } from 'lucide-react';
import { api } from '../../services/api.js';
import { useLanguage } from '../../context/LanguageContext.jsx';

export default function RequirementEditor({
  department,
  requirements,
  setRequirements,
  showToast
}) {
  const { L, num, isNe } = useLanguage();
  const [editingKey, setEditingKey] = useState(null);
  const [docsText, setDocsText] = useState('');
  const [feeInput, setFeeInput] = useState('0');
  const [slaInput, setSlaInput] = useState('');
  const [saving, setSaving] = useState(false);

  const filteredReqs = requirements.filter((r) => r.departmentCode === department);

  const startEdit = (item) => {
    setEditingKey(item.categoryKey);
    const lines = (item.documents || []).map((d) => (isNe ? d.ne || d.en : d.en));
    setDocsText(lines.join('\n'));
    setFeeInput(String(item.feeNpr ?? 0));
    setSlaInput(item.turnaroundTimeSla || 'Same Day');
  };

  const saveEdit = async (item) => {
    if (saving) return;
    const lines = docsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const updatedDocs = lines.map((line, idx) => ({
      id: `doc-${idx + 1}`,
      en: isNe ? item.documents?.[idx]?.en || line : line,
      ne: isNe ? line : item.documents?.[idx]?.ne || line,
      isMandatory: true,
      originalRequired: true,
      photocopiesRequired: 1
    }));

    setSaving(true);
    try {
      const updated = await api.put(`/requirements/${item.categoryKey}`, {
        documents: updatedDocs,
        feeNpr: Math.max(0, Number(feeInput) || 0),
        turnaroundTimeSla: slaInput.trim() || 'Same Day'
      });
      setRequirements((prev) =>
        prev.map((r) => (r.categoryKey === item.categoryKey ? updated : r))
      );
      setEditingKey(null);
      showToast(L('Citizen Charter updated in real time.', 'नागरिक बडापत्र अद्यावधिक गरियो।'));
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card bg-base-100 border border-base-300 rounded-2xl shadow-xs overflow-hidden">
      <div className="bg-base-100 text-base-content border-b border-base-300 px-5 py-4 flex items-center gap-2.5 font-bold text-xs sm:text-sm">
        <FileCheck2 className="size-4 text-primary" />
        <span>
          {department === 'nid'
            ? L('Citizen Charter — Required Documents (NID)', 'नागरिक बडापत्र — राष्ट्रिय परिचयपत्र')
            : L('Citizen Charter — Required Documents (Citizenship)', 'नागरिक बडापत्र — नागरिकता सेवा')}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="table table-zebra text-xs sm:text-sm [&_:is(th,td):first-child]:pl-5 [&_:is(th,td):last-child]:pr-5">
          <thead>
            <tr className="bg-base-200 text-base-content/70">
              <th>{L('Service Category', 'सेवा श्रेणी')}</th>
              <th>{L('Required Documents', 'आवश्यक कागजातहरू')}</th>
              <th className="whitespace-nowrap">{L('Fee (NPR)', 'शुल्क (रु.)')}</th>
              <th className="whitespace-nowrap">{L('Turnaround SLA', 'सेवा अवधि')}</th>
              <th className="w-28 text-right">{L('Actions', 'कार्य')}</th>
            </tr>
          </thead>
          <tbody>
            {filteredReqs.map((item) => {
              const isEditing = editingKey === item.categoryKey;
              const docNames = (item.documents || []).map((d) => (isNe ? d.ne : d.en)).join(', ');
              const feeVal = Number(item.feeNpr || 0);
              return (
                <React.Fragment key={item.categoryKey}>
                  <tr>
                    <td className="font-bold whitespace-nowrap align-top">
                      {item.categoryTitle?.en}
                      {item.categoryTitle?.ne ? ` (${item.categoryTitle.ne})` : ''}
                    </td>
                    <td className="leading-relaxed align-top">{docNames}</td>
                    <td className="whitespace-nowrap align-top font-semibold tabular-nums">
                      {feeVal === 0 ? L('Free (0)', 'निःशुल्क') : num(feeVal)}
                    </td>
                    <td className="whitespace-nowrap align-top text-base-content/80">
                      {item.turnaroundTimeSla || '—'}
                    </td>
                    <td className="text-right align-top">
                      <button
                        type="button"
                        onClick={() => (isEditing ? setEditingKey(null) : startEdit(item))}
                        className={`btn h-8 px-2.5 rounded-lg text-xs font-semibold gap-1.5 transition-colors ${
                          isEditing
                            ? 'bg-primary/10 border-primary/30 text-primary hover:bg-primary/20'
                            : 'bg-base-100 hover:bg-base-200 border border-base-300 text-base-content'
                        }`}
                      >
                        {isEditing ? (
                          <>
                            <X className="size-3.5" />
                            <span>{L('Cancel', 'रद्द')}</span>
                          </>
                        ) : (
                          <>
                            <Edit3 className="size-3.5" />
                            <span>{L('Edit', 'सम्पादन')}</span>
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                  {isEditing && (
                    <tr>
                      <td colSpan={5} className="bg-base-200/60 p-4 sm:p-5">
                        <div className="bg-base-100 border border-primary/25 rounded-2xl p-4 sm:p-5 shadow-md shadow-primary/5 space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-base-300/80">
                            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-base-content">
                              <Edit3 className="size-4 text-primary" />
                              <span>
                                {L('Editing:', 'सम्पादन:')}{' '}
                                {isNe
                                  ? item.categoryTitle?.ne || item.categoryTitle?.en
                                  : item.categoryTitle?.en}
                              </span>
                            </div>
                            <span className="badge badge-sm bg-primary/10 text-primary border-0 font-semibold py-2.5 px-3">
                              {docsText.split('\n').filter((s) => s.trim()).length}{' '}
                              {L('items', 'कागजात')}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div>
                              <label className="block text-xs font-semibold text-base-content/75 mb-1.5">
                                {L('Official Fee (NPR)', 'आधिकारिक शुल्क (रु.)')}
                              </label>
                              <input
                                type="number"
                                min="0"
                                value={feeInput}
                                onChange={(e) => setFeeInput(e.target.value)}
                                className="input input-sm h-10 w-full bg-base-100 border border-base-300 rounded-xl text-xs sm:text-sm tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 transition-all"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-base-content/75 mb-1.5">
                                {L('Turnaround Time SLA', 'सेवा अवधि (SLA)')}
                              </label>
                              <input
                                type="text"
                                value={slaInput}
                                onChange={(e) => setSlaInput(e.target.value)}
                                placeholder="e.g. Same Day"
                                className="input input-sm h-10 w-full bg-base-100 border border-base-300 rounded-xl text-xs sm:text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 transition-all"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-base-content/75 mb-1.5">
                              {L('Required Documents (one per line)', 'आवश्यक कागजातहरू (प्रति लाइन एक)')}
                            </label>
                            <textarea
                              rows={5}
                              value={docsText}
                              onChange={(e) => setDocsText(e.target.value)}
                              placeholder={L('Enter each required document on a new line...', 'प्रत्येक आवश्यक कागजात नयाँ लाइनमा लेख्नुहोस्...')}
                              className="textarea w-full p-3.5 bg-base-100 border border-base-300 rounded-xl text-xs sm:text-sm leading-relaxed focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 transition-all"
                            />
                          </div>

                          <div className="flex items-center justify-end gap-2.5 pt-1">
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => setEditingKey(null)}
                              className="btn h-9 px-4 bg-base-100 hover:bg-base-200 border border-base-300 text-base-content/80 rounded-xl text-xs font-semibold"
                            >
                              {L('Cancel', 'रद्द गर्नुहोस्')}
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => saveEdit(item)}
                              className="btn h-9 px-4 btn-primary rounded-xl font-semibold text-xs gap-1.5 shadow-sm shadow-primary/20"
                            >
                              {saving ? (
                                <Loader2 className="size-3.5 animate-spin" />
                              ) : (
                                <Save className="size-3.5" />
                              )}
                              <span>{L('Save Charter Update', 'बडापत्र सुरक्षित गर्नुहोस्')}</span>
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
