import { DAY } from './time';
import type { Venue } from './types';

export const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
export interface HistoryDay {
  date: string;
  weekday: number;
  bins: number[];
  total: number;
}
const MONTH = [0.82, 0.73, 1.07, 1, 0.95, 0.91, 0.82, 0.95, 1, 1.1, 1.13, 1.05];
const EVENTS = [2, 1, 1, 4, 7, 8, 10, 13, 17, 27, 30, 9];
const CITY = [2, 1, 1, 8, 24, 19, 15, 18, 22, 17, 8, 4];

/** Afluencia sintética y reproducible, en bloques de dos horas. No mezcla reservas locales. */
export function history(venue: Venue, end: string, days: number): HistoryDay[] {
  const seed = [...venue.id].reduce((n, c) => n + c.charCodeAt(0), 0) % 13 + 1;
  const last = Date.parse(end + 'T12:00Z');
  const events = venue.demand === 'eventos';
  return Array.from({ length: days }, (_, i) => {
    const at = new Date(last - (days - 1 - i) * DAY);
    const weekday = (at.getUTCDay() + 6) % 7;
    const serial = Math.floor(at.getTime() / DAY);
    const bins = (events ? EVENTS : CITY).map((v, h) => {
      const noise = Math.sin((serial * 59 + h * 77) * seed * 0.713) * 0.22 + Math.cos(serial * seed) * 0.1;
      const week = weekday >= 5 ? (events ? 1.46 : 0.58) : 1;
      return Math.max(0, Math.round(v * MONTH[at.getUTCMonth()]! * week * (1 + noise) * (venue.capacity / 48)));
    });
    return { date: at.toISOString().slice(0, 10), weekday, bins, total: bins.reduce((a, b) => a + b, 0) };
  });
}
export const binLabel = (i: number) => `${String(i * 2).padStart(2, '0')}:00 a ${String(i * 2 + 2).padStart(2, '0')}:00`;

export function analyze(rows: HistoryDay[]) {
  const mean = (list: HistoryDay[], h: number) => (list.length ? list.reduce((n, r) => n + r.bins[h]!, 0) / list.length : 0);
  const hours = Array.from({ length: 12 }, (_, h) => mean(rows, h));
  const heat = WEEKDAYS.map((_, d) => {
    const list = rows.filter((r) => r.weekday === d);
    return hours.map((_, h) => mean(list, h));
  });
  const total = rows.reduce((n, r) => n + r.total, 0);
  const day = hours.slice(4, 10);
  return {
    total,
    daily: total / rows.length,
    peakHour: hours.indexOf(Math.max(...hours)),
    quietHour: 4 + day.indexOf(Math.min(...day)),
    busiest: rows.reduce((a, b) => (b.total > a.total ? b : a)),
    hours,
    heat,
  };
}
