import React, { useState, useEffect } from 'react';
import { Save, Check, Loader2, Sparkles } from 'lucide-react';
import { api } from '../../services/api.js';
import { useLanguage } from '../../context/LanguageContext.jsx';

const CROWD_OPTIONS = [
  {
    key: 'auto',
    en: 'Auto',
    ne: 'स्वचालित',
    dotCls: 'bg-primary',
    activeCls: 'bg-primary/12 text-primary dark:text-sky-300 border-primary/35 ring-1 ring-primary/20'
  },
  {
    key: 'low',
    en: 'Low',
    ne: 'कम',
    dotCls: 'bg-emerald-500',
    activeCls: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/35 ring-1 ring-emerald-500/20'
  },
  {
    key: 'moderate',
    en: 'Moderate',
    ne: 'मध्यम',
    dotCls: 'bg-amber-500',
    activeCls: 'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/35 ring-1 ring-amber-500/20'
  },
  {
    key: 'high',
    en: 'High',
    ne: 'उच्च',
    dotCls: 'bg-orange-500',
    activeCls: 'bg-orange-500/12 text-orange-700 dark:text-orange-300 border-orange-500/35 ring-1 ring-orange-500/20'
  },
  {
    key: 'veryhigh',
    en: 'Very High',
    ne: 'अति उच्च',
    dotCls: 'bg-red-500',
    activeCls: 'bg-red-500/12 text-red-700 dark:text-red-300 border-red-500/35 ring-1 ring-red-500/20'
  }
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
              className={`btn h-9 rounded-xl font-semibold text-xs whitespace-nowrap gap-1.5 active:scale-95 transition-all duration-150 ${
                crowdMode === opt.key
                  ? `${opt.activeCls}`
                  : 'bg-base-100 hover:bg-base-200/80 border border-base-300 text-base-content/75'
              }`}
            >
              <span className={`size-2 rounded-full shrink-0 ${opt.dotCls}`} />
              <span>{L(opt.en, opt.ne)}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3 pt-1">
        <button
          type="button"
          disabled={saving || !activeDeptData}
          onClick={handleSaveManual}
          className="btn h-9 btn-soft btn-primary border border-primary/25 rounded-xl font-semibold text-xs gap-2"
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
