// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockPlaces } from '../../lib/mockPlaces';
import {
  DEFAULT_PLACE_FILTERS,
  PRESET_3AM,
  buildIstTimestamp,
  countActiveFilters,
  filterPlaces,
  getPlaceMinPrice,
  getPlaceRating,
  parseFiltersFromSearch,
  serializeFiltersToSearch,
  usePlaceFilters,
  type FilterablePlace,
  type PlaceFilters,
} from './usePlaceFilters';

const RATED_PLACES: FilterablePlace[] = [
  {
    ...mockPlaces[0]!, // BH-1 Nescafe & Night Canteen (food, items 30-50, 18:00-03:30 daily)
    rating: 4.5,
    tags: ['late-night', 'maggi', 'hostel'],
  },
  {
    ...mockPlaces[1]!, // Jhalwa Chauraha Chai (food, items 15-24, Mon/Sat 06:30-22:00)
    avgRating: 4.1,
    tags: ['chai', 'budget', 'street-food'],
  },
  {
    ...mockPlaces[2]!, // Saraswati Gate Medical (essentials, items 22-65, Sun/Mon/Wed/Fri 08:00-01:00)
    rating: 3.4,
    tags: ['pharmacy', 'urgent'],
  },
  {
    ...mockPlaces[4]!, // Central Library (study, free, Mon-Fri 08:00-02:00)
    rating: 4.8,
    tags: ['quiet', 'ac', 'exams'],
  },
  {
    ...mockPlaces[6]!, // Lecture Hall Complex (campus, free, Mon 08:00-21:00)
    // Intentionally unrated
    tags: ['labs'],
  },
];

// Tuesday, 2026-12-29 14:00:00 IST (08:30:00 UTC)
const TUESDAY_IST = new Date('2026-12-29T14:00:00+05:30');
// Sunday, 2026-12-27 14:00:00 IST
const SUNDAY_IST = new Date('2026-12-27T14:00:00+05:30');

describe('buildIstTimestamp', () => {
  it('constructs an explicit +05:30 IST timestamp independent of host timezone', () => {
    // 2026-12-30T20:00:00Z is 2026-12-31T01:30:00+05:30 (already Dec 31 in IST)
    const utcEvening = new Date('2026-12-30T20:00:00.000Z');
    const threeAmIst = buildIstTimestamp('03:00', utcEvening);

    // 2026-12-31T03:00:00+05:30 === 2026-12-30T21:30:00.000Z
    expect(threeAmIst.toISOString()).toBe('2026-12-30T21:30:00.000Z');
  });

  it('rejects malformed times and invalid reference dates', () => {
    expect(() => buildIstTimestamp('25:00', TUESDAY_IST)).toThrow(RangeError);
    expect(() => buildIstTimestamp('3:00', TUESDAY_IST)).toThrow(RangeError);
    expect(() => buildIstTimestamp('03:00', new Date('invalid'))).toThrow(RangeError);
  });
});

describe('price & rating helpers', () => {
  it('extracts lowest available menu price and falls back to avgCostForTwo', () => {
    expect(getPlaceMinPrice(mockPlaces[0]!)).toBe(30); // Bun Maska ₹30
    expect(getPlaceMinPrice(mockPlaces[3]!)).toBe(0); // Health Centre avgCostForTwo: 0

    const unavailableCheapest: FilterablePlace = {
      ...mockPlaces[0]!,
      items: [
        { id: '1', name: 'Sold out chai', priceInr: 10, isAvailable: false },
        { id: '2', name: 'Coffee', priceInr: 55, isAvailable: true },
      ],
    };
    expect(getPlaceMinPrice(unavailableCheapest)).toBe(55);

    const unlistedPrice = {
      ...mockPlaces[3]!,
      avgCostForTwo: undefined as unknown as number,
      items: [],
    };
    expect(getPlaceMinPrice(unlistedPrice)).toBeNull();
  });

  it('reads rating or avgRating and rejects out-of-range values', () => {
    expect(getPlaceRating(RATED_PLACES[0]!)).toBe(4.5);
    expect(getPlaceRating(RATED_PLACES[1]!)).toBe(4.1);
    expect(getPlaceRating(RATED_PLACES[4]!)).toBeNull();
    expect(getPlaceRating({ ...mockPlaces[0]!, rating: 6 })).toBeNull();
  });
});

describe('filterPlaces', () => {
  it('matches search case-insensitively across name, description, tags, and menu items', () => {
    expect(
      filterPlaces(RATED_PLACES, { ...DEFAULT_PLACE_FILTERS, q: 'NESCAFE' }).map((p) => p.slug),
    ).toEqual(['bh1-nescafe-night-canteen']);

    expect(
      filterPlaces(RATED_PLACES, { ...DEFAULT_PLACE_FILTERS, q: 'power outlets' }).map(
        (p) => p.slug,
      ),
    ).toEqual(['iiita-central-library-night-room']);

    expect(
      filterPlaces(RATED_PLACES, { ...DEFAULT_PLACE_FILTERS, q: 'street-food' }).map((p) => p.slug),
    ).toEqual(['jhalwa-chauraha-chai-corner']);

    expect(
      filterPlaces(RATED_PLACES, { ...DEFAULT_PLACE_FILTERS, q: '  electral  ' }).map(
        (p) => p.slug,
      ),
    ).toEqual(['saraswati-gate-medical-store']);
  });

  it('filters by category', () => {
    const food = filterPlaces(mockPlaces, { ...DEFAULT_PLACE_FILTERS, category: 'food' });
    expect(food.map((p) => p.slug)).toEqual([
      'bh1-nescafe-night-canteen',
      'jhalwa-chauraha-chai-corner',
    ]);
  });

  it('filters by maxPrice inclusively against menu prices and avgCostForTwo', () => {
    const expensiveSpot: FilterablePlace = {
      ...mockPlaces[0]!,
      slug: 'premium-cafe',
      avgCostForTwo: 300,
      items: [{ id: 'p1', name: 'Latte', priceInr: 180 }],
    };
    const boundarySpot: FilterablePlace = {
      ...mockPlaces[0]!,
      slug: 'exact-50',
      avgCostForTwo: 100,
      items: [{ id: 'p2', name: 'Snack', priceInr: 50 }],
    };
    const over50Spot: FilterablePlace = {
      ...mockPlaces[0]!,
      slug: 'over-50',
      avgCostForTwo: 100,
      items: [{ id: 'p3', name: 'Wrap', priceInr: 51 }],
    };

    const under50 = filterPlaces([expensiveSpot, boundarySpot, over50Spot], {
      ...DEFAULT_PLACE_FILTERS,
      maxPrice: 50,
    });
    expect(under50.map((p) => p.slug)).toEqual(['exact-50']);

    const under150 = filterPlaces([expensiveSpot, boundarySpot, over50Spot], {
      ...DEFAULT_PLACE_FILTERS,
      maxPrice: 150,
    });
    expect(under150.map((p) => p.slug)).toEqual(['exact-50', 'over-50']);
  });

  it('filters by minRating and excludes unrated places when active', () => {
    const fourPlus = filterPlaces(RATED_PLACES, { ...DEFAULT_PLACE_FILTERS, minRating: 4 });
    expect(fourPlus.map((p) => p.slug)).toEqual([
      'bh1-nescafe-night-canteen',
      'jhalwa-chauraha-chai-corner',
      'iiita-central-library-night-room',
    ]);

    const threePlus = filterPlaces(RATED_PLACES, { ...DEFAULT_PLACE_FILTERS, minRating: 3 });
    expect(threePlus).toHaveLength(4);
    expect(threePlus.some((p) => p.slug === 'admin-lecture-hall-complex')).toBe(false);
  });

  it('narrows results to overnight spots for "Open at 3 AM" via isOpenAt()', () => {
    const tuesday3am = filterPlaces(
      mockPlaces,
      { ...DEFAULT_PLACE_FILTERS, time: PRESET_3AM },
      TUESDAY_IST,
    );
    expect(tuesday3am.map((p) => p.slug)).toEqual(['bh1-nescafe-night-canteen']);

    const sunday3am = filterPlaces(
      mockPlaces,
      { ...DEFAULT_PLACE_FILTERS, time: PRESET_3AM },
      SUNDAY_IST,
    );
    expect(sunday3am.map((p) => p.slug)).toEqual([
      'bh1-nescafe-night-canteen',
      'iiita-health-centre',
    ]);
  });

  it('supports "Open Now" and custom IST times via isOpenAt()', () => {
    // Tuesday 01:30 IST: BH-1 Canteen (until 03:30) and Central Library (Mon 08:00 -> Tue 02:00) are open
    const tuesday0130 = filterPlaces(
      mockPlaces,
      { ...DEFAULT_PLACE_FILTERS, time: '01:30' },
      TUESDAY_IST,
    );
    expect(tuesday0130.map((p) => p.slug)).toEqual([
      'bh1-nescafe-night-canteen',
      'iiita-central-library-night-room',
    ]);

    // Open Now at Monday 21:30 IST
    const mondayNight = new Date('2026-12-28T21:30:00+05:30');
    const openNow = filterPlaces(
      mockPlaces,
      { ...DEFAULT_PLACE_FILTERS, time: 'now' },
      mondayNight,
    );
    expect(openNow.map((p) => p.slug)).toEqual([
      'bh1-nescafe-night-canteen',
      'jhalwa-chauraha-chai-corner',
      'saraswati-gate-medical-store',
      'iiita-central-library-night-room',
    ]);
  });

  it('applies combined filters together', () => {
    const combined: PlaceFilters = {
      q: 'maggi',
      category: 'food',
      maxPrice: 50,
      minRating: 4,
      time: PRESET_3AM,
    };
    const results = filterPlaces(RATED_PLACES, combined, TUESDAY_IST);
    expect(results.map((p) => p.slug)).toEqual(['bh1-nescafe-night-canteen']);
  });
});

describe('URL query param parsing and serialization', () => {
  it('round-trips all filter parameters and omits defaults', () => {
    const filters: PlaceFilters = {
      q: 'chai',
      category: 'food',
      maxPrice: 150,
      minRating: 4,
      time: PRESET_3AM,
    };
    const search = serializeFiltersToSearch(filters);
    expect(search).toBe('?q=chai&category=food&maxPrice=150&minRating=4&time=03%3A00');
    expect(parseFiltersFromSearch(search)).toEqual(filters);
    expect(serializeFiltersToSearch(DEFAULT_PLACE_FILTERS)).toBe('');
    expect(countActiveFilters(filters)).toBe(5);
    expect(countActiveFilters(DEFAULT_PLACE_FILTERS)).toBe(0);
  });

  it('preserves unrelated query parameters', () => {
    const search = serializeFiltersToSearch(
      { ...DEFAULT_PLACE_FILTERS, time: PRESET_3AM },
      '?ref=home&category=old',
    );
    expect(search).toBe('?ref=home&time=03%3A00');
  });

  it('gracefully ignores broken and malformed query parameters', () => {
    expect(
      parseFiltersFromSearch('?q=%20%20&category=unknown&maxPrice=-50&minRating=9&time=25:99'),
    ).toEqual(DEFAULT_PLACE_FILTERS);

    expect(
      parseFiltersFromSearch('?category=FOOD&maxPrice=abc&minRating=NaN&time=midnight'),
    ).toEqual({ ...DEFAULT_PLACE_FILTERS, category: 'food' });

    expect(parseFiltersFromSearch('?maxPrice=0&minRating=0&time=3:00')).toEqual(
      DEFAULT_PLACE_FILTERS,
    );
  });
});

describe('usePlaceFilters hook', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/eats');
  });

  it('initializes from window.location.search and updates URL via replaceState', () => {
    window.history.replaceState(null, '', '/eats?category=food&time=03%3A00');
    const replaceSpy = vi.spyOn(window.history, 'replaceState');
    const pushSpy = vi.spyOn(window.history, 'pushState');

    const { result } = renderHook(() =>
      usePlaceFilters(mockPlaces, { referenceDate: TUESDAY_IST }),
    );

    expect(result.current.filters.category).toBe('food');
    expect(result.current.filters.time).toBe('03:00');
    expect(result.current.filteredPlaces.map((p) => p.slug)).toEqual(['bh1-nescafe-night-canteen']);

    act(() => {
      result.current.setMaxPrice(50);
    });

    expect(window.location.search).toBe('?category=food&maxPrice=50&time=03%3A00');
    expect(replaceSpy).toHaveBeenCalled();
    expect(pushSpy).not.toHaveBeenCalled();

    act(() => {
      result.current.clearFilters();
    });

    expect(window.location.search).toBe('');
    expect(result.current.activeFilterCount).toBe(0);
    expect(result.current.filteredPlaces).toHaveLength(mockPlaces.length);

    replaceSpy.mockRestore();
    pushSpy.mockRestore();
  });

  it('re-syncs filter state on browser popstate', () => {
    const { result } = renderHook(() =>
      usePlaceFilters(mockPlaces, { referenceDate: TUESDAY_IST }),
    );

    act(() => {
      window.history.replaceState(null, '', '/eats?category=study');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    expect(result.current.filters.category).toBe('study');
    expect(result.current.filteredPlaces.map((p) => p.slug)).toEqual([
      'iiita-central-library-night-room',
    ]);
  });

  it('preserves window.location.hash when syncing filter params via replaceState', () => {
    window.history.replaceState(null, '', '/eats#results');

    const { result } = renderHook(() =>
      usePlaceFilters(mockPlaces, { referenceDate: TUESDAY_IST }),
    );

    act(() => {
      result.current.setCategory('food');
    });

    expect(window.location.search).toBe('?category=food');
    expect(window.location.hash).toBe('#results');
  });

  it('handles IST midnight day-rollover boundaries and free/unlisted price edge cases', () => {
    // 2026-12-30T18:30:00Z is exactly 2026-12-31T00:00:00+05:30 in IST
    const istMidnight = new Date('2026-12-30T18:30:00.000Z');
    expect(buildIstTimestamp('00:00', istMidnight).toISOString()).toBe('2026-12-30T18:30:00.000Z');
    expect(buildIstTimestamp('23:59', istMidnight).toISOString()).toBe('2026-12-31T18:29:00.000Z');

    const freeSpot: FilterablePlace = {
      ...mockPlaces[3]!,
      slug: 'free-spot',
      avgCostForTwo: 0,
      items: [],
    };
    const unlistedSpot = {
      ...mockPlaces[3]!,
      slug: 'unlisted-spot',
      avgCostForTwo: undefined as unknown as number,
      items: [],
    };

    const under50 = filterPlaces([freeSpot, unlistedSpot], {
      ...DEFAULT_PLACE_FILTERS,
      maxPrice: 50,
    });
    expect(under50.map((p) => p.slug)).toEqual(['free-spot']);
  });
});
