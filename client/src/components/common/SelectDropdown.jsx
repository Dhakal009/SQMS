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
  const listRef = useRef(null);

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

  useEffect(() => {
    if (!open || focusedIdx < 0 || !listRef.current) return;
    const activeEl = listRef.current.children[focusedIdx];
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [open, focusedIdx]);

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
    } else if (e.key === 'Home' && open) {
      e.preventDefault();
      setFocusedIdx(0);
    } else if (e.key === 'End' && open && options.length > 0) {
      e.preventDefault();
      setFocusedIdx(options.length - 1);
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
        className={`w-full ${heightClass} bg-base-100 border text-base-content font-medium flex items-center justify-between gap-2.5 text-left transition-all duration-150 focus:outline-none ${
          open
            ? 'border-primary ring-2 ring-primary/15'
            : 'border-base-300 hover:border-base-content/25 hover:bg-base-200/35 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <span className="flex items-center gap-2 min-w-0 flex-1">
          <span
            className={`truncate ${
              selectedOption.isPlaceholder ? 'text-base-content/45 font-normal' : 'text-base-content'
            }`}
          >
            {selectedOption.label}
          </span>
          {selectedOption.badge && (
            <span className="px-1.5 py-0.5 rounded-md text-[10.5px] font-semibold bg-base-200/90 text-base-content/65 border border-base-300/80 shrink-0 tabular-nums">
              {selectedOption.badge}
            </span>
          )}
        </span>
        <ChevronDown
          className={`size-4 shrink-0 transition-transform duration-150 ease-out ${
            open ? 'rotate-180 text-primary' : 'text-base-content/45'
          }`}
        />
      </button>

      {open && !disabled && (
        <ul
          ref={listRef}
          role="listbox"
          className="animate-dropdown-in absolute left-0 right-0 top-full mt-2 z-50 bg-base-100 border border-base-300/90 ring-1 ring-base-content/5 rounded-xl shadow-xl shadow-black/15 dark:shadow-black/45 p-1.5 space-y-0.5 max-h-72 overflow-y-auto no-scrollbar"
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
                className={`px-3 py-2.5 rounded-lg text-xs sm:text-[13px] leading-snug flex items-center justify-between gap-2.5 cursor-pointer transition-colors duration-100 ${
                  isSelected
                    ? 'bg-primary/10 text-primary dark:text-sky-300 font-semibold'
                    : isFocused
                    ? 'bg-base-200/80 text-base-content font-medium'
                    : 'text-base-content/80 hover:bg-base-200/70 font-medium'
                }`}
              >
                <span className="min-w-0 break-words flex-1">{opt.label}</span>
                <span className="inline-flex items-center gap-2 shrink-0">
                  {opt.badge && (
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10.5px] font-semibold tabular-nums ${
                        isSelected
                          ? 'bg-primary/15 text-primary dark:text-sky-200'
                          : 'bg-base-200 text-base-content/60 border border-base-300/70'
                      }`}
                    >
                      {opt.badge}
                    </span>
                  )}
                  <span className="size-4 grid place-items-center shrink-0">
                    {isSelected && <Check className="size-3.5 text-primary dark:text-sky-300" strokeWidth={2.5} />}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
