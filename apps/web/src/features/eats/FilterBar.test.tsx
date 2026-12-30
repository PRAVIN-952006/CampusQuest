// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const sfxMock = vi.hoisted(() => ({
  playSfx: vi.fn(),
  isMuted: vi.fn(() => false),
  setMuted: vi.fn(),
}));

vi.mock('../../lib/audio', () => sfxMock);

vi.mock('leaflet', () => ({
  default: {
    divIcon: (options: unknown) => options,
  },
}));

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children?: ReactNode }) => (
    <div data-testid="mock-map">{children}</div>
  ),
  TileLayer: () => null,
  Marker: ({ children }: { children?: ReactNode }) => <div data-testid="mock-pin">{children}</div>,
  Popup: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
}));

vi.mock('../../lib/auth', () => ({
  getAuthConfig: vi.fn(async () => ({ devAuth: false })),
  getCurrentUser: vi.fn(async () => null),
  getAuthProviders: vi.fn(async () => ({ github: false, google: false })),
  devLogin: vi.fn(),
  logout: vi.fn(),
  oauthLoginUrl: vi.fn(() => '/auth'),
}));

import App from '../../App';
import { mockPlaces } from '../../lib/mockPlaces';
import EatsPage from './EatsPage';
import FilterBar from './FilterBar';
import { DEFAULT_PLACE_FILTERS } from './usePlaceFilters';

describe('FilterBar & Eats/Map integration', () => {
  beforeEach(() => {
    sfxMock.playSfx.mockClear();
    window.history.replaceState(null, '', '/eats');
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    cleanup();
  });

  it('triggers callbacks and click sfx across controls and mobile toggle', async () => {
    const user = userEvent.setup();
    const onQueryChange = vi.fn();
    const onCategoryChange = vi.fn();
    const onMaxPriceChange = vi.fn();
    const onMinRatingChange = vi.fn();
    const onTimeChange = vi.fn();
    const onClearFilters = vi.fn();

    render(
      <FilterBar
        idPrefix="test"
        filters={{ ...DEFAULT_PLACE_FILTERS, category: 'food' }}
        activeFilterCount={1}
        onQueryChange={onQueryChange}
        onCategoryChange={onCategoryChange}
        onMaxPriceChange={onMaxPriceChange}
        onMinRatingChange={onMinRatingChange}
        onTimeChange={onTimeChange}
        onClearFilters={onClearFilters}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'study' }));
    expect(onCategoryChange).toHaveBeenCalledWith('study');

    await user.click(screen.getByRole('button', { name: 'Under ₹50' }));
    expect(onMaxPriceChange).toHaveBeenCalledWith(50);

    await user.click(screen.getByRole('button', { name: '4+' }));
    expect(onMinRatingChange).toHaveBeenCalledWith(4);

    await user.click(screen.getByRole('button', { name: 'Open at 3 AM' }));
    expect(onTimeChange).toHaveBeenCalledWith('03:00');

    const mobileToggle = screen.getByRole('button', { name: /^Filters/i });
    expect(mobileToggle.getAttribute('aria-expanded')).toBe('false');
    await user.click(mobileToggle);
    expect(mobileToggle.getAttribute('aria-expanded')).toBe('true');

    await user.click(screen.getByRole('button', { name: 'Clear Filters' }));
    expect(onClearFilters).toHaveBeenCalledTimes(1);

    expect(sfxMock.playSfx).toHaveBeenCalledWith('click');
    expect(sfxMock.playSfx.mock.calls.length).toBeGreaterThanOrEqual(6);
  });

  it('opens custom TimePicker and emits validated 24-hour time', async () => {
    const user = userEvent.setup();
    const onTimeChange = vi.fn();

    render(
      <FilterBar
        idPrefix="time-test"
        filters={DEFAULT_PLACE_FILTERS}
        activeFilterCount={0}
        onQueryChange={vi.fn()}
        onCategoryChange={vi.fn()}
        onMaxPriceChange={vi.fn()}
        onMinRatingChange={vi.fn()}
        onTimeChange={onTimeChange}
        onClearFilters={vi.fn()}
      />,
    );

    expect(screen.queryByRole('button', { name: 'Clear Filters' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Custom Time' }));
    const hoursInput = screen.getByLabelText('Custom time (IST) hours');
    const minutesInput = screen.getByLabelText('Custom time (IST) minutes');

    await user.type(hoursInput, '21');
    await user.type(minutesInput, '30');

    expect(onTimeChange).toHaveBeenCalledWith('21:30');
  });

  it('replaces old Eats controls, shows EmptyStateCard on zero matches, and resets cleanly', async () => {
    const user = userEvent.setup();
    render(<EatsPage />);

    // Only one search box (no stacked duplicate search bars)
    expect(screen.getAllByRole('searchbox')).toHaveLength(1);
    expect(screen.getByRole('status').textContent).toContain(`${mockPlaces.length} places`);

    await user.type(screen.getByRole('searchbox'), 'nonexistent-place-xyz');
    expect(screen.getByText('No food spots found')).toBeTruthy();

    const clearButtons = screen.getAllByRole('button', { name: 'Clear Filters' });
    await user.click(clearButtons[clearButtons.length - 1]!);

    expect(screen.getByRole('status').textContent).toContain(`${mockPlaces.length} places`);
    expect(window.location.search).toBe('');
  });

  it('keeps active filters synced when switching between Eats and Map tabs', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/eats');

    render(<App />);

    // Turn on "Open at 3 AM" and "food" on Eats
    await user.click(screen.getByRole('button', { name: 'food' }));
    await user.click(screen.getByRole('button', { name: 'Open at 3 AM' }));

    expect(window.location.search).toContain('category=food');
    expect(window.location.search).toContain('time=03%3A00');
    expect(screen.getByText('BH-1 Nescafe & Night Canteen')).toBeTruthy();
    expect(screen.queryByText('Jhalwa Chauraha Chai & Samosa Corner')).toBeNull();

    // Switch to Map via Navbar
    const nav = screen.getByRole('navigation', { name: 'Primary navigation' });
    await user.click(within(nav).getByRole('link', { name: 'Map' }));

    expect(window.location.pathname).toBe('/map');
    expect(window.location.search).toContain('category=food');
    expect(window.location.search).toContain('time=03%3A00');

    // MapPage should show only the 1 matching overnight food pin
    expect(screen.getByRole('button', { name: 'Open at 3 AM' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(screen.getAllByTestId('mock-pin')).toHaveLength(1);
    expect(screen.getByRole('status').textContent).toContain('1 pin');

    // Navigating away to Explore drops filter query params cleanly
    await user.click(within(nav).getByRole('link', { name: 'Explore' }));
    expect(window.location.pathname).toBe('/explore');
    expect(window.location.search).toBe('');
  });

  it('shows EmptyStateCard on MapPage when 0 pins match and restores all pins on Clear Filters', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/map?q=nonexistent-pin-xyz');

    render(<App />);

    expect(screen.getByText(/0 pins/i)).toBeTruthy();
    expect(screen.queryAllByTestId('mock-pin')).toHaveLength(0);

    const clearButtons = screen.getAllByRole('button', { name: 'Clear Filters' });
    await user.click(clearButtons[clearButtons.length - 1]!);

    expect(window.location.search).toBe('');
    expect(screen.getAllByTestId('mock-pin').length).toBeGreaterThan(0);
  });

  it('renders custom URL budget and rating pills and clears them when clicked', async () => {
    const user = userEvent.setup();
    const onMaxPriceChange = vi.fn();
    const onMinRatingChange = vi.fn();

    render(
      <FilterBar
        idPrefix="custom-pills"
        filters={{ ...DEFAULT_PLACE_FILTERS, maxPrice: 75, minRating: 3.5 }}
        activeFilterCount={2}
        onQueryChange={vi.fn()}
        onCategoryChange={vi.fn()}
        onMaxPriceChange={onMaxPriceChange}
        onMinRatingChange={onMinRatingChange}
        onTimeChange={vi.fn()}
        onClearFilters={vi.fn()}
      />,
    );

    const customPrice = screen.getByRole('button', { name: 'Under ₹75' });
    const customRating = screen.getByRole('button', { name: '3.5+' });
    expect(customPrice.getAttribute('aria-pressed')).toBe('true');
    expect(customRating.getAttribute('aria-pressed')).toBe('true');

    await user.click(customPrice);
    await user.click(customRating);

    expect(onMaxPriceChange).toHaveBeenCalledWith(null);
    expect(onMinRatingChange).toHaveBeenCalledWith(null);
  });
});
