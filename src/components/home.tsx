'use client';

import Link from 'next/link';
import { agenda } from '@/data/events';
import { useLive } from '@/data/store';
import { isBookable } from '@/domain/availability';
import { money, places } from '@/domain/format';
import { options } from '@/domain/search';
import { clock, dateLong } from '@/domain/time';
import { DEFAULT_MINUTES, nextSlot } from './search/when';
import { cx, Loading } from './ui';

const near = (o: { meters: number }) => o.meters <= 2500;

export function EventRows({ limit = 9 }: { limit?: number }) {
  const live = useLive();
  if (!live) return <Loading label="Cargando eventos" />;
  return (
    <ul className="divide-y divide-line border-y border-line">
      {agenda(live.now).slice(0, limit).map((e) => {
        const list = options(live.venues, live.world, e, e.arrive, e.stay).filter((o) => near(o) && isBookable(o.availability));
        const free = list.reduce((n, o) => n + o.availability.free, 0);
        const from = Math.min(...list.map((o) => o.quote.total ?? Infinity));
        return (
          <li key={e.slug} className="relative grid grid-cols-[4.5rem_1fr] items-center gap-x-4 gap-y-1 py-4 hover:bg-card sm:grid-cols-[5.5rem_1fr_auto] sm:px-3">
            <p className="row-span-2 text-center leading-none sm:row-span-1">
              <span className="block text-3xl font-black tabular-nums">{dateLong(e.start).match(/\d+/)}</span>
              <span className="mt-1 block text-sm font-semibold text-soft">{dateLong(e.start).split(' ').at(-1)}</span>
            </p>
            <div className="min-w-0">
              <h3 className="text-lg"><Link href={'/eventos/' + e.slug} className="after:absolute after:inset-0">{e.title}</Link></h3>
              <p className="text-sm text-soft">{e.place}, {dateLong(e.start).split(' ')[0]} a las {clock(e.start)}</p>
            </div>
            <p className="text-sm sm:text-right">
              <span className={cx('font-bold', free ? 'text-free' : 'text-stop')}>{free ? `${places(free)} cerca` : 'Sin lugares cerca'}</span>
              {free > 0 && <span className="text-soft sm:block"> desde {money(from)}</span>}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

/** Letrero de disponibilidad, como los que hay a la entrada de un estacionamiento. */
export function Board() {
  const live = useLive();
  const ids = ['nueva-lyon', 'bellas-artes', 'nunoa', 'alto-canelo', 'manuel-montt', 'el-golf'];
  return (
    <ul className="grid gap-px overflow-hidden rounded-lg border-4 border-asphalt-deep bg-asphalt-line sm:grid-cols-2 lg:grid-cols-3">
      {ids.map((id) => {
        const venue = live?.venues.find((v) => v.id === id);
        const o = live && venue ? options([venue], live.world, venue, nextSlot(live.now), DEFAULT_MINUTES)[0]! : null;
        const open = o && isBookable(o.availability);
        return (
          <li key={id} className="on-asphalt relative flex min-h-24 items-center justify-between gap-4 bg-asphalt-deep px-4 py-3 text-paint has-[a:hover]:bg-asphalt">
            <div className="min-w-0">
              <h3 className="text-base leading-snug"><Link href={'/e/' + id} className="after:absolute after:inset-0">{venue?.name ?? 'Consultando'}</Link></h3>
              <p className="mt-0.5 text-sm text-paint-soft">{o ? `${money(o.quote.total ?? 0)} por 2 horas` : ' '}</p>
            </div>
            <p className="shrink-0 text-right leading-none">
              <span className={cx('block text-3xl font-black tabular-nums', open ? 'text-lime' : 'text-paint-soft')}>{o ? (o.availability.closed ? 0 : o.availability.free) : ''}</span>
              <span className="mt-1 block text-xs font-bold text-paint-soft">{o ? (o.availability.closed ? 'cerrado' : 'libres') : ''}</span>
            </p>
          </li>
        );
      })}
    </ul>
  );
}
