'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { eventBySlug } from '@/data/events';
import { cleanPlate, PLATE } from '@/data/local-repository';
import { useLive, useRepository, type Live } from '@/data/store';
import { availability, freeStalls, isBookable } from '@/domain/availability';
import { money, perMinute } from '@/domain/format';
import { bestStall, kindOfStall, levelOfStall } from '@/domain/layout';
import { policyOf, quote, sameQuote, type Quote } from '@/domain/pricing';
import type { Venue } from '@/domain/types';
import { useWhen, whenQuery } from './search/when';
import { Button, ButtonLink, Empty, Field, Loading, Notice } from './ui';
import { Alternatives } from './venue/alternatives';
import { closedText } from './venue/bits';
import { PriceLines } from './venue/venue-screen';

export function Checkout({ id }: { id: string }) {
  const live = useLive();
  if (!live) return <Loading className="min-h-96" />;
  const venue = live.venues.find((v) => v.id === id);
  if (!venue) return <Empty title="No encontramos este recinto" action={<ButtonLink href="/buscar">Buscar un lugar</ButtonLink>} />;
  return <Loaded venue={venue} live={live} />;
}

const amount = (q: Quote) => (q.total === null ? perMinute(q.rate) : money(q.total));

function Loaded({ venue, live }: { venue: Venue; live: Live }) {
  const router = useRouter();
  const repo = useRepository();
  const { when, params } = useWhen(live.now);
  const event = eventBySlug(params.get('evento') ?? '');
  const [plate, setPlate] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const start = when.start;
  const a = start ? availability(venue, live.world, start, when.minutes) : null;
  const current = start ? quote(venue, live.world, start, when.minutes) : null;
  const [accepted, setAccepted] = useState<Quote | null>(current);
  const back = `/e/${venue.id}?` + whenQuery(when, { evento: event?.slug });
  if (busy && !problem) return <Loading label="Confirmando tu reserva" className="min-h-96" />;
  if (!start || !a || !current || !accepted)
    return <Empty title="Falta elegir una hora válida" action={<ButtonLink href={back}>Elegir la hora</ButtonLink>}>{when.error}</Empty>;

  const free = venue.layout ? freeStalls(venue, a) : null;
  const wanted = params.get('lugar');
  const lost = Boolean(free && wanted && !free.has(wanted));
  const stall = free ? (wanted && free.has(wanted) ? wanted : (bestStall(venue.layout!, free, wanted ? kindOfStall(venue.layout!, wanted) : 'normal')?.stall.id ?? null)) : null;
  const bookable = isBookable(a) && (!venue.layout || stall !== null);
  const changed = !sameQuote(accepted, current);
  const tolerance = policyOf(venue, live.world).tolerance;

  async function confirm(e: React.FormEvent) {
    e.preventDefault();
    if (!PLATE.test(cleanPlate(plate))) {
      setError('Escribe la patente con el formato ABCD12 o AB1234.');
      document.getElementById('patente')?.focus();
      return;
    }
    setError(null);
    setProblem(null);
    setBusy(true);
    const result = await repo.book({ venueId: venue.id, start: start!, minutes: when.minutes, stall, kind: 'normal', plate, accepted: accepted!, eventSlug: event?.slug });
    if (result.ok) return router.replace(`/reservas/${result.reservation.id}?nueva=1`);
    setProblem(result.message);
    setBusy(false);
  }

  if (!bookable)
    return (
      <div className="max-w-2xl space-y-5">
        <h1 className="text-3xl font-black">Este lugar ya no está disponible</h1>
        <Notice tone="stop" title={closedText(a) ?? 'Se ocupó el último lugar para esa hora'}>Tu reserva no se hizo. Estos recintos tienen lugar a la misma hora.</Notice>
        <Alternatives venue={venue} start={start} minutes={when.minutes} event={event?.slug} />
        <Link href={back} className="link inline-flex min-h-11 items-center">Cambiar la hora en {venue.name}</Link>
      </div>
    );

  const summary = (
    <div className="rounded-lg border border-line bg-card p-5">
      <PriceLines quote={current} start={start} minutes={when.minutes} stall={stall ? `${stall}, ${levelOfStall(venue.layout!, stall)!.name}` : null} />
    </div>
  );
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_23rem]">
      <form onSubmit={confirm} noValidate className="max-w-xl space-y-6">
        <div>
          <h1 className="text-3xl font-black">Revisa y confirma</h1>
          <p className="mt-2 text-soft">{venue.name}. {venue.address}, {venue.comuna}.</p>
        </div>
        {lost && <Notice tone="warn" title={`El lugar ${wanted} se ocupó`}>Te asignamos el {stall}. <Link className="link" href={back}>Elegir otro</Link></Notice>}
        {changed && (
          <Notice tone="warn" role="alert" title={`El precio cambió de ${amount(accepted)} a ${amount(current)}`}>
            <p>Acepta el nuevo precio para continuar.</p>
            <Button size="sm" variant="secondary" onClick={() => { setAccepted(current); setProblem(null); }}>Aceptar {amount(current)}</Button>
          </Notice>
        )}
        {problem && !changed && <Notice tone="stop" role="alert" title="No se hizo la reserva">{problem}</Notice>}
        <Field id="patente" label="Patente del vehículo" error={error} hint="La usan en portería para reconocerte. La borramos cuando termina tu reserva. Para probar, usa ABCD12.">
          <input id="patente" name="patente" className="field max-w-52 text-xl font-bold uppercase tracking-widest" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={9} value={plate} aria-invalid={Boolean(error)} aria-describedby={error ? 'patente-error' : 'patente-ayuda'} onChange={(e) => { setPlate(e.target.value); setError(null); }} />
        </Field>
        <ul className="space-y-1.5 border-l-4 border-tope pl-4 text-sm">
          <li>Guardan tu lugar {tolerance} minutos después de tu hora de llegada.</li>
          <li>Puedes cancelar sin costo hasta que llegues.</li>
          <li>Esta es una demostración: no pagas nada y ningún recinto recibe la reserva.</li>
        </ul>
        <div className="lg:hidden">{summary}</div>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={changed || busy}>Confirmar reserva</Button>
          <ButtonLink href={back} variant="secondary">Volver</ButtonLink>
        </div>
      </form>
      <aside className="hidden lg:block" aria-label="Resumen">{summary}</aside>
    </div>
  );
}
