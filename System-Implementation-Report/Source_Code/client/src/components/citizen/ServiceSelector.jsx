import React from 'react';
import { Building2, CreditCard } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import SelectDropdown from '../common/SelectDropdown.jsx';

export default function ServiceSelector({ service, setService }) {
  const { t } = useLanguage();

  const officeOptions = [
    {
      value: 'dao-ktm',
      label: t('District Administration Office — Kathmandu')
    }
  ];

  const serviceOptions = [
    { value: 'citizenship', label: t('Citizenship Service') },
    { value: 'nid', label: t('National Identity Card') }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
      {/* Office Select */}
      <div className="flex flex-col gap-1.5">
        <label className="flex items-center gap-1.5 text-xs font-bold uppercase text-base-content/70">
          <Building2 className="size-3.5 text-primary" />
          <span>{t('Office')}</span>
        </label>
        <SelectDropdown
          ariaLabel={t('Office')}
          value="dao-ktm"
          options={officeOptions}
        />
      </div>

      {/* Service Division Select */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="serviceSelect"
          className="flex items-center gap-1.5 text-xs font-bold uppercase text-base-content/70"
        >
          <CreditCard className="size-3.5 text-primary" />
          <span>{t('Service')}</span>
        </label>
        <SelectDropdown
          id="serviceSelect"
          ariaLabel={t('Service')}
          value={service}
          onChange={(e) => setService(e.target.value)}
          options={serviceOptions}
        />
      </div>
    </div>
  );
}
