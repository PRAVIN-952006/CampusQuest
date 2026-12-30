// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const authMocks = vi.hoisted(() => ({
  getAuthConfig: vi.fn(),
  getCurrentUser: vi.fn(),
  getAuthProviders: vi.fn(),
  devLogin: vi.fn(),
  logout: vi.fn(),
  oauthLoginUrl: vi.fn(),
}));

vi.mock('./lib/auth', () => authMocks);

vi.mock('leaflet', () => ({
  default: { divIcon: (options: unknown) => options },
}));

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children?: React.ReactNode }) => (
    <div>{children}</div>
  ),
  TileLayer: () => null,
  Marker: ({ children }: { children?: React.ReactNode }) => (
    <div>{children}</div>
  ),
  Popup: ({ children }: { children?: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

import App from './App';

describe('App session restoration', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();

    authMocks.getAuthConfig.mockResolvedValue({ devAuth: false });
    authMocks.getAuthProviders.mockResolvedValue({
      github: true,
      google: false,
    });
    authMocks.getCurrentUser.mockResolvedValue({
      id: 'user-1',
      email: 'student@example.com',
      username: 'teststudent',
      displayName: 'Test Student',
      avatarUrl: null,
      role: 'student',
    });
  });

  it('preserves a valid session when auth configuration fails', async () => {
    authMocks.getAuthConfig.mockRejectedValue(
      new Error('Configuration request failed'),
    );

    render(<App initialPath="/explore" />);

    expect(
      await screen.findByRole('button', { name: 'Logout' }),
    ).toBeTruthy();

    expect(screen.queryByRole('alert')).toBeNull();
  });
});
