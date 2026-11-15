import React, { useState } from 'react';
import { FileCheck2, Edit3, Save, X } from 'lucide-react';
import { api } from '../../services/api.js';
import { useLanguage } from '../../context/LanguageContext.jsx';

export default function RequirementEditor({
  department,
  requirements,
  setRequirements,
  showToast
}) {
  const { L, isNe } = useLanguage();
  const [editingKey, setEditingKey] = useState(null);
  const [docsText, setDocsText] = useState('');

  const filteredReqs = requirements.filter((r) => r.departmentCode === department);

  const startEdit = (item) => {
    setEditingKey(item.categoryKey);
    const lines = (item.documents || []).map((d) => (isNe ? d.ne || d.en : d.en));
    setDocsText(lines.join('\n'));
  };

  const saveEdit = async (item) => {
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

    try {
      const updated = await api.put(`/requirements/${item.categoryKey}`, {
        documents: updatedDocs
      });
      setRequirements((prev) =>
        prev.map((r) => (r.categoryKey === item.categoryKey ? updated : r))
      );
      setEditingKey(null);
      showToast(L('Citizen Charter updated in real time.', 'नागरिक बडापत्र अद्यावधिक गरियो।'));
    } catch (err) {
      showToast(err.message, 'error');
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
              <th className="w-28 text-right">{L('Actions', 'कार्य')}</th>
            </tr>
          </thead>
          <tbody>
            {filteredReqs.map((item) => {
              const isEditing = editingKey === item.categoryKey;
              const docNames = (item.documents || []).map((d) => (isNe ? d.ne : d.en)).join(', ');
              return (
                <React.Fragment key={item.categoryKey}>
                  <tr>
                    <td className="font-bold whitespace-nowrap align-top">
                      {item.categoryTitle?.en}
                      {item.categoryTitle?.ne ? ` (${item.categoryTitle.ne})` : ''}
                    </td>
                    <td className="leading-relaxed align-top">{docNames}</td>
                    <td className="text-right align-top">
                      <button
                        type="button"
                        onClick={() => (isEditing ? setEditingKey(null) : startEdit(item))}
                        className="btn btn-xs btn-outline border-base-300 rounded-lg gap-1.5"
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
                      <td colSpan={3} className="bg-base-200/70 p-5">
                        <div className="space-y-3.5">
                          <div>
                            <label className="block text-xs font-bold mb-1.5">
                              {L('Required Documents (one per line)', 'आवश्यक कागजातहरू (प्रति लाइन एक)')}
                            </label>
                            <textarea
                              rows={4}
                              value={docsText}
                              onChange={(e) => setDocsText(e.target.value)}
                              className="textarea textarea-bordered w-full bg-base-100 border-base-300 rounded-xl text-xs sm:text-sm"
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => saveEdit(item)}
                              className="btn btn-sm btn-primary rounded-xl font-bold gap-1.5"
                            >
                              <Save className="size-4" />
                              <span>{L('Save Charter Update', 'बडापत्र सुरक्षित गर्नुहोस्')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingKey(null)}
                              className="btn btn-sm btn-ghost rounded-xl"
                            >
                              {L('Cancel', 'रद्द गर्नुहोस्')}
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
