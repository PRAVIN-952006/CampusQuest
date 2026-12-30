import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  devLogin,
  getAuthConfig,
  getAuthProviders,
  getCurrentUser,
  logout,
  oauthLoginUrl,
  type AuthUser,
} from './auth';

const sampleUser: AuthUser = {
  id: 'user-1',
  email: 'student@iiita.ac.in',
  username: 'pravin',
  displayName: 'Pravin',
  avatarUrl: null,
  role: 'student',
};

function mockJsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('auth helpers', () => {
  it('builds OAuth login URLs for github and google', () => {
    expect(oauthLoginUrl('github')).toMatch(/\/api\/auth\/github$/);
    expect(oauthLoginUrl('google')).toMatch(/\/api\/auth\/google$/);
  });

  it('fetches auth config and providers with credentials included', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(mockJsonResponse({ devAuth: true }))
      .mockResolvedValueOnce(mockJsonResponse({ github: true, google: false }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(getAuthConfig()).resolves.toEqual({ devAuth: true });
    await expect(getAuthProviders()).resolves.toEqual({ github: true, google: false });

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      expect.stringMatching(/\/api\/auth\/config$/),
      expect.objectContaining({ credentials: 'include', cache: 'no-store' }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      expect.stringMatching(/\/api\/auth\/providers$/),
      expect.objectContaining({ credentials: 'include', cache: 'no-store' }),
    );
  });

  it('returns current user on 200, null on 401, and throws on other error statuses', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(mockJsonResponse({ user: sampleUser }, 200))
      .mockResolvedValueOnce(mockJsonResponse({}, 401))
      .mockResolvedValueOnce(mockJsonResponse({}, 503));
    vi.stubGlobal('fetch', fetchMock);

    await expect(getCurrentUser()).resolves.toEqual(sampleUser);
    await expect(getCurrentUser()).resolves.toBeNull();
    await expect(getCurrentUser()).rejects.toThrow('Unable to restore session');
  });

  it('posts role payload for devLogin and propagates non-OK errors', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(mockJsonResponse({ user: { ...sampleUser, role: 'moderator' } }, 200))
      .mockResolvedValueOnce(mockJsonResponse({}, 403));
    vi.stubGlobal('fetch', fetchMock);

    const mod = await devLogin('moderator');
    expect(mod.role).toBe('moderator');
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      expect.stringMatching(/\/api\/auth\/dev-login$/),
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'moderator' }),
      }),
    );

    await expect(devLogin('student')).rejects.toThrow('Authentication request failed (403)');
  });

  it('posts to /logout and throws when server rejects', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(mockJsonResponse({ success: true }, 200))
      .mockResolvedValueOnce(mockJsonResponse({}, 500));
    vi.stubGlobal('fetch', fetchMock);

    await expect(logout()).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      expect.stringMatching(/\/api\/auth\/logout$/),
      expect.objectContaining({ method: 'POST', credentials: 'include' }),
    );
    await expect(logout()).rejects.toThrow('Authentication request failed (500)');
  });
});
