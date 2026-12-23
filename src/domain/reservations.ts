import { clock, dateShort, dayString, endLabel, HOUR, MIN } from './time';
import { LONG_STAY } from './pricing';
import type { Reservation, ReservationStatus } from './types';

export type Action = 'llegar' | 'salir' | 'cancelar' | 'no-llego' | 'sin-lugar';
export type TransitionResult = { ok: true; reservation: Reservation } | { ok: false; message: string };

export const STATUS_LABEL: Record<ReservationStatus, string> = {
  confirmada: 'Confirmada',
  'en-recinto': 'En el recinto',
  finalizada: 'Salida registrada',
  cancelada: 'Cancelada',
  'no-llego': 'No llegó',
  'sin-lugar': 'Llegó y no había lugar',
};
export const isClosed = (r: Reservation) => !['confirmada', 'en-recinto'].includes(r.status);
export const EARLY_ARRIVAL = 30 * MIN;

/** Cobra los minutos completos usados. Si no cumplió dos horas, pierde ese descuento. */
export function exitAmount(r: Reservation, at: number) {
  const minutes = Math.max(0, Math.floor((at - r.start) / MIN));
  const rate = r.offReason === LONG_STAY && minutes < 120 ? r.baseRate : r.rate;
  return { minutes, rate, amount: Math.round(minutes * rate) };
}

/** Única puerta para cambiar el estado de una reserva. Cerrar una reserva borra la patente. */
export function transition(r: Reservation, action: Action, now: number, tolerance: number): TransitionResult {
  const fail = (message: string): TransitionResult => ({ ok: false, message });
  const close = (status: ReservationStatus, extra: Partial<Reservation> = {}): TransitionResult => ({
    ok: true,
    reservation: { ...r, ...extra, status, plate: null },
  });
  if (isClosed(r)) return fail('Esta reserva ya está cerrada.');
  switch (action) {
    case 'llegar':
      if (r.status === 'en-recinto') return fail('La llegada ya está registrada.');
      if (now < r.start - EARLY_ARRIVAL) return fail(`Puedes registrar la llegada desde las ${clock(r.start - EARLY_ARRIVAL)}.`);
      return { ok: true, reservation: { ...r, status: 'en-recinto', arrivedAt: now } };
    case 'sin-lugar':
      if (r.status === 'en-recinto') return fail('El vehículo ya está en el recinto.');
      if (now < r.start - EARLY_ARRIVAL) return fail('Todavía no es la hora de llegada.');
      return close('sin-lugar', { arrivedAt: now });
    case 'salir':
      if (now < r.start && r.status !== 'en-recinto') return fail('La reserva todavía no comienza.');
      return close('finalizada', { exitedAt: now, amount: exitAmount(r, now).amount });
    case 'no-llego':
      if (r.status === 'en-recinto') return fail('No se libera un lugar con un vehículo adentro.');
      if (now < r.start + tolerance * MIN) return fail(`El lugar se guarda hasta las ${clock(r.start + tolerance * MIN)}.`);
      return close('no-llego');
    case 'cancelar':
      if (r.status === 'en-recinto') return fail('Registra la salida para liberar el lugar.');
      return close('cancelada');
  }
}

/** Estado visible, considerando la hora. */
export function liveStatus(r: Reservation, now: number, tolerance: number) {
  if (r.status === 'confirmada') {
    if (r.end && r.end <= now) return 'Plazo cumplido';
    if (now < r.start) return 'Confirmada';
    return now < r.start + tolerance * MIN ? 'Te esperan' : 'Tolerancia vencida';
  }
  if (r.status === 'en-recinto' && r.end && r.end <= now) return 'Tiempo excedido';
  return STATUS_LABEL[r.status];
}

/** Las reservas vencidas sin cierre dejan de guardar la patente al día siguiente. */
export const forgetPlates = (list: Reservation[], now: number) =>
  list.map((r) => (r.plate && r.status === 'confirmada' && r.end && r.end + 24 * HOUR < now ? { ...r, plate: null } : r));

export interface DaySummary {
  rows: Reservation[];
  valid: number;
  cancelled: number;
  /** Estimaciones de reservas aún sin salida registrada. */
  estimated: number;
  /** Solo salidas registradas. */
  cash: number;
  exits: number;
  /** Llegadas con lugar sobre llegadas con resultado conocido. */
  honored: number;
  arrivals: number;
  noShows: number;
}
/** Resume por fecha de llegada, aunque la salida sea al día siguiente. */
export function summarizeDay(list: Reservation[], venueId: string, day: string): DaySummary {
  const rows = list.filter((r) => r.venueId === venueId && dayString(r.start) === day).sort((a, b) => a.start - b.start);
  const real = rows.filter((r) => !r.sample);
  const exits = real.filter((r) => r.status === 'finalizada');
  const pending = real.filter((r) => !isClosed(r));
  const honored = rows.filter((r) => r.arrivedAt && r.status !== 'sin-lugar').length;
  const failed = rows.filter((r) => r.status === 'sin-lugar').length;
  return {
    rows,
    valid: real.filter((r) => r.status !== 'cancelada').length,
    cancelled: real.filter((r) => r.status === 'cancelada').length,
    estimated: pending.reduce((sum, r) => sum + (r.estimate ?? 0), 0),
    cash: exits.reduce((sum, r) => sum + (r.amount ?? 0), 0),
    exits: exits.length,
    honored,
    arrivals: honored + failed,
    noShows: rows.filter((r) => r.status === 'no-llego').length,
  };
}

export const stayLabel = (r: Pick<Reservation, 'start' | 'end'>) =>
  `${dateShort(r.start)}, ${clock(r.start)}${r.end ? ` a ${endLabel(r.start, r.end)}` : ', sin hora de salida'}`;
