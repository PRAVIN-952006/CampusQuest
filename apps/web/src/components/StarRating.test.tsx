// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import StarRating from './StarRating';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('StarRating', () => {
  it('renders read-only accessible img with fractional star fills and clamped values', () => {
    const { container, rerender } = render(<StarRating value={2.5} readOnly />);
    const img = screen.getByRole('img', { name: '2.5 out of 5 stars' });
    expect(img).toBeTruthy();

    const fillWidths = () =>
      Array.from(container.querySelectorAll('svg rect')).map((rect) => Number(rect.getAttribute('width')));

    // 18 * fill: [1, 1, 0.5, 0, 0] -> [18, 18, 9, 0, 0]
    expect(fillWidths()).toEqual([18, 18, 9, 0, 0]);

    // Clamps out-of-range and non-finite inputs safely
    rerender(<StarRating value={-3} readOnly />);
    expect(screen.getByRole('img', { name: '0 out of 5 stars' })).toBeTruthy();
    expect(fillWidths()).toEqual([0, 0, 0, 0, 0]);

    rerender(<StarRating value={99} readOnly />);
    expect(screen.getByRole('img', { name: '5 out of 5 stars' })).toBeTruthy();
    expect(fillWidths()).toEqual([18, 18, 18, 18, 18]);

    rerender(<StarRating value={Number.NaN} readOnly />);
    expect(screen.getByRole('img', { name: '0 out of 5 stars' })).toBeTruthy();
  });

  it('falls back to read-only mode when onChange is omitted and applies size presets', () => {
    const { container, rerender } = render(<StarRating value={4} size="sm" />);
    expect(screen.queryByRole('radiogroup')).toBeNull();
    expect(screen.getByRole('img', { name: '4 out of 5 stars' })).toBeTruthy();
    expect(container.querySelector('svg')?.getAttribute('width')).toBe('18');

    rerender(<StarRating value={4} size="md" />);
    expect(container.querySelector('svg')?.getAttribute('width')).toBe('26');

    rerender(<StarRating value={4} size="lg" />);
    expect(container.querySelector('svg')?.getAttribute('width')).toBe('36');
  });

  it('supports interactive radio selection by click and keyboard', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<StarRating value={2} onChange={onChange} />);

    expect(screen.getByRole('radiogroup', { name: 'Your rating' })).toBeTruthy();
    const radios = screen.getAllByRole('radio') as HTMLInputElement[];
    expect(radios).toHaveLength(5);
    expect(radios[1]?.checked).toBe(true);

    await user.click(screen.getByRole('radio', { name: 'Rate 4 out of 5 stars' }));
    expect(onChange).toHaveBeenCalledWith(4);

    // Keyboard navigation across radio group
    radios[1]!.focus();
    await user.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenCalledWith(3);
  });

  it('previews hovered rating for mouse pointer only and resets on pointerLeave or keyDown', () => {
    const onChange = vi.fn();
    const { container } = render(<StarRating value={1} onChange={onChange} />);

    const fillWidths = () =>
      Array.from(container.querySelectorAll('svg rect')).map((rect) => Number(rect.getAttribute('width')));
    const labels = container.querySelectorAll('label');
    const group = screen.getByRole('radiogroup', { name: 'Your rating' });

    expect(fillWidths()).toEqual([18, 0, 0, 0, 0]);

    // Touch pointer enter should NOT trigger hover preview
    fireEvent.pointerEnter(labels[3]!, { pointerType: 'touch' });
    expect(fillWidths()).toEqual([18, 0, 0, 0, 0]);

    // Mouse pointer enter previews 4 stars
    fireEvent.pointerEnter(labels[3]!, { pointerType: 'mouse' });
    expect(fillWidths()).toEqual([18, 18, 18, 18, 0]);

    // Pointer leave restores actual rating
    fireEvent.pointerLeave(group);
    expect(fillWidths()).toEqual([18, 0, 0, 0, 0]);

    // KeyDown also clears hover preview
    fireEvent.pointerEnter(labels[4]!, { pointerType: 'mouse' });
    expect(fillWidths()).toEqual([18, 18, 18, 18, 18]);
    fireEvent.keyDown(group, { key: 'ArrowLeft' });
    expect(fillWidths()).toEqual([18, 0, 0, 0, 0]);
  });
});
