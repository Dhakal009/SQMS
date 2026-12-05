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
      className="inline-flex items-center justify-center size-8 rounded-full hover:bg-base-200 text-base-content transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 cursor-pointer"
    >
      {isDark ? <Moon className="size-4 text-primary" /> : <Sun className="size-4 text-amber-500" />}
    </button>
  );
}
