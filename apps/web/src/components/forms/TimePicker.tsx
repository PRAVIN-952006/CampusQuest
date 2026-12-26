import { forwardRef, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { playSfx } from '../../lib/audio';
import { generateTimeSlots, isValidTime24, parseTimeInput, stepTime24 } from './formUtils';

export interface TimePickerProps {
  label: string;
  value: string;
  onChange: (next: string) => void;
  stepMinutes?: number;
  placeholder?: string;
  helperText?: string;
  error?: string;
  clearable?: boolean;
  disabled?: boolean;
  required?: boolean;
  id?: string;
  name?: string;
  className?: string;
}

const INVALID_TIME_MSG = 'Enter a valid 24-hour time (00:00–23:59)';

export const TimePicker = forwardRef<HTMLInputElement, TimePickerProps>(function TimePicker(
  {
    label,
    value,
    onChange,
    stepMinutes = 30,
    placeholder = 'HH:MM',
    helperText,
    error,
    clearable = true,
    disabled = false,
    required = false,
    id,
    name,
    className,
  },
  forwardedRef,
) {
  const generatedId = useId();
  const inputId = id ?? `retro-time-${generatedId}`;
  const listboxId = `${inputId}-listbox`;
  const helperId = helperText ? `${inputId}-helper` : undefined;
  const errorId = `${inputId}-error`;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const internalInputRef = useRef<HTMLInputElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const [draft, setDraft] = useState(value);
  const [localError, setLocalError] = useState<string | undefined>(undefined);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const slots = useMemo(() => generateTimeSlots(stepMinutes), [stepMinutes]);

  useEffect(() => {
    setDraft(value);
    setLocalError(undefined);
  }, [value]);

  useEffect(() => {
    if (!isOpen) return;
    function handleOutsidePointer(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsidePointer);
    return () => document.removeEventListener('mousedown', handleOutsidePointer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || activeIndex < 0) return;
    optionRefs.current[activeIndex]?.scrollIntoView?.({ block: 'nearest' });
  }, [isOpen, activeIndex]);

  const effectiveError = error ?? localError;
  const hasError = Boolean(effectiveError);
  const describedBy =
    [hasError ? errorId : undefined, helperId].filter(Boolean).join(' ') || undefined;

  function setInputRef(node: HTMLInputElement | null) {
    internalInputRef.current = node;
    if (typeof forwardedRef === 'function') {
      forwardedRef(node);
    } else if (forwardedRef) {
      forwardedRef.current = node;
    }
  }

  function openMenu() {
    if (disabled) return;
    const matchIdx = slots.indexOf(value);
    setActiveIndex(matchIdx >= 0 ? matchIdx : 18 < slots.length ? 18 : 0); // default near 09:00
    setIsOpen(true);
  }

  function commitDraft(raw: string): boolean {
    const parsed = parseTimeInput(raw);
    if (parsed === null) {
      setLocalError(INVALID_TIME_MSG);
      return false;
    }
    setLocalError(undefined);
    setDraft(parsed);
    if (parsed !== value) {
      onChange(parsed);
    }
    return true;
  }

  function selectSlot(slot: string) {
    if (disabled) return;
    setLocalError(undefined);
    setDraft(slot);
    setIsOpen(false);
    playSfx('click');
    if (slot !== value) {
      onChange(slot);
    }
    internalInputRef.current?.focus();
  }

  function handleClear() {
    if (disabled) return;
    setLocalError(undefined);
    setDraft('');
    setIsOpen(false);
    playSfx('click');
    if (value !== '') {
      onChange('');
    }
    internalInputRef.current?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (disabled) return;

    if (event.key === 'Escape') {
      if (isOpen) {
        event.preventDefault();
        setIsOpen(false);
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!isOpen) {
        if (event.altKey) {
          openMenu();
        } else {
          const nextTime = stepTime24(isValidTime24(draft) ? draft : value, stepMinutes);
          setLocalError(undefined);
          setDraft(nextTime);
          onChange(nextTime);
        }
      } else {
        setActiveIndex((prev) => (prev + 1) % slots.length);
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) {
        const prevTime = stepTime24(isValidTime24(draft) ? draft : value, -stepMinutes);
        setLocalError(undefined);
        setDraft(prevTime);
        onChange(prevTime);
      } else {
        setActiveIndex((prev) => (prev - 1 + slots.length) % slots.length);
      }
      return;
    }

    if (event.key === 'Home' && isOpen) {
      event.preventDefault();
      setActiveIndex(0);
      return;
    }

    if (event.key === 'End' && isOpen) {
      event.preventDefault();
      setActiveIndex(slots.length - 1);
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      const activeSlot = isOpen && activeIndex >= 0 ? slots[activeIndex] : undefined;
      if (activeSlot) {
        selectSlot(activeSlot);
      } else {
        commitDraft(draft);
      }
    }
  }

  const activeDescendantId =
    isOpen && activeIndex >= 0 && activeIndex < slots.length
      ? `${listboxId}-opt-${activeIndex}`
      : undefined;

  const wrapperClasses = [
    'relative flex items-center min-w-0 w-full max-w-full min-h-[44px] border-[3px] transition-colors',
    disabled
      ? 'bg-[var(--surface)] text-[var(--muted)] border-[var(--pixel)] opacity-60 cursor-not-allowed shadow-none'
      : hasError
        ? 'bg-[var(--card)] text-[var(--ink)] border-[var(--closed-red)] shadow-[3px_3px_0_var(--shadow)]'
        : 'bg-[var(--card)] text-[var(--ink)] border-[var(--pixel)] shadow-[3px_3px_0_var(--shadow)] hover:border-[var(--ink)] focus-within:border-[var(--focus)]',
  ].join(' ');

  return (
    <div
      ref={containerRef}
      className={['relative flex flex-col gap-1.5 min-w-0 w-full', className]
        .filter(Boolean)
        .join(' ')}
    >
      <label
        htmlFor={inputId}
        className={[
          'font-pixel text-[0.65rem] leading-relaxed tracking-wide select-none',
          disabled ? 'text-[var(--muted)]' : 'text-[var(--ink)]',
        ].join(' ')}
      >
        {label}
        {required ? (
          <span aria-hidden="true" className="ml-1 text-[var(--closed-red)]">
            *
          </span>
        ) : null}
      </label>

      <div className={wrapperClasses}>
        <input
          ref={setInputRef}
          id={inputId}
          name={name}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={activeDescendantId}
          aria-invalid={hasError ? true : undefined}
          aria-describedby={describedBy}
          disabled={disabled}
          required={required}
          placeholder={placeholder}
          value={draft}
          onChange={(e) => {
            const nextRaw = e.target.value;
            setDraft(nextRaw);
            if (localError) setLocalError(undefined);
            if (nextRaw.trim() === '' && value !== '') {
              onChange('');
            }
          }}
          onBlur={() => {
            commitDraft(draft);
          }}
          onKeyDown={handleKeyDown}
          className={[
            'flex-1 min-w-0 w-full bg-transparent px-2.5 py-2 text-sm font-mono font-semibold',
            'placeholder:text-[var(--muted)] placeholder:opacity-75',
            'focus-visible:outline-[3px] focus-visible:outline-[var(--focus)] focus-visible:outline-offset-[-3px]',
            disabled ? 'cursor-not-allowed text-[var(--muted)]' : 'text-[var(--ink)]',
          ].join(' ')}
        />

        {clearable && !disabled && draft !== '' ? (
          <button
            type="button"
            aria-label={`Clear ${label}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleClear}
            className="shrink-0 inline-flex items-center justify-center w-8 h-9 text-xs font-bold text-[var(--muted)] hover:text-[var(--closed-red)] focus-visible:outline-[3px] focus-visible:outline-[var(--focus)] focus-visible:outline-offset-[-2px] cursor-pointer"
          >
            ×
          </button>
        ) : null}

        <button
          type="button"
          disabled={disabled}
          aria-label={`Toggle ${label} list`}
          aria-expanded={isOpen}
          aria-controls={listboxId}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => (isOpen ? setIsOpen(false) : openMenu())}
          className={[
            'shrink-0 inline-flex items-center justify-center w-9 h-9 border-l-2 border-[var(--pixel)]',
            'font-pixel text-[0.55rem]',
            'focus-visible:outline-[3px] focus-visible:outline-[var(--focus)] focus-visible:outline-offset-[-2px]',
            disabled
              ? 'cursor-not-allowed text-[var(--muted)] bg-[var(--surface)]'
              : isOpen
                ? 'cursor-pointer bg-[var(--sunlight)] text-[var(--on-sunlight)]'
                : 'cursor-pointer bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--sunlight)] hover:text-[var(--on-sunlight)]',
          ].join(' ')}
        >
          {isOpen ? '▲' : '▼'}
        </button>
      </div>

      {isOpen && !disabled ? (
        <div
          id={listboxId}
          role="listbox"
          aria-label={`${label} options`}
          className="absolute left-0 right-0 top-[calc(100%+4px)] z-30 max-h-56 overflow-y-auto p-1.5 grid grid-cols-2 gap-1 border-[3px] border-[var(--pixel)] bg-[var(--card)] shadow-[4px_4px_0_var(--shadow)]"
        >
          {slots.map((slot, idx) => {
            const isSelected = slot === value;
            const isActive = idx === activeIndex;
            return (
              <button
                key={slot}
                ref={(el) => {
                  optionRefs.current[idx] = el;
                }}
                id={`${listboxId}-opt-${idx}`}
                type="button"
                role="option"
                aria-selected={isSelected}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => selectSlot(slot)}
                className={[
                  'min-h-[36px] px-2 py-1 text-xs font-mono font-bold border-2 text-center cursor-pointer transition-colors',
                  isSelected
                    ? 'bg-[var(--sunlight)] text-[var(--on-sunlight)] border-[var(--pixel)]'
                    : isActive
                      ? 'bg-[var(--surface)] text-[var(--ink)] border-[var(--focus)]'
                      : 'bg-[var(--card)] text-[var(--ink)] border-transparent hover:bg-[var(--surface)] hover:border-[var(--pixel)]',
                ].join(' ')}
              >
                {slot}
              </button>
            );
          })}
        </div>
      ) : null}

      {effectiveError ? (
        <p
          id={errorId}
          role="alert"
          className="text-xs font-semibold text-[var(--closed-red)] leading-snug"
        >
          {effectiveError}
        </p>
      ) : null}

      {helperText ? (
        <p id={helperId} className="text-xs text-[var(--muted)] leading-snug">
          {helperText}
        </p>
      ) : null}
    </div>
  );
});

export default TimePicker;
