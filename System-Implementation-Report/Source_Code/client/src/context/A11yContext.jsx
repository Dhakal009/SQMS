import React, { createContext, useContext, useState, useEffect } from 'react';
import { useLanguage } from './LanguageContext.jsx';

const A11yContext = createContext(null);

const LOW_BW_KEY = 'sqms_low_bandwidth';

const A11Y_CLASS_MAP = {
  contrast: 'a11y-contrast',
  colorfilter: 'a11y-grayscale',
  protanopia: 'a11y-protanopia',
  deuteranopia: 'a11y-deuteranopia',
  tritanopia: 'a11y-tritanopia',
  dyslexia: 'a11y-dyslexia',
  noanim: 'a11y-noanim',
  lowbandwidth: 'a11y-lowbandwidth',
  a11ymode: 'a11y-mode'
};

const COLOR_FILTERS = ['colorfilter', 'protanopia', 'deuteranopia', 'tritanopia'];

export function A11yProvider({ children }) {
  const { isNe } = useLanguage();

  // Dark / Light Theme State
  const [theme, setTheme] = useState(() => localStorage.getItem('sqms_theme') || 'light');

  // Accessibility Drawer & Tool States
  const [a11yOpen, setA11yOpen] = useState(false);
  const [a11ySelected, setA11ySelected] = useState(() => {
    try {
      return localStorage.getItem(LOW_BW_KEY) === '1' ? { lowbandwidth: true } : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('sqms_theme', theme);
  }, [theme]);

  useEffect(() => {
    const isLowBw = Boolean(a11ySelected.lowbandwidth);
    document.documentElement.classList.toggle('a11y-lowbandwidth', isLowBw);
    try {
      localStorage.setItem(LOW_BW_KEY, isLowBw ? '1' : '0');
    } catch {
      /* storage unavailable */
    }
  }, [a11ySelected.lowbandwidth]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  const resetA11y = () => {
    Object.values(A11Y_CLASS_MAP).forEach((cls) => document.documentElement.classList.remove(cls));
    try {
      localStorage.setItem(LOW_BW_KEY, '0');
    } catch {
      /* storage unavailable */
    }
    setA11ySelected({});
    if (window.speechSynthesis) window.speechSynthesis.cancel();
  };

  const toggleA11yTool = (kind, onVoiceTranscript) => {
    if (kind === 'reader') {
      if (!('speechSynthesis' in window)) return;
      if (window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
        setA11ySelected((prev) => ({ ...prev, reader: false }));
        return;
      }
      const mainEl = document.querySelector('main');
      const text = mainEl ? mainEl.innerText : document.body.innerText;
      if (!text) return;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = isNe ? 'ne-NP' : 'en-US';
      utterance.onend = () => setA11ySelected((prev) => ({ ...prev, reader: false }));
      utterance.onerror = () => setA11ySelected((prev) => ({ ...prev, reader: false }));
      window.speechSynthesis.speak(utterance);
      setA11ySelected((prev) => ({ ...prev, reader: true }));
      return;
    }

    if (kind === 'voice') {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) return;
      try {
        const rec = new SR();
        rec.lang = isNe ? 'ne-NP' : 'en-US';
        setA11ySelected((prev) => ({ ...prev, voice: true }));
        rec.onresult = (ev) => {
          const spoken = ev.results[0][0].transcript;
          if (onVoiceTranscript) onVoiceTranscript(spoken);
          setA11ySelected((prev) => ({ ...prev, voice: false }));
        };
        rec.onerror = () => setA11ySelected((prev) => ({ ...prev, voice: false }));
        rec.onend = () => setA11ySelected((prev) => ({ ...prev, voice: false }));
        rec.start();
      } catch {
        setA11ySelected((prev) => ({ ...prev, voice: false }));
      }
      return;
    }

    if (A11Y_CLASS_MAP[kind]) {
      const cls = A11Y_CLASS_MAP[kind];
      const active = document.documentElement.classList.toggle(cls);
      const updates = { [kind]: active };
      if (active && COLOR_FILTERS.includes(kind)) {
        COLOR_FILTERS.forEach((other) => {
          if (other !== kind) {
            document.documentElement.classList.remove(A11Y_CLASS_MAP[other]);
            updates[other] = false;
          }
        });
      }
      setA11ySelected((prev) => ({ ...prev, ...updates }));
    }
  };

  return (
    <A11yContext.Provider
      value={{
        theme,
        setTheme,
        isDark: theme === 'dark',
        toggleTheme,
        a11yOpen,
        setA11yOpen,
        a11ySelected,
        lowBandwidth: Boolean(a11ySelected.lowbandwidth),
        resetA11y,
        toggleA11yTool
      }}
    >
      {children}
    </A11yContext.Provider>
  );
}

export function useA11y() {
  return useContext(A11yContext);
}
