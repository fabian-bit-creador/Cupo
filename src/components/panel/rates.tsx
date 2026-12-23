'use client';

import { useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useRepository, type Live } from '@/data/store';
import { money, perMinute } from '@/domain/format';
import { policyOf } from '@/domain/pricing';
import type { Policy, Venue } from '@/domain/types';
import { Button, Field, PageTitle } from '../ui';
import { useToast } from '../ui/toast';
import { WithVenue } from './frame';

export const Rates = ({ id }: { id: string }) => <WithVenue id={id}>{(venue, live) => <Loaded key={venue.id} venue={venue} live={live} />}</WithVenue>;
const hour = (v: string | null) => (v !== null && /^\d{1,2}$/.test(v) && +v <= 24 ? +v : null);

function Loaded({ venue, live }: { venue: Venue; live: Live }) {
  const repo = useRepository();
  const toast = useToast();
  const params = useSearchParams();
  const saved = policyOf(venue, live.world);
  const [p, setP] = useState<Policy>(() => {
    const from = hour(params.get('desde'));
    const until = hour(params.get('hasta'));
    return from !== null && until !== null && until > from ? { ...saved, from, until, low: saved.low || 15 } : saved;
  });
  const [failed, setFailed] = useState<string | null>(null);
  const put = (patch: Partial<Policy>) => setP({ ...p, ...patch });
  const errors = {
    until: p.until <= p.from ? 'Debe ser posterior al inicio.' : null,
    finish: p.begin && p.finish && p.finish < p.begin ? 'Debe ser igual o posterior al primer día.' : null,
  };
  const range = (value: number, min: number, max: number) => (Number.isInteger(value) && value >= min && value <= max ? null : `Escribe un número entre ${min} y ${max}.`);
  const numbers = { advance: range(p.advance, 0, 90), lead: range(p.lead, 1, 168), low: range(p.low, 0, 90), limit: range(p.limit, 1, 100), tolerance: range(p.tolerance, 10, 120) };
  const valid = !errors.until && !errors.finish && Object.values(numbers).every((e) => !e);
  const best = Math.max(p.advance || 0, p.low || 0, venue.longStay);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!valid) { document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(); return; }
    const r = await repo.savePolicy(venue.id, p);
    setFailed(r.ok ? null : r.message);
    if (r.ok) toast('Tarifas guardadas');
  }
  const num = (key: keyof typeof numbers, label: string, hint: string) => (
    <Field id={'t-' + key} label={label} hint={hint} error={numbers[key]}><input id={'t-' + key} type="number" inputMode="numeric" className="field" value={Number.isNaN(p[key]) ? '' : p[key]} aria-invalid={Boolean(numbers[key])} onChange={(e) => put({ [key]: e.target.valueAsNumber })} /></Field>
  );
  const hours = (key: 'from' | 'until', label: string) => (
    <Field id={'t-' + key} label={label} error={key === 'until' ? errors.until : null}><select id={'t-' + key} className="field" value={p[key]} aria-invalid={key === 'until' && Boolean(errors.until)} onChange={(e) => put({ [key]: +e.target.value })}>{Array.from({ length: 24 }, (_, h) => (key === 'from' ? h : h + 1)).map((h) => <option key={h} value={h}>{h}:00</option>)}</select></Field>
  );
  const box = 'grid gap-4 sm:grid-cols-2';
  return (
    <div className="space-y-8">
      <PageTitle title="Tarifas y tolerancia">Los cambios rigen para reservas nuevas. Las confirmadas mantienen su precio.</PageTitle>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <form onSubmit={save} noValidate className="space-y-9">
          <fieldset><legend className="mb-3 text-xl font-extrabold">Baja demanda</legend><div className={box}>{num('low', 'Descuento %', 'Con 0 queda desactivado.')}{num('limit', 'Solo si la ocupación es menor a %', 'Evita rebajar cuando ya se está llenando.')}{hours('from', 'Desde')}{hours('until', 'Hasta')}
            <Field id="t-begin" label="Primer día" hint="Opcional."><input id="t-begin" type="date" className="field" value={p.begin} onChange={(e) => put({ begin: e.target.value })} /></Field>
            <Field id="t-finish" label="Último día" hint="Opcional." error={errors.finish}><input id="t-finish" type="date" className="field" value={p.finish} aria-invalid={Boolean(errors.finish)} onChange={(e) => put({ finish: e.target.value })} /></Field></div></fieldset>
          <fieldset><legend className="mb-3 text-xl font-extrabold">Reserva anticipada</legend><div className={box}>{num('advance', 'Descuento %', 'Premia a quien reserva antes.')}{num('lead', 'Horas de anticipación', 'Desde cuántas horas antes aplica.')}</div></fieldset>
          <fieldset><legend className="mb-3 text-xl font-extrabold">Llegadas tarde</legend><div className={box}>{num('tolerance', 'Minutos de tolerancia', 'Cuánto guardas el lugar después de la hora.')}</div></fieldset>
          {failed && <p role="alert" className="font-semibold text-stop">{failed}</p>}
          <Button type="submit">Guardar tarifas</Button>
        </form>
        <aside className="rounded-lg border border-line bg-card p-5 lg:sticky lg:top-4" aria-label="Ejemplo de precio">
          <h2 className="text-lg">Cuánto paga alguien por una hora</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-soft">Tarifa normal, {perMinute(venue.rate)}</dt><dd className="font-bold tabular-nums">{money(Math.round(venue.rate * 60))}</dd></div>
            <div className="flex justify-between"><dt className="text-soft">En baja demanda</dt><dd className="font-bold tabular-nums">{money(Math.round((venue.rate * 60 * (100 - (p.low || 0))) / 100))}</dd></div>
            <div className="flex justify-between"><dt className="text-soft">Con anticipación</dt><dd className="font-bold tabular-nums">{money(Math.round((venue.rate * 60 * (100 - (p.advance || 0))) / 100))}</dd></div>
          </dl>
          <p className="mt-4 border-t border-line pt-3 text-xs text-soft">Los descuentos no se suman. El mayor posible hoy es {best} %.</p>
        </aside>
      </div>
    </div>
  );
}
