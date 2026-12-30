// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import CampusBanner from './CampusBanner';

afterEach(() => {
  cleanup();
});

describe('CampusBanner', () => {
  it('renders heading, copy, decorative sprite image, and RetroCard wrapper', () => {
    const { container } = render(
      <CampusBanner icon="/sprites/maggi.png" title="Late-Night Eats">
        Find open canteens around Jhalwa after midnight.
      </CampusBanner>,
    );

    expect(screen.getByRole('heading', { level: 2, name: 'Late-Night Eats' })).toBeTruthy();
    expect(screen.getByText('Find open canteens around Jhalwa after midnight.')).toBeTruthy();

    const img = container.querySelector('img') as HTMLImageElement | null;
    expect(img).not.toBeNull();
    expect(img?.getAttribute('src')).toBe('/sprites/maggi.png');
    expect(img?.getAttribute('alt')).toBe('');

    const wrapper = container.firstElementChild;
    expect(wrapper?.className).toContain('nes-container retro-card');
  });
});
