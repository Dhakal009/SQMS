import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export default function SelectDropdown({
  id,
  ariaLabel,
  value,
  onChange,
  options = [],
  placeholder = '',
  disabled = false,
  size = 'md'
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const matchedOption = options.find((opt) => opt.value === value);
  const selectedOption =
    matchedOption || (placeholder ? { label: placeholder, value: '', isPlaceholder: true } : options[0] || { label: '', value: '' });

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

  const heightClass = size === 'xs' ? 'h-8 px-2.5 text-xs rounded-lg' : 'h-10 px-3 text-sm rounded-xl';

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
        className={`w-full ${heightClass} bg-base-100 border text-base-content font-medium flex items-center justify-between gap-2 text-left transition-all focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 ${
          open ? 'border-primary ring-2 ring-primary/15' : 'border-base-300'
        } ${
          disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-base-content/30'
        }`}
      >
        <span className={`truncate ${selectedOption.isPlaceholder ? 'text-base-content/45 font-normal' : ''}`}>
          {selectedOption.label}
        </span>
        <ChevronDown
          className={`size-4 text-base-content/50 shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180 text-primary' : ''
          }`}
        />
      </button>

      {/* Always opens downwards (top-full mt-1.5) */}
      {open && !disabled && (
        <ul
          role="listbox"
          className="animate-dropdown-in absolute left-0 right-0 top-full mt-1.5 z-50 bg-base-100 border border-base-300/80 rounded-xl shadow-xl shadow-base-content/10 p-1.5 space-y-0.5 max-h-64 overflow-y-auto"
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
                className={`px-3 py-2 rounded-lg text-xs sm:text-sm flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-primary/10 dark:bg-primary/20 text-primary dark:text-sky-300 font-semibold'
                    : 'text-base-content hover:bg-base-200/80 font-medium'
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
