import { useId, useRef, type KeyboardEvent } from 'react';
import { playSfx } from '../../lib/audio';
import {
  getNextEnabledTagIndex,
  normalizeTagOptions,
  toggleTagSelection,
  type TagOptionInput,
} from './formUtils';

export type { TagOption, TagOptionInput } from './formUtils';

export interface TagSelectorProps {
  label?: string;
  options: readonly TagOptionInput[];
  value: readonly string[];
  onChange: (next: string[]) => void;
  mode?: 'multi' | 'single';
  maxSelected?: number;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  required?: boolean;
  id?: string;
  className?: string;
}

export function TagSelector({
  label,
  options,
  value,
  onChange,
  mode = 'multi',
  maxSelected,
  helperText,
  error,
  disabled = false,
  required = false,
  id,
  className,
}: TagSelectorProps) {
  const generatedId = useId();
  const groupId = id ?? `retro-tags-${generatedId}`;
  const labelId = label ? `${groupId}-label` : undefined;
  const helperId = helperText ? `${groupId}-helper` : undefined;
  const errorId = error ? `${groupId}-error` : undefined;
  const hasError = Boolean(error);

  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const normalized = normalizeTagOptions(options);
  const atLimit =
    mode === 'multi' &&
    typeof maxSelected === 'number' &&
    maxSelected >= 0 &&
    value.length >= maxSelected;

  const disabledFlags = normalized.map((opt) => {
    const isSelected = value.includes(opt.value);
    return disabled || Boolean(opt.disabled) || (atLimit && !isSelected);
  });

  const describedBy = [errorId, helperId].filter(Boolean).join(' ') || undefined;

  function handleToggle(optionValue: string) {
    if (disabled) return;
    const { next, changed } = toggleTagSelection(value, optionValue, mode, maxSelected);
    if (!changed) return;
    playSfx('click');
    onChange(next);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let direction: 'next' | 'prev' | 'first' | 'last' | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      direction = 'next';
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      direction = 'prev';
    } else if (event.key === 'Home') {
      direction = 'first';
    } else if (event.key === 'End') {
      direction = 'last';
    }

    if (!direction) return;
    event.preventDefault();
    const targetIndex = getNextEnabledTagIndex(disabledFlags, index, direction);
    if (targetIndex >= 0) {
      buttonRefs.current[targetIndex]?.focus();
    }
  }

  return (
    <div className={['flex flex-col gap-2 min-w-0 w-full', className].filter(Boolean).join(' ')}>
      {label || (mode === 'multi' && typeof maxSelected === 'number') ? (
        <div className="flex items-baseline justify-between gap-2 min-w-0">
          {label ? (
            <span
              id={labelId}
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
            </span>
          ) : (
            <span />
          )}

          {mode === 'multi' && typeof maxSelected === 'number' ? (
            <span className="text-[0.7rem] font-semibold text-[var(--muted)] shrink-0">
              {value.length}/{maxSelected}
            </span>
          ) : null}
        </div>
      ) : null}

      <div
        id={groupId}
        role="group"
        aria-labelledby={labelId}
        aria-describedby={describedBy}
        aria-invalid={hasError ? true : undefined}
        aria-required={required ? true : undefined}
        className={[
          'flex flex-wrap gap-2 min-w-0 w-full p-2.5 border-[3px]',
          hasError
            ? 'border-[var(--closed-red)] bg-[var(--surface)]'
            : 'border-[var(--pixel)] bg-[var(--surface)]',
          disabled ? 'opacity-65' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {normalized.map((opt, idx) => {
          const isSelected = value.includes(opt.value);
          const isChipDisabled = disabledFlags[idx];

          const chipClasses = [
            'inline-flex items-center gap-1.5 min-h-[36px] max-w-full px-3 py-1.5',
            'text-xs font-bold leading-tight border-2 transition-colors select-none',
            'focus-visible:outline-[3px] focus-visible:outline-[var(--focus)] focus-visible:outline-offset-[3px]',
            isSelected
              ? 'bg-[var(--sunlight)] text-[var(--on-sunlight)] border-[var(--pixel)] shadow-[2px_2px_0_var(--pixel)]'
              : 'bg-[var(--card)] text-[var(--ink)] border-[var(--pixel)] shadow-[2px_2px_0_var(--shadow)]',
            isChipDisabled
              ? 'opacity-50 cursor-not-allowed shadow-none'
              : isSelected
                ? 'cursor-pointer hover:brightness-95 active:translate-x-[1px] active:translate-y-[1px]'
                : 'cursor-pointer hover:bg-[var(--surface)] hover:border-[var(--ink)] active:translate-x-[1px] active:translate-y-[1px]',
          ]
            .filter(Boolean)
            .join(' ');

          return (
            <button
              key={opt.value}
              ref={(el) => {
                buttonRefs.current[idx] = el;
              }}
              type="button"
              disabled={isChipDisabled}
              aria-pressed={isSelected}
              onClick={() => handleToggle(opt.value)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={chipClasses}
            >
              <span aria-hidden="true" className="font-pixel text-[0.55rem]">
                {isSelected ? '✓' : '+'}
              </span>
              <span className="truncate">{opt.label}</span>
            </button>
          );
        })}
      </div>

      {atLimit && typeof maxSelected === 'number' ? (
        <span className="sr-only" aria-live="polite">
          Maximum of {maxSelected} tags selected
        </span>
      ) : null}

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="text-xs font-semibold text-[var(--closed-red)] leading-snug"
        >
          {error}
        </p>
      ) : null}

      {helperText ? (
        <p id={helperId} className="text-xs text-[var(--muted)] leading-snug">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}

export default TagSelector;
