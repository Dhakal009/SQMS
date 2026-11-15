import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useA11y } from '../../context/A11yContext.jsx';

/* ------------------------------------------------------------------ */
/* Icons                                                               */
/* ------------------------------------------------------------------ */
const Icon = ({ children, className = 'w-[20px] h-[20px]' }) => (
  <svg
    viewBox="0 0 24 24"
    className={`${className} fill-none stroke-current`}
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

/* ------------------------------------------------------------------ */
/* Tools, grouped into sections (keys match A11yContext)               */
/* ------------------------------------------------------------------ */
const SECTIONS = [
  {
    id: 'reading',
    title: 'Text & reading',
    hint: 'Make text easier to read.',
    tools: [
      {
        key: 'textsize',
        label: 'Text Size',
        levels: 4,
        icon: (
          <>
            <path d="M3 19l5.5-13L14 19" />
            <path d="M5.2 14.5h6.6" />
            <path d="M15.5 19l2.75-6.5L21 19" />
            <path d="M16.6 17h3.3" />
          </>
        )
      },
      {
        key: 'spacing',
        label: 'Spacing',
        icon: (
          <>
            <path d="M4 5v14M20 5v14" />
            <path d="M8 12h8" />
            <path d="M10 9.5L7.5 12 10 14.5M14 9.5l2.5 2.5-2.5 2.5" />
          </>
        )
      },
      {
        key: 'lineheight',
        label: 'Line Height',
        icon: (
          <>
            <path d="M5 4v16" />
            <path d="M2.8 6.2L5 4l2.2 2.2M2.8 17.8L5 20l2.2-2.2" />
            <path d="M11 7h9M11 12h9M11 17h9" />
          </>
        )
      },
      {
        key: 'align',
        label: 'Text Align',
        icon: <path d="M4 6h16M4 10h10M4 14h16M4 18h10" />
      },
      {
        key: 'font',
        label: 'Serif Font',
        icon: (
          <>
            <path d="M5 8V6h14v2" />
            <path d="M12 6v12" />
            <path d="M9 18h6" />
          </>
        )
      },
      {
        key: 'dyslexia',
        label: 'Dyslexia',
        icon: (
          <>
            <path d="M4 5v14" />
            <path d="M4 15a3.5 3.5 0 107 0 3.5 3.5 0 10-7 0" />
            <path d="M20 5v14" />
            <path d="M13 15a3.5 3.5 0 107 0 3.5 3.5 0 10-7 0" opacity=".45" />
          </>
        )
      }
    ]
  },
  {
    id: 'color',
    title: 'Colour & vision',
    hint: 'Adjust contrast and colour.',
    tools: [
      {
        key: 'contrast',
        label: 'High Contrast',
        icon: (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 3a9 9 0 010 18z" fill="currentColor" />
          </>
        )
      },
      {
        key: 'colorfilter',
        label: 'Grayscale',
        icon: (
          <>
            <rect x="3.5" y="5" width="4.5" height="14" rx="1.2" fill="currentColor" opacity=".2" />
            <rect x="9.75" y="5" width="4.5" height="14" rx="1.2" fill="currentColor" opacity=".55" />
            <rect x="16" y="5" width="4.5" height="14" rx="1.2" fill="currentColor" />
          </>
        )
      },
      {
        key: 'saturate',
        label: 'Saturation',
        icon: (
          <>
            <path d="M12 3s6 6.2 6 10.5a6 6 0 01-12 0C6 9.2 12 3 12 3z" />
            <path d="M12 3v16.5a6 6 0 01-6-6C6 9.2 12 3 12 3z" fill="currentColor" opacity=".35" />
          </>
        )
      }
    ]
  },
  {
    id: 'motion',
    title: 'Motion & media',
    hint: 'Reduce distractions on the page.',
    tools: [
      {
        key: 'noanim',
        label: 'Pause Motion',
        icon: (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="M10 9v6M14 9v6" />
          </>
        )
      },
      {
        key: 'hideimages',
        label: 'Hide Images',
        icon: (
          <>
            <rect x="3" y="5" width="18" height="14" rx="2.5" />
            <circle cx="8.5" cy="10" r="1.4" />
            <path d="M3.5 17l5-4.5 3.5 3" />
            <path d="M4 3.5l16 17" />
          </>
        )
      },
      {
        key: 'cursor',
        label: 'Big Cursor',
        icon: (
          <>
            <path d="M5 3.5l13 6-5.5 1.9L10.5 17 5 3.5z" fill="currentColor" opacity=".25" />
            <path d="M5 3.5l13 6-5.5 1.9L10.5 17 5 3.5z" />
            <path d="M13.5 14.5l5 5" />
          </>
        )
      }
    ]
  },
  {
    id: 'assist',
    title: 'Listen & speak',
    hint: 'Hear the page or use your voice.',
    tools: [
      {
        key: 'reader',
        label: 'Read Page',
        icon: (
          <>
            <path d="M4 9.5v5h3.5l4.5 4v-13l-4.5 4H4z" fill="currentColor" opacity=".25" />
            <path d="M4 9.5v5h3.5l4.5 4v-13l-4.5 4H4z" />
            <path d="M15.5 9a4 4 0 010 6M18.2 6.5a8 8 0 010 11" />
          </>
        )
      },
      {
        key: 'voice',
        label: 'Voice Input',
        icon: (
          <>
            <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" opacity=".25" />
            <rect x="9" y="3" width="6" height="11" rx="3" />
            <path d="M5 11a7 7 0 0014 0M12 18v3M9 21h6" />
          </>
        )
      }
    ]
  }
];

const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'ne', label: 'नेपाली' }
];

const CLOSE_MS = 220;

/* Built-in Nepali strings so the whole drawer switches language,
   even when the global dictionary has no entry for them. */
const NE = {
  'Accessibility': 'पहुँचयोग्यता',
  'Accessibility Menu': 'पहुँचयोग्यता मेनु',
  'Open accessibility tools': 'पहुँचयोग्यता उपकरणहरू खोल्नुहोस्',
  'Close accessibility panel': 'पहुँचयोग्यता प्यानल बन्द गर्नुहोस्',
  'Close': 'बन्द गर्नुहोस्',
  'active': 'सक्रिय',
  'Nothing changed yet': 'अहिलेसम्म कुनै परिवर्तन गरिएको छैन',
  'Language': 'भाषा',
  'Level': 'स्तर',
  'Reset all settings': 'सबै सेटिङ रिसेट गर्नुहोस्',
  'Reset Accessibility Settings': 'पहुँचयोग्यता सेटिङ रिसेट गर्नुहोस्',
  'Text & reading': 'पाठ र पढाइ',
  'Make text easier to read.': 'पाठलाई पढ्न सजिलो बनाउनुहोस्।',
  'Colour & vision': 'रङ र दृष्टि',
  'Adjust contrast and colour.': 'कन्ट्रास्ट र रङ मिलाउनुहोस्।',
  'Motion & media': 'गति र मिडिया',
  'Reduce distractions on the page.': 'पृष्ठमा ध्यान भड्काउने कुराहरू घटाउनुहोस्।',
  'Listen & speak': 'सुन्नुहोस् र बोल्नुहोस्',
  'Hear the page or use your voice.': 'पृष्ठ सुन्नुहोस् वा आफ्नो आवाज प्रयोग गर्नुहोस्।',
  'Text Size': 'अक्षर आकार',
  'Spacing': 'अक्षर दूरी',
  'Line Height': 'हरफ उचाइ',
  'Text Align': 'अक्षर पङ्क्तिबद्ध',
  'Serif Font': 'सेरिफ फन्ट',
  'Dyslexia': 'डिस्लेक्सिया मैत्री',
  'High Contrast': 'उच्च कन्ट्रास्ट',
  'Grayscale': 'ग्रेस्केल',
  'Saturation': 'रङ गाढापन',
  'Pause Motion': 'गति रोक्नुहोस्',
  'Hide Images': 'तस्बिर लुकाउनुहोस्',
  'Big Cursor': 'ठूलो कर्सर',
  'Read Page': 'पृष्ठ पढ्नुहोस्',
  'Voice Input': 'आवाज इनपुट'
};

/* Text size steps (% of the root font size). Index = level shown by the dots. */
const TEXT_STEPS = [100, 112, 125, 150];
const TEXT_KEY = 'a11y-text-level';

/* Big cursor: the native cursor is hidden and a large arrow follows the mouse. */
const CURSOR_KEY = 'a11y-big-cursor';
const CURSOR_SIZE = 56;
const HIDE_NATIVE_CURSOR_CSS = 'html, html * { cursor: none !important; }';
const INTERACTIVE =
  'a, button, summary, label, select, input, textarea, [role="button"], [role="radio"], [role="tab"], [onclick]';

const toNeDigits = (n) => String(n).replace(/\d/g, (d) => '०१२३४५६७८९'[d]);

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */
export default function A11yDrawer({ onVoiceQuery }) {
  const { t: baseT, lang, setLang } = useLanguage();
  const t = (key) => {
    if (lang === 'ne' && NE[key]) return NE[key];
    const out = baseT ? baseT(key) : key;
    return out || key;
  };
  const num = (n) => (lang === 'ne' ? toNeDigits(n) : n);
  const { a11yOpen, setA11yOpen, a11ySelected, resetA11y, toggleA11yTool } = useA11y();

  const [rendered, setRendered] = useState(false);
  const [closing, setClosing] = useState(false);
  const [textLevel, setTextLevel] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(TEXT_KEY));
      return Number.isInteger(saved) && saved >= 0 && saved < TEXT_STEPS.length ? saved : 0;
    } catch {
      return 0;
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
  const cursorPathRef = useRef(null);

  const fabRef = useRef(null);
  const panelRef = useRef(null);
  const closeRef = useRef(null);
  const wasOpen = useRef(false);

  const activeCount = useMemo(
    () =>
      Object.entries(a11ySelected || {}).filter(([k, v]) => k !== 'textsize' && k !== 'cursor' && v).length +
      (textLevel > 0 ? 1 : 0) +
      (cursorOn ? 1 : 0),
    [a11ySelected, textLevel, cursorOn]
  );

  /* mount / unmount with exit animation */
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

  /* Text size: scale the root font size and remember the level */
  useEffect(() => {
    const root = document.documentElement;
    root.style.fontSize = textLevel > 0 ? `${TEXT_STEPS[textLevel]}%` : '';
    try {
      localStorage.setItem(TEXT_KEY, String(textLevel));
    } catch {
      /* storage unavailable */
    }
  }, [textLevel]);

  /* Big cursor: hide the native cursor and persist the setting */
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

  /* Big cursor: follow the mouse, react to hover and press */
  useEffect(() => {
    if (!cursorOn) return undefined;
    const el = cursorRef.current;
    const path = cursorPathRef.current;
    if (!el || !path) return undefined;

    let pressed = false;
    let hovering = false;
    let x = -100;
    let y = -100;

    const paint = () => {
      const scale = pressed ? 0.85 : hovering ? 1.12 : 1;
      el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
      path.setAttribute('fill', hovering ? '#facc15' : '#000');
    };

    const onMove = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      x = e.clientX;
      y = e.clientY;
      hovering = Boolean(e.target?.closest?.(INTERACTIVE));
      el.style.opacity = '1';
      paint();
    };
    const onDown = () => {
      pressed = true;
      paint();
    };
    const onUp = () => {
      pressed = false;
      paint();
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

  const handleToggle = (tool) => {
    if (tool.key === 'textsize') {
      setTextLevel((l) => (l + 1) % TEXT_STEPS.length);
      return;
    }
    if (tool.key === 'cursor') {
      setCursorOn((v) => !v);
      return;
    }
    toggleA11yTool(tool.key, onVoiceQuery);
  };

  const handleReset = () => {
    if (!activeCount) return;
    resetA11y();
    setTextLevel(0);
    setCursorOn(false);
  };

  /* keep Tab focus inside the drawer */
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

  return (
    <>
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
              marginLeft: -12,
              marginTop: -7,
              pointerEvents: 'none',
              zIndex: 2147483647,
              opacity: 0,
              transformOrigin: '12px 7px',
              transition: 'transform 90ms ease-out, opacity 150ms',
              willChange: 'transform',
              filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.35))'
            }}
          >
            <svg viewBox="0 0 24 24" width={CURSOR_SIZE} height={CURSOR_SIZE}>
              <path
                ref={cursorPathRef}
                d="M5 3l13 6-5.5 1.9L10.5 17 5 3z"
                fill="#000"
                stroke="#fff"
                strokeWidth="1.4"
                strokeLinejoin="round"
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
        @keyframes a11y-pop { 0% { transform: scale(0); } 60% { transform: scale(1.3); } 100% { transform: scale(1); } }
        @keyframes a11y-ring { 0% { box-shadow: 0 0 0 0 rgba(37,99,235,.55); } 100% { box-shadow: 0 0 0 16px rgba(37,99,235,0); } }
        @keyframes a11y-badge { 0% { transform: scale(.4); } 70% { transform: scale(1.2); } 100% { transform: scale(1); } }
        .a11y-slide-in { animation: a11y-slide-in ${CLOSE_MS + 60}ms cubic-bezier(.22,1,.36,1) both; }
        .a11y-slide-out { animation: a11y-slide-out ${CLOSE_MS}ms cubic-bezier(.4,0,1,1) both; }
        .a11y-fade-in { animation: a11y-fade-in 200ms ease-out both; }
        .a11y-fade-out { animation: a11y-fade-out ${CLOSE_MS}ms ease-in both; }
        .a11y-pop { animation: a11y-pop 320ms cubic-bezier(.34,1.56,.64,1) both; }
        .a11y-ring { animation: a11y-ring 900ms ease-out 1; }
        .a11y-badge { animation: a11y-badge 260ms cubic-bezier(.34,1.56,.64,1) both; }
        @media (prefers-reduced-motion: reduce) {
          .a11y-slide-in, .a11y-slide-out, .a11y-fade-in, .a11y-fade-out,
          .a11y-pop, .a11y-ring, .a11y-badge { animation-duration: 1ms !important; }
        }
      `}</style>

      {/* Floating button */}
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
            className={`fixed inset-0 z-[60] bg-[#0b1f45]/40 backdrop-blur-[3px] ${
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
            className={`fixed top-0 right-0 z-[61] h-dvh w-[400px] max-w-full flex flex-col bg-white dark:bg-[#0f1524] border-l border-[#d6deeb] dark:border-[#2a3244] shadow-[-18px_0_48px_rgba(11,31,69,0.28)] ${
              closing ? 'a11y-slide-out' : 'a11y-slide-in'
            }`}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3 border-b border-[#e6ebf3] dark:border-[#2a3244]">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-[#e8f0ff] dark:bg-[#1c2a4d] text-[#1d4ed8] dark:text-[#93b4ff] flex items-center justify-center shrink-0">
                  <Icon className="w-[22px] h-[22px]">
                    <circle cx="12" cy="4.8" r="1.9" fill="currentColor" />
                    <path d="M5 8.6c4.3 1.3 9.7 1.3 14 0M12 10v4.2M12 14.2l-3.2 5.8M12 14.2l3.2 5.8" />
                  </Icon>
                </span>
                <div className="min-w-0">
                  <h3 className="m-0 font-serif text-[18px] leading-tight font-semibold text-[#0f172a] dark:text-white truncate">
                    {t('Accessibility Menu')}
                  </h3>
                  <p
                    className="m-0 mt-0.5 text-[12px] text-[#64748b] dark:text-[#94a3b8]"
                    aria-live="polite"
                  >
                    {activeCount > 0
                      ? `${num(activeCount)} ${t('active')}`
                      : t('Nothing changed yet')}
                  </p>
                </div>
              </div>
              <button
                ref={closeRef}
                id="a11yClose"
                type="button"
                onClick={() => setA11yOpen(false)}
                aria-label={t('Close accessibility panel')}
                title={t('Close')}
                className="w-9 h-9 rounded-full flex items-center justify-center text-[#334155] dark:text-[#cbd5e1] hover:bg-[#eef2f8] dark:hover:bg-[#1c2438] active:scale-90 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
              >
                <Icon className="w-5 h-5">
                  <path d="M6 6l12 12M18 6L6 18" />
                </Icon>
              </button>
            </div>

            {/* Scrollable body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6 overscroll-contain bg-[#f5f7fb] dark:bg-[#0f1524]">
              {/* Language */}
              <section aria-labelledby="a11y-lang-title">
                <h4
                  id="a11y-lang-title"
                  className="m-0 text-[15px] font-bold text-[#1d4ed8] dark:text-[#7aa2ff]"
                >
                  {t('Language')}
                </h4>
                <p className="m-0 mt-1 mb-3 text-[12.5px] leading-snug text-[#64748b] dark:text-[#94a3b8]">
                  {lang === 'ne'
                    ? 'तपाईंले नेपाली भाषामा वेबसाइट हेर्दै हुनुहुन्छ।'
                    : "You're viewing the website in English."}
                </p>
                <div
                  role="radiogroup"
                  aria-label={t('Language')}
                  id="a11yLangSelect"
                  className="relative grid grid-cols-2 p-1 rounded-xl bg-[#e1e8f4] dark:bg-[#1c2438]"
                >
                  <span
                    aria-hidden="true"
                    className="absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-lg bg-[#0b1f45] dark:bg-[#2563eb] shadow-[0_4px_12px_rgba(11,31,69,0.35)] transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)]"
                    style={{
                      transform: lang === 'ne' ? 'translateX(100%)' : 'translateX(0)'
                    }}
                  />
                  {LANGUAGES.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={lang === opt.value}
                      onClick={() => {
                        if (lang !== opt.value) setLang(opt.value);
                      }}
                      className={`relative z-10 py-2 text-[13px] font-semibold rounded-lg transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] ${
                        lang === opt.value
                          ? 'text-white'
                          : 'text-[#334155] dark:text-[#cbd5e1] hover:text-[#0b1f45] dark:hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </section>

              {/* Tool sections */}
              {SECTIONS.map((section) => (
                <section key={section.id} aria-labelledby={`a11y-${section.id}`}>
                  <h4
                    id={`a11y-${section.id}`}
                    className="m-0 text-[15px] font-bold text-[#1d4ed8] dark:text-[#7aa2ff]"
                  >
                    {t(section.title)}
                  </h4>
                  <p className="m-0 mt-1 mb-3 text-[12.5px] leading-snug text-[#64748b] dark:text-[#94a3b8]">
                    {t(section.hint)}
                  </p>

                  <div
                    className={`grid gap-2.5 ${
                      section.tools.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
                    } max-[360px]:grid-cols-2`}
                  >
                    {section.tools.map((tool) => {
                      const isText = tool.key === 'textsize';
                      const selected = isText
                        ? textLevel > 0
                        : tool.key === 'cursor'
                        ? cursorOn
                        : Boolean(a11ySelected[tool.key]);
                      const level = isText ? textLevel : 0;
                      return (
                        <button
                          key={tool.key}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => handleToggle(tool)}
                          className={`group relative flex flex-col items-center justify-start gap-2 min-h-[112px] px-2 pt-3.5 pb-3 rounded-xl border text-center text-[12px] font-semibold leading-tight cursor-pointer select-none transition-all duration-200 ease-out active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0f1524] ${
                            selected
                              ? 'bg-[#0b1f45] border-[#0b1f45] text-white shadow-[0_8px_18px_rgba(11,31,69,0.32)] -translate-y-0.5'
                              : 'bg-white dark:bg-[#1c2438] border-[#cfd8e8] dark:border-[#2a3244] text-[#0f172a] dark:text-[#e2e8f0] shadow-[0_1px_2px_rgba(11,31,69,0.06)] hover:border-[#0b1f45]/50 dark:hover:border-[#5b78c8] hover:-translate-y-0.5 hover:shadow-[0_8px_16px_rgba(11,31,69,0.12)]'
                          }`}
                        >
                          <span
                            className={`w-10 h-10 rounded-[10px] flex items-center justify-center transition-all duration-200 ${
                              selected
                                ? 'bg-white text-black scale-105 shadow-[0_4px_10px_rgba(0,0,0,0.35)]'
                                : 'bg-[#eef2f9] text-black ring-1 ring-black/5 group-hover:bg-[#e1e9f7] group-hover:scale-105'
                            }`}
                          >
                            <Icon className="w-[22px] h-[22px]">{tool.icon}</Icon>
                          </span>
                          <span>{t(tool.label)}</span>

                          {tool.levels && (
                            <span
                              role="img"
                              aria-label={`${t('Level')} ${level + 1} / ${tool.levels}`}
                              title={`${TEXT_STEPS[level]}%`}
                              className="mt-auto pt-1 flex items-center gap-1"
                            >
                              {Array.from({ length: tool.levels }).map((_, i) => (
                                <span
                                  key={i}
                                  className={`h-1.5 rounded-full transition-all duration-300 ease-out ${
                                    i === level
                                      ? selected
                                        ? 'w-4 bg-white'
                                        : 'w-4 bg-[#0b1f45] dark:bg-[#7aa2ff]'
                                      : selected
                                      ? 'w-1.5 bg-white/40'
                                      : 'w-1.5 bg-[#c2cce0] dark:bg-[#3b4766]'
                                  }`}
                                />
                              ))}
                            </span>
                          )}

                          {selected && (
                            <span
                              className="a11y-pop absolute top-1.5 right-1.5 w-[18px] h-[18px] rounded-full bg-[#34d399] text-[#0b1f45] flex items-center justify-center"
                              aria-hidden="true"
                            >
                              <svg
                                viewBox="0 0 24 24"
                                className="w-3 h-3 fill-none stroke-current"
                                strokeWidth="3.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <path d="M5 12.5l4.5 4.5L19 7.5" />
                              </svg>
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>

            {/* Footer */}
            <div className="px-5 py-3.5 border-t border-[#e6ebf3] dark:border-[#2a3244] bg-white/90 dark:bg-[#0f1524]/90 backdrop-blur">
              <button
                id="a11yReset"
                type="button"
                onClick={handleReset}
                disabled={!activeCount}
                aria-label={t('Reset all settings')}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border text-[13px] font-semibold transition-all duration-200 border-[#0b1f45] text-[#0b1f45] dark:border-[#7aa2ff] dark:text-[#7aa2ff] enabled:hover:bg-[#0b1f45] enabled:hover:text-white dark:enabled:hover:bg-[#7aa2ff] dark:enabled:hover:text-[#0b1f45] enabled:active:scale-[0.98] disabled:bg-[#eef1f6] disabled:border-[#e1e6ef] disabled:text-[#8a94a6] dark:disabled:bg-[#1c2438] dark:disabled:border-[#2a3244] dark:disabled:text-[#64748b] disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0f1524]"
              >
                <Icon className="w-4 h-4">
                  <path d="M3.5 9a9 9 0 0114.85-3.4L22 9.2" />
                  <path d="M22 4v5.2h-5.2" />
                  <path d="M20.5 15a9 9 0 01-14.85 3.4L2 14.8" />
                  <path d="M2 20v-5.2h5.2" />
                </Icon>
                {t('Reset Accessibility Settings')}
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}