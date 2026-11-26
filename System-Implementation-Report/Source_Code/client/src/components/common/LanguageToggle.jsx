import React from 'react';
import { Globe } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';

export default function LanguageToggle() {
  const { isNe, toggleLang } = useLanguage();

  return (
    <button
      type="button"
      onClick={toggleLang}
      title="Switch Language (ENG / NEP)"
      aria-label="Switch language"
      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full hover:bg-white/15 text-xs font-semibold text-slate-100 hover:text-white transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer"
    >
      <Globe className="size-3.5 text-sky-300" />
      <span>{isNe ? 'NEP' : 'ENG'}</span>
    </button>
  );
}
