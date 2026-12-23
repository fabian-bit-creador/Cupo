import { pad } from './format';
import type { Gate, Layout, Level, Row, StallKind } from './types';

/** Medidas del dibujo en píxeles base. Una plaza equivale a 2,5 m de ancho. */
export const STALL_W = 64;
export const STALL_H = 116;
export const AISLE_H = 84;
export const LANE_W = 76;
/** Franja superior e inferior donde se dibujan la entrada y las puertas peatonales. */
export const EDGE_H = 44;
const METERS = 2.5 / STALL_W;
export const MAX_ROWS = 26;

export interface PlacedStall {
  id: string;
  row: string;
  n: number;
  kind: StallKind;
  x: number;
  y: number;
  /** Las filas pares quedan sobre su pasillo y las impares debajo. */
  facing: 'norte' | 'sur';
  aisle: number;
}
export interface Plan {
  width: number;
  height: number;
  stalls: PlacedStall[];
  aisles: number[];
}

export const stallId = (row: string, n: number) => row + pad(n);
export const rowCapacity = (level: Level) => level.rows.reduce((sum, r) => sum + r.count, 0);
export const layoutCapacity = (layout: Layout) => layout.levels.reduce((sum, l) => sum + rowCapacity(l), 0);
export const layoutStalls = (layout: Layout) =>
  layout.levels.flatMap((level) => level.rows.flatMap((r) => Array.from({ length: r.count }, (_, i) => stallId(r.id, i + 1))));
export const levelOfStall = (layout: Layout, id: string) =>
  layout.levels.find((l) => l.rows.some((r) => r.id === id.slice(0, 1) && Number(id.slice(1)) <= r.count));
export const kindOfStall = (layout: Layout, id: string): StallKind =>
  layout.levels.flatMap((l) => l.rows).find((r) => r.id === id.slice(0, 1))?.kinds?.[Number(id.slice(1))] ?? 'normal';

/** Convierte filas y cantidades en posiciones: de dos en dos, con un pasillo al medio. */
export function planOf(level: Level): Plan {
  const stalls: PlacedStall[] = [];
  const aisles: number[] = [];
  let y = EDGE_H;
  level.rows.forEach((row, index) => {
    const north = index % 2 === 0;
    if (north) aisles.push(y + STALL_H + AISLE_H / 2);
    const aisle = aisles[aisles.length - 1]!;
    const top = north ? y : aisle + AISLE_H / 2;
    for (let n = 1; n <= row.count; n++)
      stalls.push({
        id: stallId(row.id, n),
        row: row.id,
        n,
        kind: row.kinds?.[n] ?? 'normal',
        x: LANE_W + (n - 1) * STALL_W,
        y: top,
        facing: north ? 'norte' : 'sur',
        aisle,
      });
    if (!north) y = top + STALL_H;
  });
  const last = level.rows.length % 2 ? y + STALL_H + AISLE_H : y;
  const widest = Math.max(1, ...level.rows.map((r) => r.count));
  return { width: LANE_W * 2 + widest * STALL_W, height: last + EDGE_H, stalls, aisles };
}

const gatePoint = (plan: Plan, gate: Gate): [number, number] => [gate.x * plan.width, gate.side === 'arriba' ? EDGE_H : plan.height - EDGE_H];

/** Metros a pie desde la plaza a una puerta del mismo piso, siguiendo pasillos. */
export function walkToGate(plan: Plan, stall: PlacedStall, gate: Gate) {
  const [gx, gy] = gatePoint(plan, gate);
  const cx = stall.x + STALL_W / 2;
  return Math.round((Math.abs(cx - gx) + Math.abs(stall.aisle - gy)) * METERS);
}

/** Recorrido en auto desde la rampa (arriba a la izquierda) hasta la plaza. */
export function drivePath(plan: Plan, stall: PlacedStall): [number, number][] {
  const lane = LANE_W / 2;
  const cx = stall.x + STALL_W / 2;
  const edge = stall.facing === 'norte' ? stall.y + STALL_H - 18 : stall.y + 18;
  return [
    [lane, EDGE_H],
    [lane, stall.aisle],
    [cx, stall.aisle],
    [cx, edge],
  ];
}

/** Elige la plaza libre más cómoda: la más cercana a la puerta pedida o a la rampa. */
export function bestStall(layout: Layout, free: ReadonlySet<string>, kind: StallKind = 'normal', gateId?: string) {
  const gate = layout.gates.find((g) => g.id === gateId);
  let best: { stall: PlacedStall; level: Level; cost: number } | null = null;
  layout.levels.forEach((level, depth) => {
    const plan = planOf(level);
    const home = gate ? layout.levels.findIndex((l) => l.id === gate.level) : 0;
    for (const stall of plan.stalls) {
      if (!free.has(stall.id) || stall.kind !== kind) continue;
      const near = gate ? walkToGate(plan, stall, gate) : (stall.x + stall.aisle) * METERS;
      const cost = near + Math.abs(depth - home) * 60;
      if (!best || cost < best.cost) best = { stall, level, cost };
    }
  });
  return best as { stall: PlacedStall; level: Level; cost: number } | null;
}

const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export function nextRowId(layout: Layout) {
  const used = new Set(layout.levels.flatMap((l) => l.rows.map((r) => r.id)));
  return [...letters].find((l) => !used.has(l)) ?? null;
}
/** Plano regular: `rows` filas de `count` plazas en cada piso. */
export function buildLayout(levels: number, rows: number, count: number, gates: Gate[] = []): Layout {
  let next = 0;
  const row = (): Row => ({ id: letters[next++]!, count });
  return {
    levels: Array.from({ length: levels }, (_, i) => ({
      id: String(-(i + 1)),
      name: `Piso -${i + 1}`,
      rows: Array.from({ length: rows }, row),
    })),
    gates,
  };
}
