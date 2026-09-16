/**
 * Haversine formula to calculate great-circle distance between two GPS coordinates in kilometers.
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

function toRad(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Check if a point (lat, lng) is inside a GeoJSON Polygon using Ray-casting algorithm.
 * GeoJSON polygon coordinates are [[lng, lat], ...]
 */
export function isPointInPolygon(
  pointLat: number,
  pointLng: number,
  polygonCoords: number[][][]
): boolean {
  if (!polygonCoords || !polygonCoords[0]) return false;
  const ring = polygonCoords[0];
  let inside = false;

  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0]; // lng
    const yi = ring[i][1]; // lat
    const xj = ring[j][0]; // lng
    const yj = ring[j][1]; // lat

    const intersect =
      yi > pointLat !== yj > pointLat &&
      pointLng < ((xj - xi) * (pointLat - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }

  return inside;
}
