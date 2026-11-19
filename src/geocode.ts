/**
 * MapLark Nominatim search, reverse, and status.
 *
 * ``GET /geocode/nominatim/search`` and ``/reverse`` return Nominatim JSON
 * (``lat``, ``lon``, ``display_name``, ``boundingbox`` as south, north, west, east).
 * ``GET /geocode/nominatim/status`` with ``format=json`` is geocoder health.
 */

export const NOMINATIM_SEARCH_PATH = '/geocode/nominatim/search';
export const NOMINATIM_REVERSE_PATH = '/geocode/nominatim/reverse';
export const NOMINATIM_STATUS_PATH = '/geocode/nominatim/status';

const NO_RESULTS = {
  status: 'no_results' as const,
  reason: 'Geocoder returned no candidates.',
  place: null,
};

/** Place from a Nominatim hit. ``bbox`` is ``west,south,east,north``. */
export type GeocodePlace = {
  label: string;
  lon: number;
  lat: number;
  bbox: string | null;
  osm_type?: string;
  osm_id?: number | string;
};

export type GeocodeHit = {
  status: 'ok';
  place: GeocodePlace;
};

export type GeocodeMiss = {
  status: 'no_results';
  reason: string;
  place: null;
};

export type GeocodeResult = GeocodeHit | GeocodeMiss;

export type GeocodeStatusOk = {
  status: 'ok';
  message: string;
  data_updated?: unknown;
};

export type GeocodeStatusUnavailable = {
  status: 'unavailable';
  message: string;
};

export type GeocodeStatusResult = GeocodeStatusOk | GeocodeStatusUnavailable;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value != null && typeof value === 'object' && !Array.isArray(value);
}

function noResults(reason: string = NO_RESULTS.reason): GeocodeMiss {
  return { status: 'no_results', reason, place: null };
}

/** Nominatim ``[south, north, west, east]`` → MapLark ``west,south,east,north``. */
export function bboxFromNominatim(boundingbox: unknown): string | null {
  if (!Array.isArray(boundingbox) || boundingbox.length !== 4) {
    return null;
  }
  const [south, north, west, east] = boundingbox.map((part) => String(part).trim());
  if (!south || !north || !west || !east) {
    return null;
  }
  return `${west},${south},${east},${north}`;
}

function parseCoord(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function placeFromHit(hit: unknown, query: string): GeocodeResult {
  if (!isRecord(hit)) {
    return noResults();
  }
  const lon = parseCoord(hit['lon']);
  const lat = parseCoord(hit['lat']);
  if (lon == null || lat == null) {
    return noResults('Geocoder hit had no lon/lat.');
  }
  const displayName = hit['display_name'];
  const name = hit['name'];
  const label = displayName != null && String(displayName) !== ''
    ? String(displayName)
    : name != null && String(name) !== ''
      ? String(name)
      : query;
  const place: GeocodePlace = {
    label,
    lon,
    lat,
    bbox: bboxFromNominatim(hit['boundingbox']),
  };
  const osmType = osmTypeFromHit(hit['osm_type']);
  if (osmType != null) {
    place.osm_type = osmType;
  }
  const osmId = osmIdFromHit(hit['osm_id']);
  if (osmId != null) {
    place.osm_id = osmId;
  }
  return { status: 'ok', place };
}

function osmTypeFromHit(value: unknown): string | undefined {
  return typeof value === 'string' && value !== '' ? value : undefined;
}

function osmIdFromHit(value: unknown): number | string | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    return value;
  }
  return undefined;
}

/** Top search hit as ``{status, place}``. ``place`` is lon/lat + bbox, no GeoJSON. */
export function geocodeResult(payload: unknown, query: string): GeocodeResult {
  if (!Array.isArray(payload) || payload.length === 0) {
    return noResults();
  }
  return placeFromHit(payload[0], query);
}

/** Reverse hit as ``{status, place}``. Nominatim no-hit is ``{"error": ...}``. */
export function geocodeReverseResult(payload: unknown, query: string): GeocodeResult {
  if (isRecord(payload) && payload['error']) {
    return noResults(String(payload['error']));
  }
  return placeFromHit(payload, query);
}

/** Nominatim ``format=json`` status as ``{status, message, data_updated}``. */
export function geocodeStatusResult(payload: unknown): GeocodeStatusResult {
  if (!isRecord(payload)) {
    return { status: 'unavailable', message: 'Geocoder status was not JSON.' };
  }
  const message = payload['message'];
  if (payload['status'] === 0) {
    const out: GeocodeStatusOk = {
      status: 'ok',
      message: message != null ? String(message) : 'OK',
    };
    if (payload['data_updated'] != null) {
      out.data_updated = payload['data_updated'];
    }
    return out;
  }
  return {
    status: 'unavailable',
    message: message != null ? String(message) : 'Geocoder unavailable.',
  };
}
