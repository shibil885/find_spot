/**
 * FindSpot — Map Service
 * Wrapper around MapLibre GL JS for isolation and testability
 */

import { Injectable, NgZone, inject } from '@angular/core';
import { BehaviorSubject, Observable, fromEvent, map, filter, takeUntil, Subject } from 'rxjs';
import * as maplibregl from 'maplibre-gl';
// CSS imported in styles.scss

import { MapMarkerData, MapViewport, Category, CommunitySignal } from '../types';

export interface MapConfig {
  container: HTMLElement;
  styleUrl: string;
  center: [number, number];
  zoom: number;
}

export interface MarkerClickEvent {
  marker: MapMarkerData;
  originalEvent: maplibregl.MapMouseEvent;
}

@Injectable({ providedIn: 'root' })
export class MapService {
  private readonly ngZone = inject(NgZone);

  private map: maplibregl.Map | null = null;
  private markers: Map<string, maplibregl.Marker> = new Map();
  private popup: maplibregl.Popup | null = null;

  // State subjects
  private readonly viewport$ = new BehaviorSubject<MapViewport | null>(null);
  private readonly click$ = new Subject<MarkerClickEvent>();
  private readonly load$ = new Subject<void>();
  private readonly error$ = new Subject<string>();

  readonly viewport = this.viewport$.asObservable();
  readonly onMarkerClick = this.click$.asObservable();
  readonly onLoad = this.load$.asObservable();
  readonly onError = this.error$.asObservable();

  // Default center (Kozhikode)
  private readonly defaultCenter: [number, number] = [75.7804, 11.2588];
  private readonly defaultZoom = 13;

  // ─────────────────────────────────────────────────────────────────
  // INITIALIZATION
  // ─────────────────────────────────────────────────────────────────

  async initialize(config: Partial<MapConfig> = {}): Promise<maplibregl.Map> {
    if (this.map) {
      return this.map;
    }

    const container = config.container;
    if (!container) {
      throw new Error('Map container element is required');
    }

    const styleUrl = config.styleUrl || this.getDefaultStyleUrl();
    const center = config.center || this.defaultCenter;
    const zoom = config.zoom ?? this.defaultZoom;

    try {
      // Run outside Angular zone for performance
      this.map = await this.ngZone.runOutsideAngular(() => {
        const m = new maplibregl.Map({
          container,
          style: styleUrl,
          center,
          zoom,
          pitch: 0,
          bearing: 0,
          // antialias: true, // not in MapOptions type
          // preserveDrawingBuffer: true,
        });

        m.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
        m.addControl(new maplibregl.FullscreenControl(), 'top-right');

        // Attribution positioning
        m.on('load', () => {
          this.load$.next();
          this.updateViewport();
        });

        m.on('moveend', () => this.updateViewport());
        m.on('error', (e: maplibregl.ErrorEvent) => {
          console.error('[Map Error]', e.error);
          this.error$.next(e.error?.message || 'Map error occurred');
        });

        return m;
      });

      return this.map;
    } catch (error) {
      console.error('[Map Init Failed]', error);
      this.error$.next(error instanceof Error ? error.message : 'Failed to initialize map');
      throw error;
    }
  }

  private getDefaultStyleUrl(): string {
    // Use environment or fallback
    return (window as any).ENV?.MAP_STYLE_URL ||
      'https://demotiles.maplibre.org/style.json';
  }

  destroy(): void {
    this.markers.forEach(m => m.remove());
    this.markers.clear();
    this.popup?.remove();
    this.popup = null;

    if (this.map) {
      this.map.remove();
      this.map = null;
    }
  }

  // ─────────────────────────────────────────────────────────────────
  // VIEWPORT
  // ─────────────────────────────────────────────────────────────────

  private updateViewport(): void {
    if (!this.map) return;
    const center = this.map.getCenter();
    this.viewport$.next({
      lat: center.lat,
      lng: center.lng,
      zoom: this.map.getZoom(),
    });
  }

  getViewport(): MapViewport | null {
    return this.viewport$.value;
  }

  fitBounds(bounds: maplibregl.LngLatBoundsLike, options?: maplibregl.FitBoundsOptions): void {
    this.map?.fitBounds(bounds, { padding: 50, ...options });
  }

  setCenter(center: [number, number], zoom?: number): void {
    if (!this.map) return;
    this.map.jumpTo({ center, zoom: zoom ?? this.map.getZoom() });
  }

  flyTo(center: [number, number], zoom: number): void {
    this.map?.flyTo({ center, zoom, duration: 1500, essential: true });
  }

  // ─────────────────────────────────────────────────────────────────
  // MARKERS
  // ─────────────────────────────────────────────────────────────────

  addMarkers(markers: MapMarkerData[]): void {
    if (!this.map) return;

    markers.forEach(data => this.addMarker(data));
  }

  addMarker(data: MapMarkerData): void {
    if (!this.map) return;

    // Remove existing marker with same ID
    this.removeMarker(data.id);

    const el = this.createMarkerElement(data);

    const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
      .setLngLat([data.longitude, data.latitude])
      .addTo(this.map);

    // Click handler
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      this.click$.next({ marker: data, originalEvent: e as any });
    });

    this.markers.set(data.id, marker);
  }

  private createMarkerElement(data: MapMarkerData): HTMLElement {
    const el = document.createElement('div');
    el.className = 'findspot-marker';
    (el.dataset as any).markerId = data.id;

    const categoryColor = data.category.color || '#0d9488';
    const isVerified = data.communitySignal && data.communitySignal !== CommunitySignal.NONE;

    el.style.cssText = `
      width: 40px;
      height: 40px;
      cursor: pointer;
      transition: transform 0.15s ease-out;
      z-index: 100;
    `;

    el.innerHTML = `
      <svg width="40" height="40" viewBox="0 0 40 40" style="filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));">
        <!-- Pin shape -->
        <path
          d="M20 2 C10 2 2 10 2 20 c0 7.5 18 18 18 18 s18 -10.5 18 -18 C38 10 30 2 20 2 Z"
          fill="${categoryColor}"
          stroke="white"
          stroke-width="2"
        />
        <!-- Inner circle for icon -->
        <circle cx="20" cy="16" r="8" fill="white" opacity="0.95"/>
        ${this.getCategoryIcon(data.category.slug)}
        ${isVerified ? '<circle cx="32" cy="8" r="6" fill="#f59e0b" stroke="white" stroke-width="2"/>' : ''}
        ${isVerified ? '<text x="32" y="11" text-anchor="middle" font-size="7" font-weight="bold" fill="white">✓</text>' : ''}
      </svg>
    `;

    // Hover effect
    el.addEventListener('mouseenter', () => {
      el.style.transform = 'scale(1.15)';
    });
    el.addEventListener('mouseleave', () => {
      el.style.transform = 'scale(1)';
    });

    return el;
  }

  private getCategoryIcon(categorySlug: string): string {
    const icons: Record<string, string> = {
      'nature': '<text x="20" y="21" text-anchor="middle" font-size="11" fill="${categoryColor}">🌿</text>',
      'waterfall': '<text x="20" y="21" text-anchor="middle" font-size="11" fill="${categoryColor}">🌊</text>',
      'river': '<text x="20" y="21" text-anchor="middle" font-size="11" fill="${categoryColor}">🏞️</text>',
      'lake': '<text x="20" y="21" text-anchor="middle" font-size="11" fill="${categoryColor}">🏞️</text>',
      'hill': '<text x="20" y="21" text-anchor="middle" font-size="11" fill="${categoryColor}">⛰️</text>',
      'viewpoint': '<text x="20" y="21" text-anchor="middle" font-size="11" fill="${categoryColor}">🌅</text>',
      'forest': '<text x="20" y="21" text-anchor="middle" font-size="11" fill="${categoryColor}">🌲</text>',
      'beach': '<text x="20" y="21" text-anchor="middle" font-size="11" fill="${categoryColor}">🏖️</text>',
      'sunset': '<text x="20" y="21" text-anchor="middle" font-size="11" fill="${categoryColor}">🌅</text>',
      'sunrise': '<text x="20" y="21" text-anchor="middle" font-size="11" fill="${categoryColor}">🌄</text>',
      'food': '<text x="20" y="21" text-anchor="middle" font-size="11" fill="${categoryColor}">☕</text>',
      'tea-shop': '<text x="20" y="21" text-anchor="middle" font-size="11" fill="${categoryColor}">🍵</text>',
      'restaurant': '<text x="20" y="21" text-anchor="middle" font-size="11" fill="${categoryColor}">🍽️</text>',
      'local-food': '<text x="20" y="21" text-anchor="middle" font-size="11" fill="${categoryColor}">🍛</text>',
      'scenic-food-spot': '<text x="20" y="21" text-anchor="middle" font-size="11" fill="${categoryColor}">🍽️</text>',
      'budget-food': '<text x="20" y="21" text-anchor="middle" font-size="11" fill="${categoryColor}">💰</text>',
      'hangout': '<text x="20" y="21" text-anchor="middle" font-size="11" fill="${categoryColor}">👥</text>',
      'friends': '<text x="20" y="21" text-anchor="middle" font-size="11" fill="${categoryColor}">👯</text>',
      'family': '<text x="20" y="21" text-anchor="middle" font-size="11" fill="${categoryColor}">👨‍👩‍👧‍👦</text>',
      'peaceful': '<text x="20" y="21" text-anchor="middle" font-size="11" fill="${categoryColor}">🧘</text>',
      'evening': '<text x="20" y="21" text-anchor="middle" font-size="11" fill="${categoryColor}">🌆</text>',
      'night': '<text x="20" y="21" text-anchor="middle" font-size="11" fill="${categoryColor}">🌙</text>',
      'photography': '<text x="20" y="21" text-anchor="middle" font-size="11" fill="${categoryColor}">📸</text>',
      'landscape': '<text x="20" y="21" text-anchor="middle" font-size="11" fill="${categoryColor}">🏞️</text>',
      'portrait': '<text x="20" y="21" text-anchor="middle" font-size="11" fill="${categoryColor}">👤</text>',
      'scenic': '<text x="20" y="21" text-anchor="middle" font-size="11" fill="${categoryColor}">🌄</text>',
    };

    return icons[categorySlug] || '<text x="20" y="21" text-anchor="middle" font-size="11" fill="${categoryColor}">📍</text>';
  }

  removeMarker(id: string): void {
    const marker = this.markers.get(id);
    if (marker) {
      marker.remove();
      this.markers.delete(id);
    }
  }

  clearMarkers(): void {
    this.markers.forEach(m => m.remove());
    this.markers.clear();
  }

  getMarker(id: string): maplibregl.Marker | undefined {
    return this.markers.get(id);
  }

  // ─────────────────────────────────────────────────────────────────
  // POPUP
  // ─────────────────────────────────────────────────────────────────

  showPopup(data: MapMarkerData, html: string): void {
    if (!this.map) return;

    this.popup?.remove();

    this.popup = new maplibregl.Popup({
      closeButton: true,
      closeOnClick: true,
      maxWidth: '320px',
      offset: 20,
    })
      .setLngLat([data.longitude, data.latitude])
      .setHTML(html)
      .addTo(this.map);
  }

  hidePopup(): void {
    this.popup?.remove();
    this.popup = null;
  }

  // ─────────────────────────────────────────────────────────────────
  // USER LOCATION
  // ─────────────────────────────────────────────────────────────────

  async requestUserLocation(): Promise<[number, number] | null> {
    if (!this.map) return null;

    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        console.warn('Geolocation not supported');
        resolve(null);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords: [number, number] = [position.coords.longitude, position.coords.latitude];
          // Add user location source if not exists
          if (!this.map?.getSource('user-location')) {
            this.map?.addSource('user-location', {
              type: 'geojson',
              data: { type: 'Feature', geometry: { type: 'Point', coordinates: coords } },
            });
            this.map?.addLayer({
              id: 'user-location',
              type: 'circle',
              source: 'user-location',
              paint: { 'circle-radius': 8, 'circle-color': '#0d9488', 'circle-stroke-width': 2, 'circle-stroke-color': '#fff' },
            });
          } else {
            const source = this.map?.getSource('user-location') as maplibregl.GeoJSONSource;
            source?.setData({ type: 'Feature', geometry: { type: 'Point', coordinates: coords } });
          }
          resolve(coords);
        },
        (error) => {
          console.warn('Geolocation denied:', error.message);
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
      );
    });
  }

  // ─────────────────────────────────────────────────────────────────
  // CLICK ON MAP (for Add Place)
  // ─────────────────────────────────────────────────────────────────

  onMapClick(handler: (lngLat: maplibregl.LngLat) => void): () => void {
    if (!this.map) return () => {};

    const listener = (e: maplibregl.MapMouseEvent) => {
      if (e.originalEvent.target instanceof Element && e.originalEvent.target.closest('.findspot-marker')) return;
      handler(e.lngLat);
    };

    this.map.on('click', listener);

    return () => this.map?.off('click', listener);
  }
}