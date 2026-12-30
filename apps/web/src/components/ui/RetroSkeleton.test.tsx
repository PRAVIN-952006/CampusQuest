// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import RetroSkeleton, {
  SkeletonBox,
  SkeletonCard,
  SkeletonLine,
  SkeletonPill,
} from './RetroSkeleton';

afterEach(() => {
  cleanup();
});

describe('RetroSkeleton primitives and loading states', () => {
  it('renders SkeletonLine, SkeletonPill, SkeletonBox, and SkeletonCard with unit conversion', () => {
    const { container } = render(
      <SkeletonCard className="custom-card">
        <SkeletonLine width={6} size="lg" />
        <SkeletonLine width="50%" size="sm" />
        <SkeletonPill width={4} />
        <SkeletonBox size={3} className="avatar-box" />
      </SkeletonCard>,
    );

    const card = container.querySelector('.retro-skeleton-card');
    expect(card?.className).toContain('custom-card');

    const lines = container.querySelectorAll('.retro-skeleton-line');
    expect(lines).toHaveLength(2);
    expect(lines[0]?.className).toContain('is-lg');
    expect((lines[0] as HTMLElement).style.width).toBe('6rem');
    expect(lines[1]?.className).toContain('is-sm');
    expect((lines[1] as HTMLElement).style.width).toBe('50%');

    const pill = container.querySelector('.retro-skeleton-pill') as HTMLElement | null;
    expect(pill?.style.width).toBe('4rem');

    const box = container.querySelector('.retro-skeleton-box') as HTMLElement | null;
    expect(box?.className).toContain('avatar-box');
    expect(box?.style.getPropertyValue('--size')).toBe('3rem');
  });

  it('handles profile defaults, count=0 boundary, custom className, and polite live region', () => {
    const { container, rerender } = render(
      <RetroSkeleton view="profile" className="my-loader" style={{ minHeight: '12rem' }} />,
    );

    const status = screen.getByRole('status');
    expect(status.getAttribute('aria-busy')).toBe('true');
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.className).toContain('my-loader');
    expect((status as HTMLElement).style.minHeight).toBe('12rem');
    expect(container.querySelectorAll('.retro-skeleton-badge')).toHaveLength(6);

    rerender(<RetroSkeleton view="eats" count={0} />);
    expect(container.querySelectorAll('.retro-skeleton-place')).toHaveLength(0);
  });
});
