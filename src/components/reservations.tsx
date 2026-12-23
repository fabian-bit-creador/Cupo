'use client';

import { MapPinned, Navigation } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useLive, useRepository, type Live } from '@/data/store';
import { money, perMinute } from '@/domain/format';
import { levelOfStall } from '@/domain/layout';
import { policyOf } from '@/domain/pricing';
import { EARLY_ARRIVAL, exitAmount, isClosed, liveStatus, stayLabel, type Action } from '@/domain/reservations';
import { clock, DAY, MIN } from '@/domain/time';
import type { Reservation, Venue } from '@/domain/types';
import { StallPlan } from './plan/stall-plan';
import { Badge, Button, ButtonLink, cx, Empty, Loading, Notice, PageTitle } from './ui';
import { ConfirmButton } from './ui/confirm';
import { useToast } from './ui/toast';
import { Alternatives } from './venue/alternatives';
import { availability } from '@/domain/availability';

const DEFAULT_TOLERANCE = 30;
const toleranceOf = (live: Live, venue?: Venue) => (venue ? policyOf(venue, live.world).tolerance : DEFAULT_TOLERANCE);
export const statusTone = (r: Reservation, text: string) =>
  r.status === 'en-recinto' ? (text === 'Tiempo excedido' ? 'warn' : 'signal') : r.status === 'confirmada' ? (text === 'Confirmada' || text === 'Te esperan' ? 'free' : 'warn') : r.status === 'sin-lugar' ? 'stop' : 'plain';

function span(ms: number) {
  const m = Math.max(1, Math.round(ms / MIN));
  if (m < 60) return `${m} min`;
  if (ms < DAY) return `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
  const d = Math.round(ms / DAY);
  return d === 1 ? '1 día' : `${d} días`;
}
function headline(r: Reservation, now: number, tolerance: number) {
  if (r.status === 'en-recinto') return r.end ? (r.end > now ? `Te quedan ${span(r.end - now)}` : `Te pasaste ${span(now - r.end)}`) : `Llevas ${span(now - (r.arrivedAt ?? r.start))}`;
  if (r.status !== 'confirmada') return null;
  if (now < r.start) return `Te esperan en ${span(r.start - now)}`;
  const limit = r.start + tolerance * MIN;
  return now < limit ? `Te guardan el lugar ${span(limit - now)} más` : 'Se cumplió la tolerancia de llegada';
}

export function ReservationList() {
  const live = useLive();
  if (!live) return <Loading label="Leyendo tus reservas" />;
  const mine = live.snapshot.reservations.filter((r) => !r.sample);
  const open = mine.filter((r) => !isClosed(r)).sort((a, b) => a.start - b.start);
  const past = mine.filter(isClosed).sort((a, b) => b.start - a.start);
  if (!mine.length)
    return <Empty title="Todavía no tienes reservas" action={<><ButtonLink href="/buscar">Buscar un lugar</ButtonLink><ButtonLink href="/eventos" variant="secondary">Ver eventos</ButtonLink></>}>Cuando reserves, aquí encontrarás tu lugar, tu código y cómo llegar.</Empty>;
  return (
    <div className="space-y-10">
      {open.length > 0 && <section aria-labelledby="vigentes"><h2 id="vigentes" className="mb-3 text-xl">Vigentes</h2><ul className="grid gap-3">{open.map((r) => <Row key={r.id} r={r} live={live} />)}</ul></section>}
      {past.length > 0 && <section aria-labelledby="anteriores"><h2 id="anteriores" className="mb-3 text-xl">Anteriores</h2><ul className="grid gap-3">{past.slice(0, 50).map((r) => <Row key={r.id} r={r} live={live} />)}</ul></section>}
    </div>
  );
}
function Row({ r, live }: { r: Reservation; live: Live }) {
  const status = liveStatus(r, live.now, toleranceOf(live, live.venues.find((v) => v.id === r.venueId)));
  return (
    <li className="relative flex items-center gap-4 rounded-lg border border-line bg-card p-4 has-[a:hover]:border-signal">
      <p className={cx('grid h-16 w-14 shrink-0 place-items-center rounded-sm border-x-2 border-t-2 text-lg font-black', isClosed(r) ? 'border-line-strong text-soft' : 'border-ink bg-asphalt text-lime')}>{r.stall ?? 'P'}</p>
      <div className="min-w-0 flex-1">
        <h3 className="text-lg leading-snug"><Link href={'/reservas/' + r.id} className="after:absolute after:inset-0">{r.venueName}</Link></h3>
        <p className="mt-0.5 text-sm text-soft">{stayLabel(r)}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1"><Badge tone={statusTone(r, status)}>{status}</Badge><span className="text-sm font-semibold">{r.amount !== null ? money(r.amount) : r.estimate !== null && !isClosed(r) ? `${money(r.estimate)} estimado` : ''}</span></div>
      </div>
    </li>
  );
}

export function ReservationPass({ id }: { id: string }) {
  const live = useLive();
  if (!live) return <Loading label="Leyendo tu reserva" className="min-h-96" />;
  const r = live.snapshot.reservations.find((x) => x.id === id);
  if (!r) return <Empty title="No encontramos esta reserva" action={<ButtonLink href="/reservas">Ver mis reservas</ButtonLink>}>Las reservas de esta demostración quedan en el navegador donde las hiciste.</Empty>;
  return <Pass r={r} live={live} />;
}

function Pass({ r, live }: { r: Reservation; live: Live }) {
  const repo = useRepository();
  const toast = useToast();
  const isNew = useSearchParams().get('nueva') === '1';
  const [gateId, setGateId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const venue = live.venues.find((v) => v.id === r.venueId);
  const tolerance = toleranceOf(live, venue);
  const status = liveStatus(r, live.now, tolerance);
  const level = venue?.layout && r.stall ? levelOfStall(venue.layout, r.stall) : undefined;
  const closed = isClosed(r);
  const minutes = r.end ? Math.round((r.end - r.start) / MIN) : 0;
  const canArrive = r.status === 'confirmada' && live.now >= r.start - EARLY_ARRIVAL;
  const act = async (action: Action, done: string) => {
    const result = await repo.act(r.id, action);
    setError(result.ok ? null : result.message);
    if (result.ok) toast(done);
  };
  const extend = async (extra: number) => {
    const result = await repo.extend(r.id, extra);
    setError(result.ok ? null : result.message);
    if (result.ok) toast(`Salida extendida ${extra} minutos`);
  };
  const sector = venue ? encodeURIComponent(`${venue.reference}, ${venue.comuna}, Santiago, Chile`) : '';
  const title = headline(r, live.now, tolerance);

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      {isNew && !closed && <Notice tone="ok" role="status" title="Reserva confirmada">Tu lugar queda guardado. Muestra el código {r.code} al llegar.</Notice>}
      <section className="asphalt on-asphalt overflow-hidden rounded-lg" aria-label="Comprobante">
        <div className="grid sm:grid-cols-[15rem_1fr]">
          <div className="flex flex-col items-center justify-center gap-1 border-paint/80 p-6 max-sm:border-b-4 sm:border-r-4">
            <p className="text-sm font-semibold text-paint-soft">{r.stall ? 'Tu lugar' : 'Tu código'}</p>
            <p className={cx('font-black leading-none tracking-tight', r.stall ? 'text-[5.5rem]' : 'text-4xl', closed ? 'text-paint-soft' : 'text-lime')}>{r.stall ?? r.code}</p>
            <p className="text-lg font-bold">{level?.name ?? (r.stall ? '' : 'Lugar garantizado')}</p>
          </div>
          <div className="space-y-4 p-6">
            <Badge tone={statusTone(r, status)}>{status}</Badge>
            <div>
              <h1 className="text-2xl font-black">{title ?? r.venueName}</h1>
              {title && <p className="mt-1 text-lg font-semibold text-paint-soft">{r.venueName}</p>}
            </div>
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <div><dt className="text-paint-soft">Horario</dt><dd className="font-bold">{stayLabel(r)}</dd></div>
              {r.stall && <div><dt className="text-paint-soft">Código para portería</dt><dd className="text-xl font-black tracking-wide">{r.code}</dd></div>}
              <div>
                <dt className="text-paint-soft">{r.amount !== null ? 'Total simulado' : 'Precio'}</dt>
                <dd className="font-bold">{r.amount !== null ? money(r.amount) : r.estimate !== null ? `${money(r.estimate)} estimado` : perMinute(r.rate)}{r.off > 0 && r.amount === null && `, con ${r.off} % menos`}</dd>
              </div>
              {r.plate && <div><dt className="text-paint-soft">Vehículo</dt><dd className="font-bold">Termina en {r.plate.slice(-2)}</dd></div>}
            </dl>
          </div>
        </div>
      </section>

      {error && <Notice tone="stop" role="alert">{error}</Notice>}

      {!closed && (
        <section aria-label="Acciones" className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {r.status === 'confirmada' && <Button className="max-sm:col-span-2" disabled={!canArrive} onClick={() => act('llegar', 'Llegada registrada')}>Ya llegué</Button>}
          {r.status === 'en-recinto' && (
            <ConfirmButton variant="secondary" label="Registrar salida" title="¿Registrar tu salida?" confirm="Registrar salida" onConfirm={() => act('salir', 'Salida registrada')}>
              Se calcula {money(exitAmount(r, live.now).amount)} por {exitAmount(r, live.now).minutes} minutos y se libera tu lugar. No se cobra nada.
            </ConfirmButton>
          )}
          {r.end && <><Button variant="secondary" onClick={() => extend(30)}>Extender 30 min</Button><Button variant="secondary" onClick={() => extend(60)}>Extender 1 hora</Button></>}
          {canArrive && (
            <ConfirmButton label="Llegué y no hay lugar" title="¿Llegaste y no hay lugar?" confirm="Sí, no hay lugar" onConfirm={() => act('sin-lugar', 'Lo registramos')}>
              Cerramos esta reserva sin costo, el recinto queda informado y te mostramos el lugar libre más cercano.
            </ConfirmButton>
          )}
          {r.status === 'confirmada' && (
            <ConfirmButton label="Cancelar reserva" title="¿Cancelar esta reserva?" confirm="Cancelar reserva" onConfirm={() => act('cancelar', 'Reserva cancelada')}>Se libera tu lugar y no pagas nada. No podrás deshacerlo.</ConfirmButton>
          )}
          {r.status === 'confirmada' && !canArrive && <p className="col-span-2 w-full text-sm text-soft">Podrás marcar tu llegada desde las {clock(r.start - EARLY_ARRIVAL)}.</p>}
        </section>
      )}

      {r.status === 'sin-lugar' && venue && (
        <section aria-labelledby="planb" className="space-y-4">
          <div><h2 id="planb" className="text-2xl">Tu plan B</h2><p className="mt-1 text-soft">Estos son los lugares libres más cercanos para quedarte el mismo tiempo. No pagas por la reserva fallida.</p></div>
          <Alternatives venue={venue} start={Math.ceil(live.now / (5 * MIN)) * 5 * MIN} minutes={minutes} />
        </section>
      )}

      {!closed && venue && level && venue.layout && (
        <section aria-labelledby="guia" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><h2 id="guia" className="text-2xl">Cómo llegar a tu lugar</h2><p className="mt-1 text-soft">Baja al {level.name.toLowerCase()} y sigue la línea hasta la fila {r.stall![0]}.</p></div>
            {venue.layout.gates.some((g) => g.level === level.id) && (
              <label className="w-full text-sm font-bold sm:w-auto">Y después caminas a
                <select className="field mt-1.5 font-normal" value={gateId} onChange={(e) => setGateId(e.target.value)}><option value="">Elige una salida</option>{venue.layout.gates.filter((g) => g.level === level.id).map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
              </label>
            )}
          </div>
          <StallPlan level={level} states={availability(venue, live.world, Math.max(r.start, live.now), Math.max(30, minutes)).stalls} selected={r.stall} gates={venue.layout.gates} gateId={gateId} route label={`Recorrido al lugar ${r.stall}`} />
        </section>
      )}

      {!closed && venue && (
        <section aria-labelledby="ir" className="border-t border-line pt-6">
          <h2 id="ir" className="text-xl">Ir al sector</h2>
          <p className="mt-1 max-w-xl text-sm text-soft">{venue.access} El recinto es ficticio: estos enlaces abren solo el sector, no una entrada real.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong bg-card px-4 text-sm font-bold hover:bg-sunken" href={`https://www.google.com/maps/search/?api=1&query=${sector}`} target="_blank" rel="noopener noreferrer"><MapPinned className="size-4" aria-hidden="true" />Abrir en Google Maps</a>
            <a className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong bg-card px-4 text-sm font-bold hover:bg-sunken" href={`https://waze.com/ul?q=${sector}`} target="_blank" rel="noopener noreferrer"><Navigation className="size-4" aria-hidden="true" />Abrir en Waze</a>
          </div>
        </section>
      )}
      {closed && venue && <ButtonLink href={'/e/' + venue.id} variant="secondary">Reservar de nuevo</ButtonLink>}
    </div>
  );
}

export const ReservationsPage = () => (
  <div className="space-y-8"><PageTitle title="Tus reservas">Se guardan solo en este navegador.</PageTitle><ReservationList /></div>
);
