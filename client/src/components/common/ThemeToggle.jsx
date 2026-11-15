import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useA11y } from '../../context/A11yContext.jsx';

export default function ThemeToggle() {
  const { isDark, toggleTheme } = useA11y();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title="Toggle Dark / Light Mode"
      aria-label="Toggle dark or light mode"
      className="btn btn-sm btn-square bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-lg"
    >
      {isDark ? <Moon className="size-4" /> : <Sun className="size-4" />}
    </button>
  );
}
