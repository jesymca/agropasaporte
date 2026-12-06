export interface LatLngPoint {
  lat: number;
  lng: number;
}

// Coordenadas por defecto: Patanemo / Puerto Cabello, Carabobo, Venezuela
export const DEFAULT_VE_COORDS: LatLngPoint = {
  lat: 10.4432,
  lng: -67.9214,
};

/**
 * Parsea formatos como "10.4432, -67.9214" o "10.4432° N, 67.9214° W"
 */
export function parseGpsCoordinates(input?: string | null): LatLngPoint | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Formato con grados N/S/E/W: "10.4432° N, 67.9214° W"
  const dmsSimple = trimmed.match(
    /(-?\d+(?:\.\d+)?)\s*°?\s*([NS])?\s*[,;\s]+\s*(-?\d+(?:\.\d+)?)\s*°?\s*([EW])?/i
  );
  if (!dmsSimple) return null;

  let lat = parseFloat(dmsSimple[1]);
  const ns = dmsSimple[2]?.toUpperCase();
  let lng = parseFloat(dmsSimple[3]);
  const ew = dmsSimple[4]?.toUpperCase();

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (ns === 'S') lat = -Math.abs(lat);
  if (ns === 'N') lat = Math.abs(lat);
  if (ew === 'W') lng = -Math.abs(lng);
  if (ew === 'E') lng = Math.abs(lng);

  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
}

export function formatGpsCoordinates(lat: number, lng: number): string {
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}
