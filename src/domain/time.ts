export const MIN = 60_000;
export const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;
export const MAX_ADVANCE_DAYS = 90;
const timeZone = 'America/Santiago';

const dayFormat = new Intl.DateTimeFormat('sv-SE', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
const clockFormat = new Intl.DateTimeFormat('es-CL', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const shortFormat = new Intl.DateTimeFormat('es-CL', { timeZone, weekday: 'short', day: 'numeric', month: 'short' });
const longFormat = new Intl.DateTimeFormat('es-CL', { timeZone, weekday: 'long', day: 'numeric', month: 'long' });

/** Fecha local de Santiago como AAAA-MM-DD. */
export const dayString = (ms: number) => dayFormat.format(ms);
/** Hora local de Santiago como HH:mm. */
export const clock = (ms: number) => clockFormat.format(ms);
export const dateShort = (ms: number) => shortFormat.format(ms).replaceAll('.', '').replace(',', '');
export const dateLong = (ms: number) => longFormat.format(ms).replace(',', '');
export const hourOf = (ms: number) => Number(clock(ms).slice(0, 2));

/** Suma días a una fecha AAAA-MM-DD sin pasar por la zona horaria. */
export const addDays = (day: string, n: number) =>
  new Date(Date.parse(day + 'T12:00Z') + n * DAY).toISOString().slice(0, 10);
/** 0 = domingo, igual que Date#getUTCDay. */
export const weekdayOf = (day: string) => new Date(day + 'T12:00Z').getUTCDay();

export type LocalResult =
  | { ok: true; ms: number; repeated: boolean }
  | { ok: false; reason: 'invalida' | 'inexistente' };

/**
 * Convierte fecha y hora de Santiago en un instante.
 * Al adelantar el reloj hay horas que no existen; al atrasarlo, una hora ocurre dos veces.
 * En ese caso se usa la primera: el lugar queda guardado desde antes, nunca después.
 */
export function resolveLocal(day: string, time: string): LocalResult {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !/^\d{2}:\d{2}$/.test(time)) return { ok: false, reason: 'invalida' };
  const wall = Date.parse(`${day}T${time}:00Z`);
  if (!Number.isFinite(wall) || new Date(wall).toISOString().slice(0, 10) !== day) return { ok: false, reason: 'invalida' };
  const hits = [3, 4].map((offset) => wall + offset * HOUR).filter((t) => dayString(t) === day && clock(t) === time);
  const first = hits[0];
  if (first === undefined) return { ok: false, reason: 'inexistente' };
  return { ok: true, ms: first, repeated: hits.length > 1 };
}

export function endLabel(start: number, end: number) {
  const from = dayString(start);
  const to = dayString(end);
  // La noche en que se atrasa el reloj, una hora después puede marcar la misma hora.
  if (from === to) return clock(end) + (clock(end) <= clock(start) ? ' (hora repetida)' : '');
  if (to === addDays(from, 1)) return `${clock(end)} del día siguiente`;
  return `${clock(end)} del ${dateShort(end)}`;
}

export function durationLabel(minutes: number) {
  if (!minutes) return 'Sin hora de salida';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h} h`, m && `${m} min`].filter(Boolean).join(' ');
}

export const toLocalParam = (ms: number) => `${dayString(ms)}T${clock(ms)}`;
export function fromLocalParam(value: string | null | undefined): number | null {
  if (!value) return null;
  const [day = '', time = ''] = value.split('T');
  const result = resolveLocal(day, time);
  return result.ok ? result.ms : null;
}
