import { availability } from './availability';
import { dayString, HOUR, hourOf } from './time';
import type { Policy, Venue, World } from './types';

export const DEFAULT_POLICY: Policy = {
  advance: 20,
  lead: 24,
  low: 15,
  from: 10,
  until: 12,
  limit: 75,
  begin: '',
  finish: '',
  tolerance: 30,
};
/** Los vecinos parten sin promociones: su precio es el que publican. */
const HOST_POLICY: Policy = { ...DEFAULT_POLICY, advance: 0, low: 0 };

export const policyOf = (venue: Venue, world: Pick<World, 'policies'>): Policy =>
  world.policies[venue.id] ?? (venue.kind === 'vecino' ? HOST_POLICY : DEFAULT_POLICY);

export const LONG_STAY = 'Estadía de 2 h o más';
export interface Quote {
  base: number;
  rate: number;
  off: number;
  reason: string;
  /** Total estimado, o null si la salida queda abierta. */
  total: number | null;
}

/** Aplica solo la mayor promoción elegible. Nunca suma descuentos. */
export function quote(venue: Venue, world: World, start: number, minutes: number): Quote {
  const p = policyOf(venue, world);
  const date = dayString(start);
  const hour = hourOf(start);
  const offers = [{ off: 0, reason: 'Tarifa normal' }];
  if (minutes >= 120) offers.push({ off: venue.longStay, reason: LONG_STAY });
  if (start - world.now >= p.lead * HOUR) offers.push({ off: p.advance, reason: 'Reserva anticipada' });
  const inWindow = hour >= p.from && hour < p.until && (!p.begin || date >= p.begin) && (!p.finish || date <= p.finish);
  if (p.low && inWindow) {
    const { capacity, free } = availability(venue, world, start, minutes);
    if ((capacity - free) * 100 < capacity * p.limit) offers.push({ off: p.low, reason: 'Horario de baja demanda' });
  }
  const best = offers.reduce((a, b) => (b.off > a.off ? b : a));
  const rate = (venue.rate * (100 - best.off)) / 100;
  return { base: venue.rate, rate, off: best.off, reason: best.reason, total: minutes ? Math.round(rate * minutes) : null };
}
export const sameQuote = (a: Quote, b: Quote) => a.rate === b.rate && a.total === b.total && a.reason === b.reason;
