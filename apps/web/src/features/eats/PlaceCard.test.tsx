// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockPlaces, type Place } from '../../lib/mockPlaces';
import PlaceCard, { PlaceBadges } from './PlaceCard';

afterEach(cleanup);

describe('PlaceBadges', () => {
  it('renders category badge and Open / Closed / Hours unlisted status labels', () => {
    const cafe = mockPlaces.find((p) => p.slug === 'bh1-nescafe-night-canteen')!;
    const unlisted: Place = { ...cafe, hours: [] };
    const closedMonday: Place = {
      ...cafe,
      hours: [{ dayOfWeek: 1, openTime: '09:00', closeTime: '17:00', isClosed: true }],
    };

    const { rerender } = render(<PlaceBadges place={cafe} />);
    expect(screen.getByText('food')).toBeTruthy();
    expect(screen.getByText('Open')).toBeTruthy();

    rerender(<PlaceBadges place={closedMonday} />);
    expect(screen.getByText('Closed')).toBeTruthy();

    rerender(<PlaceBadges place={unlisted} />);
    expect(screen.getByText('Hours unlisted')).toBeTruthy();
  });
});

describe('PlaceCard', () => {
  it('displays place name, zone, price range, and invokes onSelect on click and keyboard', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const cafe = mockPlaces.find((p) => p.slug === 'bh1-nescafe-night-canteen')!;

    render(<PlaceCard place={cafe} onSelect={onSelect} />);

    const cardButton = screen.getByRole('button', { name: new RegExp(cafe.name) });
    expect(cardButton.getAttribute('data-place-category')).toBe('food');
    expect(cardButton.getAttribute('aria-haspopup')).toBe('dialog');
    expect(screen.getByText(cafe.zone)).toBeTruthy();
    expect(screen.getByText('₹30–₹50')).toBeTruthy();

    await user.click(cardButton);
    expect(onSelect).toHaveBeenCalledTimes(1);

    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onSelect).toHaveBeenCalledTimes(3);
  });

  it('shows Free and Price unlisted fallbacks on menu-less or invalid price entries', () => {
    const library = mockPlaces.find((p) => p.slug === 'iiita-central-library-night-room')!;
    const invalidPricePlace: Place = {
      ...library,
      avgCostForTwo: Number.NaN,
      items: [],
    };

    const { rerender } = render(<PlaceCard place={library} onSelect={vi.fn()} />);
    expect(screen.getByText('Free')).toBeTruthy();

    rerender(<PlaceCard place={invalidPricePlace} onSelect={vi.fn()} />);
    expect(screen.getByText('Price unlisted')).toBeTruthy();
  });
});
