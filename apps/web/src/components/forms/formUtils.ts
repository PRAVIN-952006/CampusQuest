export interface TagOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export type TagOptionInput = string | TagOption;

export function normalizeTagOptions(options: readonly TagOptionInput[]): TagOption[] {
  return options.map((opt) =>
    typeof opt === 'string'
      ? { value: opt, label: opt, disabled: false }
      : { value: opt.value, label: opt.label, disabled: Boolean(opt.disabled) },
  );
}

export function toggleTagSelection(
  current: readonly string[],
  targetValue: string,
  mode: 'multi' | 'single',
  maxSelected?: number,
): { next: string[]; changed: boolean } {
  const isSelected = current.includes(targetValue);

  if (mode === 'single') {
    if (isSelected) {
      return { next: [], changed: true };
    }
    return { next: [targetValue], changed: true };
  }

  if (isSelected) {
    return { next: current.filter((v) => v !== targetValue), changed: true };
  }

  if (typeof maxSelected === 'number' && maxSelected >= 0 && current.length >= maxSelected) {
    return { next: [...current], changed: false };
  }

  return { next: [...current, targetValue], changed: true };
}

export function getNextEnabledTagIndex(
  disabledFlags: readonly boolean[],
  currentIndex: number,
  direction: 'next' | 'prev' | 'first' | 'last',
): number {
  const total = disabledFlags.length;
  if (total === 0) return -1;

  if (direction === 'first') {
    return disabledFlags.findIndex((d) => !d);
  }
  if (direction === 'last') {
    for (let i = total - 1; i >= 0; i -= 1) {
      if (!disabledFlags[i]) return i;
    }
    return -1;
  }

  const delta = direction === 'next' ? 1 : -1;
  for (let step = 1; step <= total; step += 1) {
    const candidate = (currentIndex + delta * step + total) % total;
    if (!disabledFlags[candidate]) {
      return candidate;
    }
  }
  return -1;
}

const STRICT_TIME_24_RE = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

export function isValidTime24(value: string): boolean {
  return STRICT_TIME_24_RE.test(value);
}

export function formatTime24(hours: number, minutes: number): string {
  const h = Math.max(0, Math.min(23, Math.trunc(hours)));
  const m = Math.max(0, Math.min(59, Math.trunc(minutes)));
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Parses user-typed time strings into strict 24-hour "HH:MM".
 * Accepts "09:30", "9:30", "930", "0930", "23", "9:30 pm", "12:00 am", etc.
 * Returns "" for empty/whitespace input, or null when invalid (e.g. "25:00", "12:99").
 */
export function parseTimeInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed === '') return '';

  const meridiemMatch = trimmed.match(/^(\d{1,2})(?::?(\d{2}))?\s*(am|pm)$/i);
  if (meridiemMatch && meridiemMatch[1] && meridiemMatch[3]) {
    const rawHours = Number(meridiemMatch[1]);
    const rawMinutes = meridiemMatch[2] ? Number(meridiemMatch[2]) : 0;
    const meridiem = meridiemMatch[3].toLowerCase();

    if (rawHours < 1 || rawHours > 12 || rawMinutes < 0 || rawMinutes > 59) {
      return null;
    }

    let hours = rawHours % 12;
    if (meridiem === 'pm') hours += 12;
    return formatTime24(hours, rawMinutes);
  }

  const colonMatch = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (colonMatch && colonMatch[1] && colonMatch[2]) {
    const hours = Number(colonMatch[1]);
    const minutes = Number(colonMatch[2]);
    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
      return null;
    }
    return formatTime24(hours, minutes);
  }

  const digitsOnly = trimmed.match(/^(\d{1,4})$/);
  if (digitsOnly && digitsOnly[1]) {
    const digits = digitsOnly[1];
    let hours = 0;
    let minutes = 0;
    if (digits.length <= 2) {
      hours = Number(digits);
      minutes = 0;
    } else if (digits.length === 3) {
      hours = Number(digits.slice(0, 1));
      minutes = Number(digits.slice(1, 3));
    } else {
      hours = Number(digits.slice(0, 2));
      minutes = Number(digits.slice(2, 4));
    }

    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
      return null;
    }
    return formatTime24(hours, minutes);
  }

  return null;
}

export function generateTimeSlots(stepMinutes = 30): string[] {
  const step = Math.max(1, Math.min(240, Math.trunc(stepMinutes)));
  const slots: string[] = [];
  for (let total = 0; total < 24 * 60; total += step) {
    slots.push(formatTime24(Math.floor(total / 60), total % 60));
  }
  return slots;
}

export function stepTime24(current: string, deltaMinutes: number): string {
  const dayMinutes = 24 * 60;
  let base = 9 * 60; // sensible default (09:00) when stepping from empty
  if (isValidTime24(current)) {
    const [h = 0, m = 0] = current.split(':').map(Number);
    base = h * 60 + m;
  } else if (deltaMinutes < 0) {
    base = 0;
  }
  const next = (((base + deltaMinutes) % dayMinutes) + dayMinutes) % dayMinutes;
  return formatTime24(Math.floor(next / 60), next % 60);
}
