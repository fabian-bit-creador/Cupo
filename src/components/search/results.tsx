'use client';

import { List, LocateFixed, Map as MapIcon, Search } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { eventBySlug, schedule } from '@/data/events';
import { PLACES } from '@/data/places';
import { useLive, type Live } from '@/data/store';
import { isBookable } from '@/domain/availability';
import { money, perMinute, places as placesText } from '@/domain/format';
import type { Point } from '@/domain/geo';
import { findPlace, options, parsePhrase, sortOptions, type Option, type Sort } from '@/domain/search';
import { clock, dateLong, dateShort, dayString, durationLabel, endLabel, MIN } from '@/domain/time';
import type { Feature } from '@/domain/types';
import { Button, Choices, cx, Empty, Field, Loading, Notice } from '../ui';
import { VenueCard } from '../venue/venue-card';
import { SantiagoMap } from './santiago-map';
import { PlaceInput } from './search-form';
import { useWhen, WhenFields, whenQuery } from './when';

const NEAR = 3000;
type Kind = 'todos' | 'recintos' | 'vecinos';
const NEEDS: [Feature, string][] = [['techado', 'Techado'], ['accesible', 'Lugar accesible'], ['electrico', 'Carga eléctrica']];

export function Results() {
  const live = useLive();
  return live ? <Loaded live={live} /> : <Loading className="min-h-[60vh]" />;
}

function Loaded({ live }: { live: Live }) {
  const { when, params, set } = useWhen(live.now);
  const id = useId();
  const q = params.get('q') ?? '';
  const event = eventBySlug(params.get('evento') ?? '');
  const sort: Sort = params.get('orden') === 'precio' ? 'precio' : 'cerca';
  const kind = (['recintos', 'vecinos'].includes(params.get('tipo') ?? '') ? params.get('tipo') : 'todos') as Kind;
  const needs = (params.get('con') ?? '').split(',').filter(Boolean) as Feature[];
  const [draft, setDraft] = useState(q);
  const [picked, setPicked] = useState<string | null>(null);
  const [view, setView] = useState<'lista' | 'mapa'>('lista');
  const [here, setHere] = useState<(Point & { name: string }) | null>(null);
  const [locating, setLocating] = useState<string | null>(null);
  const [showFar, setShowFar] = useState(false);
  // En el teléfono, con una búsqueda hecha, primero van los resultados.
  const [editing, setEditing] = useState(!q && !event);

  const found = useMemo(() => {
    if (event) return { name: event.place, lat: event.lat, lng: event.lng };
    if (!q) return here;
    return findPlace(q, [...PLACES, ...live.venues.map((v) => ({ name: v.name, alias: `${v.address} ${v.reference}`.toLowerCase(), lat: v.lat, lng: v.lng }))]);
  }, [event, q, here, live.venues]);
  const unknown = Boolean(q) && !event && !found;

  const list = useMemo(() => {
    if (!when.start) return [];
    const venues = live.venues.filter((v) =>
      v.local?.status !== 'en-revision' &&
      (kind === 'todos' || (kind === 'vecinos') === (v.kind === 'vecino')) &&
      needs.every((n) => v.features.includes(n)));
    return sortOptions(options(venues, live.world, found ?? PLACES[0]!, when.start, when.minutes), found ? sort : 'precio');
  }, [live, when.start, when.minutes, kind, needs, found, sort]);
  const near = found ? list.filter((o) => o.meters <= NEAR) : list;
  const far = found ? list.filter((o) => o.meters > NEAR) : [];
  const shown = showFar || !near.length ? [...near, ...far] : near;
  const open = near.filter((o) => isBookable(o.availability));
  const total = open.reduce((n, o) => n + o.availability.free, 0);

  const pins = shown.map((o) => ({
    id: o.venue.id, lat: o.venue.lat, lng: o.venue.lng, name: o.venue.name, muted: !isBookable(o.availability),
    label: isBookable(o.availability) ? (o.quote.total === null ? perMinute(o.quote.rate).replace(' por minuto', '/min') : money(o.quote.total)) : o.availability.closed ? 'Cerrado' : 'Completo',
  }));

  const href = (o: Option) => `/e/${o.venue.id}?` + whenQuery(when, { evento: event?.slug });
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const phrase = parsePhrase(draft, live.now);
    setHere(null);
    setEditing(false);
    set({ q: phrase.text || draft.trim(), evento: null, ...(phrase.arrive ? { llegada: `${dayString(phrase.arrive)}T${clock(phrase.arrive)}` } : {}) });
  }
  function locate() {
    setLocating('Buscando tu ubicación…');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { setHere({ name: 'Tu ubicación', lat: coords.latitude, lng: coords.longitude }); setLocating(null); setDraft(''); set({ q: null, evento: null }); },
      () => setLocating('No pudimos leer tu ubicación. Revisa el permiso del navegador o escribe un destino.'),
      { timeout: 10_000, maximumAge: 60_000 },
    );
  }
  function pick(venueId: string) {
    setPicked(venueId);
    document.getElementById('recinto-' + venueId)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  const selected = shown.find((o) => o.venue.id === picked);

  return (
    <div className="wrap pt-6">
      <h1 className="text-2xl font-black">{found ? `Dónde estacionar cerca de ${found.name}` : 'Buscar un lugar'}</h1>

      {!editing && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-line bg-card py-2 pl-4 pr-2 lg:hidden">
          <p className="text-sm font-semibold">{when.start ? `${dateShort(when.start)}, ${when.time}. ${durationLabel(when.minutes)}` : 'Elige cuándo llegas'}</p>
          <Button size="sm" variant="quiet" onClick={() => setEditing(true)}>Cambiar</Button>
        </div>
      )}
      <form onSubmit={submit} className={cx(!editing && 'max-lg:hidden', 'mt-4 grid gap-4 rounded-lg border border-line bg-card p-4 lg:grid-cols-[1fr_1.35fr] lg:items-start')}>
        <Field id={id} label="¿A dónde vas?">
          <div className="flex gap-2">
            <PlaceInput id={id} value={draft || (event ? event.place : '')} onChange={setDraft} />
            <Button type="submit" className="px-4" aria-label="Buscar"><Search className="size-5" aria-hidden="true" /></Button>
          </div>
        </Field>
        <WhenFields when={when} now={live.now} onChange={(n) => set({ llegada: `${n.day}T${n.time}`, min: String(n.minutes) })} />
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
        <Choices legend="Tipo de lugar" hideLegend name="tipo" value={kind} onChange={(v) => set({ tipo: v === 'todos' ? null : v })} options={[{ value: 'todos', label: 'Todos' }, { value: 'recintos', label: 'Estacionamientos' }, { value: 'vecinos', label: 'Vecinos' }]} />
        <fieldset className="flex flex-wrap gap-x-4 gap-y-1">
          <legend className="sr-only">Necesito</legend>
          {NEEDS.map(([feature, label]) => (
            <label key={feature} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold">
              <input type="checkbox" className="size-5 accent-signal" checked={needs.includes(feature)} onChange={(e) => set({ con: (e.target.checked ? [...needs, feature] : needs.filter((n) => n !== feature)).join(',') || null })} />
              {label}
            </label>
          ))}
        </fieldset>
      </div>

      {event && (() => { const e = schedule(event, live.now); return (
        <Notice className="mt-4" title={`${e.title} en ${e.place}`}>
          <p>Empieza el {dateLong(e.start)} a las {clock(e.start)}. Te sugerimos llegar {e.early} minutos antes; puedes cambiar la hora.</p>
        </Notice>
      ); })()}
      {unknown && <Notice tone="warn" className="mt-4" role="status" title={`No encontramos “${q}”`}><p>Prueba con una comuna, un estadio o una estación de metro de Santiago. Mientras tanto te mostramos todos los recintos.</p></Notice>}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="font-semibold">
          {when.start === null ? 'Corrige la hora para ver lugares.' : found
            ? open.length ? `${placesText(total)} en ${open.length === 1 ? '1 recinto' : `${open.length} recintos`} a menos de 3 km` : 'No quedan lugares a menos de 3 km a esa hora'
            : `${open.length} recintos con lugar en Santiago`}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {found && <label className="inline-flex items-center gap-2 text-sm font-semibold">Ordenar
            <select className="min-h-11 rounded-md border border-line-strong bg-card px-2" value={sort} onChange={(e) => set({ orden: e.target.value === 'precio' ? 'precio' : null })}><option value="cerca">Más cerca</option><option value="precio">Menor precio</option></select>
          </label>}
          {!found && <Button size="sm" variant="secondary" onClick={locate}><LocateFixed className="size-4" aria-hidden="true" />Usar mi ubicación</Button>}
          <Button size="sm" variant="secondary" className="lg:hidden" onClick={() => setView(view === 'lista' ? 'mapa' : 'lista')}>
            {view === 'lista' ? <MapIcon className="size-4" aria-hidden="true" /> : <List className="size-4" aria-hidden="true" />}{view === 'lista' ? 'Ver mapa' : 'Ver lista'}
          </Button>
        </div>
      </div>
      {locating && <p role="status" className="mt-2 text-sm text-soft">{locating}</p>}

      <div className="mt-4 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <div className={cx('min-w-0 space-y-3', view === 'mapa' && 'hidden lg:block')}>
          {shown.map((o) => <VenueCard key={o.venue.id} option={o} href={href(o)} highlighted={picked === o.venue.id} showWalk={Boolean(found)} />)}
          {when.start !== null && !shown.length && (
            <Empty title="Ningún recinto cumple esos filtros" action={<Button variant="secondary" onClick={() => set({ tipo: null, con: null })}>Quitar filtros</Button>}>Quita alguno para ver más opciones.</Empty>
          )}
          {near.length > 0 && far.length > 0 && <Button variant="secondary" className="w-full" onClick={() => setShowFar(!showFar)}>{showFar ? 'Mostrar solo los cercanos' : `Ver ${far.length} recintos más lejos`}</Button>}
        </div>
        <div className={cx('sticky top-4', view === 'lista' && 'hidden lg:block')}>
          <SantiagoMap pins={pins} target={found} selected={picked} onSelect={pick} className="h-[min(38rem,70vh)]" />
          {selected && view === 'mapa' && <div className="mt-3 lg:hidden"><VenueCard option={selected} href={href(selected)} showWalk={Boolean(found)} /></div>}
          {when.start && <p className="mt-2 text-xs text-soft">Precios para llegar el {dateLong(when.start)} a las {when.time}{when.minutes ? ` y salir a las ${endLabel(when.start, when.start + when.minutes * MIN)}` : ', sin hora de salida'}.</p>}
        </div>
      </div>
    </div>
  );
}
