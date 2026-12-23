'use client';

import { useCallback, useId } from 'react';
import { useSearchParams } from 'next/navigation';
import { addDays, clock, dayString, durationLabel, MAX_ADVANCE_DAYS, DAY, MIN, resolveLocal } from '@/domain/time';
import { cx, Field } from '../ui';

export const DURATIONS = [30, 60, 90, 120, 180, 240, 300, 360, 480, 720, 0];
export const DEFAULT_MINUTES = 120;
export const nextSlot = (now: number) => Math.ceil(now / (5 * MIN)) * 5 * MIN;

export interface When {
  day: string;
  time: string;
  minutes: number;
  start: number | null;
  error: string | null;
  note: string | null;
}
export function resolveWhen(day: string, time: string, minutes: number, now: number): When {
  const local = resolveLocal(day, time);
  const base = { day, time, minutes, note: null };
  if (!local.ok)
    return {
      ...base, start: null,
      error: local.reason === 'inexistente' ? `Las ${time} no existen ese día: el reloj se adelanta una hora. Elige desde la 01:00.` : 'Completa el día y la hora de llegada.',
    };
  if (local.ms < now - 5 * MIN) return { ...base, start: null, error: 'Esa hora ya pasó. Elige una hora de llegada futura.' };
  if (local.ms > now + MAX_ADVANCE_DAYS * DAY) return { ...base, start: null, error: `Puedes reservar hasta con ${MAX_ADVANCE_DAYS} días de anticipación.` };
  return {
    ...base, start: local.ms, error: null,
    note: local.repeated ? 'Esa hora ocurre dos veces por el cambio de hora. Guardamos el lugar desde la primera.' : null,
  };
}

/** El horario vive en la dirección de la página: se puede compartir, recargar y volver atrás. */
export function useWhen(now: number) {
  const params = useSearchParams();
  const [day = '', time = ''] = (params.get('llegada') ?? '').split('T');
  const raw = Number(params.get('min') ?? DEFAULT_MINUTES);
  const minutes = Number.isInteger(raw) && raw >= 0 && raw <= 1440 ? raw : DEFAULT_MINUTES;
  const slot = nextSlot(now);
  const when = day ? resolveWhen(day, time, minutes, now) : resolveWhen(dayString(slot), clock(slot), minutes, now);
  const set = useCallback((patch: Record<string, string | null>) => replaceParams(patch), []);
  return { when, params, set };
}
export function replaceParams(patch: Record<string, string | null>) {
  const next = new URLSearchParams(window.location.search);
  for (const [k, v] of Object.entries(patch)) if (v === null || v === '') next.delete(k); else next.set(k, v);
  const query = next.toString();
  window.history.replaceState(null, '', window.location.pathname + (query ? '?' + query : ''));
}
export const whenQuery = (when: Pick<When, 'day' | 'time' | 'minutes'>, extra: Record<string, string | null | undefined> = {}) => {
  const p = new URLSearchParams({ llegada: `${when.day}T${when.time}`, min: String(when.minutes) });
  for (const [k, v] of Object.entries(extra)) if (v) p.set(k, v);
  return p.toString();
};

export function WhenFields({ when, now, onChange, className }: { when: When; now: number; onChange: (next: { day: string; time: string; minutes: number }) => void; className?: string }) {
  const id = useId();
  const today = dayString(now);
  const options = DURATIONS.includes(when.minutes) ? DURATIONS : [when.minutes, ...DURATIONS].sort((a, b) => (a || Infinity) - (b || Infinity));
  const invalid = Boolean(when.error);
  return (
    <div className={className}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1.2fr_0.9fr_1.3fr]">
        <Field id={id + 'dia'} label="Día">
          <input id={id + 'dia'} name="dia" type="date" className="field" value={when.day} min={today} max={addDays(today, MAX_ADVANCE_DAYS)} aria-invalid={invalid} onChange={(e) => e.target.value && onChange({ ...when, day: e.target.value })} />
        </Field>
        <Field id={id + 'hora'} label="Llegada">
          <input id={id + 'hora'} name="hora" type="time" className="field" value={when.time} aria-invalid={invalid} onChange={(e) => e.target.value && onChange({ ...when, time: e.target.value })} />
        </Field>
        <Field id={id + 'min'} label="Tiempo" className="col-span-2 sm:col-span-1">
          <select id={id + 'min'} name="tiempo" className="field" value={when.minutes} onChange={(e) => onChange({ ...when, minutes: Number(e.target.value) })}>
            {options.map((m) => <option key={m} value={m}>{durationLabel(m)}</option>)}
          </select>
        </Field>
      </div>
      <p role="status" className={cx('text-sm font-semibold', (when.error || when.note) && 'mt-2', when.error ? 'text-stop' : 'text-warn')}>{when.error ?? when.note}</p>
    </div>
  );
}
