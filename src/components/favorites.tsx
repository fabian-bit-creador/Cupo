'use client';

import { useLive } from '@/data/store';
import { options } from '@/domain/search';
import { clock, dayString } from '@/domain/time';
import { DEFAULT_MINUTES, nextSlot, whenQuery } from './search/when';
import { ButtonLink, Empty, Loading } from './ui';
import { VenueCard } from './venue/venue-card';

export function Favorites() {
  const live = useLive();
  if (!live) return <Loading label="Leyendo tus guardados" />;
  const saved = live.venues.filter((v) => live.snapshot.favorites.includes(v.id));
  if (!saved.length) return <Empty title="Aún no guardas recintos" action={<ButtonLink href="/buscar">Buscar un lugar</ButtonLink>}>Guarda los que usas seguido para ver si tienen lugar antes de salir.</Empty>;
  const start = nextSlot(live.now);
  const when = { day: dayString(start), time: clock(start), minutes: DEFAULT_MINUTES };
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {saved.map((v) => <VenueCard key={v.id} option={options([v], live.world, v, start, DEFAULT_MINUTES)[0]!} href={`/e/${v.id}?` + whenQuery(when)} showWalk={false} />)}
    </div>
  );
}
