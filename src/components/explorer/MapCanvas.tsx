import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LocateFixed, MapPinOff } from 'lucide-react';
import type {
  GeoJSONSource,
  Map as MapLibreMap,
  Marker as MapLibreMarker,
} from 'maplibre-gl';
import { useMode } from '../../contexts/ModeContext';
import { prefersReducedMotion } from '../../lib/spring';
import type { Corridor, ExplorerMode, SocietyWithConfigs } from '../../types/explorer';

const GURGAON_CENTER: [number, number] = [77.022, 28.442];
const GURGAON_DEFAULT_ZOOM = 11.35;
const PILL_ZOOM_THRESHOLD = 11.8;

const LIGHT_STYLES = [
  'https://tiles.openfreemap.org/styles/positron',
  'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
] as const;

const DARK_STYLES = [
  'https://tiles.openfreemap.org/styles/dark',
  'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
] as const;

const CORRIDOR_ANCHORS: Record<Corridor, { center: [number, number]; zoom: number; short: string }> = {
  'Golf Course Road': { center: [77.095, 28.452], zoom: 13.0, short: 'GCR' },
  'Golf Course Extension Road': { center: [77.078, 28.409], zoom: 12.8, short: 'GCR Ext' },
  'Dwarka Expressway': { center: [76.995, 28.498], zoom: 12.6, short: 'Dwarka Exp' },
  SPR: { center: [77.028, 28.404], zoom: 12.9, short: 'SPR' },
  'Sohna Road': { center: [77.043, 28.414], zoom: 12.8, short: 'Sohna Rd' },
  'New Gurgaon': { center: [76.942, 28.396], zoom: 12.6, short: 'New GGN' },
};

export interface MapCanvasProps {
  societies: SocietyWithConfigs[];
  mode: ExplorerMode;
  focusId: string | null;
  shortlistIds: string[];
  onSelectSociety: (societyId: string) => void;
}

function formatPillPrice(society: SocietyWithConfigs, mode: ExplorerMode): string {
  const configs = society.configs ?? [];
  if (configs.length === 0) return 'On Req';

  if (mode === 'rent') {
    const mins = configs.map((c) => c.rent_min_k).filter((n) => n > 0);
    if (mins.length === 0) return 'On Req';
    const minK = Math.min(...mins);
    return minK >= 100
      ? `₹${(minK / 100).toFixed(1).replace(/\.0$/, '')}L`
      : `₹${Math.round(minK)}K`;
  }

  const mins = configs.map((c) => c.buy_min_cr).filter((n) => n > 0);
  if (mins.length === 0) return 'On Req';
  const minCr = Math.min(...mins);
  return `₹${minCr.toFixed(1).replace(/\.0$/, '')} Cr`;
}

function readTokenRgb(varName: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback;
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue(varName)
    .trim();
  return raw ? `rgb(${raw.split(/\s+/).join(', ')})` : fallback;
}

type GeoJsonFeatureCollection = Parameters<GeoJSONSource['setData']>[0];

function buildGeoJson(
  societies: SocietyWithConfigs[],
): GeoJsonFeatureCollection {
  return {
    type: 'FeatureCollection',
    features: societies.map((s) => ({
      type: 'Feature',
      id: s.id,
      properties: {
        id: s.id,
        name: s.name,
        hasActive: s.has_active_inventory ? 1 : 0,
      },
      geometry: {
        type: 'Point',
        coordinates: [s.lng, s.lat],
      },
    })),
  };
}

export function MapCanvas({
  societies,
  mode,
  focusId,
  shortlistIds,
  onSelectSociety,
}: MapCanvasProps) {
  const { mode: themeMode } = useMode();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const mapLibreModuleRef = useRef<typeof import('maplibre-gl') | null>(null);
  const domMarkersRef = useRef<Map<string, MapLibreMarker>>(new Map());
  const styleAttemptRef = useRef(0);
  const activeStyleListRef = useRef<readonly string[]>(LIGHT_STYLES);
  const initialThemeModeRef = useRef(themeMode);
  const prevThemeModeRef = useRef(themeMode);

  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(GURGAON_DEFAULT_ZOOM);
  const [boundsNonce, setBoundsNonce] = useState(0);

  const shortlistSet = useMemo(() => new Set(shortlistIds), [shortlistIds]);
  const societiesRef = useRef(societies);
  societiesRef.current = societies;

  const onSelectRef = useRef(onSelectSociety);
  onSelectRef.current = onSelectSociety;

  const syncGeoJsonAndLayers = useCallback((map: MapLibreMap) => {
    const accentColor = readTokenRgb('--accent', 'rgb(4, 120, 87)');
    const surfaceColor = readTokenRgb('--surface', 'rgb(255, 255, 255)');
    const inkColor = readTokenRgb('--ink', 'rgb(15, 23, 42)');

    // Hide distracting commercial POIs so society markers stay calm
    const style = map.getStyle();
    if (style?.layers) {
      for (const layer of style.layers) {
        if (
          layer.type === 'symbol' &&
          /poi|shop|amenity|restaurant|cafe|hotel/i.test(layer.id)
        ) {
          map.setLayoutProperty(layer.id, 'visibility', 'none');
        }
      }
    }

    const existingSource = map.getSource('societies-source') as
      | GeoJSONSource
      | undefined;

    if (!existingSource) {
      map.addSource('societies-source', {
        type: 'geojson',
        data: buildGeoJson(societiesRef.current),
        cluster: true,
        clusterMaxZoom: 11,
        clusterRadius: 46,
      });

      map.addLayer({
        id: 'society-clusters',
        type: 'circle',
        source: 'societies-source',
        filter: ['has', 'point_count'],
        maxzoom: PILL_ZOOM_THRESHOLD,
        paint: {
          'circle-color': accentColor,
          'circle-radius': ['step', ['get', 'point_count'], 18, 10, 22, 25, 26],
          'circle-stroke-width': 2,
          'circle-stroke-color': surfaceColor,
        },
      });

      map.addLayer({
        id: 'society-cluster-count',
        type: 'symbol',
        source: 'societies-source',
        filter: ['has', 'point_count'],
        maxzoom: PILL_ZOOM_THRESHOLD,
        layout: {
          'text-field': '{point_count_abbreviated}',
          'text-size': 12,
          'text-font': ['Noto Sans Bold', 'Open Sans Bold', 'Arial Unicode MS Bold'],
        },
        paint: {
          'text-color': '#ffffff',
        },
      });

      map.addLayer({
        id: 'society-unclustered-dot',
        type: 'circle',
        source: 'societies-source',
        filter: ['!', ['has', 'point_count']],
        maxzoom: PILL_ZOOM_THRESHOLD,
        paint: {
          'circle-color': [
            'case',
            ['==', ['get', 'hasActive'], 1],
            accentColor,
            inkColor,
          ],
          'circle-radius': 6,
          'circle-stroke-width': 2,
          'circle-stroke-color': surfaceColor,
        },
      });

      map.on('click', 'society-clusters', (e) => {
        const features = map.queryRenderedFeatures(e.point, {
          layers: ['society-clusters'],
        });
        const feature = features[0];
        const clusterId = feature?.properties?.cluster_id as number | undefined;
        if (clusterId === undefined) return;
        const src = map.getSource('societies-source') as GeoJSONSource | undefined;
        if (!src) return;
        void src.getClusterExpansionZoom(clusterId).then((zoom) => {
          const geom = feature.geometry;
          if (geom.type !== 'Point') return;
          map.easeTo({
            center: geom.coordinates as [number, number],
            zoom: Math.max(zoom + 0.4, PILL_ZOOM_THRESHOLD + 0.3),
            duration: prefersReducedMotion() ? 0 : 450,
          });
        });
      });

      map.on('click', 'society-unclustered-dot', (e) => {
        const id = e.features?.[0]?.properties?.id as string | undefined;
        if (id) onSelectRef.current(id);
      });

      map.on('mouseenter', 'society-clusters', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'society-clusters', () => {
        map.getCanvas().style.cursor = '';
      });
      map.on('mouseenter', 'society-unclustered-dot', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'society-unclustered-dot', () => {
        map.getCanvas().style.cursor = '';
      });
    } else {
      existingSource.setData(buildGeoJson(societiesRef.current));
    }
  }, []);

  // Dynamically load maplibre-gl so the landing page never bundles it
  useEffect(() => {
    let cancelled = false;
    const container = containerRef.current;
    if (!container) return;

    activeStyleListRef.current =
      initialThemeModeRef.current === 'dark' ? DARK_STYLES : LIGHT_STYLES;
    styleAttemptRef.current = 0;

    async function initMap() {
      try {
        const [maplibre, workerUrlMod] = await Promise.all([
          import('maplibre-gl'),
          import('maplibre-gl/dist/maplibre-gl-worker.mjs?url'),
          import('maplibre-gl/dist/maplibre-gl.css'),
        ]);
        const targetEl = containerRef.current;
        if (cancelled || !targetEl) return;

        maplibre.setWorkerUrl(workerUrlMod.default);
        mapLibreModuleRef.current = maplibre;
        const initialStyle = activeStyleListRef.current[0];

        const map = new maplibre.Map({
          container: targetEl,
          style: initialStyle,
          center: GURGAON_CENTER,
          zoom: GURGAON_DEFAULT_ZOOM,
          minZoom: 9.8,
          maxZoom: 17,
          attributionControl: false,
        });

        map.addControl(
          new maplibre.AttributionControl({ compact: true }),
          'bottom-right',
        );

        map.on('style.load', () => {
          if (cancelled) return;
          syncGeoJsonAndLayers(map);
          setMapReady(true);
          setMapError(false);
          setZoomLevel(map.getZoom());
          setBoundsNonce((n) => n + 1);
        });

        map.on('moveend', () => {
          if (cancelled) return;
          setZoomLevel(map.getZoom());
          setBoundsNonce((n) => n + 1);
        });

        map.on('error', () => {
          if (cancelled) return;
          const nextAttempt = styleAttemptRef.current + 1;
          const styles = activeStyleListRef.current;
          if (nextAttempt < styles.length) {
            styleAttemptRef.current = nextAttempt;
            map.setStyle(styles[nextAttempt]);
          } else if (!map.isStyleLoaded()) {
            setMapError(true);
          }
        });

        mapRef.current = map;

        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(() => {
            map.resize();
          });
          resizeObserver.observe(targetEl);
        }
      } catch {
        if (!cancelled) setMapError(true);
      }
    }

    let resizeObserver: ResizeObserver | null = null;
    void initMap();

    const markers = domMarkersRef.current;

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      for (const m of markers.values()) {
        m.remove();
      }
      markers.clear();
      mapRef.current?.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, [syncGeoJsonAndLayers]);

  // Switch tile style cleanly when user toggles MoneyEstate dark/light mode
  useEffect(() => {
    if (prevThemeModeRef.current === themeMode) return;
    prevThemeModeRef.current = themeMode;
    const map = mapRef.current;
    if (!map) return;
    const styles = themeMode === 'dark' ? DARK_STYLES : LIGHT_STYLES;
    activeStyleListRef.current = styles;
    styleAttemptRef.current = 0;
    map.setStyle(styles[0]);
  }, [themeMode]);

  // Update GeoJSON data whenever filtered societies change
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const src = map.getSource('societies-source') as GeoJSONSource | undefined;
    if (src) {
      src.setData(buildGeoJson(societies));
    }
  }, [societies, mapReady]);

  // Fly/ease cleanly to focused society
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !focusId) return;
    const target = societies.find((s) => s.id === focusId);
    if (!target) return;

    map.easeTo({
      center: [target.lng, target.lat],
      zoom: Math.max(map.getZoom(), 13.1),
      duration: prefersReducedMotion() ? 0 : 480,
    });
  }, [focusId, societies, mapReady]);

  // Sync crisp DOM price pills when zoomed in >= 11.8 (or <= 14 filtered results)
  useEffect(() => {
    const map = mapRef.current;
    const maplibre = mapLibreModuleRef.current;
    if (!map || !maplibre || !mapReady) return;

    const showPills =
      zoomLevel >= PILL_ZOOM_THRESHOLD || societies.length <= 14;
    const bounds = map.getBounds();

    const visibleIds = new Set<string>();
    const toRender = showPills
      ? societies.filter(
          (s) =>
            s.id === focusId ||
            bounds.contains([s.lng, s.lat]),
        )
      : societies.filter((s) => s.id === focusId);

    for (const s of toRender) {
      visibleIds.add(s.id);
    }

    // Remove markers no longer visible
    for (const [id, marker] of domMarkersRef.current.entries()) {
      if (!visibleIds.has(id)) {
        marker.remove();
        domMarkersRef.current.delete(id);
      }
    }

    // Create or refresh visible pills
    for (const society of toRender) {
      const existing = domMarkersRef.current.get(society.id);
      if (existing) {
        existing.remove();
      }

      const el = document.createElement('button');
      el.type = 'button';
      el.setAttribute('aria-label', `${society.name} (${formatPillPrice(society, mode)})`);

      const isFocused = society.id === focusId;
      const isShortlisted = shortlistSet.has(society.id);
      const isActive = society.has_active_inventory;

      el.className = [
        'apple-press relative inline-flex select-none items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums shadow-sm transition-transform',
        isActive
          ? 'border border-accent-hover bg-accent text-white'
          : 'border border-line bg-surface text-ink',
        isFocused
          ? 'z-[2] scale-105 ring-2 ring-accent ring-offset-2 ring-offset-surface'
          : 'z-[1]',
      ].join(' ');

      const priceSpan = document.createElement('span');
      priceSpan.textContent = formatPillPrice(society, mode);
      el.appendChild(priceSpan);

      if (isActive && society.active_units_count > 0) {
        const unitDot = document.createElement('span');
        unitDot.className = 'opacity-90 text-[10px] font-medium';
        unitDot.textContent = `· ${society.active_units_count}`;
        el.appendChild(unitDot);
      }

      if (isShortlisted) {
        const savedDot = document.createElement('span');
        savedDot.className =
          'absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-accent';
        el.appendChild(savedDot);
      }

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        onSelectRef.current(society.id);
      });

      const marker = new maplibre.Marker({ element: el, anchor: 'center' })
        .setLngLat([society.lng, society.lat])
        .addTo(map);

      domMarkersRef.current.set(society.id, marker);
    }
  }, [societies, mode, focusId, shortlistSet, zoomLevel, boundsNonce, mapReady]);

  const handleResetView = () => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({
      center: GURGAON_CENTER,
      zoom: GURGAON_DEFAULT_ZOOM,
      duration: prefersReducedMotion() ? 0 : 450,
    });
  };

  const handleJumpCorridor = (corridor: Corridor) => {
    const map = mapRef.current;
    if (!map) return;
    const anchor = CORRIDOR_ANCHORS[corridor];
    map.easeTo({
      center: anchor.center,
      zoom: anchor.zoom,
      duration: prefersReducedMotion() ? 0 : 450,
    });
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-subtle">
      <div ref={containerRef} className="h-full w-full" />

      {/* Initial Loading State */}
      {!mapReady && !mapError ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-subtle/80">
          <div className="rounded-full border border-line bg-surface px-4 py-2 text-xs font-medium text-muted shadow-sm">
            Loading Gurgaon map…
          </div>
        </div>
      ) : null}

      {/* Tile / WebGL Error Fallback */}
      {mapError ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-subtle p-6 text-center">
          <div className="apple-card max-w-sm p-6">
            <MapPinOff className="mx-auto h-7 w-7 text-muted" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-ink">
              Interactive map unavailable
            </p>
            <p className="mt-1 text-xs text-muted">
              Full society list, room reality checks, and cost calculators remain active.
            </p>
          </div>
        </div>
      ) : null}

      {/* Top Floating Corridor Jump & Reset Controls */}
      {!mapError ? (
        <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex items-start justify-between gap-2">
          <div className="pointer-events-auto flex max-w-[calc(100%-92px)] gap-1.5 overflow-x-auto pb-1 pr-4 [mask-image:linear-gradient(to_right,black_85%,transparent)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {(Object.keys(CORRIDOR_ANCHORS) as Corridor[]).map((corridor) => (
              <button
                key={corridor}
                type="button"
                onClick={() => handleJumpCorridor(corridor)}
                className="apple-press shrink-0 select-none rounded-full border border-line bg-surface/95 px-2.5 py-1 text-xs font-medium text-ink shadow-sm backdrop-blur-sm [@media(hover:hover)_and_(pointer:fine)]:hover:border-accent/40 [@media(hover:hover)_and_(pointer:fine)]:hover:text-accent"
              >
                {CORRIDOR_ANCHORS[corridor].short}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleResetView}
            title="Reset Gurgaon view"
            className="apple-press pointer-events-auto inline-flex shrink-0 select-none items-center gap-1 rounded-full border border-line bg-surface/95 px-2.5 py-1 text-xs font-semibold text-ink shadow-sm backdrop-blur-sm"
          >
            <LocateFixed className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      ) : null}

      {/* Subtle Bottom-Left Legend (Desktop/Tablet) */}
      {!mapError ? (
        <div className="pointer-events-none absolute bottom-4 left-3 z-10 hidden items-center gap-3 rounded-full border border-line bg-surface/95 px-3 py-1.5 text-[11px] font-medium text-muted shadow-sm backdrop-blur-sm md:inline-flex">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-accent" />
            <span>Active MoneyEstate Units</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-line bg-surface" />
            <span>Starting Price</span>
          </span>
        </div>
      ) : null}
    </div>
  );
}
