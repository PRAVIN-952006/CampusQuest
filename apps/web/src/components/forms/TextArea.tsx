import { forwardRef, useId, type TextareaHTMLAttributes } from 'react';

export interface TextAreaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {
  label: string;
  id?: string;
  helperText?: string;
  error?: string;
  containerClassName?: string;
}

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea(
  {
    label,
    id,
    helperText,
    error,
    disabled = false,
    required = false,
    rows = 4,
    maxLength,
    value,
    className,
    containerClassName,
    'aria-describedby': ariaDescribedBy,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const textareaId = id ?? `retro-textarea-${generatedId}`;
  const helperId = helperText ? `${textareaId}-helper` : undefined;
  const errorId = error ? `${textareaId}-error` : undefined;
  const hasError = Boolean(error);

  const describedBy = [ariaDescribedBy, errorId, helperId].filter(Boolean).join(' ') || undefined;

  const currentLength = typeof value === 'string' ? value.length : undefined;

  const textareaClasses = [
    'w-full min-w-0 max-w-full box-border min-h-[5.5rem] px-3 py-2.5 text-sm leading-relaxed resize-y',
    'border-[3px] transition-colors',
    'placeholder:text-[var(--muted)] placeholder:opacity-75',
    'focus-visible:outline-[3px] focus-visible:outline-[var(--focus)] focus-visible:outline-offset-[3px]',
    disabled
      ? 'bg-[var(--surface)] text-[var(--muted)] border-[var(--pixel)] opacity-60 cursor-not-allowed shadow-none'
      : hasError
        ? 'bg-[var(--card)] text-[var(--ink)] border-[var(--closed-red)] shadow-[3px_3px_0_var(--shadow)] focus-visible:border-[var(--closed-red)]'
        : 'bg-[var(--card)] text-[var(--ink)] border-[var(--pixel)] shadow-[3px_3px_0_var(--shadow)] hover:border-[var(--ink)] focus-visible:border-[var(--focus)]',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={['flex flex-col gap-1.5 min-w-0 w-full', containerClassName]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex items-baseline justify-between gap-2 min-w-0">
        <label
          htmlFor={textareaId}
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

        {typeof maxLength === 'number' && typeof currentLength === 'number' ? (
          <span className="text-[0.7rem] font-semibold text-[var(--muted)] shrink-0">
            {currentLength}/{maxLength}
          </span>
        ) : null}
      </div>

      <textarea
        {...props}
        ref={ref}
        id={textareaId}
        rows={rows}
        maxLength={maxLength}
        value={value}
        disabled={disabled}
        required={required}
        aria-invalid={hasError ? true : undefined}
        aria-describedby={describedBy}
        className={textareaClasses}
      />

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
});

export default TextArea;
