import { forwardRef, useId, type InputHTMLAttributes } from 'react';

export interface TextInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string;
  id?: string;
  helperText?: string;
  error?: string;
  containerClassName?: string;
}

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(
  {
    label,
    id,
    helperText,
    error,
    disabled = false,
    required = false,
    type = 'text',
    className,
    containerClassName,
    'aria-describedby': ariaDescribedBy,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? `retro-input-${generatedId}`;
  const helperId = helperText ? `${inputId}-helper` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const hasError = Boolean(error);

  const describedBy = [ariaDescribedBy, errorId, helperId].filter(Boolean).join(' ') || undefined;

  const inputClasses = [
    'w-full min-w-0 max-w-full box-border min-h-[44px] px-3 py-2.5 text-sm leading-snug',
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

      <input
        {...props}
        ref={ref}
        id={inputId}
        type={type}
        disabled={disabled}
        required={required}
        aria-invalid={hasError ? true : undefined}
        aria-describedby={describedBy}
        className={inputClasses}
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

export default TextInput;
