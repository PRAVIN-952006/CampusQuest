// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import DevAuthSwitcher from './DevAuthSwitcher';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('DevAuthSwitcher', () => {
  it('reflects active role via aria-pressed for student, moderator, and null', () => {
    const onRoleChange = vi.fn();
    const { rerender } = render(
      <DevAuthSwitcher role="student" busy={false} onRoleChange={onRoleChange} />,
    );

    const group = screen.getByRole('group', { name: 'Development authentication' });
    expect(group.getAttribute('aria-busy')).toBe('false');

    const studentBtn = screen.getByRole('button', { name: 'Student' });
    const modBtn = screen.getByRole('button', { name: 'Moderator' });
    expect(studentBtn.getAttribute('aria-pressed')).toBe('true');
    expect(modBtn.getAttribute('aria-pressed')).toBe('false');

    rerender(<DevAuthSwitcher role="moderator" busy={false} onRoleChange={onRoleChange} />);
    expect(studentBtn.getAttribute('aria-pressed')).toBe('false');
    expect(modBtn.getAttribute('aria-pressed')).toBe('true');

    rerender(<DevAuthSwitcher role={null} busy={false} onRoleChange={onRoleChange} />);
    expect(studentBtn.getAttribute('aria-pressed')).toBe('false');
    expect(modBtn.getAttribute('aria-pressed')).toBe('false');
  });

  it('invokes onRoleChange on click and keyboard activation', async () => {
    const user = userEvent.setup();
    const onRoleChange = vi.fn();
    render(<DevAuthSwitcher role="student" busy={false} onRoleChange={onRoleChange} />);

    await user.click(screen.getByRole('button', { name: 'Moderator' }));
    expect(onRoleChange).toHaveBeenCalledWith('moderator');

    const studentBtn = screen.getByRole('button', { name: 'Student' });
    studentBtn.focus();
    await user.keyboard('{Enter}');
    expect(onRoleChange).toHaveBeenCalledWith('student');
  });

  it('disables both buttons and blocks callbacks while busy', async () => {
    const user = userEvent.setup();
    const onRoleChange = vi.fn();
    render(<DevAuthSwitcher role="student" busy onRoleChange={onRoleChange} />);

    const group = screen.getByRole('group', { name: 'Development authentication' });
    expect(group.getAttribute('aria-busy')).toBe('true');

    const studentBtn = screen.getByRole('button', { name: 'Student' }) as HTMLButtonElement;
    const modBtn = screen.getByRole('button', { name: 'Moderator' }) as HTMLButtonElement;
    expect(studentBtn.disabled).toBe(true);
    expect(modBtn.disabled).toBe(true);

    await user.click(studentBtn);
    await user.click(modBtn);
    expect(onRoleChange).not.toHaveBeenCalled();
  });
});
