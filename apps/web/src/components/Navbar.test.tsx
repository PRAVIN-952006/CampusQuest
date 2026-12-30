// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { playSfx } from '../lib/audio';
import Navbar from './Navbar';

vi.mock('../lib/audio', () => ({
  playSfx: vi.fn(),
  isMuted: vi.fn(() => false),
  setMuted: vi.fn(),
  toggleMuted: vi.fn(() => true),
}));

const storageMap = new Map<string, string>();
const mockStorage = {
  getItem: vi.fn((key: string) => storageMap.get(key) ?? null),
  setItem: vi.fn((key: string, value: string) => {
    storageMap.set(key, value);
  }),
  removeItem: vi.fn((key: string) => {
    storageMap.delete(key);
  }),
  clear: vi.fn(() => {
    storageMap.clear();
  }),
};

beforeEach(() => {
  document.documentElement.dataset.theme = 'day';
  storageMap.clear();
  mockStorage.setItem.mockImplementation((key: string, value: string) => {
    storageMap.set(key, value);
  });
  vi.stubGlobal('localStorage', mockStorage);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe('Navbar', () => {
  it('renders brand title/edition, marks active tab with aria-current, and gates Admin tab by role', () => {
    const onNavigate = vi.fn();
    const onRoleChange = vi.fn();

    const { rerender } = render(
      <Navbar
        appName="CampusQuest: IIITA Edition"
        activeTab="eats"
        role="student"
        onNavigate={onNavigate}
        onRoleChange={onRoleChange}
      />,
    );

    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('CampusQuest');
    expect(screen.getByText('IIITA Edition')).toBeTruthy();

    const eatsLink = screen.getByRole('link', { name: 'Eats' });
    expect(eatsLink.getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: 'Explore' }).getAttribute('aria-current')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Admin' })).toBeNull();

    rerender(
      <Navbar
        appName="CampusQuest: IIITA Edition"
        activeTab="admin"
        role="moderator"
        onNavigate={onNavigate}
        onRoleChange={onRoleChange}
      />,
    );

    const adminLink = screen.getByRole('link', { name: 'Admin' });
    expect(adminLink.getAttribute('aria-current')).toBe('page');
  });

  it('navigates on plain clicks with click SFX and preserves modifier-key clicks', async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    const onRoleChange = vi.fn();

    render(
      <Navbar
        appName="CampusQuest: IIITA Edition"
        activeTab="explore"
        role="student"
        onNavigate={onNavigate}
        onRoleChange={onRoleChange}
      />,
    );

    const mapLink = screen.getByRole('link', { name: 'Map' });
    await user.click(mapLink);
    expect(onNavigate).toHaveBeenCalledWith('/map');
    expect(playSfx).toHaveBeenCalledWith('click');

    onNavigate.mockClear();
    for (const modifier of [
      { ctrlKey: true },
      { metaKey: true },
      { shiftKey: true },
      { altKey: true },
    ]) {
      let defaultPreventedByHandler = true;
      const captureResult = (event: MouseEvent) => {
        defaultPreventedByHandler = event.defaultPrevented;
        // Prevent jsdom's unimplemented navigation warning after asserting Navbar left it unhandled.
        event.preventDefault();
      };
      document.addEventListener('click', captureResult, { once: true });
      fireEvent.click(mapLink, modifier);
      expect(defaultPreventedByHandler).toBe(false);
    }
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it('toggles day/night theme, persists to localStorage, and survives storage errors', async () => {
    const user = userEvent.setup();
    render(
      <Navbar
        appName="CampusQuest: IIITA Edition"
        activeTab="explore"
        role="student"
        onNavigate={vi.fn()}
        onRoleChange={vi.fn()}
      />,
    );

    const themeBtn = screen.getByRole('button', { name: 'Night mode' });
    expect(themeBtn.getAttribute('aria-pressed')).toBe('false');
    expect(themeBtn.getAttribute('title')).toBe('Switch to night');

    await user.click(themeBtn);
    expect(document.documentElement.dataset.theme).toBe('night');
    expect(themeBtn.getAttribute('aria-pressed')).toBe('true');
    expect(themeBtn.getAttribute('title')).toBe('Switch to day');
    expect(localStorage.getItem('campusquest-theme')).toBe('night');

    // Switching back works even if localStorage.setItem throws (private mode / quota exceeded)
    mockStorage.setItem.mockImplementationOnce(() => {
      throw new Error('QuotaExceededError');
    });
    await user.click(themeBtn);
    expect(document.documentElement.dataset.theme).toBe('day');
    expect(themeBtn.getAttribute('aria-pressed')).toBe('false');
  });

  it('conditionally renders DevAuthSwitcher and Logout button respecting signedIn and busy states', async () => {
    const user = userEvent.setup();
    const onRoleChange = vi.fn();
    const onLogout = vi.fn();

    const { rerender } = render(
      <Navbar
        appName="CampusQuest: IIITA Edition"
        activeTab="explore"
        role="student"
        onNavigate={vi.fn()}
        onRoleChange={onRoleChange}
        devAuth={false}
        signedIn={false}
        onLogout={onLogout}
      />,
    );

    expect(screen.queryByRole('group', { name: 'Development authentication' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Logout' })).toBeNull();

    rerender(
      <Navbar
        appName="CampusQuest: IIITA Edition"
        activeTab="explore"
        role="student"
        onNavigate={vi.fn()}
        onRoleChange={onRoleChange}
        devAuth
        signedIn
        busy={false}
        onLogout={onLogout}
      />,
    );

    expect(screen.getByRole('group', { name: 'Development authentication' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Logout' }));
    expect(onLogout).toHaveBeenCalledTimes(1);

    rerender(
      <Navbar
        appName="CampusQuest: IIITA Edition"
        activeTab="explore"
        role="student"
        onNavigate={vi.fn()}
        onRoleChange={onRoleChange}
        devAuth
        signedIn
        busy
        onLogout={onLogout}
      />,
    );

    const logoutBtn = screen.getByRole('button', { name: 'Logout' }) as HTMLButtonElement;
    expect(logoutBtn.disabled).toBe(true);
    await user.click(logoutBtn);
    expect(onLogout).toHaveBeenCalledTimes(1);
  });
});
