import { PLACE_CATEGORIES, isOpenAt, type PlaceCategory } from '@campusquest/shared';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { playSfx } from '../../lib/audio';
import { formatTime, type Place } from '../../lib/mockPlaces';

export interface PlaceFilters {
  q: string;
  category: 'all' | PlaceCategory;
  maxPrice: number | null;
  minRating: number | null;
  time: string;
}

export interface FilterablePlace extends Partial<Place> {
  rating?: number | null;
  avgRating?: number | null;
}

export const DEFAULT_PLACE_FILTERS: PlaceFilters = {
  q: '',
  category: 'all',
  maxPrice: null,
  minRating: null,
  time: 'any',
};

export const PRESET_3AM = '03:00';
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const IST_OFFSET_MS = 330 * 60_000;
const FILTER_CHANGE = 'campusquest:filters';

export function buildIstTimestamp(time: string, referenceDate = new Date()): Date {
  if (!TIME_PATTERN.test(time) || !Number.isFinite(referenceDate.getTime())) {
    throw new RangeError('Invalid IST date or time');
  }
  // UTC may still be on the previous day when it's already morning on campus.
  const day = new Date(referenceDate.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
  return new Date(`${day}T${time}:00+05:30`);
}

export function getPlaceMinPrice(place: FilterablePlace): number | null {
  let lowest = Infinity;
  for (const item of Array.isArray(place.items) ? place.items : []) {
    if (item?.isAvailable !== false && Number.isFinite(item?.priceInr) && item.priceInr >= 0) {
      lowest = Math.min(lowest, item.priceInr);
    }
  }
  if (lowest < Infinity) return lowest;
  const cost = place.avgCostForTwo;
  return cost !== undefined && Number.isFinite(cost) && cost >= 0 ? cost : null;
}

export function getPlaceRating(place: FilterablePlace): number | null {
  // The API explicitly returns null for a place with no reviews.
  const rating =
    place.averageRating === undefined ? (place.rating ?? place.avgRating) : place.averageRating;
  return typeof rating === 'number' && rating >= 1 && rating <= 5 ? rating : null;
}

function matchesSearch(place: FilterablePlace, words: string[]) {
  const fields = [
    place.name,
    place.description,
    place.zone,
    place.address,
    place.category,
    ...(Array.isArray(place.tags) ? place.tags : []),
    ...(Array.isArray(place.items) ? place.items : []).flatMap((item) => [
      item?.name,
      item?.category,
    ]),
  ];
  const text = fields
    .filter((field) => typeof field === 'string')
    .join(' ')
    .toLowerCase();
  return words.every((word) => text.includes(word));
}

export interface FilterTime {
  at: Date;
  label: string;
}

function resolveTime(time: string, reference: Date): FilterTime | undefined {
  if (time === 'now') return { at: reference, label: 'now' };
  if (TIME_PATTERN.test(time)) {
    return { at: buildIstTimestamp(time, reference), label: `at ${formatTime(time)} IST` };
  }
}

export function statusAt(place: Pick<FilterablePlace, 'hours'>, time: FilterTime) {
  if (!place.hours?.length) return 'Hours unlisted';
  try {
    return isOpenAt(place.hours, time.at) ? 'Open' : 'Closed';
  } catch {
    // A bad schedule affects only this place.
    return 'Hours unlisted';
  }
}

export function filterPlaces<T extends FilterablePlace>(
  places: readonly T[],
  filters: PlaceFilters,
  referenceDate = new Date(),
): T[] {
  const { q, category, maxPrice, minRating, time } = filters;
  const words = q.trim().toLowerCase().split(/\s+/);
  const target = resolveTime(time, referenceDate);

  return places.filter((place) => {
    if (category !== 'all' && place.category !== category) return false;
    if (words[0] && !matchesSearch(place, words)) return false;
    if (maxPrice !== null && (getPlaceMinPrice(place) ?? Infinity) > maxPrice) return false;
    if (minRating !== null && (getPlaceRating(place) ?? 0) < minRating) return false;
    return !target || statusAt(place, target) === 'Open';
  });
}

export function parseFiltersFromSearch(search: string): PlaceFilters {
  const params = new URLSearchParams(search);
  const category = params.get('category')?.trim().toLowerCase();
  const price = params.get('maxPrice')?.trim() ?? '';
  const rating = params.get('minRating')?.trim() ?? '';
  const time = params.get('time')?.trim().toLowerCase() ?? '';
  const maxPrice = Number(price);
  const minRating = Number(rating);

  return {
    q: params.get('q')?.trim() ?? '',
    category: PLACE_CATEGORIES.find((value) => value === category) ?? 'all',
    maxPrice: /^\d+$/.test(price) && Number.isSafeInteger(maxPrice) ? maxPrice : null,
    minRating: /^\d+(\.\d+)?$/.test(rating) && minRating >= 1 && minRating <= 5 ? minRating : null,
    time: time === 'now' || TIME_PATTERN.test(time) ? time : 'any',
  };
}

export function serializeFiltersToSearch(filters: PlaceFilters, existingSearch = ''): string {
  const params = new URLSearchParams(existingSearch);
  for (const key of Object.keys(DEFAULT_PLACE_FILTERS)) params.delete(key);
  const { q, category, maxPrice, minRating, time } = filters;
  if (q.trim()) params.set('q', q.trim());
  if (category !== 'all') params.set('category', category);
  if (maxPrice !== null) params.set('maxPrice', String(maxPrice));
  if (minRating !== null) params.set('minRating', String(minRating));
  if (time !== 'any') params.set('time', time);
  return params.size ? `?${params}` : '';
}

export function countActiveFilters(filters: PlaceFilters): number {
  return [
    filters.q.trim(),
    filters.category !== 'all',
    filters.maxPrice !== null,
    filters.minRating !== null,
    filters.time !== 'any',
  ].filter(Boolean).length;
}

function readFilters() {
  return typeof window === 'undefined'
    ? DEFAULT_PLACE_FILTERS
    : parseFiltersFromSearch(window.location.search);
}

// replaceState doesn't fire popstate. Keep native links (including Cmd/Ctrl-click) current.
function subscribeToSearch(notify: () => void) {
  window.addEventListener('popstate', notify);
  window.addEventListener(FILTER_CHANGE, notify);
  return () => {
    window.removeEventListener('popstate', notify);
    window.removeEventListener(FILTER_CHANGE, notify);
  };
}

export function usePlaceFilterSearch() {
  return useSyncExternalStore(
    subscribeToSearch,
    () => serializeFiltersToSearch(readFilters()),
    () => '',
  );
}

// Open Now changes on minute boundaries. A fixed time changes only at IST midnight.
function useFilterClock(time: string) {
  const period = time === 'now' ? 60_000 : time === 'any' ? 0 : 86_400_000;
  const subscribe = useCallback(
    (notify: () => void) => {
      if (!period) return () => {};
      let timer: number;
      function schedule() {
        window.clearTimeout(timer);
        const delay = period - ((Date.now() + IST_OFFSET_MS) % period);
        timer = window.setTimeout(refresh, delay);
      }
      function refresh() {
        notify();
        schedule();
      }
      schedule();
      document.addEventListener('visibilitychange', refresh);
      return () => {
        window.clearTimeout(timer);
        document.removeEventListener('visibilitychange', refresh);
      };
    },
    [period],
  );

  function snapshot() {
    const now = Date.now();
    return period ? now - ((now + IST_OFFSET_MS) % period) : 0;
  }
  return useSyncExternalStore(subscribe, snapshot, () => 0);
}

export function usePlaceFilters<T extends FilterablePlace>(places: readonly T[]) {
  const [filters, setFilters] = useState(readFilters);
  const [editingTime, setEditingTime] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const clock = useFilterClock(filters.time);

  useEffect(() => {
    const { pathname, search, hash } = window.location;
    const next = serializeFiltersToSearch(filters, search);
    if (next !== search) {
      window.history.replaceState(window.history.state, '', pathname + next + hash);
      window.dispatchEvent(new Event(FILTER_CHANGE));
    }
  }, [filters]);

  useEffect(() => {
    function restore() {
      setFilters(readFilters());
      setEditingTime(false);
    }
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);

  function update<K extends keyof PlaceFilters>(key: K, value: PlaceFilters[K]) {
    setFilters((current) => (current[key] === value ? current : { ...current, [key]: value }));
  }

  function clearFilters() {
    playSfx('click');
    setFilters(DEFAULT_PLACE_FILTERS);
    setEditingTime(false);
    searchRef.current?.focus();
  }

  const filteredPlaces = useMemo(
    () => filterPlaces(places, filters, new Date(clock)),
    [places, filters, clock],
  );
  const filterTime = useMemo(
    () => resolveTime(filters.time, new Date(clock)),
    [filters.time, clock],
  );

  return {
    filteredPlaces,
    filterTime,
    controls: { filters, update, clearFilters, searchRef, editingTime, setEditingTime },
  };
}
