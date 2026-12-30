// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { PLACE_CATEGORIES } from '@campusquest/shared';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatPriceRange, getPlaceStatus, mockPlaces } from '../../lib/mockPlaces';
import {
  CAMPUS_VIEW,
  CATEGORY_MARKER_META,
  JHALWA_GATE_VIEW,
  MAP_MAX_ZOOM,
  MAP_MIN_ZOOM,
  QUICK_JUMP_TARGETS,
  buildCategoryMarkerHtml,
  escapeHtml,
  getMappablePlaces,
  getMarkerAriaLabel,
  hasValidCoordinates,
} from './mapHelpers';

describe('CategoryMarker helpers', () => {
  it('defines distinct colors and pixel icon paths for all five categories', () => {
    expect(PLACE_CATEGORIES).toHaveLength(5);

    const colors = PLACE_CATEGORIES.map((category) => CATEGORY_MARKER_META[category].color);
    const icons = PLACE_CATEGORIES.map((category) => CATEGORY_MARKER_META[category].iconPath);

    expect(new Set(colors).size).toBe(5);
    expect(new Set(icons).size).toBe(5);
  });

  it('builds distinct marker HTML with an accessible aria-label', () => {
    const htmlList = PLACE_CATEGORIES.map((category) =>
      buildCategoryMarkerHtml(category, `Test spot (${category})`),
    );

    expect(new Set(htmlList).size).toBe(5);

    for (const [index, category] of PLACE_CATEGORIES.entries()) {
      const html = htmlList[index];
      expect(html).toContain(`data-place-category="${category}"`);
      expect(html).toContain(CATEGORY_MARKER_META[category].color);
      expect(html).toContain(`aria-label="Test spot (${category})"`);
      expect(html).toContain('role="img"');
    }
  });

  it('escapes HTML characters in marker aria-labels', () => {
    expect(escapeHtml('BH-1 "Nescafe" & <Night> \'Canteen\'')).toBe(
      'BH-1 &quot;Nescafe&quot; &amp; &lt;Night&gt; &#39;Canteen&#39;',
    );

    const html = buildCategoryMarkerHtml('food', 'BH-1 & Night <Cafe>');
    expect(html).toContain('aria-label="BH-1 &amp; Night &lt;Cafe&gt;"');
    expect(html).not.toContain('<Cafe>');
  });

  it('formats marker aria-labels using the place name and category label', () => {
    const canteen = mockPlaces.find((place) => place.slug === 'bh1-nescafe-night-canteen');
    expect(canteen).toBeDefined();
    expect(getMarkerAriaLabel(canteen!)).toBe('BH-1 Nescafe & Night Canteen (Food)');
  });
});

describe('Map places and quick-jump helpers', () => {
  it('keeps all valid mockPlaces and covers every category', () => {
    const mappable = getMappablePlaces(mockPlaces);
    expect(mappable).toHaveLength(mockPlaces.length);

    const categoriesPresent = new Set(mappable.map((place) => place.category));
    for (const category of PLACE_CATEGORIES) {
      expect(categoriesPresent.has(category)).toBe(true);
    }

    for (const place of mappable) {
      expect(typeof formatPriceRange(place)).toBe('string');
      expect(['Open', 'Closed', 'Hours unlisted']).toContain(getPlaceStatus(place));
    }
  });

  it('filters out invalid or out-of-range coordinates', () => {
    expect(hasValidCoordinates({ latitude: 25.4294, longitude: 81.7702 })).toBe(true);
    expect(hasValidCoordinates({ latitude: Number.NaN, longitude: 81.7702 })).toBe(false);
    expect(hasValidCoordinates({ latitude: 25.4294, longitude: Number.POSITIVE_INFINITY })).toBe(
      false,
    );
    expect(hasValidCoordinates({ latitude: 95, longitude: 81.7702 })).toBe(false);
    expect(hasValidCoordinates({ latitude: 25.4294, longitude: -181 })).toBe(false);
  });

  it('provides Campus and Jhalwa Gate quick-jump views within zoom limits', () => {
    expect(QUICK_JUMP_TARGETS.map((target) => target.label)).toEqual(['Campus', 'Jhalwa Gate']);
    expect(CAMPUS_VIEW.lat).toBe(25.4294);
    expect(CAMPUS_VIEW.lng).toBe(81.7702);
    expect(JHALWA_GATE_VIEW.lat).toBeCloseTo(25.43306, 5);
    expect(JHALWA_GATE_VIEW.lng).toBeCloseTo(81.76978, 5);

    for (const target of QUICK_JUMP_TARGETS) {
      expect(target.zoom).toBeGreaterThanOrEqual(MAP_MIN_ZOOM);
      expect(target.zoom).toBeLessThanOrEqual(MAP_MAX_ZOOM);
    }
  });
});

const leafletMarkerState = vi.hoisted(() => ({
  element: null as HTMLElement | null,
  lastIcon: undefined as unknown,
  mounted: false,
}));

vi.mock('leaflet', () => ({
  default: {
    divIcon: (options: unknown) => ({ ...(options as object) }),
  },
}));

vi.mock('react-leaflet', () => {
  const React = require('react') as typeof import('react');

  const Marker = React.forwardRef(function MockMarker(
    {
      icon,
      title,
      eventHandlers,
      children,
    }: {
      icon: unknown;
      title?: string;
      eventHandlers?: { add?: (event: { target: { getElement: () => HTMLElement | null } }) => void };
      children?: ReactNode;
    },
    ref: React.Ref<{ getElement: () => HTMLElement | null }>,
  ) {
    const hostRef = React.useRef<HTMLDivElement | null>(null);

    const api = React.useMemo(
      () => ({
        getElement: () => leafletMarkerState.element,
      }),
      [],
    );

    React.useImperativeHandle(ref, () => api, [api]);

    React.useLayoutEffect(() => {
      const host = hostRef.current;
      if (!host) return;

      // Mirror Leaflet Marker.setIcon(): replacing the icon swaps out the DOM node without re-firing `add`.
      if (!leafletMarkerState.mounted || leafletMarkerState.lastIcon !== icon) {
        host.innerHTML = '';
        const node = document.createElement('div');
        node.className = 'leaflet-marker-icon campus-marker';
        host.appendChild(node);
        leafletMarkerState.element = node;
        leafletMarkerState.lastIcon = icon;
      }

      if (leafletMarkerState.element && title !== undefined) {
        leafletMarkerState.element.setAttribute('title', title);
      }

      if (!leafletMarkerState.mounted) {
        leafletMarkerState.mounted = true;
        eventHandlers?.add?.({ target: api });
      }
    });

    return (
      <div>
        <div ref={hostRef} />
        {children}
      </div>
    );
  });

  return {
    Marker,
    Popup: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  };
});

import CategoryMarker from './CategoryMarker';

afterEach(() => {
  cleanup();
  leafletMarkerState.element = null;
  leafletMarkerState.lastIcon = undefined;
  leafletMarkerState.mounted = false;
});

describe('CategoryMarker accessibility label sync', () => {
  it('keeps the marker aria-label synchronized when place name or category updates', () => {
    const basePlace = mockPlaces[0]!;
    const onSelectPlace = vi.fn();

    const { rerender } = render(<CategoryMarker place={basePlace} onSelectPlace={onSelectPlace} />);
    expect(leafletMarkerState.element?.getAttribute('aria-label')).toBe(
      getMarkerAriaLabel(basePlace),
    );

    const renamed = { ...basePlace, name: 'Updated Night Canteen' };
    rerender(<CategoryMarker place={renamed} onSelectPlace={onSelectPlace} />);
    expect(leafletMarkerState.element?.getAttribute('aria-label')).toBe(
      'Updated Night Canteen (Food)',
    );

    const recategorized = { ...renamed, category: 'study' as const };
    rerender(<CategoryMarker place={recategorized} onSelectPlace={onSelectPlace} />);
    expect(leafletMarkerState.element?.getAttribute('aria-label')).toBe(
      'Updated Night Canteen (Study)',
    );
  });
});
