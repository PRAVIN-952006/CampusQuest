// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const sfxMock = vi.hoisted(() => ({
  playSfx: vi.fn(),
  isMuted: vi.fn(() => false),
  setMuted: vi.fn(),
}));

vi.mock('../lib/audio', () => sfxMock);

import Navbar from './Navbar';

beforeEach(() => {
  sfxMock.playSfx.mockClear();
  sfxMock.isMuted.mockReturnValue(false);
  sfxMock.setMuted.mockClear();
  delete document.documentElement.dataset.theme;
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Navbar', () => {
  const baseProps = {
    appName: 'CampusQuest: Jhalwa Edition',
    activeTab: 'explore' as const,
    role: 'student' as const,
    onNavigate: vi.fn(),
    onRoleChange: vi.fn(),
  };

  it('renders brand title, edition subtitle, and marks the active tab', () => {
    render(<Navbar {...baseProps} activeTab="eats" />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('CampusQuestJhalwa Edition');
    expect(screen.getByRole('link', { name: 'Eats' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: 'Explore' }).getAttribute('aria-current')).toBeNull();
  });

  it('shows Admin navigation only for moderators', () => {
    const { rerender } = render(<Navbar {...baseProps} role="student" />);
    expect(screen.queryByRole('link', { name: 'Admin' })).toBeNull();

    rerender(<Navbar {...baseProps} role="moderator" activeTab="admin" />);
    const adminLink = screen.getByRole('link', { name: 'Admin' });
    expect(adminLink.getAttribute('aria-current')).toBe('page');
  });

  it('navigates on plain clicks and preserves default behavior for modifier clicks', async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    render(<Navbar {...baseProps} onNavigate={onNavigate} />);

    await user.click(screen.getByRole('link', { name: 'Map' }));
    expect(onNavigate).toHaveBeenCalledWith('/map');
    expect(sfxMock.playSfx).toHaveBeenCalledWith('click');

    await user.click(screen.getByRole('link', { name: 'CampusQuest: Jhalwa Edition' }));
    expect(onNavigate).toHaveBeenLastCalledWith('/explore');

    onNavigate.mockClear();
    const states: boolean[] = [];
    const inspectAndStopJsdomNav = (e: Event) => {
      states.push(e.defaultPrevented);
      e.preventDefault();
    };
    window.addEventListener('click', inspectAndStopJsdomNav);
    try {
      fireEvent.click(screen.getByRole('link', { name: 'Eats' }), { ctrlKey: true });
      fireEvent.click(screen.getByRole('link', { name: 'Profile' }), { metaKey: true });
      fireEvent.click(screen.getByRole('link', { name: 'Explore' }), { shiftKey: true });
      fireEvent.click(screen.getByRole('link', { name: 'Map' }), { altKey: true });
    } finally {
      window.removeEventListener('click', inspectAndStopJsdomNav);
    }
    expect(states).toEqual([false, false, false, false]);
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it('toggles day/night theme and tolerates blocked localStorage', async () => {
    const user = userEvent.setup();
    render(<Navbar {...baseProps} />);

    const themeBtn = screen.getByRole('button', { name: 'Night mode' });
    expect(themeBtn.getAttribute('aria-pressed')).toBe('false');
    expect(themeBtn.getAttribute('title')).toBe('Switch to night');

    await user.click(themeBtn);
    expect(document.documentElement.dataset.theme).toBe('night');
    expect(themeBtn.getAttribute('aria-pressed')).toBe('true');
    expect(themeBtn.getAttribute('title')).toBe('Switch to day');
    expect(localStorage.getItem('campusquest-theme')).toBe('night');

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded');
    });
    await user.click(themeBtn);
    expect(document.documentElement.dataset.theme).toBe('day');
    expect(themeBtn.getAttribute('aria-pressed')).toBe('false');
  });

  it('renders DevAuthSwitcher and Logout conditionally and respects busy state', async () => {
    const user = userEvent.setup();
    const onLogout = vi.fn();
    const onRoleChange = vi.fn();

    const { rerender } = render(
      <Navbar
        {...baseProps}
        devAuth
        signedIn
        busy={false}
        onLogout={onLogout}
        onRoleChange={onRoleChange}
      />,
    );

    const logoutBtn = screen.getByRole('button', { name: 'Logout' }) as HTMLButtonElement;
    expect(logoutBtn.disabled).toBe(false);
    await user.click(logoutBtn);
    expect(onLogout).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Moderator' }));
    expect(onRoleChange).toHaveBeenCalledWith('moderator');

    rerender(
      <Navbar
        {...baseProps}
        devAuth
        signedIn
        busy
        onLogout={onLogout}
        onRoleChange={onRoleChange}
      />,
    );
    expect((screen.getByRole('button', { name: 'Logout' }) as HTMLButtonElement).disabled).toBe(
      true,
    );

    rerender(
      <Navbar
        {...baseProps}
        devAuth={false}
        signedIn={false}
        onLogout={onLogout}
        onRoleChange={onRoleChange}
      />,
    );
    expect(screen.queryByRole('button', { name: 'Logout' })).toBeNull();
    expect(screen.queryByRole('group', { name: 'Development authentication' })).toBeNull();
  });

  it('keeps brand non-shrinking and wraps narrow mobile header controls without breaking Logout text', () => {
    render(
      <Navbar
        {...baseProps}
        devAuth
        signedIn
        onLogout={vi.fn()}
        onRoleChange={vi.fn()}
      />,
    );

    const headerInner = screen.getByRole('banner').firstElementChild;
    const brandLink = screen.getByRole('link', { name: 'CampusQuest: Jhalwa Edition' });
    const logoutBtn = screen.getByRole('button', { name: 'Logout' });
    const controlsContainer = logoutBtn.parentElement;

    expect(headerInner?.className).toContain('flex-wrap');
    expect(brandLink.className).toContain('shrink-0');
    expect(controlsContainer?.className).toContain('flex-wrap');
    expect(controlsContainer?.className).toContain('w-full');
    expect(logoutBtn.className).toContain('whitespace-nowrap');
  });
});
