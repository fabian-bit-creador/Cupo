'use client';

import { useState } from 'react';
import { eventBySlug, schedule } from '@/data/events';
import { useLive } from '@/data/store';
import { isBookable } from '@/domain/availability';
import { money, places } from '@/domain/format';
import { options, sortOptions, type Sort } from '@/domain/search';
import { clock, dateLong, dayString, endLabel, MIN } from '@/domain/time';
import { SantiagoMap } from './search/santiago-map';
import { whenQuery } from './search/when';
import { ButtonLink, Choices, Empty, Loading } from './ui';
import { VenueCard } from './venue/venue-card';

const NEAR = 2500;
export function EventScreen({ slug }: { slug: string }) {
  const live = useLive();
  const [sort, setSort] = useState<Sort>('cerca');
  const [picked, setPicked] = useState<string | null>(null);
  const seed = eventBySlug(slug)!;
  if (!live) return <Loading label="Buscando lugares cerca del evento" className="min-h-96" />;
  const e = schedule(seed, live.now);
  const list = sortOptions(options(live.venues.filter((v) => v.local?.status !== 'en-revision'), live.world, e, e.arrive, e.stay), sort).filter((o) => o.meters <= NEAR);
  const free = list.filter((o) => isBookable(o.availability)).reduce((n, o) => n + o.availability.free, 0);
  const when = { day: dayString(e.arrive), time: clock(e.arrive), minutes: e.stay };
  return (
    <div className="space-y-8">
      <ol className="grid gap-px overflow-hidden rounded-lg bg-line sm:grid-cols-3">
        {[[clock(e.arrive), 'Llegas y estacionas', `${e.early} minutos antes, para caminar con calma`], [clock(e.start), 'Empieza', `${dateLong(e.start)}`], [endLabel(e.arrive, e.arrive + e.stay * MIN), 'Sales', 'Con 30 minutos de margen después del final']].map(([time, title, text]) => (
          <li key={title} className="bg-card p-4"><p className="text-xl font-black tabular-nums">{time}</p><p className="mt-1 font-bold">{title}</p><p className="text-sm text-soft">{text}</p></li>
        ))}
      </ol>
      <section aria-labelledby="cerca">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
          <div><h2 id="cerca" className="text-2xl">{free ? `${places(free)} a pie del evento` : 'No quedan lugares a pie del evento'}</h2><p className="mt-1 text-soft">Precio total por toda la estadía sugerida.</p></div>
          {list.length > 1 && <Choices legend="Ordenar" hideLegend name="orden" value={sort} onChange={setSort} options={[{ value: 'cerca', label: 'Más cerca' }, { value: 'precio', label: 'Menor precio' }]} />}
        </div>
        {!list.length && <Empty title="Todavía no hay recintos cerca" action={<ButtonLink href="/ofrecer">Ofrece tu espacio</ButtonLink>}>¿Vives a pocas cuadras? Tu espacio puede ser el primero.</Empty>}
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <div className="space-y-3">{list.map((o) => <VenueCard key={o.venue.id} option={o} href={`/e/${o.venue.id}?` + whenQuery(when, { evento: e.slug })} highlighted={picked === o.venue.id} />)}</div>
          <SantiagoMap className="h-96 lg:sticky lg:top-4 lg:h-[34rem]" target={{ name: e.place, lat: e.lat, lng: e.lng }} selected={picked}
            onSelect={(id) => { setPicked(id); document.getElementById('recinto-' + id)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }}
            pins={list.map((o) => ({ id: o.venue.id, lat: o.venue.lat, lng: o.venue.lng, name: o.venue.name, muted: !isBookable(o.availability), label: isBookable(o.availability) ? money(o.quote.total ?? 0) : o.availability.closed ? 'Cerrado' : 'Completo' }))} />
        </div>
      </section>
    </div>
  );
}
