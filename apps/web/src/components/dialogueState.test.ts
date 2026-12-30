import { describe, expect, it } from 'vitest';
import {
  delayAfter,
  initialDialogueState,
  isDialogueFinished,
  isLineComplete,
  keyAction,
  stepDialogue,
  visibleText,
} from './dialogueState';

describe('dialogueState helpers', () => {
  it('slices visible text safely across unicode/emoji code points and out-of-bounds indices', () => {
    const lines = ['Hi 🍜!', 'Second'];
    expect(visibleText(lines, { line: 0, shown: 0 })).toBe('');
    expect(visibleText(lines, { line: 0, shown: 4 })).toBe('Hi 🍜');
    expect(visibleText(lines, { line: 0, shown: 99 })).toBe('Hi 🍜!');
    expect(visibleText(lines, { line: 5, shown: 3 })).toBe('');
    expect(visibleText([], initialDialogueState)).toBe('');
  });

  it('tracks line completion and overall dialogue completion accurately', () => {
    const lines = ['Hi', 'End'];
    expect(isLineComplete(lines, { line: 0, shown: 1 })).toBe(false);
    expect(isLineComplete(lines, { line: 0, shown: 2 })).toBe(true);
    expect(isDialogueFinished(lines, { line: 0, shown: 2 })).toBe(false);
    expect(isDialogueFinished(lines, { line: 1, shown: 2 })).toBe(false);
    expect(isDialogueFinished(lines, { line: 1, shown: 3 })).toBe(true);
    expect(isDialogueFinished([], initialDialogueState)).toBe(true);
  });

  it('steps through tick, mid-line advance, next-line advance, end clamp, and restart', () => {
    const lines = ['AB', 'CD'];
    let state = initialDialogueState;

    state = stepDialogue(state, { type: 'tick' }, lines);
    expect(state).toEqual({ line: 0, shown: 1 });

    // Advance mid-line completes the current line first.
    state = stepDialogue(state, { type: 'advance' }, lines);
    expect(state).toEqual({ line: 0, shown: 2 });

    // Ticking a completed line is a no-op.
    expect(stepDialogue(state, { type: 'tick' }, lines)).toBe(state);

    // Advance on a completed line moves to the next line at shown: 0.
    state = stepDialogue(state, { type: 'advance' }, lines);
    expect(state).toEqual({ line: 1, shown: 0 });

    // Complete final line and ensure further advance stays clamped.
    state = stepDialogue(state, { type: 'advance' }, lines);
    expect(state).toEqual({ line: 1, shown: 2 });
    expect(stepDialogue(state, { type: 'advance' }, lines)).toBe(state);

    // Restart resets back to initialDialogueState.
    expect(stepDialogue(state, { type: 'restart' }, lines)).toEqual(initialDialogueState);
  });

  it('applies punctuation pause multipliers in delayAfter', () => {
    expect(delayAfter('.', 20)).toBe(160);
    expect(delayAfter('!', 20)).toBe(160);
    expect(delayAfter('?', 20)).toBe(160);
    expect(delayAfter(',', 20)).toBe(80);
    expect(delayAfter(';', 20)).toBe(80);
    expect(delayAfter(':', 20)).toBe(80);
    expect(delayAfter('—', 20)).toBe(80);
    expect(delayAfter('a', 20)).toBe(20);
    expect(delayAfter(undefined, 20)).toBe(20);
  });

  it('maps keyboard keys to dialogue actions and ignores unmapped keys', () => {
    expect(keyAction(' ')).toBe('advance');
    expect(keyAction('Enter')).toBe('advance');
    expect(keyAction('Escape')).toBe('close');
    expect(keyAction('ArrowDown')).toBe('next-option');
    expect(keyAction('ArrowRight')).toBe('next-option');
    expect(keyAction('ArrowUp')).toBe('previous-option');
    expect(keyAction('ArrowLeft')).toBe('previous-option');
    expect(keyAction('Tab')).toBeNull();
    expect(keyAction('a')).toBeNull();
  });
});
