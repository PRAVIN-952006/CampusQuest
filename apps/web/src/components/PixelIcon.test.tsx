// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import PixelIcon from './PixelIcon';

const ALL_ICONS = [
  'explore',
  'map',
  'eats',
  'profile',
  'admin',
  'moon',
  'sun',
  'pin',
  'arrow',
  'sound',
  'mute',
] as const;

afterEach(() => {
  cleanup();
});

describe('PixelIcon', () => {
  it.each(ALL_ICONS)('renders decorative 16x16 pixel SVG for "%s"', (name) => {
    const { container } = render(<PixelIcon name={name} />);
    const svg = container.querySelector('svg');
    const path = container.querySelector('svg path');

    expect(svg).not.toBeNull();
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(svg?.getAttribute('viewBox')).toBe('0 0 16 16');
    expect(svg?.getAttribute('shape-rendering')).toBe('crispEdges');
    expect(path?.getAttribute('d')?.length).toBeGreaterThan(10);
  });
});
