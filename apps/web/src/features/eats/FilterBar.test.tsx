// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import App from '../../App';

vi.mock(import('../../lib/audio'), async (importOriginal) => ({
  ...(await importOriginal()),
  playSfx: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  history.replaceState(null, '', '/');
});

it('keeps filtered places in sync across Eats, Map, reload and reset', async () => {
  vi.stubGlobal('scrollTo', vi.fn());
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
  history.replaceState(null, '', '/eats?category=food');
  const user = userEvent.setup();
  const app = render(<App />);
  const length = history.length;
  await user.click(screen.getByRole('button', { name: 'Open at 3 AM' }));
  expect(history.length).toBe(length);
  expect(screen.getByText('1 place')).toBeTruthy();
  await user.click(screen.getByRole('link', { name: 'Map' }));
  expect(location.pathname).toBe('/map');
  expect(new URLSearchParams(location.search).get('time')).toBe('03:00');
  expect(document.querySelectorAll('.campus-marker')).toHaveLength(1);
  app.unmount();
  render(<App />);
  expect(document.querySelectorAll('.campus-marker')).toHaveLength(1);
  await user.type(screen.getByRole('searchbox'), 'library');
  expect(screen.getByText('No pins here')).toBeTruthy();
  await user.click(screen.getByRole('link', { name: 'Eats' }));
  expect(screen.getByText('No matching places')).toBeTruthy();
  await user.click(screen.getByRole('button', { name: 'Clear Filters' }));
  expect(location.search).toBe('');
  expect(screen.getByText('7 places')).toBeTruthy();
});
