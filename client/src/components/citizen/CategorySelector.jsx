import React from 'react';
import { FolderKanban } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { CITIZENSHIP_CATEGORY_KEYS, NID_CATEGORY_KEYS } from '../../assets/emblem.js';
import SelectDropdown from '../common/SelectDropdown.jsx';

export default function CategorySelector({ service, category, setCategory, checklists }) {
  const { t, pick } = useLanguage();

  const keys = service === 'nid' ? NID_CATEGORY_KEYS : CITIZENSHIP_CATEGORY_KEYS;
  const categoryOptions = keys.map((key) => {
    const item = checklists[key];
    return {
      value: key,
      label: pick(item?.categoryTitle) || (service === 'nid' ? t('National Identity Card') : t('By Descent'))
    };
  });

  const activeValue = keys.includes(category) ? category : keys[0];

  return (
    <div className="flex flex-col gap-1.5 w-full min-w-0">
      <label
        htmlFor="categorySelect"
        className="flex items-center gap-1.5 text-xs font-bold uppercase text-base-content/70"
      >
        <FolderKanban className="size-3.5 text-primary" />
        <span>{t('Category')}</span>
      </label>
      <SelectDropdown
        id="categorySelect"
        ariaLabel={t('Category')}
        value={activeValue}
        onChange={(e) => setCategory(e.target.value)}
        options={categoryOptions}
      />
    </div>
  );
}
