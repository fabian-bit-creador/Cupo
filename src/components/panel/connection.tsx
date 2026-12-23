'use client';

import { Copy } from 'lucide-react';
import { useRepository, type Live } from '@/data/store';
import type { FeedSource, Venue } from '@/domain/types';
import { Badge, Button, cx, Notice, PageTitle } from '../ui';
import { useToast } from '../ui/toast';
import { WithVenue } from './frame';

export const Connection = ({ id }: { id: string }) => <WithVenue id={id}>{(venue, live) => <Loaded venue={venue} live={live} />}</WithVenue>;

const SOURCES: { id: FeedSource; title: string; text: string; gives: string }[] = [
  { id: 'manual', title: 'Conteo manual', text: 'Portería marca entradas y salidas. Sirve para partir hoy.', gives: 'Garantiza capacidad' },
  { id: 'barrera', title: 'Barrera o contador', text: 'Cada entrada y salida ajusta los lugares disponibles.', gives: 'Garantiza capacidad' },
  { id: 'camara', title: 'Cámaras con detección', text: 'Reconocen qué plazas están ocupadas. Requieren un plano y calibración en el lugar.', gives: 'Muestra el lugar exacto' },
];

function Loaded({ venue, live }: { venue: Venue; live: Live }) {
  const repo = useRepository();
  const toast = useToast();
  const feed = live.snapshot.feeds[venue.id] ?? { source: venue.layout ? 'camara' : 'manual', online: true };
  const url = `${window.location.origin}/e/${venue.id}`;
  const save = async (next: typeof feed, text: string) => { const r = await repo.saveFeed(venue.id, next); toast(r.ok ? text : r.message); };
  return (
    <div className="space-y-10">
      <PageTitle title="Página y conexión">La dirección pública de tu recinto y de dónde salen los lugares libres.</PageTitle>
      <section aria-labelledby="mi-pagina" className="rounded-lg border border-line bg-card p-5">
        <h2 id="mi-pagina" className="text-xl">Tu página</h2>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <p className="min-w-0 flex-1 basis-60 break-all rounded-md bg-sunken px-3 py-3 text-sm font-semibold">{url}</p>
          <Button variant="secondary" onClick={async () => { try { await navigator.clipboard.writeText(url); toast('Dirección copiada'); } catch { toast('No se pudo copiar. Selecciona la dirección y cópiala.'); } }}><Copy className="size-4" aria-hidden="true" />Copiar</Button>
        </div>
        <p className="mt-4 max-w-2xl text-sm text-soft">Cuando el servicio sea real, podrás poner esta dirección como sitio web o enlace de reservas en tu perfil de Google Maps, en tu Instagram o en un letrero de la entrada. Hoy no lo hagas: la página muestra lugares simulados.</p>
      </section>
      <section aria-labelledby="fuente">
        <h2 id="fuente" className="text-xl">De dónde vienen los lugares libres</h2>
        <fieldset className="mt-4 grid gap-3 lg:grid-cols-3">
          <legend className="sr-only">Fuente de disponibilidad</legend>
          {SOURCES.map((s) => (
            <label key={s.id} className={cx('relative flex cursor-pointer flex-col rounded-lg border bg-card p-4 has-focus-visible:outline-3 has-focus-visible:outline-signal', feed.source === s.id ? 'border-signal ring-2 ring-signal' : 'border-line')}>
              <span className="flex items-center gap-3 text-lg font-extrabold"><input type="radio" name="fuente" className="size-5 accent-signal" checked={feed.source === s.id} onChange={() => save({ ...feed, source: s.id }, 'Fuente guardada')} />{s.title}</span>
              <span className="mt-2 flex-1 text-sm text-soft">{s.text}</span>
              <span className="mt-3"><Badge tone="signal">{s.gives}</Badge></span>
            </label>
          ))}
        </fieldset>
        {feed.source === 'camara' && !venue.layout && <Notice tone="warn" className="mt-4" title="Falta el plano">Dibuja un plano en Lugares para asociar cada plaza con la cámara. Mientras tanto se reserva por capacidad.</Notice>}
        <p className="mt-3 text-sm text-soft">Esta elección es una simulación: todavía no hay equipos conectados.</p>
      </section>
      <section aria-labelledby="corte" className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line bg-card p-5">
        <div className="max-w-xl">
          <h2 id="corte" className="text-xl">{feed.online ? 'Recibiendo datos' : 'Sin datos del recinto'}</h2>
          <p className="mt-1 text-sm text-soft">{feed.online ? 'Si se corta la conexión, Cupo deja de vender para no prometer lugares que no puede comprobar.' : 'Las reservas nuevas están en pausa. Las que ya existen se mantienen en portería.'}</p>
        </div>
        <Button variant="secondary" onClick={() => save({ ...feed, online: !feed.online }, feed.online ? 'Reservas en pausa' : 'Reservas activas')}>{feed.online ? 'Simular corte de conexión' : 'Restablecer conexión'}</Button>
      </section>
    </div>
  );
}
