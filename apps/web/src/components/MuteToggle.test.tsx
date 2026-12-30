// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

async function renderToggle(stored?: string) {
  vi.stubGlobal('localStorage', { getItem: () => stored ?? null, setItem: () => {} });
  vi.resetModules();
  const { default: MuteToggle } = await import('./MuteToggle');
  return renderToStaticMarkup(<MuteToggle />);
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('MuteToggle', () => {
  it('shows the sound-on state by default', async () => {
    const html = await renderToggle();
    expect(html).toContain('aria-label="Mute sound effects"');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain('title="Mute sound"');
  });

  it('shows the muted state saved from an earlier visit', async () => {
    const html = await renderToggle('true');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('title="Turn sound on"');
  });
});

describe('MuteToggle interactions', () => {
  it('toggles muted state on click and keyboard, playing click SFX only when unmuting', async () => {
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storage.set(key, value);
      },
    });
    vi.resetModules();

    const setMutedMock = vi.fn();
    const playSfxMock = vi.fn();
    vi.doMock('../lib/audio', () => ({
      isMuted: () => false,
      setMuted: setMutedMock,
      playSfx: playSfxMock,
    }));

    const { default: MuteToggle } = await import('./MuteToggle');
    const user = userEvent.setup();
    render(<MuteToggle />);

    const btn = screen.getByRole('button', { name: 'Mute sound effects' });
    expect(btn.getAttribute('aria-pressed')).toBe('false');
    expect(btn.getAttribute('title')).toBe('Mute sound');

    // Muting persists muted=true and stays silent (no click SFX).
    await user.click(btn);
    expect(btn.getAttribute('aria-pressed')).toBe('true');
    expect(btn.getAttribute('title')).toBe('Turn sound on');
    expect(setMutedMock).toHaveBeenLastCalledWith(true);
    expect(playSfxMock).not.toHaveBeenCalled();

    // Unmuting via keyboard persists muted=false and confirms with click SFX.
    btn.focus();
    await user.keyboard('{Enter}');
    expect(btn.getAttribute('aria-pressed')).toBe('false');
    expect(btn.getAttribute('title')).toBe('Mute sound');
    expect(setMutedMock).toHaveBeenLastCalledWith(false);
    expect(playSfxMock).toHaveBeenCalledWith('click');

    vi.doUnmock('../lib/audio');
  });
});
