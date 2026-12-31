// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it } from 'vitest';
import EatsPage from './EatsPage';

afterEach(cleanup);

it('returns focus to search when the empty-state reset button disappears', async () => {
  const user = userEvent.setup();
  render(<EatsPage />);
  const search = screen.getByRole('searchbox');
  await user.type(search, 'zzzzz');
  const emptyState = screen.getByRole('region', { name: 'No food spots found' });
  within(emptyState).getByRole('button', { name: 'Clear Filters' }).focus();
  await user.keyboard('{Enter}');

  expect(document.activeElement).toBe(search);
  await user.keyboard('chai');
  expect(screen.getByRole('status').textContent).toBe('1 place');
  expect(screen.getByText(/Jhalwa Chauraha Chai/)).toBeTruthy();
});
