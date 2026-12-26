import { createRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../lib/audio', () => ({
  playSfx: vi.fn(),
}));
import {
  formatTime24,
  generateTimeSlots,
  getNextEnabledTagIndex,
  isValidTime24,
  normalizeTagOptions,
  parseTimeInput,
  stepTime24,
  TagSelector,
  TextArea,
  TextInput,
  TimePicker,
  toggleTagSelection,
} from './index';

describe('TextInput', () => {
  it('wires label htmlFor/id, value, helperText, and aria-describedby', () => {
    const html = renderToStaticMarkup(
      <TextInput
        id="spot-name"
        label="Spot Name"
        value="Chai Corner"
        onChange={() => {}}
        helperText="Use the name students actually call it"
        required
      />,
    );

    expect(html).toContain('for="spot-name"');
    expect(html).toContain('id="spot-name"');
    expect(html).toContain('value="Chai Corner"');
    expect(html).toContain('aria-describedby="spot-name-helper"');
    expect(html).toContain('id="spot-name-helper"');
    expect(html).toContain('required=""');
    expect(html).not.toContain('aria-invalid="true"');
  });

  it('sets aria-invalid, role="alert", and links error in aria-describedby', () => {
    const html = renderToStaticMarkup(
      <TextInput
        id="price-cap"
        type="number"
        label="Avg Price"
        value=""
        onChange={() => {}}
        error="Price is required"
        helperText="In INR"
      />,
    );

    expect(html).toContain('type="number"');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('aria-describedby="price-cap-error price-cap-helper"');
    expect(html).toContain('role="alert"');
    expect(html).toContain('Price is required');
  });

  it('supports disabled state and ref forwarding', () => {
    const inputRef = createRef<HTMLInputElement>();
    const html = renderToStaticMarkup(
      <TextInput
        ref={inputRef}
        id="locked-field"
        label="Locked"
        value="Read only"
        disabled
        readOnly
      />,
    );

    expect(html).toContain('disabled=""');
    expect(html).toContain('cursor-not-allowed');
  });
});

describe('TextArea', () => {
  it('renders multiline textarea with label, counter, error, and a11y attributes', () => {
    const html = renderToStaticMarkup(
      <TextArea
        id="spot-notes"
        label="Vibe Notes"
        value="Best kulhad chai after midnight"
        onChange={() => {}}
        maxLength={120}
        helperText="Keep it short"
        error="Too vague"
      />,
    );

    expect(html).toContain('<textarea');
    expect(html).toContain('for="spot-notes"');
    expect(html).toContain('id="spot-notes"');
    expect(html).toContain('31/120');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('aria-describedby="spot-notes-error spot-notes-helper"');
    expect(html).toContain('role="alert"');
    expect(html).toContain('Too vague');
  });
});

describe('TagSelector', () => {
  const tags = ['Late Night', 'Budget', 'Wi-Fi', 'Quiet'] as const;

  it('renders accessible group with aria-pressed states and maxSelected cap', () => {
    const html = renderToStaticMarkup(
      <TagSelector
        id="spot-tags"
        label="Spot Tags"
        options={tags}
        value={['Late Night', 'Budget']}
        onChange={() => {}}
        maxSelected={2}
        helperText="Pick up to 2 tags"
      />,
    );

    expect(html).toContain('role="group"');
    expect(html).toContain('aria-labelledby="spot-tags-label"');
    expect(html).toContain('aria-describedby="spot-tags-helper"');
    expect(html).toContain('2/2');

    // Selected pills have aria-pressed="true"; unselected pills are disabled at maxSelected cap
    const pressedTrueCount = (html.match(/aria-pressed="true"/g) ?? []).length;
    const pressedFalseCount = (html.match(/aria-pressed="false"/g) ?? []).length;
    const disabledCount = (html.match(/disabled=""/g) ?? []).length;

    expect(pressedTrueCount).toBe(2);
    expect(pressedFalseCount).toBe(2);
    expect(disabledCount).toBe(2);
  });

  it('toggles multi-select values and enforces maxSelected', () => {
    const step1 = toggleTagSelection([], 'Late Night', 'multi', 2);
    expect(step1).toEqual({ next: ['Late Night'], changed: true });

    const step2 = toggleTagSelection(step1.next, 'Budget', 'multi', 2);
    expect(step2).toEqual({ next: ['Late Night', 'Budget'], changed: true });

    // Adding a 3rd tag is blocked by maxSelected=2
    const blocked = toggleTagSelection(step2.next, 'Wi-Fi', 'multi', 2);
    expect(blocked).toEqual({ next: ['Late Night', 'Budget'], changed: false });

    // Unselecting an already-selected tag still works at the cap
    const removed = toggleTagSelection(step2.next, 'Late Night', 'multi', 2);
    expect(removed).toEqual({ next: ['Budget'], changed: true });
  });

  it('supports single-select toggling and option normalization', () => {
    const opts = normalizeTagOptions([
      'Chai',
      { value: 'canteen', label: 'Canteen', disabled: true },
    ]);
    expect(opts).toEqual([
      { value: 'Chai', label: 'Chai', disabled: false },
      { value: 'canteen', label: 'Canteen', disabled: true },
    ]);

    const pickA = toggleTagSelection([], 'Chai', 'single');
    expect(pickA).toEqual({ next: ['Chai'], changed: true });

    const pickB = toggleTagSelection(pickA.next, 'Snacks', 'single');
    expect(pickB).toEqual({ next: ['Snacks'], changed: true });

    const clearB = toggleTagSelection(pickB.next, 'Snacks', 'single');
    expect(clearB).toEqual({ next: [], changed: true });
  });

  it('navigates keyboard focus across enabled chips and skips disabled ones', () => {
    const disabledFlags = [false, true, false, true];
    expect(getNextEnabledTagIndex(disabledFlags, 0, 'next')).toBe(2);
    expect(getNextEnabledTagIndex(disabledFlags, 2, 'next')).toBe(0);
    expect(getNextEnabledTagIndex(disabledFlags, 0, 'prev')).toBe(2);
    expect(getNextEnabledTagIndex(disabledFlags, 2, 'first')).toBe(0);
    expect(getNextEnabledTagIndex(disabledFlags, 0, 'last')).toBe(2);
  });
});

describe('TimePicker', () => {
  it('renders custom combobox without native input[type="time"] and shows clear button', () => {
    const html = renderToStaticMarkup(
      <TimePicker
        id="opens-at"
        label="Opens At"
        value="09:00"
        onChange={() => {}}
        helperText="24-hour IST format"
      />,
    );

    expect(html).not.toContain('type="time"');
    expect(html).toContain('role="combobox"');
    expect(html).toContain('value="09:00"');
    expect(html).toContain('for="opens-at"');
    expect(html).toContain('aria-label="Clear Opens At"');
    expect(html).toContain('aria-label="Toggle Opens At list"');
  });

  it('renders error and disabled states with proper a11y attributes', () => {
    const errorHtml = renderToStaticMarkup(
      <TimePicker
        id="closes-at"
        label="Closes At"
        value="23:30"
        onChange={() => {}}
        error="Closing time is required"
      />,
    );
    expect(errorHtml).toContain('aria-invalid="true"');
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain('Closing time is required');

    const disabledHtml = renderToStaticMarkup(
      <TimePicker
        id="disabled-time"
        label="Locked Time"
        value="18:00"
        onChange={() => {}}
        disabled
      />,
    );
    expect(disabledHtml).toContain('disabled=""');
    expect(disabledHtml).not.toContain('aria-label="Clear Locked Time"');
  });

  it('parses valid inputs into strict 24-hour HH:MM and rejects invalid times', () => {
    expect(parseTimeInput('09:00')).toBe('09:00');
    expect(parseTimeInput('9:30')).toBe('09:30');
    expect(parseTimeInput('930')).toBe('09:30');
    expect(parseTimeInput('0930')).toBe('09:30');
    expect(parseTimeInput('23:30')).toBe('23:30');
    expect(parseTimeInput('9:30 pm')).toBe('21:30');
    expect(parseTimeInput('12:00 am')).toBe('00:00');
    expect(parseTimeInput('12:15 pm')).toBe('12:15');
    expect(parseTimeInput('   ')).toBe('');

    expect(parseTimeInput('25:00')).toBeNull();
    expect(parseTimeInput('12:60')).toBeNull();
    expect(parseTimeInput('24:00')).toBeNull();
    expect(parseTimeInput('13:00 pm')).toBeNull();
    expect(parseTimeInput('not-a-time')).toBeNull();

    expect(isValidTime24('00:00')).toBe(true);
    expect(isValidTime24('23:59')).toBe(true);
    expect(isValidTime24('9:00')).toBe(false);
    expect(isValidTime24('24:00')).toBe(false);
    expect(formatTime24(7, 5)).toBe('07:05');
  });

  it('generates strict HH:MM slots and wraps cleanly when stepping across midnight', () => {
    const slots = generateTimeSlots(30);
    expect(slots).toHaveLength(48);
    expect(slots[0]).toBe('00:00');
    expect(slots[47]).toBe('23:30');
    expect(slots.every((slot) => isValidTime24(slot))).toBe(true);

    const quarterHourSlots = generateTimeSlots(15);
    expect(quarterHourSlots).toHaveLength(96);
    expect(quarterHourSlots[1]).toBe('00:15');
    expect(quarterHourSlots[95]).toBe('23:45');

    expect(stepTime24('23:30', 30)).toBe('00:00');
    expect(stepTime24('00:00', -30)).toBe('23:30');
    expect(stepTime24('', 30)).toBe('09:30');
  });

  it('respects clearable={false} and renders TagSelector error, required, and cap live region', () => {
    const nonClearableHtml = renderToStaticMarkup(
      <TimePicker
        id="fixed-time"
        label="Fixed Time"
        value="10:00"
        onChange={() => {}}
        clearable={false}
      />,
    );
    expect(nonClearableHtml).not.toContain('aria-label="Clear Fixed Time"');

    const tagErrorHtml = renderToStaticMarkup(
      <TagSelector
        id="req-tags"
        label="Category"
        options={['Chai', 'Snacks']}
        value={[]}
        onChange={() => {}}
        required
        error="Pick at least one tag"
      />,
    );
    expect(tagErrorHtml).toContain('aria-invalid="true"');
    expect(tagErrorHtml).toContain('aria-required="true"');
    expect(tagErrorHtml).toContain('role="alert"');
    expect(tagErrorHtml).toContain('Pick at least one tag');

    const capHtml = renderToStaticMarkup(
      <TagSelector
        id="cap-tags"
        label="Cap"
        options={['A', 'B']}
        value={['A']}
        onChange={() => {}}
        maxSelected={1}
      />,
    );
    expect(capHtml).toContain('aria-live="polite"');
    expect(capHtml).toContain('Maximum of 1 tags selected');
  });
});
