import React, { useState, useEffect } from 'react';
import { Save, Check, Loader2, Sparkles } from 'lucide-react';
import { api } from '../../services/api.js';
import { useLanguage } from '../../context/LanguageContext.jsx';

const CROWD_OPTIONS = [
  { key: 'auto', en: 'Auto', ne: 'स्वचालित', activeCls: 'bg-primary hover:bg-primary/90 border-primary text-primary-content' },
  { key: 'low', en: 'Low', ne: 'कम', activeCls: 'bg-emerald-600 hover:bg-emerald-500 border-emerald-600 text-white' },
  { key: 'moderate', en: 'Moderate', ne: 'मध्यम', activeCls: 'bg-amber-500 hover:bg-amber-400 border-amber-500 text-amber-950' },
  { key: 'high', en: 'High', ne: 'उच्च', activeCls: 'bg-orange-600 hover:bg-orange-500 border-orange-600 text-white' },
  { key: 'veryhigh', en: 'Very High', ne: 'अति उच्च', activeCls: 'bg-red-600 hover:bg-red-500 border-red-600 text-white' }
];

const NE_DIGITS = { '०': '0', '१': '1', '२': '2', '३': '3', '४': '4', '५': '5', '६': '6', '७': '7', '८': '8', '९': '9' };
const fromNeToken = (val) =>
  String(val ?? '')
    .replace(/[०-९]/g, (d) => NE_DIGITS[d])
    .replace(/^च-/, 'C-')
    .replace(/^न-/, 'N-');

export default function CrowdOverride({
  department,
  activeDeptData,
  onQueueUpdated,
  showToast
}) {
  const { t, L, tok } = useLanguage();

  const [servingInput, setServingInput] = useState(activeDeptData?.serving || '');
  const [latestInput, setLatestInput] = useState(activeDeptData?.latest || '');
  const [crowdMode, setCrowdMode] = useState(
    activeDeptData?.isCrowdManualOverride ? activeDeptData.crowdLevel || 'high' : 'auto'
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (activeDeptData) {
      setServingInput(activeDeptData.serving || '');
      setLatestInput(activeDeptData.latest || '');
      setCrowdMode(
        activeDeptData.isCrowdManualOverride ? activeDeptData.crowdLevel || 'high' : 'auto'
      );
    }
  }, [activeDeptData]);

  const handleSaveManual = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const res = await api.post('/tokens/override', {
        departmentCode: department,
        serving: servingInput,
        latest: latestInput,
        crowdLevel: crowdMode,
        isCrowdManualOverride: crowdMode !== 'auto'
      });
      if (res?.queue) onQueueUpdated(res.queue);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      showToast(
        L(
          'Queue status & crowd advisory broadcast to Citizen Portal',
          'लाइन स्थिति र भीड स्तर अद्यावधिक गरियो'
        )
      );
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-2.5 pt-3 border-t border-base-300/80">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wide text-base-content/65 mb-1">
            {t('Currently Serving Token')}
          </label>
          <input
            type="text"
            value={tok(servingInput)}
            onChange={(e) => setServingInput(fromNeToken(e.target.value))}
            placeholder="—"
            className="input input-sm h-9 w-full bg-base-100 border-base-300 rounded-xl font-bold text-sm tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 transition-all"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wide text-base-content/65 mb-1">
            {t('Latest Issued Token')}
          </label>
          <input
            type="text"
            value={tok(latestInput)}
            onChange={(e) => setLatestInput(fromNeToken(e.target.value))}
            placeholder="—"
            className="input input-sm h-9 w-full bg-base-100 border-base-300 rounded-xl font-bold text-sm tabular-nums focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 transition-all"
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="block text-[11px] font-bold uppercase tracking-wide text-base-content/65">
            {t('Office Crowd Advisory Level')}
          </label>
          <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-base-content/60">
            <Sparkles className="size-3 text-primary" />
            <span>
              {crowdMode === 'auto'
                ? L('Automatic (from queue)', 'स्वचालित (लाम अनुसार)')
                : L('Manual override', 'म्यानुअल')}
            </span>
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {CROWD_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setCrowdMode(opt.key)}
              className={`btn h-8.5 rounded-xl font-semibold text-xs whitespace-nowrap active:scale-95 transition-all duration-150 ${
                crowdMode === opt.key
                  ? `${opt.activeCls} shadow-sm`
                  : 'bg-base-100 hover:bg-base-200 border border-base-300 text-base-content/80'
              }`}
            >
              {L(opt.en, opt.ne)}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3 pt-0.5">
        <button
          type="button"
          disabled={saving || !activeDeptData}
          onClick={handleSaveManual}
          className="btn h-9 btn-primary rounded-xl font-semibold text-xs gap-2 shadow-sm"
        >
          {saving ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : saved ? (
            <Check className="size-3.5" />
          ) : (
            <Save className="size-3.5" />
          )}
          <span>{saved ? L('Saved!', 'सुरक्षित गरियो!') : L('Save Status', 'स्थिति सुरक्षित गर्नुहोस्')}</span>
        </button>
      </div>
    </div>
  );
}
