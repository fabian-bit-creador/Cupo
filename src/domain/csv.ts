import { STATUS_LABEL } from './reservations';
import { clock, dayString } from './time';
import type { Reservation } from './types';

type Cell = string | number | null;
/** CSV para Excel en español. Neutraliza textos que una planilla ejecutaría como fórmula. */
export function toCsv(rows: Cell[][]) {
  const cell = (value: Cell) => {
    if (value === null) return '';
    if (typeof value === 'number') return String(value);
    return `"${value.replace(/^\s*[=+@\-\t]/, (m) => "'" + m).replaceAll('"', '""')}"`;
  };
  return '\ufeff' + rows.map((r) => r.map(cell).join(';')).join('\r\n');
}

const stamp = (ms: number | null) => (ms ? `${dayString(ms)} ${clock(ms)}` : '');
/** Movimientos sin patentes ni llegadas de ejemplo. */
export function movementsCsv(rows: Reservation[]) {
  return toCsv([
    ['Recinto', 'Código', 'Llegada', 'Hora', 'Lugar', 'Estado', 'Fin previsto', 'Salida registrada', 'Estimado CLP', 'Caja simulada CLP'],
    ...rows
      .filter((r) => !r.sample)
      .map((r): Cell[] => [
        r.venueId,
        r.code,
        dayString(r.start),
        clock(r.start),
        r.stall ?? 'Por capacidad',
        STATUS_LABEL[r.status],
        stamp(r.end),
        stamp(r.exitedAt),
        ['confirmada', 'en-recinto'].includes(r.status) ? r.estimate : null,
        r.amount,
      ]),
  ]);
}
