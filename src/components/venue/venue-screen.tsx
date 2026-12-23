'use client';

import { Accessibility, Camera, Clock, Footprints, MoveVertical, ShieldCheck, Umbrella, UserRound, Warehouse, Zap } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { eventBySlug } from '@/data/events';
import { useLive, type Live } from '@/data/store';
import { FEATURE_LABEL, KIND_LABEL } from '@/data/venues';
import { availability, freeStalls, isBookable } from '@/domain/availability';
import { money, perMinute } from '@/domain/format';
import { meters, walkMinutes } from '@/domain/geo';
import { bestStall, kindOfStall, layoutStalls, levelOfStall, planOf, walkToGate } from '@/domain/layout';
import { policyOf, quote, type Quote } from '@/domain/pricing';
import { nextOpening } from '@/domain/search';
import { clock, dateLong, dateShort, dayString, endLabel, MIN } from '@/domain/time';
import type { Feature, Hours, StallKind, Venue } from '@/domain/types';
import { PlanLegend, StallPlan } from '../plan/stall-plan';
import { useWhen, WhenFields, whenQuery } from '../search/when';
import { Button, ButtonLink, Choices, Empty, Loading, Notice } from '../ui';
import { Alternatives } from './alternatives';
import { closedText, FreeBadge, KindBadge, SaveButton } from './bits';

const ICONS: Record<Feature, typeof Camera> = { techado: Umbrella, camara: Camera, accesible: Accessibility, electrico: Zap, porton: Warehouse, personal: UserRound };
const KINDS: Record<StallKind, string> = { normal: 'Lugar normal', accesible: 'Accesible', electrico: 'Con cargador' };

export function VenueHeader({ venue, children }: { venue: Venue; children?: ReactNode }) {
  return (
    <header>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-black">{venue.name}</h1>
          <p className="mt-1 text-soft">{venue.address}, {venue.comuna}</p>
        </div>
        <SaveButton venue={venue} labelled />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">{children}<KindBadge kind={venue.kind} /></div>
    </header>
  );
}

export function VenueScreen({ id }: { id: string }) {
  const live = useLive();
  if (!live) return <Loading className="min-h-96" />;
  const venue = live.venues.find((v) => v.id === id);
  if (!venue)
    return <Empty title="No encontramos este recinto" action={<ButtonLink href="/buscar">Buscar un lugar</ButtonLink>}>Puede que lo hayan retirado o que se haya publicado en otro navegador.</Empty>;
  return <Loaded venue={venue} live={live} />;
}

function Loaded({ venue, live }: { venue: Venue; live: Live }) {
  const { when, params, set } = useWhen(live.now);
  const event = eventBySlug(params.get('evento') ?? '');
  const [kind, setKind] = useState<StallKind>('normal');
  const [gateId, setGateId] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const [levelId, setLevelId] = useState<string | null>(null);

  const a = when.start ? availability(venue, live.world, when.start, when.minutes) : null;
  const price = when.start ? quote(venue, live.world, when.start, when.minutes) : null;
  const policy = policyOf(venue, live.world);
  const layout = venue.layout;
  const free = a && layout ? freeStalls(venue, a) : null;
  const best = layout && free ? bestStall(layout, free, kind, gateId || undefined) : null;
  const selected = picked && free?.has(picked) ? picked : (best?.stall.id ?? null);
  const level = layout?.levels.find((l) => l.id === levelId) ?? (selected && layout ? levelOfStall(layout, selected) : undefined) ?? layout?.levels[0];
  const kinds = layout ? (['normal', 'accesible', 'electrico'] as const).filter((k) => layoutStalls(layout).some((s) => kindOfStall(layout, s) === k)) : [];
  const gate = layout?.gates.find((g) => g.id === gateId);
  const placed = selected && level ? planOf(level).stalls.find((s) => s.id === selected) : undefined;

  const bookable = Boolean(a && isBookable(a) && (!layout || selected));
  const next = a && when.start && !bookable ? nextOpening(venue, live.world, when.start, when.minutes) : null;
  const href = `/reservar/${venue.id}?` + whenQuery(when, { lugar: selected, evento: event?.slug });
  const taken = Boolean(picked && free && !free.has(picked));

  const cta = bookable ? <ButtonLink href={href} className="w-full">Reservar</ButtonLink> : <Button className="w-full" disabled>Reservar</Button>;

  return (
    <div className="grid items-start gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_23rem]">
      <div className="min-w-0 space-y-10">
        <VenueHeader venue={venue}>{a && <FreeBadge availability={a} />}</VenueHeader>

        <section className="lg:hidden" aria-label="Cuándo llegas">
          <WhenFields when={when} now={live.now} onChange={(n) => { setPicked(null); set({ llegada: `${n.day}T${n.time}`, min: String(n.minutes) }); }} />
        </section>

        {venue.local?.status === 'en-revision' && <Notice tone="warn" title="Este espacio está en revisión">Podrá recibir reservas cuando se apruebe.</Notice>}
        {a?.closed === 'sin-conexion' && <Notice tone="warn" title="El recinto no está enviando datos">Pausamos las reservas para no prometer un lugar que quizás no exista.</Notice>}
        {a && !bookable && !venue.local && when.start && (
          <section className="space-y-4" aria-labelledby="plan-b">
            <Notice tone="stop" title={a.closed ? closedText(a)! : a.free ? 'No queda un lugar de ese tipo a esa hora' : 'No quedan lugares a esa hora'}>
              {next && <p>Vuelve a haber lugar el {dateShort(next)} a las {clock(next)}. <button type="button" className="link" onClick={() => set({ llegada: `${dayString(next)}T${clock(next)}`, min: String(when.minutes) })}>Cambiar a esa hora</button></p>}
            </Notice>
            <h2 id="plan-b" className="text-xl">Con lugar cerca, a la misma hora</h2>
            <Alternatives venue={venue} start={when.start} minutes={when.minutes} event={event?.slug} />
          </section>
        )}

        {layout && level && a && (
          <section aria-labelledby="plano" className="space-y-4">
            <div>
              <h2 id="plano" className="text-2xl">Tu lugar</h2>
              <p className="mt-1 text-soft">Te proponemos el más cómodo. Toca otro lugar libre si lo prefieres.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {layout.gates.length > 0 && (
                <div>
                  <label htmlFor="puerta" className="mb-1.5 block text-sm font-bold">¿A qué puerta vas?</label>
                  <select id="puerta" className="field" value={gateId} onChange={(e) => { setGateId(e.target.value); setPicked(null); setLevelId(null); }}>
                    <option value="">Me da igual</option>
                    {layout.gates.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </select>
                </div>
              )}
              {kinds.length > 1 && <Choices legend="Necesito" name="tipo-lugar" value={kind} onChange={(k) => { setKind(k); setPicked(null); setLevelId(null); }} options={kinds.map((k) => ({ value: k, label: KINDS[k] }))} />}
            </div>
            {kind === 'accesible' && <p className="text-sm text-soft">Los lugares accesibles son para personas con credencial de discapacidad. Llévala a la vista.</p>}
            {taken && <Notice tone="warn" role="status">Tu lugar se ocupó. Te proponemos el {selected}.</Notice>}
            {layout.levels.length > 1 && (
              <Choices legend="Piso" hideLegend name="piso" value={level.id} onChange={setLevelId}
                options={layout.levels.map((l) => ({ value: l.id, label: `${l.name}: ${l.rows.reduce((n, r) => n + [...free!].filter((s) => s[0] === r.id).length, 0)} libres` }))} />
            )}
            <StallPlan level={level} states={a.stalls} selected={selected} onPick={a.closed ? undefined : (s) => { setPicked(s); setKind(kindOfStall(layout, s)); setLevelId(level.id); }} gates={layout.gates} gateId={gateId} route label={`Plano de ${level.name}`} />
            <PlanLegend />
            {placed && selected && (
              <p role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-lg">
                <strong className="rounded-sm bg-lime px-2 py-0.5 font-black text-asphalt-deep">{selected}</strong>
                <span className="font-semibold">{levelOfStall(layout, selected)!.name}, fila {placed.row}{gate && gate.level === level.id ? `, a ${walkToGate(planOf(level), placed, gate)} metros de ${gate.name}` : ''}</span>
              </p>
            )}
          </section>
        )}
        {!layout && a && (
          <section>
            <h2 className="text-2xl">Tu lugar</h2>
            <p className="mt-2 max-w-xl text-soft">
              {venue.kind === 'vecino'
                ? 'Reservas un lugar en la propiedad. La persona anfitriona te indica dónde dejar el auto al llegar.'
                : 'Este recinto reserva por capacidad: tienes un lugar garantizado y al llegar te indican cuál es.'}
            </p>
          </section>
        )}

        <section className="grid gap-x-10 gap-y-6 border-t border-line pt-8 sm:grid-cols-2">
          <div>
            <h2 className="text-xl">Sobre el recinto</h2>
            <p className="mt-2 text-soft">{venue.access}</p>
            <ul className="mt-4 space-y-2 text-sm font-semibold">
              {venue.features.map((f) => { const Icon = ICONS[f]; return <li key={f} className="flex items-center gap-2.5"><Icon className="size-5 text-soft" aria-hidden="true" />{FEATURE_LABEL[f]}</li>; })}
              {venue.maxHeight && <li className="flex items-center gap-2.5"><MoveVertical className="size-5 text-soft" aria-hidden="true" />Altura máxima {venue.maxHeight}</li>}
              <li className="flex items-center gap-2.5"><Clock className="size-5 text-soft" aria-hidden="true" />{hoursText(venue)}</li>
              {event && <li className="flex items-center gap-2.5"><Footprints className="size-5 text-soft" aria-hidden="true" />{walkMinutes(meters(venue, event))} min a pie de {event.place}</li>}
            </ul>
          </div>
          <div>
            <h2 className="text-xl">Condiciones</h2>
            <ul className="mt-2 space-y-2 text-sm text-soft">
              <li>Guardan tu lugar {policy.tolerance} minutos después de la hora de llegada.</li>
              <li>Cancelas sin costo antes de llegar.</li>
              <li>Pagas los minutos que uses. Si sales antes, pagas menos.</li>
              {venue.longStay > 0 && <li>{venue.longStay} % menos si te quedas dos horas o más.</li>}
              {policy.advance > 0 && <li>{policy.advance} % menos si reservas con {policy.lead} horas de anticipación.</li>}
              {policy.low > 0 && <li>{policy.low} % menos entre {policy.from}:00 y {policy.until}:00 cuando hay poca ocupación.</li>}
              {(venue.longStay > 0 || policy.advance > 0) && <li>Los descuentos no se suman: aplicamos el mayor.</li>}
            </ul>
            {venue.kind === 'vecino' && <p className="mt-4 flex gap-2.5 text-sm"><ShieldCheck className="size-5 shrink-0 text-free" aria-hidden="true" /><span><strong>{KIND_LABEL.vecino}.</strong> Revisamos identidad, fotos y permiso para usar el espacio antes de publicar. En esta demo la verificación es de ejemplo.</span></p>}
          </div>
        </section>
      </div>

      <aside className="sticky top-4 hidden rounded-lg border border-line bg-card p-5 lg:block" aria-label="Tu reserva">
        <div className="[&_.grid]:grid-cols-2 [&_.grid>*:last-child]:col-span-2">
          <WhenFields when={when} now={live.now} onChange={(n) => { setPicked(null); set({ llegada: `${n.day}T${n.time}`, min: String(n.minutes) }); }} />
        </div>
        {price && when.start && <div className="mt-5 border-t border-line pt-4"><PriceLines quote={price} start={when.start} minutes={when.minutes} stall={selected} /></div>}
        <div className="mt-5">{cta}</div>
        <p className="mt-3 text-center text-xs text-soft">Revisas todo antes de confirmar.</p>
      </aside>

      <div className="no-print on-asphalt fixed inset-x-0 bottom-0 z-40 border-t-4 border-lime bg-asphalt-deep pb-[env(safe-area-inset-bottom)] text-paint lg:hidden">
        <div className="wrap flex items-center justify-between gap-4 py-3">
          <div className="min-w-0 leading-tight">
            <p className="text-xl font-black tabular-nums">{price ? (price.total === null ? perMinute(price.rate) : money(price.total)) : 'Revisa la hora'}</p>
            <p className="mt-1 truncate text-xs text-paint-soft">{selected ? `Lugar ${selected}` : bookable ? 'Lugar garantizado' : a ? (closedText(a) ?? 'Sin lugar a esa hora') : 'Elige una hora válida'}</p>
          </div>
          <div className="w-40 shrink-0">{bookable ? <ButtonLink href={href} variant="lime" className="w-full">Reservar</ButtonLink> : <Button variant="lime" className="w-full" disabled>Reservar</Button>}</div>
        </div>
      </div>
    </div>
  );
}

export function PriceLines({ quote: q, start, minutes, stall }: { quote: Quote; start: number; minutes: number; stall: string | null }) {
  const row = 'flex items-baseline justify-between gap-4';
  return (
    <dl className="space-y-1.5 text-sm">
      <div className={row}><dt className="text-soft">Llegada</dt><dd className="text-right font-semibold">{dateLong(start)}, {clock(start)}</dd></div>
      <div className={row}><dt className="text-soft">Salida</dt><dd className="text-right font-semibold">{minutes ? endLabel(start, start + minutes * MIN) : 'Cuando quieras'}</dd></div>
      <div className={row}><dt className="text-soft">Lugar</dt><dd className="text-right font-semibold">{stall ?? 'Garantizado por capacidad'}</dd></div>
      <div className={row}><dt className="text-soft">Tarifa</dt><dd className="text-right font-semibold">{perMinute(q.base)}</dd></div>
      {q.off > 0 && <div className={row}><dt className="text-free">{q.reason}</dt><dd className="text-right font-semibold text-free">{q.off} % menos</dd></div>}
      <div className={`${row} !mt-3 border-t border-line pt-3`}><dt className="text-base font-bold">{q.total === null ? 'Pagarás' : 'Total estimado'}</dt><dd className="text-2xl font-black tabular-nums">{q.total === null ? perMinute(q.rate) : money(q.total)}</dd></div>
    </dl>
  );
}

const span = (h: Hours | null) => (h ? `de ${h[0]}:00 a ${h[1] % 24 === 0 ? 'medianoche' : `${h[1] % 24}:00`}` : 'cerrado');
function hoursText({ schedule: s }: Venue) {
  if (!s) return 'Abierto las 24 horas';
  if (String(s.weekday) === String(s.weekend)) return `Todos los días ${span(s.weekday)}`;
  return `Lunes a viernes ${span(s.weekday)}; fin de semana ${span(s.weekend)}`;
}
