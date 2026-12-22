import { describe, expect, it } from 'vitest';
import { PLACES } from '@/data/places';
import { VENUES } from '@/data/venues';
import { availability, isBookable, openWindow, overlaps, peakReservations } from './availability';
import { movementsCsv, toCsv } from './csv';
import { meters, project, unproject } from './geo';
import { history } from './history';
import { bestStall, drivePath, layoutCapacity, layoutStalls, planOf, walkToGate } from './layout';
import { DEFAULT_POLICY, LONG_STAY, quote } from './pricing';
import { exitAmount, forgetPlates, summarizeDay, transition } from './reservations';
import { alternatives, findPlace, parsePhrase } from './search';
import { clock, dayString, endLabel, HOUR, MIN, resolveLocal } from './time';
import type { Reservation, Venue, World } from './types';

const at = (day: string, time: string) => {
  const r = resolveLocal(day, time);
  if (!r.ok) throw new Error(`${day} ${time} no existe`);
  return r.ms;
};
const lyon = VENUES.find((v) => v.id === 'nueva-lyon')!;
const NOW = at('2027-01-13', '09:00');
const world = (patch: Partial<World> = {}): World => ({ now: NOW, reservations: [], blocked: {}, feeds: {}, policies: {}, ...patch });
const booking = (patch: Partial<Reservation> = {}): Reservation => ({
  id: 'r1', code: 'CU-1234', venueId: 'nueva-lyon', venueName: 'Parking Nueva Lyon', stall: 'A05', start: NOW, end: NOW + HOUR,
  status: 'confirmada', plate: 'ABCD12', baseRate: 35, rate: 35, off: 0, offReason: 'Tarifa normal', estimate: 2100,
  arrivedAt: null, exitedAt: null, amount: null, createdAt: NOW, ...patch,
});

describe('tiempo de Santiago', () => {
  it('usa el horario de verano y el de invierno', () => {
    expect(new Date(at('2027-01-14', '23:45')).toISOString()).toBe('2027-01-15T02:45:00.000Z');
    expect(new Date(at('2027-07-14', '23:45')).toISOString()).toBe('2027-07-15T03:45:00.000Z');
  });
  it('rechaza la hora que no existe al adelantar el reloj', () => {
    expect(resolveLocal('2027-09-05', '00:30')).toEqual({ ok: false, reason: 'inexistente' });
    expect(resolveLocal('2027-02-30', '10:00')).toEqual({ ok: false, reason: 'invalida' });
  });
  it('en la hora repetida guarda el lugar desde la primera', () => {
    const r = resolveLocal('2027-04-03', '23:30');
    expect(r).toMatchObject({ ok: true, repeated: true });
    if (r.ok) expect(clock(r.ms + HOUR)).toBe('23:30');
    if (r.ok) expect(endLabel(r.ms, r.ms + HOUR)).toContain('hora repetida');
  });
  it('explica una salida al día siguiente, también en el cambio de hora', () => {
    const night = at('2027-01-14', '23:45');
    expect(endLabel(night, night + HOUR)).toBe('00:45 del día siguiente');
    const jump = at('2027-09-04', '23:45');
    expect(endLabel(jump, jump + HOUR)).toBe('01:45 del día siguiente');
    expect(dayString(jump + HOUR)).toBe('2027-09-05');
  });
});

describe('disponibilidad', () => {
  it('excluye el instante final del intervalo', () => {
    const r = booking();
    expect(overlaps(r, NOW + HOUR, NOW + 2 * HOUR, NOW)).toBe(false);
    expect(overlaps(r, NOW + HOUR - MIN, NOW + 2 * HOUR, NOW)).toBe(true);
  });
  it('sin hora de salida bloquea hasta cerrar la reserva', () => {
    const r = booking({ end: null });
    expect(overlaps(r, NOW + 90 * HOUR, NOW + 91 * HOUR, NOW)).toBe(true);
    expect(overlaps({ ...r, status: 'cancelada' }, NOW + HOUR, NOW + 2 * HOUR, NOW)).toBe(false);
  });
  it('un vehículo que se pasó de la hora sigue ocupando', () => {
    const later = NOW + 3 * HOUR;
    expect(overlaps(booking({ status: 'en-recinto' }), later, later + HOUR, later)).toBe(true);
    expect(overlaps(booking(), later, later + HOUR, later)).toBe(false);
  });
  it('el plano y el contador coinciden', () => {
    const w = world({ reservations: [booking()], blocked: { 'nueva-lyon': ['B03'] } });
    const a = availability(lyon, w, NOW, 60);
    expect(a.capacity).toBe(layoutStalls(lyon.layout!).length);
    expect(a.stalls.get('A05')).toBe('reservado');
    expect(a.stalls.get('B03')).toBe('bloqueado');
    expect(a.free).toBe([...a.stalls.values()].filter((s) => s === 'libre').length);
  });
  it('por capacidad cuenta el máximo simultáneo, no la suma', () => {
    const list = [
      booking({ id: 'a', stall: null, start: NOW, end: NOW + HOUR }),
      booking({ id: 'b', stall: null, start: NOW + HOUR, end: NOW + 2 * HOUR }),
      booking({ id: 'c', stall: null, start: NOW + 90 * MIN, end: NOW + 3 * HOUR }),
    ];
    expect(peakReservations(list, NOW, NOW + 3 * HOUR, NOW)).toBe(2);
    const host: Venue = { ...VENUES.find((v) => v.kind === 'vecino')!, id: 'casa', capacity: 2, schedule: undefined };
    const own = list.map((r) => ({ ...r, venueId: 'casa' }));
    expect(availability(host, world({ reservations: own }), NOW, 180).free).toBe(0);
    expect(availability(host, world({ reservations: own }), NOW, 60).free).toBe(1);
  });
  it('respeta el horario, incluso cuando cierra de madrugada', () => {
    const taller = VENUES.find((v) => v.id === 'patio-rondizzoni')!;
    expect(openWindow(taller, at('2027-01-13', '17:00'))).toBeNull();
    expect(openWindow(taller, at('2027-01-14', '01:00'))).not.toBeNull();
    expect(availability(taller, world(), at('2027-01-13', '23:00'), 60).closed).toBeNull();
    expect(availability(taller, world(), at('2027-01-13', '23:00'), 240).closed).toBe('cierra-antes');
  });
  it('sin conexión con el recinto no promete lugares', () => {
    const w = world({ feeds: { 'nueva-lyon': { source: 'camara', online: false } } });
    const a = availability(lyon, w, NOW, 60);
    expect(a.closed).toBe('sin-conexion');
    expect(isBookable(a)).toBe(false);
  });
});

describe('precio', () => {
  it('aplica solo la mayor promoción', () => {
    const start = at('2027-01-16', '10:30');
    expect(quote(lyon, world(), start, 60)).toMatchObject({ off: 20, reason: 'Reserva anticipada', total: 1680 });
    const golf = VENUES.find((v) => v.id === 'el-golf')!;
    expect(quote(golf, world(), start, 120)).toMatchObject({ off: 25, reason: LONG_STAY, total: 4050 });
  });
  it('sin hora de salida no inventa un total', () => {
    expect(quote(lyon, world(), NOW, 0).total).toBeNull();
  });
  it('al salir antes de dos horas pierde el descuento por estadía', () => {
    const r = booking({ rate: 28, off: 20, offReason: LONG_STAY });
    expect(exitAmount(r, NOW + 90 * MIN)).toEqual({ minutes: 90, rate: 35, amount: 3150 });
    expect(exitAmount(r, NOW + 120 * MIN)).toEqual({ minutes: 120, rate: 28, amount: 3360 });
  });
  it('los vecinos no heredan promociones', () => {
    const host = VENUES.find((v) => v.kind === 'vecino')!;
    expect(quote(host, world(), NOW + 72 * HOUR, 60).off).toBe(0);
  });
});

describe('ciclo de una reserva', () => {
  const t = DEFAULT_POLICY.tolerance;
  it('cerrar la reserva borra la patente', () => {
    const r = transition(booking({ status: 'en-recinto', arrivedAt: NOW }), 'salir', NOW + 30 * MIN, t);
    expect(r).toMatchObject({ ok: true, reservation: { status: 'finalizada', plate: null, amount: 1050 } });
  });
  it('guarda el lugar durante la tolerancia', () => {
    expect(transition(booking(), 'no-llego', NOW + 29 * MIN, t).ok).toBe(false);
    expect(transition(booking(), 'no-llego', NOW + 30 * MIN, t)).toMatchObject({ ok: true, reservation: { status: 'no-llego' } });
  });
  it('no libera un lugar con un vehículo adentro ni reabre reservas cerradas', () => {
    const inside = booking({ status: 'en-recinto', arrivedAt: NOW });
    expect(transition(inside, 'cancelar', NOW, t).ok).toBe(false);
    expect(transition(inside, 'no-llego', NOW + 9 * HOUR, t).ok).toBe(false);
    expect(transition(booking({ status: 'cancelada' }), 'llegar', NOW, t).ok).toBe(false);
  });
  it('olvida patentes de reservas vencidas', () => {
    expect(forgetPlates([booking()], NOW + 26 * HOUR)[0]!.plate).toBeNull();
    expect(forgetPlates([booking()], NOW + 2 * HOUR)[0]!.plate).toBe('ABCD12');
  });
  it('resume por fecha de llegada sin mezclar estimaciones con caja', () => {
    const night = at('2027-01-14', '23:45');
    const list = [
      booking({ id: 'a', start: night, end: night + HOUR, status: 'finalizada', arrivedAt: night, exitedAt: night + HOUR, amount: 2100 }),
      booking({ id: 'b', start: night, end: night + HOUR, estimate: 900 }),
      booking({ id: 'c', start: night, status: 'cancelada', estimate: 5000 }),
      booking({ id: 'd', start: night, status: 'sin-lugar', arrivedAt: night }),
      booking({ id: 'e', start: night, status: 'finalizada', arrivedAt: night, amount: 9999, sample: true }),
    ];
    expect(summarizeDay(list, 'nueva-lyon', '2027-01-14')).toMatchObject({ cash: 2100, estimated: 900, exits: 1, cancelled: 1, arrivals: 3, honored: 2 });
    expect(summarizeDay(list, 'nueva-lyon', '2027-01-15').rows).toHaveLength(0);
  });
});

describe('búsqueda', () => {
  it('separa destino y hora', () => {
    const p = parsePhrase('Estacionar cerca de Movistar Arena mañana a las 20:30', NOW);
    expect(p.text).toBe('movistar arena');
    expect(p.arrive).toBe(at('2027-01-14', '20:30'));
    expect(parsePhrase('Plaza Ñuñoa a las 8', NOW).arrive).toBe(at('2027-01-14', '08:00'));
    expect(parsePhrase('La Florida a las 31', NOW).arrive).toBeNull();
  });
  it('encuentra destinos sin tildes y no inventa los desconocidos', () => {
    expect(findPlace('nunoa plaza', PLACES)?.name).toBe('Plaza Ñuñoa');
    expect(findPlace('estadio nacional', PLACES)?.name).toBe('Estadio Nacional');
    expect(findPlace('-33.45, -70.6', PLACES)).toMatchObject({ lat: -33.45, lng: -70.6 });
    expect(findPlace('Valparaíso', PLACES)).toBeNull();
  });
  it('ofrece un plan B reservable y ordenado por cercanía', () => {
    const nacional = VENUES.find((v) => v.id === 'nacional')!;
    const list = alternatives(nacional, VENUES, world(), at('2027-01-16', '18:30'), 300);
    expect(list.length).toBeGreaterThan(0);
    expect(list.every((o) => isBookable(o.availability) && o.venue.id !== 'nacional')).toBe(true);
    expect(list.map((o) => o.meters)).toEqual(list.map((o) => o.meters).sort((a, b) => a - b));
  });
});

describe('planos', () => {
  const mall = VENUES.find((v) => v.id === 'alto-canelo')!;
  it('el centro comercial tiene ids únicos y la capacidad de su plano', () => {
    const ids = layoutStalls(mall.layout!);
    expect(new Set(ids).size).toBe(ids.length);
    expect(layoutCapacity(mall.layout!)).toBe(528);
    expect(mall.capacity).toBe(528);
  });
  it('guía a la plaza más cercana a la puerta pedida', () => {
    const free = new Set(layoutStalls(mall.layout!));
    const best = bestStall(mall.layout!, free, 'normal', 'clinica')!;
    expect(best.level.id).toBe('-2');
    const plan = planOf(best.level);
    const gate = mall.layout!.gates.find((g) => g.id === 'clinica')!;
    const nearest = Math.min(...plan.stalls.filter((s) => s.kind === 'normal').map((s) => walkToGate(plan, s, gate)));
    expect(walkToGate(plan, best.stall, gate)).toBe(nearest);
    expect(drivePath(plan, best.stall).at(-1)![0]).toBe(best.stall.x + 32);
  });
  it('las filas enfrentadas comparten pasillo', () => {
    const { stalls } = planOf(lyon.layout!.levels[0]!);
    expect(stalls.find((s) => s.id === 'A01')!.aisle).toBe(stalls.find((s) => s.id === 'B01')!.aisle);
  });
});

describe('exportación, mapa e historial', () => {
  it('neutraliza fórmulas y no exporta patentes ni ejemplos', () => {
    expect(toCsv([['=SUMA(A1)', 'a"b']])).toBe('\ufeff"\'=SUMA(A1)";"a""b"');
    const csv = movementsCsv([booking(), booking({ code: 'EJ-0001', sample: true })]);
    expect(csv).not.toContain('ABCD12');
    expect(csv).not.toContain('EJ-0001');
    expect(csv).toContain('CU-1234');
  });
  it('la proyección es reversible y mide distancias', () => {
    const [x, y] = project(lyon);
    expect(unproject(x, y).lat).toBeCloseTo(lyon.lat, 6);
    expect(unproject(x, y).lng).toBeCloseTo(lyon.lng, 6);
    expect(meters(lyon, lyon)).toBe(0);
  });
  it('el historial sintético es reproducible', () => {
    expect(history(lyon, '2027-01-12', 28)).toEqual(history(lyon, '2027-01-12', 28));
    expect(history(lyon, '2027-01-12', 28)).toHaveLength(28);
  });
});
