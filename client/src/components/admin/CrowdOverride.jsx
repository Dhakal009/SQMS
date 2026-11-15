import React, { useState, useEffect } from 'react';
import { Save } from 'lucide-react';
import { api } from '../../services/api.js';
import { useLanguage } from '../../context/LanguageContext.jsx';

const CROWD_OPTIONS = [
  { key: 'low', label: 'Low (कम)', activeCls: 'btn-success text-white' },
  { key: 'moderate', label: 'Moderate (मध्यम)', activeCls: 'btn-warning text-amber-950' },
  { key: 'high', label: 'High (उच्च)', activeCls: 'btn-error text-white' },
  { key: 'veryhigh', label: 'Very High (अति उच्च)', activeCls: 'btn-error text-white' }
];

export default function CrowdOverride({
  department,
  activeDeptData,
  onQueueUpdated,
  showToast
}) {
  const { t, L } = useLanguage();

  const [servingInput, setServingInput] = useState(activeDeptData?.serving || 'C-118');
  const [latestInput, setLatestInput] = useState(activeDeptData?.latest || 'C-125');
  const [crowdLevel, setCrowdLevel] = useState(activeDeptData?.crowdLevel || 'high');

  useEffect(() => {
    if (activeDeptData) {
      setServingInput(activeDeptData.serving || '');
      setLatestInput(activeDeptData.latest || '');
      setCrowdLevel(activeDeptData.crowdLevel || 'high');
    }
  }, [activeDeptData]);

  const handleSaveManual = async () => {
    try {
      const res = await api.post('/tokens/override', {
        departmentCode: department,
        serving: servingInput,
        latest: latestInput,
        crowdLevel
      });
      if (res?.queue) onQueueUpdated(res.queue);
      showToast(
        L(
          'Queue status & crowd advisory broadcast to Citizen Portal',
          'लाइन स्थिति र भीड स्तर अद्यावधिक गरियो'
        )
      );
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-3.5 pt-3 border-t border-base-300">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold uppercase text-base-content/70 mb-1.5">
            {t('Currently Serving Token')}
          </label>
          <input
            type="text"
            value={servingInput}
            onChange={(e) => setServingInput(e.target.value)}
            className="input input-sm w-full bg-base-100 border-base-300 rounded-xl font-bold text-sm tabular-nums"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase text-base-content/70 mb-1.5">
            {t('Latest Issued Token')}
          </label>
          <input
            type="text"
            value={latestInput}
            onChange={(e) => setLatestInput(e.target.value)}
            className="input input-sm w-full bg-base-100 border-base-300 rounded-xl font-bold text-sm tabular-nums"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold uppercase text-base-content/70 mb-1.5">
          {t('Office Crowd Advisory Level')}
        </label>
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-2">
          {CROWD_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setCrowdLevel(opt.key)}
              className={`btn btn-sm rounded-xl font-bold whitespace-nowrap ${
                crowdLevel === opt.key
                  ? opt.activeCls
                  : 'btn-outline border-base-300 bg-base-100 text-base-content'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={handleSaveManual}
        className="btn btn-sm btn-primary rounded-xl font-bold gap-2"
      >
        <Save className="size-4" />
        <span>{t('Save Status Manually')}</span>
      </button>
    </div>
  );
}
