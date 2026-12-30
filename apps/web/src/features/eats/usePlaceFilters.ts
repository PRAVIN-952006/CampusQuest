import { PLACE_CATEGORIES, isOpenAt, type PlaceCategory } from '@campusquest/shared';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Place } from '../../lib/mockPlaces';

export type PlaceCategoryFilter = 'all' | PlaceCategory;
export type TimeFilterValue = 'any' | 'now' | string;

export interface PlaceFilters {
  q: string;
  category: PlaceCategoryFilter;
  maxPrice: number | null;
  minRating: number | null;
  time: TimeFilterValue;
}

export interface FilterablePlace extends Place {
  rating?: number | null;
  avgRating?: number | null;
  tags?: readonly string[];
}

export const DEFAULT_PLACE_FILTERS: PlaceFilters = {
  q: '',
  category: 'all',
  maxPrice: null,
  minRating: null,
  time: 'any',
};

export const PRESET_3AM = '03:00';
export const STRICT_TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const PRICE_PRESETS = [
  { label: 'All', value: null },
  { label: 'Under ₹50', value: 50 },
  { label: 'Under ₹150', value: 150 },
] as const;

export const RATING_PRESETS = [
  { label: 'Any', value: null },
  { label: '3+', value: 3 },
  { label: '4+', value: 4 },
] as const;

const IST_OFFSET_MS = 330 * 60 * 1000; // Asia/Kolkata fixed UTC+05:30 (no DST)
const POSITIVE_NUMBER_RE = /^\d+(?:\.\d+)?$/;
const VALID_CATEGORIES = new Set<string>(PLACE_CATEGORIES);
const MANAGED_PARAMS = ['q', 'category', 'maxPrice', 'minRating', 'time'] as const;

/**
 * Builds a Date representing `timeHHMM` on the reference date's calendar day in IST (+05:30).
 * Uses UTC getters on an IST-shifted timestamp so results are identical regardless of host TZ.
 */
export function buildIstTimestamp(timeHHMM: string, referenceDate: Date = new Date()): Date {
  if (!STRICT_TIME_RE.test(timeHHMM)) {
    throw new RangeError(`Invalid 24-hour time: ${timeHHMM}`);
  }
  const ms = referenceDate.getTime();
  if (!Number.isFinite(ms)) {
    throw new RangeError('Invalid reference date');
  }

  const istNow = new Date(ms + IST_OFFSET_MS);
  const year = istNow.getUTCFullYear();
  const month = String(istNow.getUTCMonth() + 1).padStart(2, '0');
  const day = String(istNow.getUTCDate()).padStart(2, '0');
  return new Date(`${year}-${month}-${day}T${timeHHMM}:00+05:30`);
}

export function resolveFilterDate(
  time: TimeFilterValue,
  referenceDate: Date = new Date(),
): Date | null {
  if (time === 'any') return null;
  if (time === 'now') {
    return Number.isFinite(referenceDate.getTime()) ? referenceDate : new Date();
  }
  if (STRICT_TIME_RE.test(time)) {
    return buildIstTimestamp(time, referenceDate);
  }
  return null;
}

export function getPlaceMinPrice(place: FilterablePlace): number | null {
  const items = Array.isArray(place?.items) ? place.items : [];
  const validItemPrices = items
    .filter((item) => item?.isAvailable !== false)
    .map((item) => item?.priceInr)
    .filter(
      (price): price is number => typeof price === 'number' && Number.isFinite(price) && price >= 0,
    );

  if (validItemPrices.length > 0) {
    return Math.min(...validItemPrices);
  }

  const avg = place?.avgCostForTwo;
  if (typeof avg === 'number' && Number.isFinite(avg) && avg >= 0) {
    return avg;
  }

  return null;
}

export function getPlaceRating(place: FilterablePlace): number | null {
  const raw = place?.rating ?? place?.avgRating;
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 && raw <= 5) {
    return raw;
  }
  return null;
}

function matchesPlaceWithDate(
  place: FilterablePlace,
  filters: PlaceFilters,
  normalizedQuery: string,
  targetDate: Date | null,
): boolean {
  if (filters.category !== 'all' && place.category !== filters.category) {
    return false;
  }

  if (normalizedQuery.length > 0) {
    const searchable: string[] = [
      place.name ?? '',
      place.description ?? '',
      place.zone ?? '',
      place.address ?? '',
      place.category ?? '',
      ...(Array.isArray(place.tags) ? place.tags : []),
      ...(Array.isArray(place.items)
        ? place.items.flatMap((item) => [item?.name ?? '', item?.category ?? ''])
        : []),
    ];

    const matched = searchable.some(
      (field) => typeof field === 'string' && field.toLowerCase().includes(normalizedQuery),
    );
    if (!matched) return false;
  }

  if (filters.maxPrice !== null && Number.isFinite(filters.maxPrice) && filters.maxPrice > 0) {
    const minPrice = getPlaceMinPrice(place);
    if (minPrice === null || minPrice > filters.maxPrice) {
      return false;
    }
  }

  if (filters.minRating !== null && Number.isFinite(filters.minRating) && filters.minRating > 0) {
    const rating = getPlaceRating(place);
    if (rating === null || rating < filters.minRating) {
      return false;
    }
  }

  if (targetDate !== null) {
    try {
      if (!isOpenAt(place.hours, targetDate)) {
        return false;
      }
    } catch {
      return false;
    }
  }

  return true;
}

export function matchesPlaceFilters(
  place: FilterablePlace,
  filters: PlaceFilters,
  referenceDate: Date = new Date(),
): boolean {
  const normalizedQuery = filters.q.trim().toLowerCase();
  const targetDate = resolveFilterDate(filters.time, referenceDate);
  return matchesPlaceWithDate(place, filters, normalizedQuery, targetDate);
}

export function filterPlaces<T extends FilterablePlace>(
  places: readonly T[],
  filters: PlaceFilters,
  referenceDate: Date = new Date(),
): T[] {
  const normalizedQuery = filters.q.trim().toLowerCase();
  const targetDate = resolveFilterDate(filters.time, referenceDate);
  return places.filter((place) =>
    matchesPlaceWithDate(place, filters, normalizedQuery, targetDate),
  );
}

export function parseFiltersFromSearch(search: string): PlaceFilters {
  const params = new URLSearchParams(search);

  const rawQ = params.get('q') ?? '';
  const q = rawQ.trim().length > 0 ? rawQ : '';

  const rawCategory = (params.get('category') ?? '').trim().toLowerCase();
  const category: PlaceCategoryFilter = VALID_CATEGORIES.has(rawCategory)
    ? (rawCategory as PlaceCategory)
    : 'all';

  const rawMaxPrice = (params.get('maxPrice') ?? '').trim();
  let maxPrice: number | null = null;
  if (POSITIVE_NUMBER_RE.test(rawMaxPrice)) {
    const parsed = Number(rawMaxPrice);
    if (Number.isFinite(parsed) && parsed > 0) {
      maxPrice = parsed;
    }
  }

  const rawMinRating = (params.get('minRating') ?? '').trim();
  let minRating: number | null = null;
  if (POSITIVE_NUMBER_RE.test(rawMinRating)) {
    const parsed = Number(rawMinRating);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 5) {
      minRating = parsed;
    }
  }

  const rawTime = (params.get('time') ?? '').trim().toLowerCase();
  let time: TimeFilterValue = 'any';
  if (rawTime === 'now') {
    time = 'now';
  } else if (STRICT_TIME_RE.test(rawTime)) {
    time = rawTime;
  }

  return { q, category, maxPrice, minRating, time };
}

export function serializeFiltersToSearch(filters: PlaceFilters, existingSearch = ''): string {
  const params = new URLSearchParams(existingSearch);
  for (const key of MANAGED_PARAMS) {
    params.delete(key);
  }

  const trimmedQ = filters.q.trim();
  if (trimmedQ.length > 0) {
    params.set('q', trimmedQ);
  }

  if (filters.category !== 'all' && VALID_CATEGORIES.has(filters.category)) {
    params.set('category', filters.category);
  }

  if (filters.maxPrice !== null && Number.isFinite(filters.maxPrice) && filters.maxPrice > 0) {
    params.set('maxPrice', String(filters.maxPrice));
  }

  if (
    filters.minRating !== null &&
    Number.isFinite(filters.minRating) &&
    filters.minRating >= 1 &&
    filters.minRating <= 5
  ) {
    params.set('minRating', String(filters.minRating));
  }

  if (filters.time === 'now' || STRICT_TIME_RE.test(filters.time)) {
    params.set('time', filters.time);
  }

  const serialized = params.toString();
  return serialized ? `?${serialized}` : '';
}

export function countActiveFilters(filters: PlaceFilters): number {
  let count = 0;
  if (filters.q.trim().length > 0) count += 1;
  if (filters.category !== 'all') count += 1;
  if (filters.maxPrice !== null) count += 1;
  if (filters.minRating !== null) count += 1;
  if (filters.time !== 'any') count += 1;
  return count;
}

export function hasActiveFilters(filters: PlaceFilters): boolean {
  return countActiveFilters(filters) > 0;
}

export interface UsePlaceFiltersOptions {
  referenceDate?: Date;
}

export interface UsePlaceFiltersResult<T extends FilterablePlace> {
  filters: PlaceFilters;
  filteredPlaces: T[];
  activeFilterCount: number;
  hasActiveFilters: boolean;
  setQuery: (q: string) => void;
  setCategory: (category: PlaceCategoryFilter) => void;
  setMaxPrice: (maxPrice: number | null) => void;
  setMinRating: (minRating: number | null) => void;
  setTime: (time: TimeFilterValue) => void;
  clearFilters: () => void;
}

function readFiltersFromWindow(): PlaceFilters {
  if (typeof window === 'undefined') {
    return DEFAULT_PLACE_FILTERS;
  }
  return parseFiltersFromSearch(window.location.search);
}

export function usePlaceFilters<T extends FilterablePlace>(
  places: readonly T[],
  options?: UsePlaceFiltersOptions,
): UsePlaceFiltersResult<T> {
  const [filters, setFilters] = useState<PlaceFilters>(readFiltersFromWindow);
  const referenceDate = options?.referenceDate;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const nextSearch = serializeFiltersToSearch(filters, window.location.search);
    if (nextSearch !== window.location.search) {
      const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
      window.history.replaceState(window.history.state, '', nextUrl);
    }
  }, [filters]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      setFilters(parseFiltersFromSearch(window.location.search));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const setQuery = useCallback((q: string) => {
    setFilters((prev) => (prev.q === q ? prev : { ...prev, q }));
  }, []);

  const setCategory = useCallback((category: PlaceCategoryFilter) => {
    setFilters((prev) => (prev.category === category ? prev : { ...prev, category }));
  }, []);

  const setMaxPrice = useCallback((maxPrice: number | null) => {
    setFilters((prev) => (prev.maxPrice === maxPrice ? prev : { ...prev, maxPrice }));
  }, []);

  const setMinRating = useCallback((minRating: number | null) => {
    setFilters((prev) => (prev.minRating === minRating ? prev : { ...prev, minRating }));
  }, []);

  const setTime = useCallback((time: TimeFilterValue) => {
    setFilters((prev) => (prev.time === time ? prev : { ...prev, time }));
  }, []);

  const clearFilters = useCallback(() => {
    setFilters(DEFAULT_PLACE_FILTERS);
  }, []);

  const filteredPlaces = useMemo(
    () => filterPlaces(places, filters, referenceDate),
    [places, filters, referenceDate],
  );

  const activeFilterCount = useMemo(() => countActiveFilters(filters), [filters]);

  return {
    filters,
    filteredPlaces,
    activeFilterCount,
    hasActiveFilters: activeFilterCount > 0,
    setQuery,
    setCategory,
    setMaxPrice,
    setMinRating,
    setTime,
    clearFilters,
  };
}
