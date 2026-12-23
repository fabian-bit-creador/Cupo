'use client';

import { Minus, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useRepository, type Live } from '@/data/store';
import { VENUES } from '@/data/venues';
import { availability } from '@/domain/availability';
import { buildLayout, kindOfStall, layoutCapacity, MAX_ROWS, nextRowId } from '@/domain/layout';
import { nextSlot } from '../search/when';
import type { Layout, StallKind, Venue } from '@/domain/types';
import { PlanLegend, StallPlan } from '../plan/stall-plan';
import { Button, Choices, Notice, PageTitle } from '../ui';
import { ConfirmButton } from '../ui/confirm';
import { useToast } from '../ui/toast';
import { WithVenue } from './frame';

export const Places = ({ id }: { id: string }) => (
  <WithVenue id={id}>{(venue, live) => (venue.layout ? <PlanEditor key={venue.id} venue={venue} live={live} /> : <CapacityEditor key={venue.id} venue={venue} live={live} />)}</WithVenue>
);
const MAX_STALLS = 40;
type Mode = 'bloquear' | StallKind;

function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  const button = 'grid size-11 place-items-center hover:bg-sunken disabled:opacity-40';
  return (
    <div role="group" aria-label={label} className="inline-flex items-center overflow-hidden rounded-md border border-line-strong bg-card">
      <button type="button" className={button} disabled={value <= min} aria-label={`Quitar uno en ${label}`} onClick={() => onChange(value - 1)}><Minus className="size-4" /></button>
      <output className="min-w-10 text-center font-bold tabular-nums">{value}</output>
      <button type="button" className={button} disabled={value >= max} aria-label={`Agregar uno en ${label}`} onClick={() => onChange(value + 1)}><Plus className="size-4" /></button>
    </div>
  );
}

function PlanEditor({ venue, live }: { venue: Venue; live: Live }) {
  const repo = useRepository();
  const toast = useToast();
  const [draft, setDraft] = useState<Layout | null>(null);
  const [levelId, setLevelId] = useState(venue.layout!.levels[0]!.id);
  const [mode, setMode] = useState<Mode>('bloquear');
  const [error, setError] = useState<string | null>(null);
  const layout = draft ?? venue.layout!;
  const level = layout.levels.find((l) => l.id === levelId) ?? layout.levels[0]!;
  const rows = layout.levels.reduce((n, l) => n + l.rows.length, 0);
  const original = VENUES.find((v) => v.id === venue.id)?.layout;
  const edited = Boolean(live.snapshot.layouts[venue.id]);
  const states = new Map(availability({ ...venue, layout }, live.world, nextSlot(live.now), 60).stalls);

  const update = (change: (copy: Layout) => void) => { const copy = structuredClone(layout); change(copy); setDraft(copy); setError(null); };
  const inLevel = (copy: Layout) => copy.levels.find((l) => l.id === level.id)!;

  async function pick(id: string) {
    if (mode === 'bloquear') {
      if (draft) return setError('Guarda el plano antes de bloquear lugares.');
      const r = await repo.toggleBlock(venue.id, id);
      setError(r.ok ? null : r.message);
      if (r.ok) toast(states.get(id) === 'bloqueado' ? `${id} habilitado` : `${id} bloqueado`);
      return;
    }
    update((copy) => {
      const row = inLevel(copy).rows.find((r) => r.id === id[0])!;
      const n = Number(id.slice(1));
      const next = kindOfStall(copy, id) === mode ? 'normal' : mode;
      row.kinds = { ...row.kinds, [n]: next };
      if (next === 'normal') delete row.kinds[n];
    });
  }
  async function save(next: Layout | null, text: string) {
    const r = await repo.saveLayout(venue.id, next);
    setError(r.ok ? null : r.message);
    if (r.ok) { setDraft(null); toast(text); }
  }
  return (
    <div className="space-y-8">
      <PageTitle title="Lugares y plano" actions={<>{draft && <Button variant="secondary" onClick={() => { setDraft(null); setError(null); }}>Descartar cambios</Button>}<Button disabled={!draft} onClick={() => save(layout, 'Plano guardado')}>Guardar plano</Button></>}>
        {layoutCapacity(layout)} lugares en {layout.levels.length === 1 ? '1 piso' : `${layout.levels.length} pisos`}. Lo que guardes es lo que ven los conductores.
      </PageTitle>
      {error && <Notice tone="stop" role="alert">{error}</Notice>}
      {draft && <Notice tone="warn" role="status">Tienes cambios sin guardar en el plano.</Notice>}
      <div className="flex flex-wrap items-end gap-6">
        <Choices legend="Piso" name="piso-panel" value={level.id} onChange={setLevelId} options={layout.levels.map((l) => ({ value: l.id, label: l.name }))} />
        <Choices legend="Al tocar un lugar" name="modo" value={mode} onChange={setMode} options={[{ value: 'bloquear', label: 'Bloquear o habilitar' }, { value: 'accesible', label: 'Marcar accesible' }, { value: 'electrico', label: 'Marcar con cargador' }]} />
      </div>
      <StallPlan level={level} states={states} onPick={pick} pickable={mode === 'bloquear' ? ['libre', 'bloqueado'] : ['libre', 'ocupado', 'reservado', 'bloqueado']} gates={layout.gates} label={`Plano editable de ${level.name}`} />
      <PlanLegend blocked />
      <section aria-labelledby="filas">
        <h2 id="filas" className="text-xl">Filas del {level.name.toLowerCase()}</h2>
        <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-card">
          {level.rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
              <span className="text-lg font-extrabold">Fila {r.id}</span>
              <div className="flex items-center gap-2">
                <Stepper label={`fila ${r.id}`} value={r.count} min={1} max={MAX_STALLS} onChange={(n) => update((c) => { inLevel(c).rows.find((x) => x.id === r.id)!.count = n; })} />
                <button type="button" className="grid size-11 place-items-center rounded-md text-stop hover:bg-stop-wash disabled:opacity-40" aria-label={`Eliminar fila ${r.id}`} disabled={level.rows.length === 1} onClick={() => update((c) => { const l = inLevel(c); l.rows = l.rows.filter((x) => x.id !== r.id); })}><Trash2 className="size-5" /></button>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" disabled={rows >= MAX_ROWS} onClick={() => update((c) => { const id = nextRowId(c); if (id) inLevel(c).rows.push({ id, count: 12 }); })}>Agregar fila</Button>
          <Button variant="secondary" size="sm" disabled={rows >= MAX_ROWS} onClick={() => { const n = Math.max(...layout.levels.map((l) => Math.abs(Number(l.id)))) + 1; update((c) => { c.levels.push({ id: `-${n}`, name: `Piso -${n}`, rows: [{ id: nextRowId(c)!, count: 12 }] }); }); setLevelId(`-${n}`); }}>Agregar piso</Button>
          {layout.levels.length > 1 && <ConfirmButton size="sm" label={`Eliminar ${level.name}`} title={`¿Eliminar ${level.name}?`} confirm="Eliminar piso" onConfirm={() => { update((c) => { c.levels = c.levels.filter((l) => l.id !== level.id); c.gates = c.gates.filter((g) => g.level !== level.id); }); setLevelId(layout.levels.find((l) => l.id !== level.id)!.id); }}>Se quitan sus {level.rows.reduce((n, r) => n + r.count, 0)} lugares. El cambio se aplica al guardar el plano.</ConfirmButton>}
          {edited && <ConfirmButton size="sm" variant="secondary" label={original ? 'Volver al plano original' : 'Quitar el plano'} title={original ? '¿Volver al plano original?' : '¿Quitar el plano?'} confirm={original ? 'Volver al original' : 'Quitar plano'} onConfirm={() => save(null, original ? 'Plano original restaurado' : 'Plano quitado')}>{original ? 'Se pierden los cambios que guardaste.' : 'El recinto vuelve a reservar por capacidad.'}</ConfirmButton>}
        </div>
      </section>
    </div>
  );
}

function CapacityEditor({ venue, live }: { venue: Venue; live: Live }) {
  const repo = useRepository();
  const toast = useToast();
  const [shape, setShape] = useState({ levels: 1, rows: 2, count: 12 });
  const [error, setError] = useState<string | null>(null);
  const blocked = live.snapshot.blocked[venue.id]?.length ?? 0;
  const total = shape.levels * shape.rows * shape.count;
  return (
    <div className="space-y-10">
      <PageTitle title="Lugares">Este recinto reserva por capacidad: garantiza un lugar, sin decir cuál.</PageTitle>
      {error && <Notice tone="stop" role="alert">{error}</Notice>}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line bg-card p-5">
        <div><h2 className="text-lg">Lugares fuera de uso</h2><p className="text-sm text-soft">Obras, autos sin reserva o lugares reservados para ti. No se ofrecen en Cupo.</p></div>
        <div className="flex items-center gap-3"><Stepper label="lugares fuera de uso" value={blocked} min={0} max={venue.capacity} onChange={async (n) => { const r = await repo.setBlockedCount(venue.id, n); setError(r.ok ? null : r.message); }} /><span className="text-sm text-soft">de {venue.capacity}</span></div>
      </section>
      {venue.kind !== 'vecino' && (
        <section>
          <h2 className="text-xl">Dibujar un plano</h2>
          <p className="mt-1 max-w-2xl text-soft">Con un plano, cada persona ve su lugar exacto y cómo llegar. Úsalo solo si puedes saber qué lugares están ocupados, por ejemplo con cámaras o sensores por plaza.</p>
          <div className="mt-5 flex flex-wrap items-end gap-6">
            {([['levels', 'Pisos', 5], ['rows', 'Filas por piso', 10], ['count', 'Lugares por fila', MAX_STALLS]] as const).map(([key, label, max]) => <div key={key}><p className="mb-1.5 text-sm font-bold">{label}</p><Stepper label={label} value={shape[key]} min={1} max={max} onChange={(n) => setShape({ ...shape, [key]: n })} /></div>)}
            <Button disabled={shape.levels * shape.rows > MAX_ROWS} onClick={async () => { const r = await repo.saveLayout(venue.id, buildLayout(shape.levels, shape.rows, shape.count)); setError(r.ok ? null : r.message); if (r.ok) toast('Plano creado'); }}>Crear plano de {total} lugares</Button>
          </div>
          {shape.levels * shape.rows > MAX_ROWS && <p role="alert" className="mt-2 text-sm font-semibold text-stop">Las filas usan una letra: el máximo es {MAX_ROWS} en total.</p>}
        </section>
      )}
    </div>
  );
}
