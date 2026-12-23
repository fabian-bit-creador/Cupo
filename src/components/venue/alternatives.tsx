'use client';

import { useLive } from '@/data/store';
import { alternatives } from '@/domain/search';
import type { Venue } from '@/domain/types';
import { whenQuery, resolveWhen } from '../search/when';
import { clock, dayString } from '@/domain/time';
import { VenueCard } from './venue-card';

/** Plan B: lugares con espacio a la misma hora, ordenados por cercanía al recinto original. */
export function Alternatives({ venue, start, minutes, event }: { venue: Venue; start: number; minutes: number; event?: string }) {
  const live = useLive();
  if (!live) return null;
  const list = alternatives(venue, live.venues, live.world, start, minutes);
  const when = resolveWhen(dayString(start), clock(start), minutes, live.now);
  if (!list.length) return <p className="text-soft">No hay otro recinto con lugar a menos de 5 km a esa hora. Prueba con otro horario.</p>;
  return (
    <div className="grid gap-3">
      {list.map((o) => <VenueCard key={o.venue.id} option={o} href={`/e/${o.venue.id}?` + whenQuery(when, { evento: event })} walkTo={venue.name} />)}
    </div>
  );
}
