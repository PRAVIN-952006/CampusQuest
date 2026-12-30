// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import EmptyStateCard from './EmptyStateCard';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('EmptyStateCard (RTL & interactions)', () => {
  it('invokes onAction via pointer click and keyboard activation for preset views', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();

    render(<EmptyStateCard view="map" onAction={onAction} />);

    const region = screen.getByRole('region', { name: 'No pins here' });
    expect(region.tagName).toBe('SECTION');
    expect(region.className).toContain('retro-empty');

    const btn = screen.getByRole('button', { name: 'Reset Filters' });
    await user.click(btn);
    expect(onAction).toHaveBeenCalledTimes(1);

    btn.focus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onAction).toHaveBeenCalledTimes(3);
  });

  it('renders custom ReactNode icons, custom className, and hides button when actionLabel is missing', () => {
    const onAction = vi.fn();
    const { container, rerender } = render(
      <EmptyStateCard
        icon={<span data-testid="custom-glyph">!</span>}
        title="No saved places"
        description="Bookmark a spot to see it here."
        onAction={onAction}
        className="mt-4"
      />,
    );

    const region = screen.getByRole('region', { name: 'No saved places' });
    expect(region.className).toContain('mt-4');
    expect(screen.getByTestId('custom-glyph').textContent).toBe('!');
    // Custom card without actionLabel must not render an empty button even if onAction is provided.
    expect(screen.queryByRole('button')).toBeNull();

    // Providing actionLabel renders the primary action button.
    rerender(
      <EmptyStateCard
        icon="/sprites/scroll.png"
        title="No saved places"
        description="Bookmark a spot to see it here."
        actionLabel="Browse Spots"
        onAction={onAction}
      />,
    );
    expect(screen.getByRole('button', { name: 'Browse Spots' })).toBeTruthy();
    const img = container.querySelector('img');
    expect(img?.getAttribute('src')).toBe('/sprites/scroll.png');
    expect(img?.getAttribute('alt')).toBe('');
  });
});
