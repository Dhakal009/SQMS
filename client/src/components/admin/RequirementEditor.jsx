import React, { useState, useEffect } from 'react';
import {
  Save,
  Loader2,
  Plus,
  Trash2,
  RotateCcw,
  Layers,
  FileText,
  Clock,
  Banknote
} from 'lucide-react';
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

  const categoryOptions = filteredReqs.map((item) => {
    const title = isNe ? item.categoryTitle?.ne || item.categoryTitle?.en : item.categoryTitle?.en;
    return {
      value: item.categoryKey,
      label: title,
      badge: formatFeeSummary(item)
    };
  });

  return (
    <div className="space-y-4">
      {/* Top: Category Dropdown Selector */}
      <div className="relative z-20 card bg-base-100 border border-base-300/85 rounded-2xl shadow-xs overflow-visible">
        <div className="p-4 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="size-8 rounded-lg bg-primary/10 text-primary border border-primary/20 grid place-items-center shrink-0">
              <Layers className="size-4" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase text-base-content/75 leading-tight">
                {department === 'nid'
                  ? L('NID Service Category', 'एनआईडी सेवा श्रेणी')
                  : L('Citizenship Category', 'नागरिकता सेवा श्रेणी')}
              </div>
              <div className="text-[11px] text-base-content/50 tabular-nums mt-0.5">
                {num(filteredReqs.length)} {L('categories available', 'श्रेणीहरू उपलब्ध')}
              </div>
            </div>
          </div>

          <div className="w-full sm:max-w-md">
            <SelectDropdown
              ariaLabel={
                department === 'nid'
                  ? L('Select NID Service Category', 'एनआईडी सेवा श्रेणी छनोट गर्नुहोस्')
                  : L('Select Citizenship Category', 'नागरिकता सेवा श्रेणी छनोट गर्नुहोस्')
              }
              value={activeItem?.categoryKey || ''}
              onChange={(e) => setSelectedKey(e.target.value)}
              options={categoryOptions}
            />
          </div>
        </div>
      </div>

      {/* Bottom: Full-Width Category Editor */}
      {activeItem && (
        <form
          onSubmit={handleSave}
          className="card bg-base-100 border border-base-300/85 rounded-2xl shadow-xs overflow-visible"
        >
          {/* Editor Header with Quick Actions */}
          <div className="px-4 sm:px-6 py-4 border-b border-base-300/80 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="size-9 rounded-xl bg-primary/10 text-primary border border-primary/20 grid place-items-center shrink-0">
                <FileText className="size-4.5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-base-content text-balance leading-tight">
                  {isNe ? activeItem.categoryTitle?.ne || activeItem.categoryTitle?.en : activeItem.categoryTitle?.en}
                </h3>
                <p className="text-xs text-base-content/55 mt-0.5 tabular-nums">
                  {isNe ? `${num(docsList.length)} आवश्यक कागजात` : `${docsList.length} required documents`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={saving}
                onClick={handleReset}
                className="btn btn-sm h-9 px-3 bg-base-100 hover:bg-base-200 border border-base-300 text-base-content/75 rounded-xl text-xs font-semibold gap-1.5"
              >
                <RotateCcw className="size-3.5" />
                <span>{L('Reset', 'रिसेट')}</span>
              </button>

              <button
                type="submit"
                disabled={saving}
                className="btn btn-sm h-9 px-4 btn-primary rounded-xl font-semibold text-xs gap-1.5"
              >
                {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
                <span>{L('Save Changes', 'सुरक्षित गर्नुहोस्')}</span>
              </button>
            </div>
          </div>

          <div className="p-4 sm:p-6 space-y-6">
            {/* Fee, Type & SLA */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-base-content/70 mb-1.5">
                  <Banknote className="size-3.5 text-base-content/50" />
                  <span>{L('Fee Amount', 'शुल्क रकम')}</span>
                </label>
                <div className="flex items-center h-10 px-3 bg-base-100 border border-base-300 rounded-xl focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 transition-all">
                  <span className="text-xs font-semibold text-base-content/55 pr-2.5 mr-2.5 border-r border-base-300 select-none shrink-0">
                    {L('NPR', 'रु.')}
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    value={feeInput}
                    onChange={(e) => setFeeInput(e.target.value)}
                    placeholder="0"
                    className="w-full min-w-0 bg-transparent text-sm font-semibold tabular-nums focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-base-content/70 mb-1.5">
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
                <label className="flex items-center gap-1.5 text-xs font-semibold text-base-content/70 mb-1.5">
                  <Clock className="size-3.5 text-base-content/50" />
                  <span>{L('Turnaround SLA', 'सेवा अवधि')}</span>
                </label>
                <input
                  type="text"
                  value={slaInput}
                  onChange={(e) => setSlaInput(e.target.value)}
                  placeholder="Same Day"
                  className="input h-10 w-full bg-base-100 border border-base-300 rounded-xl text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 transition-all"
                />
              </div>
            </div>

            {/* Full-Width Required Documents List */}
            <div className="space-y-3 pt-2 border-t border-base-300/70">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-base-content/75">
                  {L('Required Documents', 'आवश्यक कागजातहरू')}
                </label>
                <button
                  type="button"
                  onClick={handleAddDoc}
                  className="btn btn-xs h-8 px-3 btn-soft btn-primary border border-primary/25 rounded-lg font-semibold gap-1.5"
                >
                  <Plus className="size-3.5" />
                  <span>{L('Add Document', 'कागजात थप्नुहोस्')}</span>
                </button>
              </div>

              {docsList.length === 0 ? (
                <div className="text-center py-8 rounded-xl border border-dashed border-base-300 space-y-2">
                  <p className="text-xs text-base-content/55">
                    {L('No required documents listed for this category yet.', 'यस श्रेणीका लागि अझै कागजात थपिएको छैन।')}
                  </p>
                  <button
                    type="button"
                    onClick={handleAddDoc}
                    className="btn btn-xs btn-soft btn-primary border border-primary/25 rounded-lg font-semibold gap-1"
                  >
                    <Plus className="size-3.5" />
                    <span>{L('Add First Document', 'पहिलो कागजात थप्नुहोस्')}</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {docsList.map((doc, idx) => (
                    <div key={doc.id || idx} className="group flex items-center gap-2.5">
                      <span className="size-8 rounded-lg bg-base-200/80 border border-base-300/70 grid place-items-center text-xs font-semibold text-base-content/60 shrink-0 tabular-nums">
                        {num(idx + 1)}
                      </span>
                      <input
                        type="text"
                        value={isNe ? doc.ne : doc.en}
                        onChange={(e) => handleDocChange(idx, e.target.value)}
                        placeholder={L('Enter required document description...', 'आवश्यक कागजातको विवरण लेख्नुहोस्...')}
                        className="input h-10 flex-1 min-w-0 bg-base-100 border border-base-300/90 rounded-xl text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveDoc(idx)}
                        aria-label={L('Remove document', 'हटाउनुहोस्')}
                        className="size-9 grid place-items-center rounded-xl text-base-content/40 hover:text-red-500 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-colors shrink-0 cursor-pointer"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Clean Footer (left-aligned actions avoid overlap with bottom-right floating accessibility button) */}
          <div className="px-4 sm:px-6 py-3.5 border-t border-base-300/80 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={saving}
                className="btn btn-sm h-9 px-4 btn-primary rounded-xl font-semibold text-xs gap-1.5"
              >
                {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
                <span>{L('Save Changes', 'सुरक्षित गर्नुहोस्')}</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={handleReset}
                className="btn btn-sm h-9 px-3.5 bg-base-100 hover:bg-base-200 border border-base-300 text-base-content/75 rounded-xl text-xs font-semibold gap-1.5"
              >
                <RotateCcw className="size-3.5" />
                <span>{L('Reset', 'रिसेट')}</span>
              </button>
            </div>

            <span className="text-[11px] text-base-content/50 pr-14 sm:pr-16">
              {L('Changes sync immediately to the Citizen Portal checklist.', 'परिवर्तनहरू नागरिक पोर्टलमा तुरुन्तै अद्यावधिक हुन्छन्।')}
            </span>
          </div>
        </form>
      )}
    </div>
  );
}
