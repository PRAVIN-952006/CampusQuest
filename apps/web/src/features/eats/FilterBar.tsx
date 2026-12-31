import { PLACE_CATEGORIES } from '@campusquest/shared';
import { useId, useState, type ReactNode } from 'react';
import { TimePicker } from '../../components/forms';
import { playSfx } from '../../lib/audio';
import {
  countActiveFilters,
  PRESET_3AM,
  type PlaceFilters,
  type usePlaceFilters,
} from './usePlaceFilters';

type FilterBarProps = ReturnType<typeof usePlaceFilters>['controls'] & { className?: string };

function FilterGroup({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  return (
    <div
      role="group"
      aria-labelledby={id}
      className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-2"
    >
      <span id={id} className="font-pixel text-[0.6rem] leading-snug whitespace-nowrap text-muted">
        {label}
      </span>
      <div className="flex min-w-0 flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

const categories = ['all', ...PLACE_CATEGORIES] as const;
const hours = [
  ['any', 'Any Time'],
  ['now', 'Open Now'],
  [PRESET_3AM, 'Open at 3 AM'],
] as const;

export default function FilterBar({
  filters,
  update,
  clearFilters,
  searchRef,
  editingTime,
  setEditingTime,
  className = '',
}: FilterBarProps) {
  const panelId = useId();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { q, category, maxPrice, minRating, time } = filters;
  const active = countActiveFilters(filters);
  const custom = editingTime || !hours.some(([value]) => value === time);

  function select<K extends keyof PlaceFilters>(key: K, value: PlaceFilters[K]) {
    playSfx('click');
    update(key, value);
  }

  function timePreset(value: string) {
    setEditingTime(false);
    select('time', value);
  }

  return (
    <section
      aria-label="Filter places"
      className={`filter-bar border-2 border-pixel bg-card p-3 sm:p-4 ${className}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <label className="eats-search flex min-h-11 min-w-0 flex-1 items-center gap-2 border-2 border-pixel bg-surface px-3">
          <svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 18 18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            className="shrink-0 text-muted"
          >
            <circle cx="7" cy="7" r="5.5" />
            <path d="m11 11 6 6" />
          </svg>
          <input
            ref={searchRef}
            type="search"
            aria-label="Search places by name, tags, or description"
            placeholder="Search"
            value={q}
            onChange={(event) => update('q', event.target.value)}
            className="min-w-0 flex-1 bg-transparent py-2 text-ink placeholder:text-muted focus-visible:outline-none"
          />
        </label>
        <button
          type="button"
          aria-expanded={mobileOpen}
          aria-controls={panelId}
          onClick={() => {
            playSfx('click');
            setMobileOpen(!mobileOpen);
          }}
          className="filter-pill filter-toggle font-pixel"
        >
          Filters
          {active > 0 && (
            <span
              className="filter-badge inline-grid h-5 min-w-5 place-items-center px-1"
              aria-label={`${active} active`}
            >
              {active}
            </span>
          )}
        </button>
        {active > 0 && (
          <button
            type="button"
            aria-label="Clear Filters"
            onClick={clearFilters}
            className="filter-pill filter-clear font-pixel"
          >
            Clear<span className="hidden sm:inline">Filters</span>
          </button>
        )}
      </div>
      <div
        id={panelId}
        className={`filter-panel mt-3 gap-3 border-t-2 border-dashed pt-3 ${mobileOpen ? 'grid' : 'hidden sm:grid'}`}
      >
        <FilterGroup label="Category">
          {categories.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={category === value}
              onClick={() => select('category', value)}
              className="filter-pill capitalize"
            >
              {value === 'all' ? 'All' : value}
            </button>
          ))}
        </FilterGroup>
        <div className="flex min-w-0 flex-wrap gap-x-5 gap-y-2.5">
          <FilterGroup label="Budget">
            {[...new Set([null, 50, 150, maxPrice])].map((value) => (
              <button
                key={value ?? 'all'}
                type="button"
                aria-pressed={maxPrice === value}
                onClick={() => select('maxPrice', maxPrice === value ? null : value)}
                className="filter-pill"
              >
                {value === null ? 'All' : value === 0 ? 'Free' : `Up to ₹${value}`}
              </button>
            ))}
          </FilterGroup>
          <FilterGroup label="Rating">
            {[...new Set([null, 3, 4, minRating])].map((value) => (
              <button
                key={value ?? 'any'}
                type="button"
                aria-pressed={minRating === value}
                onClick={() => select('minRating', minRating === value ? null : value)}
                className="filter-pill"
              >
                {value === null ? 'Any' : `${value}+`}
              </button>
            ))}
          </FilterGroup>
          <FilterGroup label="Hours (IST)">
            {hours.map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={!custom && time === value}
                onClick={() => timePreset(value)}
                className="filter-pill"
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={custom}
              aria-expanded={custom}
              onClick={() => {
                setEditingTime(!custom);
                select('time', 'any');
              }}
              className="filter-pill"
            >
              Custom Time
            </button>
          </FilterGroup>
        </div>
        {custom && (
          <TimePicker
            className="pt-1"
            label="Custom time (IST)"
            value={time === 'any' ? '' : time}
            onChange={(value) => {
              setEditingTime(true);
              select('time', value || 'any');
            }}
            helperText="24-hour IST time (e.g. 03:00 or 21:30)"
          />
        )}
      </div>
    </section>
  );
}
