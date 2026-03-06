/**
 * Utilities for map coordinate extraction and validation.
 * Ensures locations display correctly across all map views.
 */

export interface Coords {
  lat: number;
  lng: number;
}

/**
 * Extract valid lat/lng from an issue's location.
 * Handles: location.coordinates.{lat,lng} and GeoJSON [lng, lat] format.
 * Returns null if coordinates are missing or invalid.
 */
export function getIssueCoordinates(issue: {
  location?: {
    coordinates?: { lat?: number; lng?: number } | [number, number];
    address?: string;
  };
}): Coords | null {
  const loc = issue?.location;
  if (!loc) return null;

  const coords = loc.coordinates;
  if (!coords) return null;

  let lat: number;
  let lng: number;

  if (Array.isArray(coords)) {
    // GeoJSON format: [longitude, latitude]
    const [lngVal, latVal] = coords;
    lng = Number(lngVal);
    lat = Number(latVal);
  } else {
    lat = Number(coords.lat);
    lng = Number(coords.lng);
  }

  if (isNaN(lat) || isNaN(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;

  return { lat, lng };
}

/**
 * Check if an issue has valid coordinates for map display.
 */
export function hasValidCoordinates(issue: { location?: { coordinates?: unknown } }): boolean {
  return getIssueCoordinates(issue) !== null;
}
