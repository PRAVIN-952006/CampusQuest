import { createPlaceSchema } from '@campusquest/shared';
import { describe, expect, it } from 'vitest';
import { days, formatPriceRange, formatTime, getPlaceStatus, mockPlaces, sampleTimeLabel, type Place } from './mockPlaces';

function bySlug(slug: string) {
  const place = mockPlaces.find((entry) => entry.slug === slug);
  if (!place) throw new Error(`Missing place: ${slug}`);
  return place;
}

describe('mock places', () => {
  it('provides seven unique places that satisfy the shared schema', () => {
    expect(mockPlaces).toHaveLength(7);
    expect(new Set(mockPlaces.map((place) => place.slug)).size).toBe(7);
    for (const place of mockPlaces) createPlaceSchema.parse(place);
  });

  it('shows menu prices or falls back to the cost for two', () => {
    const cafe = bySlug('bh1-nescafe-night-canteen');
    expect(formatPriceRange(cafe)).toBe('₹30–₹50');
    expect(formatPriceRange({ ...cafe, items: cafe.items.slice(0, 1) })).toBe('₹45');
    expect(formatPriceRange({ ...cafe, items: [] })).toBe('₹140 for two');
    expect(formatPriceRange(bySlug('iiita-central-library-night-room'))).toBe('Free');
  });

  it('includes opening time and excludes closing time', () => {
    const chai = bySlug('jhalwa-chauraha-chai-corner');
    expect(getPlaceStatus(chai, { day: 1, time: '06:30' })).toBe('Open');
    expect(getPlaceStatus(chai, { day: 1, time: '22:00' })).toBe('Closed');
  });

  it('carries Friday hours into Saturday even without a Saturday row', () => {
    const library = bySlug('iiita-central-library-night-room');
    expect(getPlaceStatus(library, { day: 6, time: '01:59' })).toBe('Open');
    expect(getPlaceStatus(library, { day: 6, time: '02:00' })).toBe('Hours unlisted');
  });

  it('distinguishes missing hours from a full day', () => {
    const centre = bySlug('iiita-health-centre');
    expect(getPlaceStatus(centre, { day: 0, time: '23:59' })).toBe('Open');
    expect(getPlaceStatus(centre, { day: 1, time: '00:00' })).toBe('Hours unlisted');
  });
});

describe('formatPriceRange edge cases', () => {
  const basePlace = bySlug('bh1-nescafe-night-canteen');

  it('computes min and max correctly regardless of item order (including reversed order)', () => {
    const reversed: Place = {
      ...basePlace,
      items: [
        { id: '1', name: 'Expensive', priceInr: 120, category: 'snacks', isVeg: true, isPopular: false },
        { id: '2', name: 'Cheap', priceInr: 20, category: 'snacks', isVeg: true, isPopular: false },
      ],
    };
    expect(formatPriceRange(reversed)).toBe('₹20–₹120');
  });

  it('collapses equal min and max prices into a single price', () => {
    const equalItems: Place = {
      ...basePlace,
      items: [
        { id: '1', name: 'Item A', priceInr: 40, category: 'snacks', isVeg: true, isPopular: false },
        { id: '2', name: 'Item B', priceInr: 40, category: 'snacks', isVeg: true, isPopular: false },
      ],
    };
    expect(formatPriceRange(equalItems)).toBe('₹40');
  });

  it('handles free/zero-priced items and mixed free + paid ranges', () => {
    const allFree: Place = {
      ...basePlace,
      items: [
        { id: '1', name: 'Water', priceInr: 0, category: 'beverages', isVeg: true, isPopular: false },
        { id: '2', name: 'Wi-Fi', priceInr: 0, category: 'essentials', isVeg: true, isPopular: false },
      ],
    };
    expect(formatPriceRange(allFree)).toBe('Free');

    const mixedFreePaid: Place = {
      ...basePlace,
      items: [
        { id: '1', name: 'Water', priceInr: 0, category: 'beverages', isVeg: true, isPopular: false },
        { id: '2', name: 'Maggi', priceInr: 45, category: 'snacks', isVeg: true, isPopular: true },
      ],
    };
    expect(formatPriceRange(mixedFreePaid)).toBe('₹0–₹45');
  });

  it('filters out invalid, NaN, Infinity, and negative item prices without producing ₹NaN', () => {
    const mixedInvalid = {
      ...basePlace,
      items: [
        { id: '1', name: 'Bad NaN', priceInr: Number.NaN, category: 'snacks', isVeg: true, isPopular: false },
        { id: '2', name: 'Bad Neg', priceInr: -15, category: 'snacks', isVeg: true, isPopular: false },
        { id: '3', name: 'Bad Inf', priceInr: Number.POSITIVE_INFINITY, category: 'snacks', isVeg: true, isPopular: false },
        { id: '4', name: 'Valid Low', priceInr: 25, category: 'snacks', isVeg: true, isPopular: false },
        { id: '5', name: 'Valid High', priceInr: 60, category: 'snacks', isVeg: true, isPopular: false },
      ],
    } as Place;
    expect(formatPriceRange(mixedInvalid)).toBe('₹25–₹60');

    const onlyInvalidItems = {
      ...basePlace,
      avgCostForTwo: 100,
      items: [
        { id: '1', name: 'Bad', priceInr: Number.NaN, category: 'snacks', isVeg: true, isPopular: false },
        { id: '2', name: 'Neg', priceInr: -5, category: 'snacks', isVeg: true, isPopular: false },
      ],
    } as Place;
    expect(formatPriceRange(onlyInvalidItems)).toBe('₹100 for two');
  });

  it('returns Price unavailable for null, undefined, or invalid avgCostForTwo', () => {
    expect(formatPriceRange(null)).toBe('Price unavailable');
    expect(formatPriceRange(undefined)).toBe('Price unavailable');
    expect(
      formatPriceRange({ ...basePlace, items: [], avgCostForTwo: Number.NaN }),
    ).toBe('Price unavailable');
    expect(
      formatPriceRange({ ...basePlace, items: [], avgCostForTwo: -50 }),
    ).toBe('Price unavailable');
    expect(
      formatPriceRange({ ...basePlace, items: [], avgCostForTwo: undefined as unknown as number }),
    ).toBe('Price unavailable');
  });
});

describe('formatTime & getPlaceStatus edge cases', () => {
  it('formats 24-hour times across midnight, noon, and boundary minutes', () => {
    expect(formatTime('00:00')).toBe('12:00 AM');
    expect(formatTime('00:05')).toBe('12:05 AM');
    expect(formatTime('06:30')).toBe('6:30 AM');
    expect(formatTime('11:59')).toBe('11:59 AM');
    expect(formatTime('12:00')).toBe('12:00 PM');
    expect(formatTime('12:01')).toBe('12:01 PM');
    expect(formatTime('21:30')).toBe('9:30 PM');
    expect(formatTime('23:59')).toBe('11:59 PM');
    expect(formatTime(' 08:15 ')).toBe('8:15 AM');
  });

  it('returns empty string for null, undefined, and malformed time inputs', () => {
    expect(formatTime('')).toBe('');
    expect(formatTime('invalid')).toBe('');
    expect(formatTime('24:00')).toBe('');
    expect(formatTime('25:10')).toBe('');
    expect(formatTime('12:60')).toBe('');
    expect(formatTime('9:05')).toBe('');
    expect(formatTime(null)).toBe('');
    expect(formatTime(undefined)).toBe('');
  });

  it('exposes consistent days array and formatted sampleTimeLabel', () => {
    expect(days).toEqual(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
    expect(sampleTimeLabel).toBe('Sample · Mon, 9:30 PM IST');
  });

  it('handles explicit isClosed days and invalid inputs in getPlaceStatus', () => {
    const closedPlace: Place = {
      ...bySlug('jhalwa-chauraha-chai-corner'),
      hours: [{ dayOfWeek: 1, openTime: '06:30', closeTime: '22:00', crossesMidnight: false, isClosed: true }],
    };
    expect(getPlaceStatus(closedPlace, { day: 1, time: '10:00' })).toBe('Closed');
    expect(getPlaceStatus(null, { day: 1, time: '10:00' })).toBe('Hours unlisted');
    expect(getPlaceStatus(closedPlace, { day: 9, time: '10:00' })).toBe('Hours unlisted');
    expect(getPlaceStatus(closedPlace, { day: 1, time: 'invalid' })).toBe('Hours unlisted');
  });
});
