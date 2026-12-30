// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import RetroCard from './RetroCard';

afterEach(() => {
  cleanup();
});

describe('RetroCard', () => {
  it('renders a default div container with data-variant="default"', () => {
    render(
      <RetroCard data-testid="card">
        <p>Campus update</p>
      </RetroCard>,
    );

    const card = screen.getByTestId('card');
    expect(card.tagName).toBe('DIV');
    expect(card.getAttribute('data-variant')).toBe('default');
    expect(card.className).toBe('nes-container retro-card');
    expect(card.textContent).toBe('Campus update');
  });

  it('supports semantic polymorphic elements (article, section) and all variants', () => {
    const { rerender } = render(
      <RetroCard as="article" variant="success" aria-label="Completed quest">
        <h2>Done</h2>
      </RetroCard>,
    );

    const article = screen.getByRole('article', { name: 'Completed quest' });
    expect(article.getAttribute('data-variant')).toBe('success');

    for (const variant of ['default', 'primary', 'warning', 'error'] as const) {
      rerender(
        <RetroCard as="section" variant={variant} aria-label={`Section ${variant}`}>
          <span>Body</span>
        </RetroCard>,
      );
      const section = screen.getByRole('region', { name: `Section ${variant}` });
      expect(section.tagName).toBe('SECTION');
      expect(section.getAttribute('data-variant')).toBe(variant);
    }
  });

  it('forwards refs, merges custom classes, and handles conditional children cleanly', () => {
    const ref = createRef<HTMLDivElement>();
    const showBadge = false;

    render(
      <RetroCard ref={ref} className="p-6" data-testid="card-ref">
        {showBadge && <span>Hidden badge</span>}
        <span>Visible content</span>
      </RetroCard>,
    );

    const card = screen.getByTestId('card-ref');
    expect(ref.current).toBe(card);
    expect(card.className).toBe('nes-container retro-card p-6');
    expect(screen.queryByText('Hidden badge')).toBeNull();
    expect(screen.getByText('Visible content')).toBeTruthy();
  });
});
