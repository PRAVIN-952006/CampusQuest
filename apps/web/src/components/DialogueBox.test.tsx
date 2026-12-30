// @vitest-environment jsdom
import { cleanup, render as renderDom, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import DialogueBox from './DialogueBox';
import {
  delayAfter,
  initialDialogueState,
  isDialogueFinished,
  keyAction,
  stepDialogue,
  visibleText,
  type DialogueEvent,
  type DialogueState,
} from './dialogueState';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const lines = ['Hi!', 'Maggi is Rs. 45 tonight.'];
const noop = () => {};

const run = (events: DialogueEvent[], script: string[] = lines): DialogueState =>
  events.reduce((state, event) => stepDialogue(state, event, script), initialDialogueState);

const ticks = (count: number): DialogueEvent[] =>
  Array.from({ length: count }, () => ({ type: 'tick' }));

describe('typewriter', () => {
  it('reveals one character per tick', () => {
    const state = run(ticks(2));
    expect(visibleText(lines, state)).toBe('Hi');
  });

  it('stops ticking at the end of the line', () => {
    const state = run(ticks(10));
    expect(state).toEqual({ line: 0, shown: 3 });
  });

  it('finishes the current line instantly on the first advance', () => {
    const state = run([{ type: 'tick' }, { type: 'advance' }]);
    expect(visibleText(lines, state)).toBe('Hi!');
    expect(state.line).toBe(0);
  });

  it('moves to the next line on the second advance', () => {
    const state = run([{ type: 'advance' }, { type: 'advance' }]);
    expect(state).toEqual({ line: 1, shown: 0 });
  });

  it('stays on the last line once everything is shown', () => {
    const state = run([
      { type: 'advance' },
      { type: 'advance' },
      { type: 'advance' },
      { type: 'advance' },
    ]);
    expect(state).toEqual({ line: 1, shown: Array.from(lines[1] ?? '').length });
    expect(isDialogueFinished(lines, state)).toBe(true);
  });

  it('is not finished while the last line is still typing', () => {
    const state = run([{ type: 'advance' }, { type: 'advance' }, { type: 'tick' }]);
    expect(isDialogueFinished(lines, state)).toBe(false);
  });

  it('counts emoji as single characters', () => {
    const script = ['🍜 ok'];
    const state = run(ticks(1), script);
    expect(visibleText(script, state)).toBe('🍜');
  });

  it('treats an empty script as already finished', () => {
    expect(isDialogueFinished([], initialDialogueState)).toBe(true);
  });

  it('goes back to the first line on restart', () => {
    const state = run([{ type: 'advance' }, { type: 'advance' }, { type: 'restart' }]);
    expect(state).toEqual(initialDialogueState);
  });

  it('pauses longer after sentences and commas', () => {
    expect(delayAfter('a', 30)).toBe(30);
    expect(delayAfter(',', 30)).toBe(120);
    expect(delayAfter('?', 30)).toBe(240);
    expect(delayAfter(undefined, 30)).toBe(30);
  });
});

describe('keyboard', () => {
  it.each([
    [' ', 'advance'],
    ['Enter', 'advance'],
    ['Escape', 'close'],
    ['ArrowDown', 'next-option'],
    ['ArrowRight', 'next-option'],
    ['ArrowUp', 'previous-option'],
    ['ArrowLeft', 'previous-option'],
    ['a', null],
  ])('maps %j to %s', (key, action) => {
    expect(keyAction(key)).toBe(action);
  });
});

describe('DialogueBox', () => {
  const render = (props: Partial<Parameters<typeof DialogueBox>[0]> = {}) =>
    renderToStaticMarkup(
      <DialogueBox
        speakerName="Chai Uncle"
        portraitUrl="/vendor.png"
        lines={lines}
        choices={[{ label: 'One cutting chai', onSelect: noop }]}
        actions={[{ label: 'Show on Map', onSelect: noop }]}
        onClose={noop}
        {...props}
      />,
    );

  it('is a modal dialog named after the speaker', () => {
    const html = render();
    const nameId = /aria-labelledby="([^"]+)"/.exec(html)?.[1];

    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain(`id="${nameId}" class="dialogue-name">Chai Uncle</p>`);
  });

  it('shows the portrait and a close button', () => {
    const html = render();
    expect(html).toContain('src="/vendor.png"');
    expect(html).toContain('aria-label="Close dialogue"');
  });

  it('starts typing the first line and hides replies until the end', () => {
    const html = render();
    expect(html).toContain('class="dialogue-line-ghost">Hi!</span><span></span>');
    expect(html).toContain('aria-label="Show the whole line"');
    expect(html).toContain('1/2');
    expect(html).not.toContain('One cutting chai');
    expect(html).not.toContain('Show on Map');
  });

  it('shows replies and quick actions once there is nothing left to read', () => {
    const html = render({ lines: [] });
    expect(html).toContain('aria-label="Replies"');
    expect(html).toContain('One cutting chai');
    expect(html).toContain('Show on Map');
    expect(html.match(/data-dialogue-option/g)).toHaveLength(2);
  });

  it('hides the line counter for single-line dialogue', () => {
    expect(render({ lines: ['Hello'] })).not.toContain('dialogue-progress');
  });
});

describe('DialogueBox interactions & keyboard accessibility (RTL)', () => {
  function stubReducedMotion(matches: boolean) {
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation((query: string) => ({
        matches,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
  }

  it('advances lines via click, shows options, cycles focus with arrow keys, and triggers callbacks', async () => {
    const user = userEvent.setup();
    stubReducedMotion(true);
    const onChoice = vi.fn();
    const onAction = vi.fn();
    const onClose = vi.fn();

    renderDom(
      <DialogueBox
        speakerName="Raghav"
        portraitUrl="/chai.png"
        lines={['Line one', 'Line two']}
        choices={[{ label: 'Order Chai', onSelect: onChoice }]}
        actions={[{ label: 'Show on Map', onSelect: onAction }]}
        onClose={onClose}
      />,
    );

    const dialog = screen.getByRole('dialog', { name: 'Raghav' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');

    // Reduced motion reveals line one right away.
    const nextBtn = screen.getByRole('button', { name: 'Next line' });
    await user.click(nextBtn);

    const choiceBtn = screen.getByRole('button', { name: 'Order Chai' });
    const actionBtn = screen.getByRole('button', { name: 'Show on Map' });
    expect(choiceBtn).toBeTruthy();
    expect(actionBtn).toBeTruthy();

    choiceBtn.focus();
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(actionBtn);

    await user.keyboard('{ArrowUp}');
    expect(document.activeElement).toBe(choiceBtn);

    await user.click(choiceBtn);
    expect(onChoice).toHaveBeenCalledTimes(1);

    await user.click(actionBtn);
    expect(onAction).toHaveBeenCalledTimes(1);

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes via header close button or Enter at the end of a non-option script', async () => {
    const user = userEvent.setup();
    stubReducedMotion(false);
    const onClose = vi.fn();

    renderDom(
      <DialogueBox
        speakerName="Librarian"
        portraitUrl="/book.png"
        lines={['Quiet hours']}
        onClose={onClose}
      />,
    );

    // First Enter completes the current typing line; second Enter finishes the script and closes.
    await user.keyboard('{Enter}');
    expect(onClose).not.toHaveBeenCalled();

    await user.keyboard('{Enter}');
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Close dialogue' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('focuses the last option on ArrowUp and the first on ArrowDown when no option is focused', async () => {
    const user = userEvent.setup();
    stubReducedMotion(true);

    renderDom(
      <DialogueBox
        speakerName="Raghav"
        portraitUrl="/chai.png"
        lines={['Pick one']}
        choices={[
          { label: 'Choice One', onSelect: vi.fn() },
          { label: 'Choice Two', onSelect: vi.fn() },
        ]}
        actions={[{ label: 'Leave', onSelect: vi.fn() }]}
        onClose={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Next line' }));

    const firstChoice = screen.getByRole('button', { name: 'Choice One' });
    const leaveAction = screen.getByRole('button', { name: 'Leave' });

    await user.keyboard('{ArrowUp}');
    expect(document.activeElement).toBe(leaveAction);

    screen.getByRole('button', { name: 'Close dialogue' }).focus();
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(firstChoice);
  });
});
