'use client';

import { useState } from 'react';
import { useRepository, type Live } from '@/data/store';
import { availability } from '@/domain/availability';
import { money, normalize } from '@/domain/format';
import { levelOfStall } from '@/domain/layout';
import { policyOf } from '@/domain/pricing';
import { EARLY_ARRIVAL, exitAmount, isClosed, liveStatus, summarizeDay, type Action } from '@/domain/reservations';
import { clock, dayString, endLabel, MIN } from '@/domain/time';
import type { Reservation, Venue } from '@/domain/types';
import { statusTone } from '../reservations';
import { Badge, Button, Empty, Field, Notice } from '../ui';
import { ConfirmButton } from '../ui/confirm';
import { useToast } from '../ui/toast';
import { Stats, WithVenue } from './frame';

export const Gatehouse = ({ id }: { id: string }) => <WithVenue id={id}>{(venue, live) => <Loaded venue={venue} live={live} />}</WithVenue>;

function Loaded({ venue, live }: { venue: Venue; live: Live }) {
  const repo = useRepository();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const today = dayString(live.now);
  const tolerance = policyOf(venue, live.world).tolerance;
  const all = live.snapshot.reservations.filter((r) => r.venueId === venue.id);
  const day = summarizeDay(all, venue.id, today);
  const q = normalize(query).replace(/[\s-]/g, '');
  const match = (r: Reservation) => !q || normalize(r.code).replace('-', '').includes(q) || (q.length >= 2 && Boolean(r.plate?.toLowerCase().endsWith(q))) || r.stall?.toLowerCase() === q;
  const byTime = (a: Reservation, b: Reservation) => a.start - b.start;
  // Incluye lo que quedó abierto de días anteriores para que nadie desaparezca a medianoche.
  const arriving = all.filter((r) => r.status === 'confirmada' && dayString(r.start) <= today && match(r)).sort(byTime);
  const inside = all.filter((r) => r.status === 'en-recinto' && match(r)).sort(byTime);
  const done = day.rows.filter((r) => isClosed(r) && match(r));
  const a = availability(venue, live.world, live.now, 30);
  const samples = all.some((r) => r.sample);

  const act = async (r: Reservation, action: Action, text: string) => {
    const result = await repo.act(r.id, action);
    setError(result.ok ? null : `${r.code}: ${result.message}`);
    if (result.ok) toast(`${r.code}: ${text}`);
  };
  const card = (r: Reservation) => {
    const status = liveStatus(r, live.now, tolerance);
    const level = r.stall && venue.layout ? levelOfStall(venue.layout, r.stall) : undefined;
    const late = r.status === 'confirmada' && live.now >= r.start + tolerance * MIN;
    const early = live.now < r.start - EARLY_ARRIVAL;
    const out = exitAmount(r, live.now);
    return (
      <li key={r.id} className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-lg border border-line bg-card p-4">
        <div className="w-24 shrink-0">
          <p className="text-2xl font-black leading-none tabular-nums">{clock(r.start)}</p>
          <p className="mt-1 text-xs text-soft">{r.end ? `hasta ${endLabel(r.start, r.end)}` : 'sin hora de salida'}</p>
        </div>
        <div className="min-w-40 flex-1">
          <p className="text-lg font-extrabold tracking-wide">{r.code}</p>
          <p className="text-sm text-soft">{r.stall ? `Lugar ${r.stall}${level ? `, ${level.name}` : ''}` : 'Cualquier lugar libre'}{r.plate && `. Patente termina en ${r.plate.slice(-2)}`}</p>
          <div className="mt-2 flex flex-wrap gap-2"><Badge tone={statusTone(r, status)}>{status}</Badge>{r.sample && <Badge>Ejemplo</Badge>}</div>
        </div>
        {!isClosed(r) && (
          <div className="flex flex-wrap gap-2">
            {r.status === 'confirmada' ? (
              <>
                <Button disabled={early} onClick={() => act(r, 'llegar', 'llegada registrada')}>Llegó</Button>
                <ConfirmButton label="No hay lugar" disabled={early} title={`¿${r.code} llegó y no hay lugar?`} confirm="Registrar sin lugar" onConfirm={() => act(r, 'sin-lugar', 'registrado sin lugar')}>Se cierra sin costo y se cuenta como promesa no cumplida. La persona verá otros recintos cercanos.</ConfirmButton>
                {late && <Button variant="secondary" onClick={() => act(r, 'no-llego', 'liberado')}>No llegó</Button>}
              </>
            ) : (
              <ConfirmButton variant="secondary" label="Registrar salida" title={`¿Salió ${r.code}?`} confirm="Registrar salida" onConfirm={() => act(r, 'salir', 'salida registrada')}>
                {out.minutes} minutos, {money(out.amount)} en caja simulada. Se borra la patente.
              </ConfirmButton>
            )}
          </div>
        )}
        {r.status === 'finalizada' && <p className="font-bold tabular-nums">{money(r.amount ?? 0)}</p>}
      </li>
    );
  };
  const group = (title: string, list: Reservation[], empty: string) => (
    <section>
      <h2 className="mb-3 text-xl">{title} <span className="font-semibold text-soft">({list.length})</span></h2>
      {list.length ? <ul className="grid gap-3">{list.map(card)}</ul> : <p className="text-soft">{empty}</p>}
    </section>
  );
  return (
    <div className="space-y-8">
      <h1 className="sr-only">Portería de {venue.name}</h1>
      <Stats items={[
        { label: 'Libres ahora', value: a.closed ? 'Cerrado' : `${a.free}`, note: `de ${a.capacity} lugares` },
        { label: 'Por llegar', value: String(all.filter((r) => r.status === 'confirmada' && dayString(r.start) <= today).length), note: 'reservas de hoy' },
        { label: 'Adentro', value: String(all.filter((r) => r.status === 'en-recinto').length), note: 'con reserva' },
        { label: 'Llegaron y tenían lugar', value: day.arrivals ? `${Math.round((day.honored / day.arrivals) * 100)} %` : 'Sin datos', note: day.arrivals ? `${day.honored} de ${day.arrivals} llegadas de hoy` : 'Se calcula con cada llegada' },
      ]} />
      {a.closed === 'sin-conexion' && <Notice tone="warn" title="Reservas en pausa">El recinto no está enviando datos. Las reservas ya hechas siguen aquí.</Notice>}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Field id="buscar-reserva" label="Buscar una reserva" hint="Código, lugar o últimos dígitos de la patente." className="w-full max-w-sm"><input id="buscar-reserva" type="search" className="field" autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)} /></Field>
        {samples
          ? <Button variant="secondary" size="sm" onClick={async () => { await repo.clearSamples(venue.id); toast('Ejemplos quitados'); }}>Quitar ejemplos</Button>
          : <Button variant="secondary" size="sm" onClick={async () => { await repo.loadSamples(venue.id); toast('Llegadas de ejemplo cargadas'); }}>Cargar llegadas de ejemplo</Button>}
      </div>
      {error && <Notice tone="stop" role="alert">{error}</Notice>}
      {!arriving.length && !inside.length && !done.length && !q ? (
        <Empty title="Hoy no hay reservas en este recinto">Haz una como conductor o carga llegadas de ejemplo para probar. Los ejemplos no suman a la caja.</Empty>
      ) : (
        <>
          {group('Por llegar', arriving, 'Nadie por llegar.')}
          {group('Adentro', inside, 'No hay vehículos con reserva adentro.')}
          {done.length > 0 && group('Cerradas hoy', done, '')}
        </>
      )}
    </div>
  );
}
