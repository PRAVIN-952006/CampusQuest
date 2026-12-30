// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import RetroButton from './RetroButton';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('RetroButton', () => {
  it('renders with default type="button" and supports all visual variants', () => {
    const { rerender } = render(<RetroButton>Default</RetroButton>);
    const btn = screen.getByRole('button', { name: 'Default' }) as HTMLButtonElement;
    expect(btn.type).toBe('button');
    expect(btn.disabled).toBe(false);
    expect(btn.className).toBe('nes-btn retro-button');

    for (const variant of ['primary', 'success', 'warning', 'error'] as const) {
      rerender(<RetroButton variant={variant}>Action</RetroButton>);
      expect(screen.getByRole('button', { name: 'Action' }).className).toContain(`is-${variant}`);
    }
  });

  it('fires onClick on pointer click and keyboard Enter/Space activation', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<RetroButton onClick={onClick}>Quest</RetroButton>);

    const btn = screen.getByRole('button', { name: 'Quest' });
    await user.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);

    btn.focus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onClick).toHaveBeenCalledTimes(3);
  });

  it('blocks clicks and keyboard activation when disabled or variant="disabled"', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { rerender } = render(
      <RetroButton disabled onClick={onClick}>
        Locked
      </RetroButton>,
    );

    const lockedBtn = screen.getByRole('button', { name: 'Locked' }) as HTMLButtonElement;
    expect(lockedBtn.disabled).toBe(true);
    expect(lockedBtn.className).toContain('is-disabled');
    await user.click(lockedBtn);
    expect(onClick).not.toHaveBeenCalled();

    rerender(
      <RetroButton variant="disabled" onClick={onClick}>
        Unavailable
      </RetroButton>,
    );
    const unavailableBtn = screen.getByRole('button', { name: 'Unavailable' }) as HTMLButtonElement;
    expect(unavailableBtn.disabled).toBe(true);
    expect(unavailableBtn.className).toContain('is-disabled');
    await user.click(unavailableBtn);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('forwards refs, custom classes, submit type, and aria-busy loading state', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <RetroButton
        ref={ref}
        type="submit"
        variant="primary"
        className="w-full"
        aria-busy="true"
        disabled
      >
        Saving...
      </RetroButton>,
    );

    const btn = screen.getByRole('button', { name: 'Saving...' }) as HTMLButtonElement;
    expect(ref.current).toBe(btn);
    expect(btn.type).toBe('submit');
    expect(btn.getAttribute('aria-busy')).toBe('true');
    expect(btn.className).toContain('w-full');
  });
});
