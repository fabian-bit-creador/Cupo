import { beforeEach, describe, expect, it, vi } from 'vitest';
import { quote } from '@/domain/pricing';
import { HOUR, MIN, resolveLocal } from '@/domain/time';
import { buildLayout } from '@/domain/layout';
import { catalog, LocalRepository, worldOf } from './local-repository';
import type { BookInput } from './repository';

class MemoryStorage {
  data = new Map<string, string>();
  full = false;
  get length() { return this.data.size; }
  clear() { this.data.clear(); }
  key() { return null; }
  getItem(k: string) { return this.data.get(k) ?? null; }
  removeItem(k: string) { this.data.delete(k); }
  setItem(k: string, v: string) {
    if (this.full) throw new Error('QuotaExceededError');
    this.data.set(k, v);
  }
}
const local = resolveLocal('2027-01-13', '09:00');
const NOW = local.ok ? local.ms : 0;
let storage: MemoryStorage;
let repo: LocalRepository;
beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  vi.stubGlobal('window', { addEventListener() {}, removeEventListener() {} });
  storage = new MemoryStorage();
  repo = new LocalRepository(storage);
  return () => vi.useRealTimers();
});
const input = (patch: Partial<BookInput> = {}): BookInput => {
  const s = repo.read();
  const venueId = patch.venueId ?? 'casa-carlos-dittborn';
  const venue = catalog(s).find((v) => v.id === venueId)!;
  const start = patch.start ?? NOW + HOUR;
  const minutes = patch.minutes ?? 60;
  return { venueId, start, minutes, stall: null, kind: 'normal', plate: 'abcd-12', accepted: quote(venue, worldOf(s, NOW), start, minutes), ...patch };
};

describe('repositorio local', () => {
  it('no vende más lugares que la capacidad y los libera al cancelar', async () => {
    const first = await repo.book(input());
    expect(first.ok).toBe(true);
    expect((await repo.book(input())).ok).toBe(true);
    expect(await repo.book(input())).toMatchObject({ ok: false, reason: 'sin-lugares' });
    expect((await repo.book(input({ start: NOW + 2 * HOUR }))).ok).toBe(true);
    if (first.ok) await repo.act(first.reservation.id, 'cancelar');
    expect((await repo.book(input())).ok).toBe(true);
  });
  it('dos pestañas no reservan el mismo espacio', async () => {
    const other = new LocalRepository(storage);
    const chosen = await repo.book(input({ venueId: 'nueva-lyon' }));
    if (!chosen.ok) throw new Error(chosen.message);
    const again = await other.book(input({ venueId: 'nueva-lyon', stall: chosen.reservation.stall }));
    expect(again).toMatchObject({ ok: false, reason: 'lugar' });
  });
  it('pide revisar el precio si cambió, y no altera lo ya confirmado', async () => {
    const accepted = input({ venueId: 'nueva-lyon' });
    const before = await repo.book(accepted);
    await repo.savePolicy('nueva-lyon', { advance: 50, lead: 0, low: 0, from: 10, until: 12, limit: 75, begin: '', finish: '', tolerance: 30 });
    expect(await repo.book(accepted)).toMatchObject({ ok: false, reason: 'precio' });
    if (before.ok) expect(repo.read().reservations[0]).toEqual(before.reservation);
  });
  it('valida patente y hora', async () => {
    expect(await repo.book(input({ plate: '12' }))).toMatchObject({ ok: false, reason: 'datos' });
    expect(await repo.book(input({ start: NOW - HOUR }))).toMatchObject({ ok: false, reason: 'datos' });
  });
  it('avisa si el navegador no puede guardar', async () => {
    storage.full = true;
    expect(await repo.book(input())).toMatchObject({ ok: false, reason: 'almacenamiento' });
    expect(repo.read().reservations).toHaveLength(0);
  });
  it('extiende con la misma tarifa solo si el lugar sigue libre', async () => {
    const a = await repo.book(input());
    const b = await repo.book(input());
    if (!a.ok || !b.ok) throw new Error('sin reserva');
    expect(await repo.extend(a.reservation.id, 30)).toMatchObject({ ok: true, reservation: { estimate: 90 * 18 } });
    await repo.act(b.reservation.id, 'cancelar');
    await repo.book(input({ start: NOW + 150 * MIN }));
    await repo.book(input({ start: NOW + 150 * MIN }));
    expect((await repo.extend(a.reservation.id, 60)).ok).toBe(false);
  });
  it('un plano nuevo no puede eliminar un lugar reservado', async () => {
    const r = await repo.book(input({ venueId: 'nueva-lyon' }));
    if (!r.ok) throw new Error(r.message);
    const tiny = buildLayout(1, 1, 1);
    tiny.levels[0]!.rows[0]!.id = 'Z';
    expect((await repo.saveLayout('nueva-lyon', tiny)).ok).toBe(false);
    await repo.act(r.reservation.id, 'cancelar');
    expect((await repo.saveLayout('nueva-lyon', tiny)).ok).toBe(true);
    expect(catalog(repo.read()).find((v) => v.id === 'nueva-lyon')!.capacity).toBe(1);
  });
  it('no bloquea un lugar con reserva vigente', async () => {
    const r = await repo.book(input({ venueId: 'nueva-lyon' }));
    if (!r.ok) throw new Error(r.message);
    expect((await repo.toggleBlock('nueva-lyon', r.reservation.stall!)).ok).toBe(false);
  });
  it('las llegadas de ejemplo no reemplazan reservas reales', async () => {
    await repo.book(input({ venueId: 'nueva-lyon' }));
    await repo.loadSamples('nueva-lyon');
    await repo.loadSamples('nueva-lyon');
    expect(repo.read().reservations.filter((r) => r.sample)).toHaveLength(5);
    await repo.clearSamples('nueva-lyon');
    expect(repo.read().reservations).toHaveLength(1);
  });
  it('ignora datos dañados', () => {
    storage.setItem('cupo.v2.reservations', '{malo');
    storage.setItem('cupo.v2.favorites', '"texto"');
    expect(new LocalRepository(storage).read()).toMatchObject({ reservations: [], favorites: [] });
  });
});
