export interface Point {
  lat: number;
  lng: number;
}
const rad = (deg: number) => (deg * Math.PI) / 180;

export function meters(a: Point, b: Point) {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}
/** Estimación a pie: línea recta con 25 % de rodeo a 80 metros por minuto. */
export const walkMinutes = (m: number) => Math.max(1, Math.round((m * 1.25) / 80));

export const MAP_WIDTH = 8192;
export const MAP_HEIGHT = 12288;
/** Proyección del mapa vectorial local de Santiago. */
export const project = ({ lat, lng }: Point): [number, number] => [
  (((lng + 180) / 360) * 2048 - 621) * 4096,
  ((1 - Math.asinh(Math.tan(rad(lat))) / Math.PI) * 1024 - 1225) * 4096,
];
export function unproject(x: number, y: number): Point {
  const lng = ((x / 4096 + 621) / 2048) * 360 - 180;
  const n = Math.PI * (1 - (y / 4096 + 1225) / 1024);
  return { lat: (Math.atan(Math.sinh(n)) * 180) / Math.PI, lng };
}
