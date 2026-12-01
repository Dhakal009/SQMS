import React, { useState, useEffect } from 'react';
import { Save, Loader2, Plus, Trash2, RotateCcw } from 'lucide-react';
import { api } from '../../services/api.js';
import { useLanguage } from '../../context/LanguageContext.jsx';
import SelectDropdown from '../common/SelectDropdown.jsx';

export default function RequirementEditor({
  department,
  requirements,
  setRequirements,
  showToast
}) {
  const { L, num, isNe } = useLanguage();
  const filteredReqs = requirements.filter((r) => r.departmentCode === department);

  const [selectedKey, setSelectedKey] = useState(() => filteredReqs[0]?.categoryKey || null);
  const [docsList, setDocsList] = useState([]);
  const [feeInput, setFeeInput] = useState('0');
  const [feeTypeInput, setFeeTypeInput] = useState('FREE');
  const [slaInput, setSlaInput] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!filteredReqs.length) {
      setSelectedKey(null);
      return;
    }
    const stillExists = filteredReqs.some((r) => r.categoryKey === selectedKey);
    if (!stillExists) {
      setSelectedKey(filteredReqs[0].categoryKey);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [department, requirements.length]);

  const activeItem = filteredReqs.find((r) => r.categoryKey === selectedKey) || filteredReqs[0] || null;

  useEffect(() => {
    if (!activeItem) return;
    setDocsList(
      (activeItem.documents || []).map((d, idx) => ({
        id: d.id || `doc-${idx + 1}`,
        en: d.en || '',
        ne: d.ne || d.en || ''
      }))
    );
    setFeeInput(String(activeItem.feeNpr ?? 0));
    setFeeTypeInput(activeItem.feeType || (Number(activeItem.feeNpr || 0) === 0 ? 'FREE' : 'SERVICE_FEE'));
    setSlaInput(activeItem.turnaroundTimeSla || 'Same Day');
  }, [activeItem?.categoryKey, activeItem?.updatedAt]);

  const handleDocChange = (idx, value) => {
    setDocsList((prev) =>
      prev.map((doc, i) => {
        if (i !== idx) return doc;
        return isNe ? { ...doc, ne: value, en: doc.en || value } : { ...doc, en: value, ne: doc.ne || value };
      })
    );
  };

  const handleAddDoc = () => {
    setDocsList((prev) => [...prev, { id: `doc-${Date.now()}`, en: '', ne: '' }]);
  };

  const handleRemoveDoc = (idx) => {
    setDocsList((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleReset = () => {
    if (!activeItem) return;
    setDocsList(
      (activeItem.documents || []).map((d, idx) => ({
        id: d.id || `doc-${idx + 1}`,
        en: d.en || '',
        ne: d.ne || d.en || ''
      }))
    );
    setFeeInput(String(activeItem.feeNpr ?? 0));
    setFeeTypeInput(activeItem.feeType || (Number(activeItem.feeNpr || 0) === 0 ? 'FREE' : 'SERVICE_FEE'));
    setSlaInput(activeItem.turnaroundTimeSla || 'Same Day');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!activeItem || saving) return;

    const cleanedDocs = docsList
      .map((d, idx) => {
        const text = (isNe ? d.ne : d.en).trim();
        if (!text) return null;
        return {
          id: `doc-${idx + 1}`,
          en: isNe ? d.en.trim() || text : text,
          ne: isNe ? text : d.ne.trim() || text,
          isMandatory: true,
          originalRequired: true,
          photocopiesRequired: 1
        };
      })
      .filter(Boolean);

    setSaving(true);
    try {
      const updated = await api.put(`/requirements/${activeItem.categoryKey}`, {
        documents: cleanedDocs,
        feeNpr: Math.max(0, Number(feeInput) || 0),
        feeType: feeTypeInput,
        turnaroundTimeSla: slaInput.trim() || 'Same Day'
      });
      setRequirements((prev) =>
        prev.map((r) => (r.categoryKey === activeItem.categoryKey ? updated : r))
      );
      showToast(L('Citizen Charter updated.', 'नागरिक बडापत्र अद्यावधिक गरियो।'));
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const formatFeeSummary = (item) => {
    const val = Number(item.feeNpr || 0);
    if (item.feeType === 'VERIFY') return L('Verify', 'पुष्टि');
    if (val === 0) return L('Free', 'निःशुल्क');
    return L(`NPR ${val}`, `रु. ${num(val)}`);
  };

  const feeTypeOptions = [
    { value: 'FREE', label: L('Free', 'निःशुल्क') },
    { value: 'STAMP', label: L('Stamp Charge', 'टिकट शुल्क') },
    { value: 'SERVICE_FEE', label: L('Service Fee', 'सेवा शुल्क') },
    { value: 'VERIFY', label: L('Verify at DAO', 'कार्यालयमा पुष्टि') }
  ];

  return (
    <div className="card bg-base-100 border border-base-300 rounded-2xl shadow-xs overflow-visible">
      <div className="grid grid-cols-1 lg:grid-cols-12 lg:divide-x divide-base-300">
        {/* Left: Minimal Category Sidebar */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 border-base-300">
          <div className="px-5 py-3.5 border-b border-base-300/80 text-[11px] font-bold uppercase text-base-content/55">
            {department === 'nid'
              ? L('NID Categories', 'एनआईडी श्रेणीहरू')
              : L('Citizenship Categories', 'नागरिकता श्रेणीहरू')}
          </div>
          <div className="p-2 space-y-0.5">
            {filteredReqs.map((item) => {
              const isSelected = activeItem?.categoryKey === item.categoryKey;
              return (
                <button
                  key={item.categoryKey}
                  type="button"
                  onClick={() => setSelectedKey(item.categoryKey)}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-left flex items-center justify-between gap-2 transition-colors duration-150 cursor-pointer ${
                    isSelected
                      ? 'bg-primary/10 text-primary font-semibold'
                      : 'hover:bg-base-200/70 text-base-content/85 font-medium'
                  }`}
                >
                  <span className="text-xs sm:text-sm truncate">
                    {isNe ? item.categoryTitle?.ne || item.categoryTitle?.en : item.categoryTitle?.en}
                  </span>
                  <span className="text-[11px] text-base-content/50 shrink-0 tabular-nums">
                    {formatFeeSummary(item)}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right: Clean Single-Category Editor */}
        {activeItem && (
          <form onSubmit={handleSave} className="lg:col-span-8 flex flex-col justify-between">
            <div className="p-5 sm:p-6 space-y-6">
              {/* Category Heading */}
              <div className="flex items-baseline justify-between gap-3 pb-4 border-b border-base-300/75">
                <h3 className="text-base font-bold text-base-content">
                  {isNe ? activeItem.categoryTitle?.ne || activeItem.categoryTitle?.en : activeItem.categoryTitle?.en}
                </h3>
                <span className="text-xs text-base-content/50 tabular-nums">
                  {isNe ? `${num(docsList.length)} कागजात` : `${docsList.length} documents`}
                </span>
              </div>

              {/* Fee, Type & SLA */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-base-content/65 mb-1.5">
                    {L('Fee', 'शुल्क')}
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-base-content/45 pointer-events-none select-none">
                      {L('NPR', 'रु.')}
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min="0"
                      value={feeInput}
                      onChange={(e) => setFeeInput(e.target.value)}
                      placeholder="0"
                      className="input h-10 w-full pl-12 pr-3.5 bg-base-100 border border-base-300 rounded-xl text-sm font-semibold tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-base-content/65 mb-1.5">
                    {L('Fee Type', 'शुल्क प्रकार')}
                  </label>
                  <SelectDropdown
                    ariaLabel={L('Fee Type', 'शुल्क प्रकार')}
                    value={feeTypeInput}
                    onChange={(e) => setFeeTypeInput(e.target.value)}
                    options={feeTypeOptions}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-base-content/65 mb-1.5">
                    {L('Turnaround SLA', 'सेवा अवधि')}
                  </label>
                  <input
                    type="text"
                    value={slaInput}
                    onChange={(e) => setSlaInput(e.target.value)}
                    placeholder="Same Day"
                    className="input h-10 w-full bg-base-100 border border-base-300 rounded-xl text-sm focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              {/* Clean Required Documents List */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-base-content/65">
                    {L('Required Documents', 'आवश्यक कागजातहरू')}
                  </label>
                  <button
                    type="button"
                    onClick={handleAddDoc}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:opacity-80 transition-opacity cursor-pointer"
                  >
                    <Plus className="size-3.5" />
                    <span>{L('Add item', 'थप्नुहोस्')}</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {docsList.map((doc, idx) => (
                    <div key={doc.id || idx} className="group flex items-center gap-2.5">
                      <span className="w-5 text-right text-xs font-medium text-base-content/40 shrink-0 tabular-nums">
                        {num(idx + 1)}.
                      </span>
                      <input
                        type="text"
                        value={isNe ? doc.ne : doc.en}
                        onChange={(e) => handleDocChange(idx, e.target.value)}
                        placeholder={L('Document name...', 'कागजातको नाम...')}
                        className="input h-9.5 flex-1 bg-base-100 border border-base-300/90 rounded-lg text-sm focus:border-primary focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveDoc(idx)}
                        aria-label={L('Remove document', 'हटाउनुहोस्')}
                        className="size-9 grid place-items-center rounded-lg text-base-content/35 hover:text-red-500 hover:bg-red-500/10 transition-colors shrink-0 cursor-pointer"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Minimal Footer */}
            <div className="px-5 sm:px-6 py-3.5 border-t border-base-300/80 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={saving}
                onClick={handleReset}
                className="btn btn-sm h-9 px-3.5 bg-transparent hover:bg-base-200 border border-base-300 text-base-content/75 rounded-lg text-xs font-medium gap-1.5"
              >
                <RotateCcw className="size-3.5" />
                <span>{L('Reset', 'रिसेट')}</span>
              </button>

              <button
                type="submit"
                disabled={saving}
                className="btn btn-sm h-9 px-4 btn-primary rounded-lg font-semibold text-xs gap-1.5"
              >
                {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
                <span>{L('Save Changes', 'सुरक्षित गर्नुहोस्')}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
