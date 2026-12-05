import React from 'react';
import { FolderKanban } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { CATEGORY_KEYS } from '../../assets/emblem.js';
import SelectDropdown from '../common/SelectDropdown.jsx';

export default function CategorySelector({ service, category, setCategory, checklists }) {
  const { t, pick } = useLanguage();

  const categoryOptions = CATEGORY_KEYS.map((key) => {
    const item = checklists[key];
    return {
      value: key,
      label: pick(item?.categoryTitle) || t('By Descent')
    };
  });

  return (
    <div className="flex flex-col gap-1.5 w-full sm:w-80">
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
        value={category}
        disabled={service !== 'citizenship'}
        onChange={(e) => setCategory(e.target.value)}
        options={categoryOptions}
      />
    </div>
  );
}
