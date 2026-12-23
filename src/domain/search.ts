import { availability, isBookable, type Availability } from './availability';
import { normalize } from './format';
import { meters, walkMinutes, type Point } from './geo';
import { quote, type Quote } from './pricing';
import { addDays, dayString, HOUR, MIN, resolveLocal } from './time';
import type { Venue, World } from './types';

export interface Phrase {
  text: string;
  arrive: number | null;
}
/** Entiende "Movistar Arena mañana a las 20:30" y separa destino y hora. */
export function parsePhrase(input: string, now: number): Phrase {
  const text = normalize(input);
  const match = text.match(/\b(?:(hoy|manana|pasado manana)\s+)?a las? (\d{1,2})(?::(\d{2}))?(?: ?(?:horas|hrs|h))?\b/);
  const word = match ? match[1] : text.match(/\b(pasado manana|manana|hoy)$/)?.[1];
  const rest = (match ? text.replace(match[0], ' ') : word ? text.slice(0, -word.length) : text)
    .replace(/^(?:quiero |necesito )?(?:estacionar(?:me)?|estacionamiento|lugar)?\s*(?:en|cerca de|cerca del|para)?\s+/, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!match) return { text: rest, arrive: null };
  const hour = Number(match[2]);
  const minute = Number(match[3] ?? 0);
  if (hour > 23 || minute > 59) return { text: rest, arrive: null };
  const time = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  const today = dayString(now);
  let local = resolveLocal(addDays(today, word === 'pasado manana' ? 2 : word === 'manana' ? 1 : 0), time);
  // "A las 8" dicho a las 10 se refiere a mañana.
  if (!word && local.ok && local.ms < now) local = resolveLocal(addDays(today, 1), time);
  return { text: rest, arrive: local.ok && local.ms >= now - 5 * MIN ? local.ms : null };
}

export interface Named extends Point {
  name: string;
  alias: string;
}
/** Encuentra el destino que mejor calza, o coordenadas pegadas desde un mapa. */
export function findPlace<T extends Named>(input: string, places: T[]): (Point & { name: string }) | null {
  const coord = input.trim().match(/^(-33\.\d+)\s*,\s*(-70\.\d+)$/);
  if (coord) return { name: 'Punto en el mapa', lat: Number(coord[1]), lng: Number(coord[2]) };
  const words = normalize(input).split(' ').filter((w) => w.length > 2);
  if (!words.length) return null;
  let best: T | null = null;
  let score = 0;
  for (const place of places) {
    const hay = ` ${normalize(place.name)} ${place.alias} `;
    const hits = words.filter((w) => hay.includes(' ' + w)).length / words.length;
    if (hits > score) [best, score] = [place, hits];
  }
  return score >= 0.6 ? best : null;
}

export interface Option {
  venue: Venue;
  meters: number;
  walk: number;
  availability: Availability;
  quote: Quote;
}
export function options(venues: Venue[], world: World, from: Point, start: number, minutes: number): Option[] {
  return venues.map((venue) => {
    const distance = meters(from, venue);
    return {
      venue,
      meters: distance,
      walk: walkMinutes(distance),
      availability: availability(venue, world, start, minutes),
      quote: quote(venue, world, start, minutes),
    };
  });
}
export type Sort = 'cerca' | 'precio';
export const sortOptions = (list: Option[], sort: Sort) =>
  [...list].sort(
    (a, b) =>
      Number(isBookable(b.availability)) - Number(isBookable(a.availability)) ||
      (sort === 'precio' ? a.quote.rate - b.quote.rate || a.meters - b.meters : a.meters - b.meters),
  );

/** Plan B: lugares con espacio a la misma hora, del más cercano al más lejano. */
export function alternatives(venue: Venue, venues: Venue[], world: World, start: number, minutes: number, max = 3) {
  const others = venues.filter((v) => v.id !== venue.id);
  return sortOptions(options(others, world, venue, start, minutes), 'cerca')
    .filter((o) => isBookable(o.availability) && o.meters < 5000)
    .slice(0, max);
}

/** Próxima hora con espacio dentro de las siguientes 12 horas. */
export function nextOpening(venue: Venue, world: World, start: number, minutes: number) {
  for (let t = start + 30 * MIN; t <= start + 12 * HOUR; t += 30 * MIN)
    if (isBookable(availability(venue, world, t, minutes))) return t;
  return null;
}
