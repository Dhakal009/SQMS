import React from 'react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useA11y } from '../../context/A11yContext.jsx';

const A11Y_TOOLS = [
  {
    key: 'textsize',
    label: 'Text Size',
    svg: (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] stroke-current fill-none stroke-[1.8]">
        <path d="M4 18l5-12 5 12M6 14h6M14 18h6M17 8v10" />
      </svg>
    )
  },
  {
    key: 'contrast',
    label: 'High Contrast',
    svg: (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] stroke-current fill-none stroke-[1.8]">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 3v18" />
      </svg>
    )
  },
  {
    key: 'align',
    label: 'Text Align',
    svg: (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] stroke-current fill-none stroke-[1.8]">
        <path d="M4 6h16M4 10h16M4 14h16M4 18h16" />
      </svg>
    )
  },
  {
    key: 'colorfilter',
    label: 'Grayscale',
    svg: (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] stroke-current fill-none stroke-[1.8]">
        <circle cx="9" cy="12" r="6" />
        <circle cx="15" cy="12" r="6" />
      </svg>
    )
  },
  {
    key: 'spacing',
    label: 'Spacing',
    svg: (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] stroke-current fill-none stroke-[1.8]">
        <path d="M4 6h10M4 12h16M4 18h13" />
      </svg>
    )
  },
  {
    key: 'lineheight',
    label: 'Line Height',
    svg: (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] stroke-current fill-none stroke-[1.8]">
        <path d="M4 5v14M9 8h11M9 12h11M9 16h11" />
      </svg>
    )
  },
  {
    key: 'font',
    label: 'Serif Font',
    svg: (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] stroke-current fill-none stroke-[1.8]">
        <path d="M5 18l4-12 4 12M7 13h5" />
        <path d="M14 18h6M17 8v10" />
      </svg>
    )
  },
  {
    key: 'saturate',
    label: 'Saturation',
    svg: (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] stroke-current fill-none stroke-[1.8]">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 3a9 9 0 000 18z" fill="currentColor" />
      </svg>
    )
  },
  {
    key: 'dyslexia',
    label: 'Dyslexia',
    svg: (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] stroke-current fill-none stroke-[1.8]">
        <path d="M4 18h6a4 4 0 000-8H4v8zM4 6h6a3 3 0 013 3" />
        <path d="M13 18h7M14 15h6M15 12h5" />
      </svg>
    )
  },
  {
    key: 'cursor',
    label: 'Big Cursor',
    svg: (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] stroke-current fill-none stroke-[1.8]">
        <path d="M5 3l6 17 2.5-6 6-2.5L5 3z" />
      </svg>
    )
  },
  {
    key: 'hideimages',
    label: 'Hide Images',
    svg: (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] stroke-current fill-none stroke-[1.8]">
        <path d="M3 3l18 18" />
        <path d="M20.5 13.5L22 15l-3 3H5l-3-3 4-4 3 3 3-3 3.5 3.5z" />
      </svg>
    )
  },
  {
    key: 'noanim',
    label: 'Pause Motion',
    svg: (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] stroke-current fill-none stroke-[1.8]">
        <rect x="7" y="5" width="3" height="14" />
        <rect x="14" y="5" width="3" height="14" />
      </svg>
    )
  },
  {
    key: 'reader',
    label: 'Read Page',
    svg: (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] stroke-current fill-none stroke-[1.8]">
        <path d="M4 12v-1a8 8 0 0116 0v1" />
        <path d="M4 12a2 2 0 012-2h1v5H6a2 2 0 01-2-2zM20 12a2 2 0 00-2-2h-1v5h1a2 2 0 002-2z" />
      </svg>
    )
  },
  {
    key: 'voice',
    label: 'Voice Input',
    svg: (
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] stroke-current fill-none stroke-[1.8]">
        <rect x="9" y="3" width="6" height="11" rx="3" />
        <path d="M5 11a7 7 0 0014 0M12 18v3" />
      </svg>
    )
  }
];

export default function A11yDrawer({ onVoiceQuery }) {
  const { t, lang, setLang } = useLanguage();
  const { a11yOpen, setA11yOpen, a11ySelected, resetA11y, toggleA11yTool } = useA11y();

  return (
    <>
      {/* Floating Accessibility Button (Previous Version Design) */}
      <button
        id="a11yFab"
        type="button"
        onClick={() => setA11yOpen((prev) => !prev)}
        aria-label="Open accessibility tools"
        title={t('Accessibility')}
        className="fixed right-[18px] bottom-[18px] z-50 w-[54px] h-[54px] rounded-full bg-[#0b1f45] hover:bg-[#132a5c] border-[3px] border-[#e7e7ea] shadow-[0_4px_14px_rgba(0,0,0,0.35)] flex items-center justify-center cursor-pointer transition-colors"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="#fff"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-[26px] h-[26px]"
        >
          <circle cx="12" cy="12" r="10.5" />
          <circle cx="12" cy="7.2" r="1.6" fill="#fff" stroke="none" />
          <path d="M6.5 10.2c3.6 1 7.4 1 11 0" />
          <path d="M12 10.8v4.4M12 15.2l-3 4.4M12 15.2l3 4.4" />
        </svg>
      </button>

      {/* Accessibility Panel (Previous Version Design) */}
      {a11yOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            aria-hidden="true"
            onClick={() => setA11yOpen(false)}
          />
          <div
            id="a11yPanel"
            role="dialog"
            aria-label="Accessibility Tools"
            className="fixed right-3 sm:right-[86px] bottom-[40px] z-50 w-[320px] max-w-[calc(100vw-24px)] max-h-[min(560px,calc(100dvh-200px))] overflow-y-auto bg-white dark:bg-[#151b2b] border border-[#d6deeb] dark:border-[#2a3244] rounded-[14px] shadow-[0_14px_40px_rgba(11,31,69,0.24)]"
          >
            {/* Header */}
            <div className="bg-[#0b1f45] text-white px-4 py-3 flex items-center justify-between">
              <h3 className="m-0 text-[14px] font-bold text-white">{t('Accessibility')}</h3>
              <div className="flex items-center gap-2">
                <button
                  id="a11yReset"
                  type="button"
                  onClick={resetA11y}
                  aria-label="Reset all settings"
                  title="Reset all"
                  className="bg-transparent border-none text-white cursor-pointer p-0.5 hover:opacity-80"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4 stroke-white fill-none stroke-2">
                    <path d="M3.51 9a9 9 0 0114.85-3.36L23 10" />
                    <path d="M23 4v6h-6" />
                    <path d="M20.49 15a9 9 0 01-14.85 3.36L1 14" />
                    <path d="M1 20v-6h6" />
                  </svg>
                </button>
                <button
                  id="a11yClose"
                  type="button"
                  onClick={() => setA11yOpen(false)}
                  aria-label="Close accessibility panel"
                  title="Close"
                  className="bg-transparent border-none text-white cursor-pointer p-0.5 hover:opacity-80"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4 stroke-white fill-none stroke-2">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Language Row */}
            <div className="px-[14px] py-[10px] border-b border-[#d6deeb] dark:border-[#2a3244] flex items-center justify-between">
              <label
                htmlFor="a11yLangSelect"
                className="text-[12px] font-bold text-[#334155] dark:text-[#cbd5e1]"
              >
                {t('Language')}
              </label>
              <select
                id="a11yLangSelect"
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                className="px-2 py-1 border border-[#d6deeb] dark:border-[#2a3244] rounded-md bg-white dark:bg-[#1c2438] text-[#0f172a] dark:text-[#f8fafc] text-[12px]"
              >
                <option value="en">English</option>
                <option value="ne">नेपाली</option>
              </select>
            </div>

            {/* 2-Column Tool Grid */}
            <div id="a11yGrid" className="grid grid-cols-2 gap-2 p-3">
              {A11Y_TOOLS.map((tool) => {
                const isSelected = Boolean(a11ySelected[tool.key]);
                return (
                  <button
                    key={tool.key}
                    type="button"
                    onClick={() => toggleA11yTool(tool.key, onVoiceQuery)}
                    className={`p-2.5 rounded-md border flex flex-col items-center gap-[5px] cursor-pointer text-center text-[11px] font-semibold transition-all ${
                      isSelected
                        ? 'bg-[#0b1f45] text-white border-[#0b1f45]'
                        : 'bg-[#f8fafc] dark:bg-[#1c2438] hover:bg-[#f1f5f9] dark:hover:bg-[#232d45] border-[#d6deeb] dark:border-[#2a3244] text-[#334155] dark:text-[#cbd5e1] hover:text-[#0b1f45] dark:hover:text-white'
                    }`}
                  >
                    <div className="flex items-center justify-center">{tool.svg}</div>
                    <div>{t(tool.label)}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </>
  );
}
