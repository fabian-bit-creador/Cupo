import { hash01 } from './format';
import { kindOfStall, layoutStalls } from './layout';
import { addDays, dayString, hourOf, HOUR, resolveLocal, weekdayOf } from './time';
import type { Demand, Reservation, StallKind, Venue, World } from './types';

/** Ocupación simulada por hora. Reemplazar por la barrera o la cámara de cada recinto. */
const PROFILE: Record<Demand, number[]> = {
  oficina: [8, 6, 5, 5, 6, 12, 30, 58, 82, 90, 92, 90, 84, 82, 86, 84, 76, 62, 44, 30, 22, 16, 12, 10],
  barrio: [40, 38, 36, 35, 35, 36, 40, 46, 52, 55, 58, 62, 68, 70, 64, 60, 60, 66, 74, 80, 82, 74, 60, 48],
  eventos: [12, 8, 5, 5, 5, 6, 12, 20, 26, 30, 32, 34, 36, 38, 40, 46, 54, 66, 78, 86, 88, 84, 60, 28],
  mall: [2, 2, 2, 2, 2, 2, 4, 8, 14, 32, 54, 70, 82, 86, 84, 86, 89, 92, 93, 88, 72, 44, 14, 4],
};

export function simulatedOccupancy(venue: Venue, at: number) {
  const base = PROFILE[venue.demand][hourOf(at)]! / 100;
  const drift = (hash01(venue.id + dayString(at)) - 0.5) * 0.16;
  return Math.min(0.97, Math.max(0.02, base + drift));
}

/** Una reserva deja de ocupar al terminar, salvo que el vehículo siga adentro. */
export function holdsPlace(r: Reservation, now: number) {
  if (r.status === 'confirmada') return !r.end || r.end > now;
  return r.status === 'en-recinto';
}
const effectiveEnd = (r: Reservation, now: number) => {
  if (!r.end) return Infinity;
  return r.status === 'en-recinto' && r.end <= now ? Infinity : r.end;
};
/** Intervalos que excluyen el instante final: terminar a las 10:00 permite llegar a las 10:00. */
export const overlaps = (r: Reservation, start: number, end: number, now: number) =>
  holdsPlace(r, now) && r.start < end && effectiveEnd(r, now) > start;

/** Máximo de reservas simultáneas dentro del intervalo pedido. */
export function peakReservations(list: Reservation[], start: number, end: number, now: number) {
  const hits = list.filter((r) => overlaps(r, start, end, now));
  return Math.max(
    0,
    ...hits.map((a) => {
      const at = Math.max(start, a.start);
      return hits.filter((b) => b.start <= at && effectiveEnd(b, now) > at).length;
    }),
  );
}

/** Ventana de atención que contiene la llegada, o null si está cerrado. */
export function openWindow(venue: Venue, start: number): { from: number; to: number } | null {
  if (!venue.schedule) return { from: -Infinity, to: Infinity };
  const today = dayString(start);
  for (const day of [today, addDays(today, -1)]) {
    const weekend = [0, 6].includes(weekdayOf(day));
    const hours = weekend ? venue.schedule.weekend : venue.schedule.weekday;
    if (!hours) continue;
    const open = resolveLocal(day, String(hours[0]).padStart(2, '0') + ':00');
    if (!open.ok) continue;
    const window = { from: open.ms, to: open.ms + (hours[1] - hours[0]) * HOUR };
    if (start >= window.from && start < window.to) return window;
  }
  return null;
}

export type StallState = 'libre' | 'ocupado' | 'reservado' | 'bloqueado';
export type Closed = 'cerrado' | 'cierra-antes' | 'sin-conexion' | 'en-revision';
export interface Availability {
  capacity: number;
  free: number;
  /** Motivo por el que no se puede reservar aunque haya lugares. */
  closed: Closed | null;
  closesAt: number | null;
  stalls: Map<string, StallState>;
}

/** Orden fijo en que se llenan las plazas, para que el plano no salte entre visitas. */
const rankCache = new Map<string, string[]>();
function fillOrder(venue: Venue) {
  const ids = venue.layout ? layoutStalls(venue.layout) : [];
  const key = venue.id + ids.length + ids.at(-1);
  let order = rankCache.get(key);
  if (!order) {
    const layout = venue.layout!;
    // Los espacios accesibles y con cargador se ocupan al final.
    const weight = (id: string) => hash01(venue.id + id) + (kindOfStall(layout, id) === 'normal' ? 0 : 0.6);
    order = [...ids].sort((a, b) => weight(a) - weight(b));
    rankCache.set(key, order);
  }
  return order;
}

export function availability(venue: Venue, world: World, start: number, minutes: number): Availability {
  const end = minutes ? start + minutes * 60_000 : Infinity;
  const own = world.reservations.filter((r) => r.venueId === venue.id);
  const blocked = world.blocked[venue.id] ?? [];
  const stalls = new Map<string, StallState>();
  let capacity = venue.capacity;
  let free: number;

  if (venue.layout) {
    const order = fillOrder(venue);
    capacity = order.length;
    const busy = Math.floor(simulatedOccupancy(venue, start) * capacity);
    order.forEach((id, i) => stalls.set(id, i < busy ? 'ocupado' : 'libre'));
    blocked.forEach((id) => stalls.has(id) && stalls.set(id, 'bloqueado'));
    own.forEach((r) => {
      if (r.stall && stalls.has(r.stall) && overlaps(r, start, end, world.now)) stalls.set(r.stall, 'reservado');
    });
    free = [...stalls.values()].filter((s) => s === 'libre').length;
  } else {
    const busy = venue.kind === 'vecino' ? 0 : Math.floor(simulatedOccupancy(venue, start) * capacity);
    free = Math.max(0, capacity - busy - blocked.length - peakReservations(own, start, end, world.now));
  }

  const window = openWindow(venue, start);
  const closed: Closed | null =
    venue.local?.status === 'en-revision'
      ? 'en-revision'
      : world.feeds[venue.id]?.online === false
        ? 'sin-conexion'
        : !window
          ? 'cerrado'
          : end !== Infinity && end > window.to
            ? 'cierra-antes'
            : null;
  return { capacity, free, closed, closesAt: window && window.to !== Infinity ? window.to : null, stalls };
}

export const isBookable = (a: Availability) => !a.closed && a.free > 0;

export function freeStalls(venue: Venue, a: Availability, kind?: StallKind) {
  return new Set(
    [...a.stalls].filter(([id, s]) => s === 'libre' && (!kind || kindOfStall(venue.layout!, id) === kind)).map(([id]) => id),
  );
}
