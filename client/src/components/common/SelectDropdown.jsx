import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export default function SelectDropdown({
  id,
  ariaLabel,
  value,
  onChange,
  options = [],
  disabled = false,
  size = 'md'
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const selectedOption =
    options.find((opt) => opt.value === value) || options[0] || { label: '', value: '' };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const heightClass = size === 'xs' ? 'h-8 px-2.5 text-xs rounded-lg' : 'h-11 px-3.5 text-sm rounded-xl';

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={`w-full ${heightClass} bg-base-100 border border-base-300 text-base-content font-semibold flex items-center justify-between gap-2 text-left transition focus:outline-none focus:border-primary ${
          disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-base-content/30'
        }`}
      >
        <span className="truncate">{selectedOption.label}</span>
        <ChevronDown
          className={`size-4 text-base-content/60 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Always opens downwards (top-full mt-1.5) */}
      {open && !disabled && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-base-100 border border-base-300 rounded-xl shadow-xl py-1.5 max-h-64 overflow-y-auto"
        >
          {options.map((opt) => {
            const isSelected = opt.value === selectedOption.value;
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  if (onChange) onChange({ target: { value: opt.value } });
                  setOpen(false);
                }}
                className={`px-3.5 py-2.5 text-xs sm:text-sm flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-primary/10 dark:bg-primary/20 text-primary dark:text-sky-300 font-bold'
                    : 'text-base-content hover:bg-base-200 font-medium'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && <Check className="size-4 shrink-0" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
