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
      className="btn btn-sm bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-lg gap-1.5 font-bold"
    >
      <Globe className="size-3.5" />
      <span>{isNe ? 'NEP' : 'ENG'}</span>
    </button>
  );
}
