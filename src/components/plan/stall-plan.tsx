'use client';

import { Accessibility, Ban, Check, Minus, Plus, Zap } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import type { StallState } from '@/domain/availability';
import { hash01 } from '@/domain/format';
import { drivePath, EDGE_H, LANE_W, planOf, STALL_H, STALL_W, walkToGate, type PlacedStall } from '@/domain/layout';
import type { Gate, Level } from '@/domain/types';
import { cx } from '../ui';

const CARS_NORTH = [0, 3, 4, 6, 8, 9, 11];
const CARS_SOUTH = [1, 2, 4, 7, 9, 10];
const SCALES = [0.36, 0.48, 0.64, 0.82, 1];
const KIND_NAME = { normal: '', accesible: ', accesible', electrico: ', con cargador' };
const STATE_NAME: Record<StallState, string> = { libre: 'libre', ocupado: 'ocupado', reservado: 'reservado', bloqueado: 'bloqueado' };

export interface StallPlanProps {
  level: Level;
  states: Map<string, StallState>;
  selected?: string | null;
  /** Qué estados se pueden tocar. Sin `onPick` el plano es solo de lectura. */
  pickable?: StallState[];
  onPick?: (id: string) => void;
  gates?: Gate[];
  gateId?: string | null;
  route?: boolean;
  label: string;
}

/** Plano dibujado desde los datos del recinto. Sirve para elegir, guiar y administrar. */
export function StallPlan({ level, states, selected, pickable = ['libre'], onPick, gates = [], gateId, route, label }: StallPlanProps) {
  const plan = useMemo(() => planOf(level), [level]);
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number | null>(null);
  const [fit, setFit] = useState(0.64);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setFit(Math.min(1, Math.max(0.64, el.clientWidth / plan.width))));
    observer.observe(el);
    return () => observer.disconnect();
  }, [plan.width]);

  const u = scale ?? fit;
  const chosen = plan.stalls.find((s) => s.id === selected) ?? null;
  const gate = gates.find((g) => g.id === gateId && g.level === level.id) ?? null;

  // Lleva la plaza elegida a la vista dentro del plano, sin mover la página.
  useEffect(() => {
    const el = box.current;
    if (!el || !chosen) return;
    // Si la plaza ya se ve desde el origen, parte ahí para mostrar también la entrada.
    const offset = (start: number, size: number, view: number) => ((start + size) * u + 24 < view ? 0 : (start + size / 2) * u - view / 2);
    el.scrollTo({
      left: offset(chosen.x, STALL_W, el.clientWidth),
      top: offset(chosen.y, STALL_H, el.clientHeight),
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  }, [chosen, u]);

  const canPick = (s: PlacedStall) => Boolean(onPick) && pickable.includes(states.get(s.id) ?? 'ocupado');
  const tabStop = chosen && canPick(chosen) ? chosen.id : plan.stalls.find(canPick)?.id;

  function onKeyDown(e: KeyboardEvent) {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    const from = plan.stalls.find((s) => s.id === (e.target as HTMLElement).dataset.stall);
    if (!step || !from) return;
    e.preventDefault();
    const [dx, dy] = step as [number, number];
    const next = plan.stalls
      .filter((s) => canPick(s) && (dx ? s.y === from.y && (s.x - from.x) * dx > 0 : (s.y - from.y) * dy > 0))
      .sort((a, b) => Math.abs(a.y - from.y) - Math.abs(b.y - from.y) || Math.abs(a.x - from.x) - Math.abs(b.x - from.x))[0];
    if (next) box.current?.querySelector<HTMLElement>(`[data-stall="${next.id}"]`)?.focus();
  }

  const zoom = (dir: 1 | -1) => {
    const list = dir > 0 ? SCALES : [...SCALES].reverse();
    setScale(list.find((s) => (dir > 0 ? s > u + 0.01 : s < u - 0.01)) ?? u);
  };

  return (
    <div className="on-asphalt relative overflow-hidden rounded-lg bg-asphalt-deep">
      <div ref={box} role="group" aria-label={label} tabIndex={tabStop ? undefined : 0} onKeyDown={onKeyDown} className="max-h-[34rem] overflow-auto overscroll-x-contain">
        <div className="asphalt relative mx-auto" style={{ width: plan.width * u, height: plan.height * u }}>
          {plan.stalls.map((s) => (
            <Stall key={s.id} stall={s} u={u} state={states.get(s.id) ?? 'ocupado'} selected={s.id === selected}
              pick={canPick(s) ? () => onPick!(s.id) : undefined} tabbable={s.id === tabStop}
              extra={gate ? `, a ${walkToGate(plan, s, gate)} metros de ${gate.name}` : ''} />
          ))}
          <Markings plan={plan} gates={gates.filter((g) => g.level === level.id)} gateId={gate?.id} route={route ? chosen : null} />
        </div>
      </div>
      <div className="absolute bottom-3 right-3 z-30 flex overflow-hidden rounded-md border border-asphalt-line bg-asphalt-deep text-paint">
        <button type="button" onClick={() => zoom(-1)} disabled={u <= SCALES[0]!} className="grid size-11 place-items-center hover:bg-white/10 disabled:opacity-40" aria-label="Alejar el plano"><Minus className="size-5" /></button>
        <button type="button" onClick={() => zoom(1)} disabled={u >= 1} className="grid size-11 place-items-center border-l border-asphalt-line hover:bg-white/10 disabled:opacity-40" aria-label="Acercar el plano"><Plus className="size-5" /></button>
      </div>
    </div>
  );
}

function Stall({ stall, u, state, selected, pick, tabbable, extra }: { stall: PlacedStall; u: number; state: StallState; selected: boolean; pick?: () => void; tabbable: boolean; extra: string }) {
  const sur = stall.facing === 'sur';
  const cars = sur ? CARS_SOUTH : CARS_NORTH;
  const car = state === 'ocupado' ? cars[Math.floor(hash01(stall.id + 'auto') * cars.length)]! : null;
  const style = { left: stall.x * u, top: stall.y * u, width: STALL_W * u, height: STALL_H * u };
  const small = u < 0.5;
  const KindIcon = stall.kind === 'accesible' ? Accessibility : stall.kind === 'electrico' ? Zap : null;
  const look = cx(
    'absolute flex flex-col items-center gap-0.5 border-x border-paint/80',
    sur ? 'justify-end border-b pb-[8%]' : 'justify-start border-t pt-[8%]',
    car !== null && !selected && 'tile',
    car !== null && !selected && sur && 'tile-sur',
    state === 'bloqueado' && 'bg-[repeating-linear-gradient(135deg,#f5c518_0_5px,#23292d_5px_13px)]',
    state === 'reservado' && !selected && 'bg-[#0b4fa3]',
  );
  const vars = car === null ? style : { ...style, '--col': car };
  const content = selected ? (
    <span className="absolute inset-[7%] flex flex-col items-center justify-center gap-1 rounded-sm bg-lime text-asphalt-deep">
      <Check style={{ width: 24 * u + 5, height: 24 * u + 5 }} strokeWidth={3.5} aria-hidden="true" />
      <span className="font-black leading-none" style={{ fontSize: 17 * u + 3 }}>{stall.id}</span>
    </span>
  ) : state === 'libre' ? (
    <>
      <span className={cx('absolute inset-[7%] rounded-sm border-2 border-lime/85', pick && 'group-hover:bg-lime/25')} />
      <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-paint">
        {KindIcon && <KindIcon style={{ width: 20 * u + 4, height: 20 * u + 4 }} aria-hidden="true" />}
        {!small && <span className="font-bold leading-none" style={{ fontSize: 15 * u + 3 }}>{stall.id}</span>}
      </span>
    </>
  ) : state === 'bloqueado' ? (
    <span className="absolute inset-0 grid place-items-center"><span className="rounded-sm bg-asphalt-deep p-1 text-tope"><Ban style={{ width: 16 * u + 5, height: 16 * u + 5 }} aria-hidden="true" /></span></span>
  ) : state === 'reservado' ? (
    <span className="absolute inset-0 flex items-center justify-center font-black text-white" style={{ fontSize: 15 * u + 3 }}>{small ? 'R' : stall.id}</span>
  ) : null;
  const name = `${stall.id}, ${selected ? 'elegido' : STATE_NAME[state]}${KIND_NAME[stall.kind]}${extra}`;
  if (!pick) return <div className={look} style={vars} aria-hidden={state === 'ocupado' || undefined} title={name}>{content}{state !== 'ocupado' && <span className="sr-only">{name}</span>}</div>;
  return (
    <button type="button" data-stall={stall.id} aria-pressed={selected} aria-label={name} tabIndex={tabbable ? 0 : -1} onClick={pick} className={cx(look, 'group z-10 focus-visible:z-20')} style={vars}>{content}</button>
  );
}

function Markings({ plan, gates, gateId, route }: { plan: ReturnType<typeof planOf>; gates: Gate[]; gateId?: string; route: PlacedStall | null }) {
  const path = route ? drivePath(plan, route) : null;
  const gate = gates.find((g) => g.id === gateId);
  const cx0 = route ? route.x + STALL_W / 2 : 0;
  return (
    <svg className="pointer-events-none absolute inset-0 size-full" viewBox={`0 0 ${plan.width} ${plan.height}`} aria-hidden="true">
      {plan.aisles.map((y) => (
        <g key={y} className="fill-paint/55 stroke-paint/45">
          <line x1="84" x2={plan.width - 84} y1={y} y2={y} strokeWidth="2.5" strokeDasharray="26 30" />
          {[0.3, 0.72].map((x) => <path key={x} d={`M${plan.width * x - 26} ${y - 5}h28v-9l24 14-24 14v-9h-28z`} stroke="none" />)}
        </g>
      ))}
      <text x="8" y={EDGE_H / 2 + 6} className="fill-paint font-bold" fontSize="17">Entrada</text>
      <path d={`M${LANE_W / 2 - 9} ${EDGE_H - 9}h18l-9 10z`} className="fill-paint" />
      {gate && route && (
        <path d={`M${cx0} ${route.aisle}L${gate.x * plan.width} ${route.aisle}V${gate.side === 'arriba' ? EDGE_H - 6 : plan.height - EDGE_H + 6}`} className="fill-none stroke-paint" strokeWidth="5" strokeDasharray="1 13" strokeLinecap="round" />
      )}
      {path && <polyline key={route!.id} points={path.map((p) => p.join()).join(' ')} pathLength={1} className="route fill-none stroke-lime" strokeWidth="8" strokeLinejoin="round" strokeLinecap="round" />}
      {gates.map((g) => {
        const x = Math.min(plan.width - 78, Math.max(78, g.x * plan.width));
        const y = g.side === 'arriba' ? 7 : plan.height - 37;
        const on = g.id === gateId;
        return (
          <g key={g.id}>
            <rect x={x - 76} y={y} width="152" height="30" rx="4" className={on ? 'fill-paint' : 'fill-asphalt-deep'} stroke="#f4f6f4" strokeWidth="1.5" />
            <text x={x} y={y + 20.5} textAnchor="middle" fontSize="14" fontWeight="800" className={on ? 'fill-asphalt-deep' : 'fill-paint'}>{g.name.length > 20 ? g.name.slice(0, 19) + '…' : g.name}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function PlanLegend({ blocked = false }: { blocked?: boolean }) {
  const shape = 'inline-block h-6 w-4 border-x border-paint/70';
  const box = shape + ' bg-asphalt';
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-soft">
      <li className="inline-flex items-center gap-2"><span className={cx(box, 'p-0.5')}><span className="block size-full rounded-[2px] border-2 border-lime" /></span>Libre</li>
      <li className="inline-flex items-center gap-2"><span className={cx(box, 'p-0.5')}><span className="grid size-full place-items-center rounded-[2px] bg-lime text-asphalt-deep"><Check className="size-3" strokeWidth={4} /></span></span>Elegido</li>
      <li className="inline-flex items-center gap-2"><span className={cx(shape, 'tile')} style={{ '--col': 4 } as React.CSSProperties} />Ocupado</li>
      <li className="inline-flex items-center gap-2"><span className={cx(shape, 'bg-[#0b4fa3]')} />Reservado</li>
      {blocked && <li className="inline-flex items-center gap-2"><span className={cx(shape, 'bg-[repeating-linear-gradient(135deg,#f5c518_0_3px,#23292d_3px_7px)]')} />Bloqueado</li>}
    </ul>
  );
}
