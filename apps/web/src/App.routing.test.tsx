// @vitest-environment jsdom
import { cleanup, render, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('leaflet', () => ({
  default: {
    divIcon: (options: unknown) => options,
  },
}));

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  TileLayer: () => null,
  Marker: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  Popup: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
}));

import App from './App';

describe('App admin redirect guard', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith('/me')) {
          return new Response(null, { status: 401 });
        }
        if (url.endsWith('/config')) {
          return new Response(JSON.stringify({ devAuth: false }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response(JSON.stringify({ github: false, google: false }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }),
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it.each(['/admin', '/admin/', '/admin/pending'])(
    'redirects non-moderator path %s to /explore',
    async (path) => {
      window.history.replaceState(null, '', path);
      render(<App initialRole="student" />);

      await waitFor(() => {
        expect(window.location.pathname).toBe('/explore');
      });
    },
  );

  it.each(['/administrator', '/admin-guide'])(
    'does not treat non-admin prefix path %s as /admin',
    async (path) => {
      window.history.replaceState(null, '', path);
      const replaceSpy = vi.spyOn(window.history, 'replaceState');
      render(<App initialRole="student" />);

      await waitFor(() => {
        expect(document.body.textContent).not.toContain('Restoring session...');
      });

      expect(window.location.pathname).toBe(path);
      expect(replaceSpy).not.toHaveBeenCalled();
    },
  );
});
