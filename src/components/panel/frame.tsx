'use client';

import { ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, type ReactNode } from 'react';
import { useLive, type Live } from '@/data/store';
import type { Venue } from '@/domain/types';
import { Badge, ButtonLink, Empty, Loading } from '../ui';

const TABS = [['', 'Portería'], ['/caja', 'Reservas y caja'], ['/afluencia', 'Afluencia'], ['/tarifas', 'Tarifas'], ['/lugares', 'Lugares'], ['/pagina', 'Página y conexión']] as const;

export function PanelFrame({ id, children }: { id: string; children: ReactNode }) {
  const live = useLive();
  const path = usePathname();
  const router = useRouter();
  const venue = live?.venues.find((v) => v.id === id);
  const current = path.slice(`/panel/${id}`.length);
  const tabs = useRef<HTMLElement>(null);
  // En pantallas angostas la pestaña actual puede quedar fuera de la vista.
  useEffect(() => {
    const nav = tabs.current;
    const tab = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (nav && tab) nav.scrollLeft = tab.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2;
  }, [current]);
  const offline = live?.snapshot.feeds[id]?.online === false;
  if (live && !venue) return <div className="wrap pt-10"><Empty title="No encontramos este recinto" action={<ButtonLink href="/panel">Ver recintos</ButtonLink>}>Los espacios publicados por vecinos quedan en el navegador donde se crearon.</Empty></div>;
  return (
    <>
      <div className="no-print border-b border-line bg-card">
        <div className="wrap flex flex-wrap items-center justify-between gap-3 pb-3 pt-4">
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <label className="min-w-0"><span className="sr-only">Recinto</span>
              <select className="field max-w-[calc(100vw-2rem)] text-lg font-extrabold" value={id} onChange={(e) => router.push(`/panel/${e.target.value}${current}`)}>
                {(live?.venues ?? []).map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                {!live && <option value={id}>Cargando recinto</option>}
              </select>
            </label>
            {offline && <Badge tone="warn">Reservas en pausa</Badge>}
          </div>
          <Link href={'/e/' + id} className="link inline-flex min-h-11 items-center gap-1.5 text-sm">Ver como conductor<ExternalLink className="size-4" aria-hidden="true" /></Link>
        </div>
        <nav ref={tabs} aria-label="Secciones del panel" className="wrap relative overflow-x-auto">
          <ul className="flex gap-1">
            {TABS.map(([href, label]) => (
              <li key={href}><Link href={`/panel/${id}${href}`} aria-current={current === href ? 'page' : undefined} className="inline-flex min-h-12 items-center whitespace-nowrap border-b-4 border-transparent px-3 text-sm font-bold text-soft hover:text-ink aria-[current]:border-signal aria-[current]:text-ink">{label}</Link></li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="wrap pt-8">{children}</div>
    </>
  );
}

/** Entrega el recinto y los datos vivos a una sección del panel. */
export function WithVenue({ id, children }: { id: string; children: (venue: Venue, live: Live) => ReactNode }) {
  const live = useLive();
  const venue = live?.venues.find((v) => v.id === id);
  return live && venue ? children(venue, live) : <Loading className="min-h-96" />;
}

export function Stats({ items }: { items: { label: string; value: string; note?: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line lg:grid-cols-4">
      {items.map((s) => (
        <div key={s.label} className="flex flex-col bg-card p-4">
          <dt className="text-sm font-semibold text-soft">{s.label}</dt>
          <dd className="mt-1 text-2xl font-black tabular-nums">{s.value}</dd>
          {s.note && <dd className="mt-1 text-xs text-soft">{s.note}</dd>}
        </div>
      ))}
    </dl>
  );
}

export function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
