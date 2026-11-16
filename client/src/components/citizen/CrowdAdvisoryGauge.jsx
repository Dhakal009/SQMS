import React from 'react';
import { Users } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';

const LEVEL_STYLES = {
  low: {
    badge: 'badge-success text-white',
    en: 'LOW',
    ne: 'कम',
    noteEn: 'Minimal wait · counters clear',
    noteNe: 'न्यून प्रतिक्षा · काउन्टर सहज'
  },
  moderate: {
    badge: 'badge-warning text-amber-950',
    en: 'MODERATE',
    ne: 'मध्यम',
    noteEn: 'Moderate flow · steady queue',
    noteNe: 'मध्यम चाप · सामान्य लाम'
  },
  high: {
    badge: 'badge-error text-white',
    en: 'HIGH',
    ne: 'उच्च',
    noteEn: 'High volume · expect wait',
    noteNe: 'उच्च चाप · समय लाग्न सक्छ'
  },
  veryhigh: {
    badge: 'badge-error text-white',
    en: 'VERY HIGH',
    ne: 'अति उच्च',
    noteEn: 'Very high volume · extended wait',
    noteNe: 'अति उच्च चाप · लामो प्रतिक्षा'
  }
};

export default function CrowdAdvisoryGauge({ crowdLevel = 'high' }) {
  const { t, L } = useLanguage();
  const cfg = LEVEL_STYLES[crowdLevel] || LEVEL_STYLES.high;

  return (
    <div className="sqms-card-interactive flex flex-col justify-between p-5 rounded-2xl bg-base-200/35 border border-base-300/80 hover:border-primary/30 hover:shadow-md">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase text-base-content/60">
          {t('Crowd Level')}
        </span>
        <span className="size-8 rounded-lg bg-base-100 border border-base-300/80 text-base-content/65 flex items-center justify-center shrink-0">
          <Users className="size-4" />
        </span>
      </div>
      <div className="my-3">
        <span
          id="statusPill"
          key={crowdLevel}
          className={`animate-pop-in badge ${cfg.badge} badge-lg font-extrabold px-4 py-3.5 text-xs rounded-lg shadow-2xs transition-transform duration-200 hover:scale-[1.03]`}
        >
          {L(cfg.en, cfg.ne)}
        </span>
      </div>
      <div className="text-xs text-base-content/70 font-medium">
        {L(cfg.noteEn, cfg.noteNe)}
      </div>
    </div>
  );
}
