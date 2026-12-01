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
  const [focusedIdx, setFocusedIdx] = useState(-1);
  const containerRef = useRef(null);

  const matchedIndex = options.findIndex((opt) => opt.value === value);
  const matchedOption = matchedIndex >= 0 ? options[matchedIndex] : null;
  const selectedOption =
    matchedOption ||
    (placeholder ? { label: placeholder, value: '', isPlaceholder: true } : options[0] || { label: '', value: '' });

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

  const selectOption = (opt) => {
    if (onChange) onChange({ target: { value: opt.value } });
    setOpen(false);
  };

  const handleTriggerKeyDown = (e) => {
    if (disabled) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setFocusedIdx(matchedIndex >= 0 ? matchedIndex : 0);
      } else {
        setFocusedIdx((prev) => (prev + 1) % Math.max(1, options.length));
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setFocusedIdx(matchedIndex >= 0 ? matchedIndex : Math.max(0, options.length - 1));
      } else {
        setFocusedIdx((prev) => (prev - 1 + options.length) % Math.max(1, options.length));
      }
    } else if (e.key === 'Enter' && open && focusedIdx >= 0 && options[focusedIdx]) {
      e.preventDefault();
      selectOption(options[focusedIdx]);
    }
  };

  const isXs = size === 'xs';
  const heightClass = isXs ? 'h-8 px-2.5 text-xs rounded-lg' : 'h-10 px-3.5 text-xs sm:text-sm rounded-xl';

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onKeyDown={handleTriggerKeyDown}
        onClick={() => {
          if (disabled) return;
          setOpen((prev) => {
            const next = !prev;
            if (next) setFocusedIdx(matchedIndex >= 0 ? matchedIndex : 0);
            return next;
          });
        }}
        className={`w-full ${heightClass} bg-base-100 border text-base-content font-medium flex items-center justify-between gap-2 text-left transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 ${
          open ? 'border-primary' : 'border-base-300 hover:border-base-content/30'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <span className={`truncate ${selectedOption.isPlaceholder ? 'text-base-content/45 font-normal' : ''}`}>
          {selectedOption.label}
        </span>
        <ChevronDown
          className={`size-4 shrink-0 transition-transform duration-200 ease-out ${
            open ? 'rotate-180 text-primary' : 'text-base-content/45'
          }`}
        />
      </button>

      {open && !disabled && (
        <ul
          role="listbox"
          className="animate-dropdown-in absolute left-0 right-0 top-full mt-1.5 z-50 bg-base-100 border border-base-300 rounded-xl shadow-lg p-1 space-y-0.5 max-h-64 overflow-y-auto no-scrollbar"
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === selectedOption.value;
            const isFocused = idx === focusedIdx;
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setFocusedIdx(idx)}
                onClick={() => selectOption(opt)}
                className={`px-3 py-2 rounded-lg text-xs sm:text-[13px] leading-snug flex items-center justify-between gap-2 cursor-pointer transition-colors duration-150 ${
                  isSelected
                    ? 'bg-primary/10 text-primary font-semibold'
                    : isFocused
                    ? 'bg-base-200 text-base-content font-medium'
                    : 'text-base-content/85 hover:bg-base-200 font-medium'
                }`}
              >
                <span className="min-w-0 break-words">{opt.label}</span>
                {isSelected && <Check className="size-3.5 text-primary shrink-0" strokeWidth={2.5} />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
