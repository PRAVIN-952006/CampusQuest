// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

const audioMock = vi.hoisted(() => ({
  playSfx: vi.fn(),
}));

vi.mock('../../lib/audio', () => audioMock);

import AvatarPicker from './AvatarPicker';
import {
  AVATARS,
  AVATAR_STORAGE_KEY,
  DEFAULT_AVATAR_ID,
  getStoredAvatarId,
  saveStoredAvatarId,
} from './avatars';
import ProfilePage from './ProfilePage';

afterEach(() => {
  cleanup();
  audioMock.playSfx.mockClear();
  vi.unstubAllGlobals();
});

describe('AvatarPicker storage helpers', () => {
  it('falls back to the default avatar when storage is empty, invalid, or blocked', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {},
    });
    expect(getStoredAvatarId()).toBe(DEFAULT_AVATAR_ID);

    vi.stubGlobal('localStorage', {
      getItem: () => 'unknown-avatar',
      setItem: () => {},
    });
    expect(getStoredAvatarId()).toBe(DEFAULT_AVATAR_ID);

    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('storage blocked');
      },
      setItem: () => {
        throw new Error('storage blocked');
      },
    });
    expect(getStoredAvatarId()).toBe(DEFAULT_AVATAR_ID);
    expect(() => saveStoredAvatarId('night-coder')).not.toThrow();
  });

  it('persists valid avatar IDs and ignores invalid ones', () => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, val: string) => {
        store.set(key, val);
      },
    });

    saveStoredAvatarId('library-mage');
    expect(store.get(AVATAR_STORAGE_KEY)).toBe('library-mage');
    expect(getStoredAvatarId()).toBe('library-mage');

    saveStoredAvatarId('invalid-id');
    expect(store.get(AVATAR_STORAGE_KEY)).toBe('library-mage');
  });
});

describe('AvatarPicker & ProfilePage rendering', () => {
  it('renders at least 4 distinct avatars with pixelated sprite rendering and active state', () => {
    expect(AVATARS.length).toBeGreaterThanOrEqual(4);
    const html = renderToStaticMarkup(
      <AvatarPicker selectedId="chai-explorer" onSelect={() => {}} />,
    );

    for (const avatar of AVATARS) {
      expect(html).toContain(avatar.name);
    }
    expect(html).toContain('role="radiogroup"');
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain('class="sprite ');
    expect(html).toContain('Active: Chai Explorer');
  });

  it('restores the saved avatar in the ProfilePage header preview badge', () => {
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => (key === AVATAR_STORAGE_KEY ? 'night-coder' : null),
      setItem: () => {},
    });

    const html = renderToStaticMarkup(<ProfilePage role="student" />);
    expect(html).toContain('Explorer Profile');
    expect(html).toContain('Equipped Avatar');
    expect(html).toContain('Night Coder');
    expect(html).toContain('Active: Night Coder');
  });

  it('selects avatars via click and wraps ArrowRight/ArrowLeft/Home/End keys', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();

    render(<AvatarPicker selectedId="hostel-scholar" onSelect={onSelect} />);

    const first = screen.getByRole('radio', { name: /Hostel Scholar/i });
    const second = screen.getByRole('radio', { name: /Night Coder/i });
    const last = screen.getByRole('radio', { name: /Campus Knight/i });

    expect(first.getAttribute('aria-checked')).toBe('true');
    await user.click(first);
    expect(onSelect).not.toHaveBeenCalled();

    await user.click(second);
    expect(onSelect).toHaveBeenCalledWith('night-coder');
    expect(audioMock.playSfx).toHaveBeenCalledWith('click');

    first.focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(second);
    expect(onSelect).toHaveBeenLastCalledWith('night-coder');

    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(first);

    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(last);
    expect(onSelect).toHaveBeenLastCalledWith('campus-knight');

    await user.keyboard('{Home}');
    expect(document.activeElement).toBe(first);

    await user.keyboard('{End}');
    expect(document.activeElement).toBe(last);
  });

  it('uses roving tabIndex so only the selected radio is a tab stop', () => {
    const { rerender } = render(<AvatarPicker selectedId={AVATARS[0]!.id} onSelect={vi.fn()} />);

    const radios = screen.getAllByRole('radio');
    expect(radios[0]?.tabIndex).toBe(0);
    for (const radio of radios.slice(1)) {
      expect(radio.tabIndex).toBe(-1);
    }

    rerender(<AvatarPicker selectedId={AVATARS[2]!.id} onSelect={vi.fn()} />);
    const updated = screen.getAllByRole('radio');
    expect(updated[2]?.tabIndex).toBe(0);
    expect(updated[0]?.tabIndex).toBe(-1);
  });
});
