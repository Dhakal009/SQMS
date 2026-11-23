import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Circle,
  CircleMinus,
  CirclePause,
  CirclePlus,
  Contrast,
  Eye,
  Gauge,
  Info,
  Languages,
  Mic,
  Moon,
  MousePointer,
  RotateCcw,
  Type,
  X
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useA11y } from '../../context/A11yContext.jsx';

const CLOSE_MS = 220;

/* Font size steps (% of root font size). Index 2 (100%) is the default. */
const FONT_STEPS = [80, 90, 100, 112, 125, 138, 150];
const DEFAULT_FONT_IDX = 2;
const FONT_KEY = 'a11y-font-idx';

/* Big cursor */
const CURSOR_KEY = 'a11y-big-cursor';
const CURSOR_SIZE = 44;
const HIDE_NATIVE_CURSOR_CSS = 'html, html * { cursor: none !important; }';
const INTERACTIVE =
  'a, button, summary, label, select, input, textarea, [role="button"], [role="radio"], [role="tab"], [onclick]';

const NE = {
  'Accessibility': 'पहुँचयोग्यता',
  'Accessibility Menu': 'पहुँचयोग्यता मेनु',
  'Open accessibility tools': 'पहुँचयोग्यता उपकरणहरू खोल्नुहोस्',
  'Close accessibility panel': 'पहुँचयोग्यता प्यानल बन्द गर्नुहोस्',
  'Close': 'बन्द गर्नुहोस्',
  'active': 'सक्रिय',
  'Font Size': 'अक्षर आकार',
  'Decrease': 'घटाउनुहोस्',
  'Reset': 'रिसेट',
  'Increase': 'बढाउनुहोस्',
  'Color Mode/Filter': 'रङ मोड/फिल्टर',
  'Dark Mode': 'डार्क मोड',
  'High Contrast': 'उच्च कन्ट्रास्ट',
  'Monochrome': 'मोनोक्रोम',
  'Protanopia': 'प्रोटानोपिया',
  'Deuteranopia': 'ड्युटेरोनोपिया',
  'Tritanopia': 'ट्रिटानोपिया',
  'Learn more': 'थप जान्नुहोस्',
  'Bandwidth': 'ब्यान्डविथ',
  'Low Bandwidth': 'कम ब्यान्डविथ',
  'Other Tools': 'अन्य उपकरणहरू',
  'Large Cursor': 'ठूलो कर्सर',
  'Pause Animation': 'एनिमेसन रोक्नुहोस्',
  'Accessibility Mode': 'पहुँचयोग्यता मोड',
  'Screen Reader': 'स्क्रिन रिडर',
  'Dyslexia Friendly': 'डिस्लेक्सिया मैत्री',
  'Voice Input': 'आवाज इनपुट',
  'Accessibility Note': 'पहुँचयोग्यता नोट',
  'Reset Accessibility Settings': 'पहुँचयोग्यता सेटिङ रिसेट गर्नुहोस्',
  'Reset all settings': 'सबै सेटिङ रिसेट गर्नुहोस्'
};

export default function A11yDrawer({ onVoiceQuery }) {
  const { t: baseT, lang, setLang } = useLanguage();
  const t = (key) => {
    if (lang === 'ne' && NE[key]) return NE[key];
    const out = baseT ? baseT(key) : key;
    return out || key;
  };
  const isNe = lang === 'ne';
  const voiceSupported =
    typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  const {
    isDark,
    setTheme,
    toggleTheme,
    a11yOpen,
    setA11yOpen,
    a11ySelected,
    resetA11y,
    toggleA11yTool
  } = useA11y();

  const [rendered, setRendered] = useState(false);
  const [closing, setClosing] = useState(false);
  const [showCvdInfo, setShowCvdInfo] = useState(false);
  const [showNote, setShowNote] = useState(false);

  const [fontIdx, setFontIdx] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(FONT_KEY));
      return Number.isInteger(saved) && saved >= 0 && saved < FONT_STEPS.length
        ? saved
        : DEFAULT_FONT_IDX;
    } catch {
      return DEFAULT_FONT_IDX;
    }
  });

  const [cursorOn, setCursorOn] = useState(() => {
    try {
      return localStorage.getItem(CURSOR_KEY) === '1';
    } catch {
      return false;
    }
  });

  const cursorRef = useRef(null);
  const cursorSvgRef = useRef(null);
  const cursorPathRef = useRef(null);
  const fabRef = useRef(null);
  const panelRef = useRef(null);
  const closeRef = useRef(null);
  const wasOpen = useRef(false);

  const activeCount = useMemo(
    () =>
      Object.entries(a11ySelected || {}).filter(([, v]) => Boolean(v)).length +
      (fontIdx !== DEFAULT_FONT_IDX ? 1 : 0) +
      (cursorOn ? 1 : 0) +
      (isDark ? 1 : 0),
    [a11ySelected, fontIdx, cursorOn, isDark]
  );

  /* Mount / unmount with slide animation */
  useEffect(() => {
    if (a11yOpen) {
      setRendered(true);
      setClosing(false);
      wasOpen.current = true;
      const id = requestAnimationFrame(() => closeRef.current?.focus());
      return () => cancelAnimationFrame(id);
    }
    if (rendered) {
      setClosing(true);
      const id = setTimeout(() => {
        setRendered(false);
        setClosing(false);
        if (wasOpen.current) fabRef.current?.focus();
        wasOpen.current = false;
      }, CLOSE_MS);
      return () => clearTimeout(id);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a11yOpen]);

  /* Escape to close */
  useEffect(() => {
    if (!a11yOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && setA11yOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [a11yOpen, setA11yOpen]);

  /* Apply root font-size */
  useEffect(() => {
    const pct = FONT_STEPS[fontIdx];
    document.documentElement.style.fontSize = pct === 100 ? '' : `${pct}%`;
    try {
      localStorage.setItem(FONT_KEY, String(fontIdx));
    } catch {
      /* storage unavailable */
    }
  }, [fontIdx]);

  /* Big cursor CSS injection */
  useEffect(() => {
    try {
      localStorage.setItem(CURSOR_KEY, cursorOn ? '1' : '0');
    } catch {
      /* storage unavailable */
    }
    const id = 'a11y-big-cursor-style';
    let el = document.getElementById(id);
    if (cursorOn) {
      if (!el) {
        el = document.createElement('style');
        el.id = id;
        document.head.appendChild(el);
      }
      el.textContent = HIDE_NATIVE_CURSOR_CSS;
    } else if (el) {
      el.remove();
    }
  }, [cursorOn]);

  /* Big cursor pointer tracking (zero-latency position, smooth scale/color) */
  useEffect(() => {
    if (!cursorOn) return undefined;
    const el = cursorRef.current;
    const svg = cursorSvgRef.current;
    const path = cursorPathRef.current;
    if (!el || !svg || !path) return undefined;

    let pressed = false;
    let hovering = false;

    const paintState = () => {
      const scale = pressed ? 0.88 : hovering ? 1.08 : 1;
      svg.style.transform = `scale(${scale})`;
      path.setAttribute('fill', hovering ? '#1d4ed8' : '#0f172a');
    };

    const onMove = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      el.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      el.style.opacity = '1';
      const nextHover = Boolean(e.target?.closest?.(INTERACTIVE));
      if (nextHover !== hovering) {
        hovering = nextHover;
        paintState();
      }
    };
    const onDown = () => {
      pressed = true;
      paintState();
    };
    const onUp = () => {
      pressed = false;
      paintState();
    };
    const onLeave = () => {
      el.style.opacity = '0';
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerdown', onDown, { passive: true });
    document.addEventListener('pointerup', onUp, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeave);
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointerup', onUp);
      document.documentElement.removeEventListener('mouseleave', onLeave);
    };
  }, [cursorOn]);

  useEffect(
    () => () => document.getElementById('a11y-big-cursor-style')?.remove(),
    []
  );

  const handleReset = () => {
    resetA11y();
    setFontIdx(DEFAULT_FONT_IDX);
    setCursorOn(false);
    if (isDark && setTheme) setTheme('light');
    setShowCvdInfo(false);
    setShowNote(false);
  };

  /* Keep Tab focus inside drawer */
  const trapFocus = (e) => {
    if (e.key !== 'Tab' || !panelRef.current) return;
    const nodes = panelRef.current.querySelectorAll(
      'button:not([disabled]), select, [href], [tabindex]:not([tabindex="-1"])'
    );
    if (!nodes.length) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const pillBtn = (active) =>
    `flex items-center justify-center gap-2.5 px-3 py-3 rounded-md text-[14px] font-medium transition-colors duration-150 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] ${
      active
        ? 'bg-[#181c23] text-white dark:bg-[#2563eb] dark:text-white'
        : 'bg-[#e3e6ec] text-[#1f2937] hover:bg-[#d7dce4] dark:bg-[#1e273a] dark:text-[#e2e8f0] dark:hover:bg-[#28334b]'
    }`;

  return (
    <>
      {/* Hidden SVG Daltonization filters for color vision deficiency contrast enhancement */}
      <svg
        aria-hidden="true"
        style={{ position: 'absolute', width: 0, height: 0, pointerEvents: 'none' }}
      >
        <defs>
          <filter id="a11y-protanopia-filter">
            <feColorMatrix
              type="matrix"
              values="1, 0, 0, 0, 0
                      0.25, 0.75, 0, 0, 0
                      0.45, -0.35, 0.90, 0, 0
                      0, 0, 0, 1, 0"
            />
          </filter>
          <filter id="a11y-deuteranopia-filter">
            <feColorMatrix
              type="matrix"
              values="1, 0, 0, 0, 0
                      0, 0.80, 0.20, 0, 0
                      0.45, -0.35, 0.90, 0, 0
                      0, 0, 0, 1, 0"
            />
          </filter>
          <filter id="a11y-tritanopia-filter">
            <feColorMatrix
              type="matrix"
              values="0.90, -0.25, 0.35, 0, 0
                      0, 0.85, 0.15, 0, 0
                      0, 0, 1, 0, 0
                      0, 0, 0, 1, 0"
            />
          </filter>
        </defs>
      </svg>

      {/* Big cursor portal */}
      {cursorOn &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={cursorRef}
            aria-hidden="true"
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              width: CURSOR_SIZE,
              height: CURSOR_SIZE,
              marginLeft: -7,
              marginTop: -5,
              pointerEvents: 'none',
              zIndex: 2147483647,
              opacity: 0,
              transition: 'opacity 140ms ease',
              willChange: 'transform',
              filter: 'drop-shadow(0 2px 6px rgba(15, 23, 42, 0.28))'
            }}
          >
            <svg
              ref={cursorSvgRef}
              viewBox="0 0 24 24"
              width={CURSOR_SIZE}
              height={CURSOR_SIZE}
              style={{
                transformOrigin: '4px 3px',
                transition: 'transform 140ms cubic-bezier(.22,1,.36,1)'
              }}
            >
              <path
                ref={cursorPathRef}
                d="M4 3l14.5 7.2-6.2 1.8-2.3 6.2L4 3z"
                fill="#0f172a"
                stroke="#ffffff"
                strokeWidth="1.75"
                strokeLinejoin="round"
                style={{ transition: 'fill 140ms ease' }}
              />
            </svg>
          </div>,
          document.body
        )}

      <style>{`
        @keyframes a11y-slide-in { from { transform: translateX(100%); } to { transform: none; } }
        @keyframes a11y-slide-out { from { transform: none; } to { transform: translateX(100%); } }
        @keyframes a11y-fade-in { from { opacity: 0; } to { opacity: 1; } }
        @keyframes a11y-fade-out { from { opacity: 1; } to { opacity: 0; } }
        @keyframes a11y-badge { 0% { transform: scale(.4); } 70% { transform: scale(1.2); } 100% { transform: scale(1); } }
        .a11y-slide-in { animation: a11y-slide-in ${CLOSE_MS + 60}ms cubic-bezier(.22,1,.36,1) both; }
        .a11y-slide-out { animation: a11y-slide-out ${CLOSE_MS}ms cubic-bezier(.4,0,1,1) both; }
        .a11y-fade-in { animation: a11y-fade-in 200ms ease-out both; }
        .a11y-fade-out { animation: a11y-fade-out ${CLOSE_MS}ms ease-in both; }
        .a11y-badge { animation: a11y-badge 260ms cubic-bezier(.34,1.56,.64,1) both; }
        @media (prefers-reduced-motion: reduce) {
          .a11y-slide-in, .a11y-slide-out, .a11y-fade-in, .a11y-fade-out,
          .a11y-badge { animation-duration: 1ms !important; }
        }
      `}</style>

      {/* Floating button (original icon preserved) */}
      <button
        ref={fabRef}
        id="a11yFab"
        type="button"
        onClick={() => setA11yOpen((prev) => !prev)}
        aria-label={t('Open accessibility tools')}
        aria-haspopup="dialog"
        aria-expanded={a11yOpen}
        title={t('Accessibility')}
        className="fixed right-[18px] bottom-[18px] z-50 w-[54px] h-[54px] rounded-full bg-[#0b1f45] hover:bg-[#132a5c] active:scale-95 border-[3px] border-[#e7e7ea] shadow-[0_4px_14px_rgba(0,0,0,0.35)] flex items-center justify-center cursor-pointer transition-all duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#2563eb]/60"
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
        {activeCount > 0 && (
          <span
            key={activeCount}
            className="a11y-badge absolute -top-1 -left-1 min-w-[20px] h-[20px] px-1 rounded-full bg-[#2563eb] text-white text-[11px] font-bold flex items-center justify-center border-2 border-white"
            aria-label={`${activeCount} ${t('active')}`}
          >
            {activeCount}
          </span>
        )}
      </button>

      {rendered && (
        <>
          {/* Backdrop */}
          <div
            className={`fixed inset-0 z-[60] bg-[#0b1f45]/40 backdrop-blur-[2px] ${
              closing ? 'a11y-fade-out' : 'a11y-fade-in'
            }`}
            aria-hidden="true"
            onClick={() => setA11yOpen(false)}
          />

          {/* Drawer */}
          <div
            ref={panelRef}
            id="a11yPanel"
            role="dialog"
            aria-modal="true"
            aria-label={t('Accessibility Menu')}
            onKeyDown={trapFocus}
            className={`fixed top-0 right-0 z-[61] h-dvh w-[420px] max-w-full flex flex-col bg-white dark:bg-[#0f1524] border-l border-[#e2e8f0] dark:border-[#2a3244] shadow-[-16px_0_40px_rgba(11,31,69,0.22)] ${
              closing ? 'a11y-slide-out' : 'a11y-slide-in'
            }`}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e7eb] dark:border-[#2a3244]">
              <h3 className="m-0 text-[18px] font-bold text-[#1f2937] dark:text-white tracking-tight">
                {t('Accessibility Menu')}
              </h3>
              <button
                ref={closeRef}
                id="a11yClose"
                type="button"
                onClick={() => setA11yOpen(false)}
                aria-label={t('Close accessibility panel')}
                title={t('Close')}
                className="w-8 h-8 rounded-md flex items-center justify-center text-[#1f2937] dark:text-[#cbd5e1] hover:bg-[#eef2f6] dark:hover:bg-[#1c2438] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
              >
                <X className="w-5 h-5" strokeWidth={2.5} aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6 overscroll-contain bg-[#f8f9fb] dark:bg-[#0f1524]">
              {/* Language Section */}
              <section aria-labelledby="a11y-lang-title">
                <h4
                  id="a11y-lang-title"
                  className="m-0 text-[16px] font-medium text-[#1e5bc6] dark:text-[#7aa2ff]"
                >
                  भाषा (Website Language)
                </h4>
                <p className="m-0 mt-1.5 mb-3 text-[13.5px] leading-relaxed text-[#4b5563] dark:text-[#94a3b8]">
                  {lang === 'ne'
                    ? "हालको भाषा नेपाली हो । You're viewing the website in Nepali language"
                    : "हालको भाषा अङ्ग्रेजी हो । You're viewing the website in english language"}
                </p>
                <button
                  type="button"
                  id="a11yLangToggle"
                  onClick={() => setLang(lang === 'ne' ? 'en' : 'ne')}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-md bg-[#e3e6ec] hover:bg-[#d7dce4] dark:bg-[#1e273a] dark:hover:bg-[#28334b] text-[#1f2937] dark:text-[#e2e8f0] text-[14.5px] font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
                >
                  <Languages className="w-[18px] h-[18px] shrink-0" strokeWidth={1.9} aria-hidden="true" />
                  <span>
                    {lang === 'ne'
                      ? 'Switch to English language'
                      : 'नेपाली भाषामा परिवर्तन गर्नुहोस्'}
                  </span>
                </button>
              </section>

              {/* Font Size Section */}
              <section aria-labelledby="a11y-font-title">
                <div className="flex items-center justify-between mb-2.5">
                  <h4
                    id="a11y-font-title"
                    className="m-0 text-[16px] font-medium text-[#1e5bc6] dark:text-[#7aa2ff]"
                  >
                    {t('Font Size')}
                  </h4>
                  {fontIdx !== DEFAULT_FONT_IDX && (
                    <span className="text-[12px] font-semibold text-[#1e5bc6] dark:text-[#93b4ff]">
                      {FONT_STEPS[fontIdx]}%
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setFontIdx((i) => Math.max(0, i - 1))}
                    disabled={fontIdx === 0}
                    className={`${pillBtn(fontIdx < DEFAULT_FONT_IDX)} disabled:opacity-45 disabled:cursor-not-allowed`}
                  >
                    <CircleMinus className="w-[17px] h-[17px] shrink-0" strokeWidth={2} aria-hidden="true" />
                    <span>{t('Decrease')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFontIdx(DEFAULT_FONT_IDX)}
                    className={pillBtn(false)}
                  >
                    <RotateCcw className="w-[16px] h-[16px] shrink-0" strokeWidth={2.1} aria-hidden="true" />
                    <span>{t('Reset')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFontIdx((i) => Math.min(FONT_STEPS.length - 1, i + 1))}
                    disabled={fontIdx === FONT_STEPS.length - 1}
                    className={`${pillBtn(fontIdx > DEFAULT_FONT_IDX)} disabled:opacity-45 disabled:cursor-not-allowed`}
                  >
                    <CirclePlus className="w-[17px] h-[17px] shrink-0" strokeWidth={2} aria-hidden="true" />
                    <span>{t('Increase')}</span>
                  </button>
                </div>
              </section>

              {/* Color Mode / Filter Section */}
              <section aria-labelledby="a11y-color-title">
                <div className="flex items-center justify-between mb-3">
                  <h4
                    id="a11y-color-title"
                    className="m-0 text-[16px] font-medium text-[#1e5bc6] dark:text-[#7aa2ff]"
                  >
                    {t('Color Mode/Filter')}
                  </h4>
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="w-6 h-6 rounded-[3px] bg-[#ef0000]" />
                    <span className="w-6 h-6 rounded-[3px] bg-[#009944]" />
                    <span className="w-6 h-6 rounded-[3px] bg-[#0066ff]" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    aria-pressed={isDark}
                    onClick={toggleTheme}
                    className={pillBtn(isDark)}
                  >
                    <Moon className="w-[17px] h-[17px] shrink-0" strokeWidth={2} aria-hidden="true" />
                    <span>{t('Dark Mode')}</span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={Boolean(a11ySelected.contrast)}
                    onClick={() => toggleA11yTool('contrast')}
                    className={pillBtn(Boolean(a11ySelected.contrast))}
                  >
                    <Contrast className="w-[17px] h-[17px] shrink-0" strokeWidth={2} aria-hidden="true" />
                    <span>{t('High Contrast')}</span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={Boolean(a11ySelected.colorfilter)}
                    onClick={() => toggleA11yTool('colorfilter')}
                    className={pillBtn(Boolean(a11ySelected.colorfilter))}
                  >
                    <Circle className="w-[17px] h-[17px] shrink-0" strokeWidth={2.2} aria-hidden="true" />
                    <span>{t('Monochrome')}</span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={Boolean(a11ySelected.protanopia)}
                    onClick={() => toggleA11yTool('protanopia')}
                    className={pillBtn(Boolean(a11ySelected.protanopia))}
                  >
                    <Eye className="w-[17px] h-[17px] shrink-0" strokeWidth={2} aria-hidden="true" />
                    <span>{t('Protanopia')}</span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={Boolean(a11ySelected.deuteranopia)}
                    onClick={() => toggleA11yTool('deuteranopia')}
                    className={pillBtn(Boolean(a11ySelected.deuteranopia))}
                  >
                    <Eye className="w-[17px] h-[17px] shrink-0" strokeWidth={2} aria-hidden="true" />
                    <span>{t('Deuteranopia')}</span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={Boolean(a11ySelected.tritanopia)}
                    onClick={() => toggleA11yTool('tritanopia')}
                    className={pillBtn(Boolean(a11ySelected.tritanopia))}
                  >
                    <Eye className="w-[17px] h-[17px] shrink-0" strokeWidth={2} aria-hidden="true" />
                    <span>{t('Tritanopia')}</span>
                  </button>
                </div>

                <p className="m-0 mt-3 text-[12.5px] leading-relaxed text-[#4b5563] dark:text-[#94a3b8]">
                  <Info
                    className="inline-block w-3.5 h-3.5 mr-1 -mt-0.5 text-[#1f2937] dark:text-[#cbd5e1]"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  Protanopia (for red-weakness), Deuteranopia (for green-weakness), Tritanopia (for blue-weakness).{' '}
                  <button
                    type="button"
                    onClick={() => setShowCvdInfo((v) => !v)}
                    className="underline font-medium text-[#1f2937] dark:text-[#cbd5e1] hover:text-[#1e5bc6] cursor-pointer bg-transparent border-0 p-0"
                  >
                    {t('Learn more')}
                  </button>
                </p>

                {showCvdInfo && (
                  <div className="mt-2 p-3 rounded-md bg-[#eef2f8] dark:bg-[#1c2438] text-[12px] leading-relaxed text-[#334155] dark:text-[#cbd5e1] border border-[#d6deeb] dark:border-[#2a3244]">
                    {isNe
                      ? 'यी डाल्टोनाइजेसन फिल्टरहरूले रातो (प्रोटानोपिया), हरियो (ड्युटेरोनोपिया) र नीलो (ट्रिटानोपिया) च्यानलहरूको कन्ट्रास्ट पुनःवितरण गरी रङ-आधारित लाम स्थिति छुट्याउन सजिलो बनाउँछन्।'
                      : 'These Daltonization filters redistribute red (Protanopia), green (Deuteranopia), and blue (Tritanopia) channel contrast so color-coded queue statuses remain easier to distinguish.'}
                  </div>
                )}
              </section>

              {/* Bandwidth Section */}
              <section aria-labelledby="a11y-bandwidth-title">
                <h4
                  id="a11y-bandwidth-title"
                  className="m-0 text-[16px] font-medium text-[#1e5bc6] dark:text-[#7aa2ff]"
                >
                  {t('Bandwidth')}
                </h4>
                <p className="m-0 mt-2 mb-3 text-[13px] leading-relaxed text-[#4b5563] dark:text-[#94a3b8]">
                  <Info
                    className="inline-block w-3.5 h-3.5 mr-1 -mt-0.5 text-[#1f2937] dark:text-[#cbd5e1]"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  {isNe
                    ? 'कम ब्यान्डविथ मोडमा बाह्य तस्बिरहरू लोड गरिँदैनन् र डेटा खपत घटाउन एनिमेसन तथा सजावटी प्रभावहरू बन्द हुन्छन्।'
                    : 'Low bandwidth mode skips loading external images and disables animations and visual effects to reduce data usage.'}
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    aria-pressed={Boolean(a11ySelected.lowbandwidth)}
                    onClick={() => toggleA11yTool('lowbandwidth')}
                    className={pillBtn(Boolean(a11ySelected.lowbandwidth))}
                  >
                    <Gauge className="w-[17px] h-[17px] shrink-0" strokeWidth={2} aria-hidden="true" />
                    <span>{t('Low Bandwidth')}</span>
                  </button>
                </div>
              </section>

              {/* Other Tools Section */}
              <section aria-labelledby="a11y-other-title">
                <h4
                  id="a11y-other-title"
                  className="m-0 mb-3 text-[16px] font-medium text-[#1e5bc6] dark:text-[#7aa2ff]"
                >
                  {t('Other Tools')}
                </h4>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    aria-pressed={cursorOn}
                    onClick={() => setCursorOn((v) => !v)}
                    className={pillBtn(cursorOn)}
                  >
                    <MousePointer className="w-[17px] h-[17px] shrink-0" strokeWidth={2} aria-hidden="true" />
                    <span>{t('Large Cursor')}</span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={Boolean(a11ySelected.noanim)}
                    onClick={() => toggleA11yTool('noanim')}
                    className={pillBtn(Boolean(a11ySelected.noanim))}
                  >
                    <CirclePause className="w-[17px] h-[17px] shrink-0" strokeWidth={2} aria-hidden="true" />
                    <span>{t('Pause Animation')}</span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={Boolean(a11ySelected.dyslexia)}
                    onClick={() => toggleA11yTool('dyslexia')}
                    className={pillBtn(Boolean(a11ySelected.dyslexia))}
                  >
                    <Type className="w-[17px] h-[17px] shrink-0" strokeWidth={2} aria-hidden="true" />
                    <span>{t('Dyslexia Friendly')}</span>
                  </button>

                  <button
                    type="button"
                    disabled={!voiceSupported}
                    aria-pressed={Boolean(a11ySelected.voice)}
                    title={
                      voiceSupported
                        ? t('Voice Input')
                        : isNe
                        ? 'यस ब्राउजरमा आवाज इनपुट समर्थित छैन'
                        : 'Voice input is not supported in this browser'
                    }
                    onClick={() => toggleA11yTool('voice', onVoiceQuery)}
                    className={`${pillBtn(Boolean(a11ySelected.voice))} disabled:opacity-45 disabled:cursor-not-allowed`}
                  >
                    <Mic className="w-[17px] h-[17px] shrink-0" strokeWidth={2} aria-hidden="true" />
                    <span>{t('Voice Input')}</span>
                  </button>
                </div>

                <button
                  type="button"
                  aria-pressed={Boolean(a11ySelected.a11ymode)}
                  onClick={() => toggleA11yTool('a11ymode')}
                  className={`${pillBtn(Boolean(a11ySelected.a11ymode))} w-full mt-2.5`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="w-[18px] h-[18px] shrink-0 fill-current"
                    aria-hidden="true"
                  >
                    <circle cx="11" cy="4.5" r="1.8" />
                    <path d="M10.2 7.5a1 1 0 0 0-1 1v4.7a1 1 0 0 0 1 1h3.9l1.8 3.8a1 1 0 1 0 1.8-.8l-2.1-4.4a1 1 0 0 0-.9-.6h-3.5v-1.8h3a1 1 0 1 0 0-2h-3V8.5a1 1 0 0 0-1-1zm-2 4.2a4.8 4.8 0 1 0 6.5 6.3 1 1 0 1 0-1.7-1 2.8 2.8 0 1 1-3.8-3.7 1 1 0 1 0-1-1.6z" />
                  </svg>
                  <span>{t('Accessibility Mode')}</span>
                </button>

                <p className="m-0 mt-3 mb-3 text-[13px] leading-relaxed text-[#4b5563] dark:text-[#94a3b8]">
                  <Info
                    className="inline-block w-3.5 h-3.5 mr-1 -mt-0.5 text-[#1f2937] dark:text-[#cbd5e1]"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  {isNe
                    ? 'पहुँचयोग्यता मोडले छाया हटाएर, लिङ्कहरू अन्डरलाइन गरेर र स्पष्ट किबोर्ड फोकस आउटलाइन थपेर सामग्री पढ्न सजिलो बनाउँछ।'
                    : 'Focuses on content clarity by removing visual shadows, underlining links, and adding high-visibility keyboard focus outlines.'}
                </p>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    aria-pressed={Boolean(a11ySelected.reader)}
                    onClick={() => toggleA11yTool('reader')}
                    className={pillBtn(Boolean(a11ySelected.reader))}
                  >
                    <span>{t('Screen Reader')}</span>
                  </button>

                  <button
                    type="button"
                    aria-expanded={showNote}
                    onClick={() => setShowNote((v) => !v)}
                    className={pillBtn(showNote)}
                  >
                    <span>{t('Accessibility Note')}</span>
                  </button>
                </div>

                {showNote && (
                  <div className="mt-2.5 p-3 rounded-md bg-[#eef2f8] dark:bg-[#1c2438] text-[12.5px] leading-relaxed text-[#334155] dark:text-[#cbd5e1] border border-[#d6deeb] dark:border-[#2a3244]">
                    This Smart Queue Management System supports WCAG 2.1 AA keyboard navigation (Tab / Shift+Tab / Esc), screen-reader speech synthesis, adjustable font scaling, color-vision filters, low-bandwidth mode, and bilingual English/Nepali switching.
                  </div>
                )}
              </section>

              {/* Reset Button */}
              <div className="pt-1 pb-2">
                <button
                  id="a11yReset"
                  type="button"
                  onClick={handleReset}
                  aria-label={t('Reset all settings')}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-md border border-[#1e5bc6]/45 text-[#1e5bc6] dark:border-[#7aa2ff]/60 dark:text-[#7aa2ff] bg-white dark:bg-[#0f1524] hover:bg-[#1e5bc6]/5 dark:hover:bg-[#7aa2ff]/10 text-[14.5px] font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
                >
                  <RotateCcw className="w-[17px] h-[17px] shrink-0" strokeWidth={2.1} aria-hidden="true" />
                  <span>{t('Reset Accessibility Settings')}</span>
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
