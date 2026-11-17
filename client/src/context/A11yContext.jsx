import React, { createContext, useContext, useState, useEffect } from 'react';
import { useLanguage } from './LanguageContext.jsx';

const A11yContext = createContext(null);

const A11Y_CLASS_MAP = {
  contrast: 'a11y-contrast',
  colorfilter: 'a11y-grayscale',
  saturate: 'a11y-saturate',
  protanopia: 'a11y-protanopia',
  deuteranopia: 'a11y-deuteranopia',
  tritanopia: 'a11y-tritanopia',
  align: 'a11y-justify',
  spacing: 'a11y-spacing',
  lineheight: 'a11y-lineheight',
  dyslexia: 'a11y-dyslexia',
  cursor: 'a11y-cursor',
  noanim: 'a11y-noanim',
  hideimages: 'a11y-hideimages',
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
  const [a11ySelected, setA11ySelected] = useState({});
  const [textSizeStep, setTextSizeStep] = useState(0);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('sqms_theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  const resetA11y = () => {
    Object.values(A11Y_CLASS_MAP).forEach((cls) => document.documentElement.classList.remove(cls));
    document.body.style.zoom = '';
    document.body.style.fontFamily = '';
    setTextSizeStep(0);
    setA11ySelected({});
    if (window.speechSynthesis) window.speechSynthesis.cancel();
  };

  const toggleA11yTool = (kind, onVoiceTranscript) => {
    const zoomLevels = ['1', '1.1', '1.2'];

    if (kind === 'textsize') {
      const nextStep = (textSizeStep + 1) % 3;
      setTextSizeStep(nextStep);
      document.body.style.zoom = zoomLevels[nextStep];
      setA11ySelected((prev) => ({ ...prev, textsize: nextStep !== 0 }));
      return;
    }

    if (kind === 'font') {
      const next = !a11ySelected.font;
      document.body.style.fontFamily = next ? "'Georgia', 'Noto Sans', serif" : '';
      setA11ySelected((prev) => ({ ...prev, font: next }));
      return;
    }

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
