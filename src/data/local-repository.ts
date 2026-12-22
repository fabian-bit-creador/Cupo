import { availability, freeStalls, isBookable, overlaps } from '@/domain/availability';
import { hash01 } from '@/domain/format';
import { bestStall, kindOfStall, layoutCapacity, layoutStalls } from '@/domain/layout';
import { policyOf, quote, sameQuote } from '@/domain/pricing';
import { forgetPlates, transition, type Action, type TransitionResult } from '@/domain/reservations';
import { DAY, MAX_ADVANCE_DAYS, MIN } from '@/domain/time';
import type { Feed, Layout, Policy, Reservation, Venue, World } from '@/domain/types';
import type { BookInput, BookResult, CupoRepository, Saved, Snapshot } from './repository';
import { VENUES } from './venues';

const PREFIX = 'cupo.v2.';
const MAX_RESERVATIONS = 1000;
export const PLATE = /^([A-Z]{4}\d{2}|[A-Z]{2}\d{4})$/;
export const cleanPlate = (value: string) => value.toUpperCase().replace(/[\s.\-·]/g, '');

export const EMPTY: Snapshot = {
  reservations: [], favorites: [], blocked: {}, feeds: {}, policies: {}, layouts: {}, venues: [], theme: 'auto',
};
const KEYS = Object.keys(EMPTY) as (keyof Snapshot)[];
const FULL = 'El navegador no pudo guardar. Libera espacio o revisa si estás en modo privado.';

/** Catálogo efectivo: recintos de ejemplo, planos editados y espacios publicados en este navegador. */
export function catalog(s: Snapshot): Venue[] {
  const edit = (v: Venue): Venue => {
    const layout = s.layouts[v.id];
    return layout ? { ...v, layout, capacity: layoutCapacity(layout) } : v;
  };
  return [...VENUES, ...s.venues].map(edit);
}
export const worldOf = (s: Snapshot, now: number): World => ({
  now, reservations: s.reservations, blocked: s.blocked, feeds: s.feeds, policies: s.policies,
});

export class LocalRepository implements CupoRepository {
  private cache: Snapshot | null = null;
  private listeners = new Set<() => void>();

  constructor(private storage: Storage) {}

  read() {
    return (this.cache ??= this.load());
  }

  private load(): Snapshot {
    const out: Record<string, unknown> = { ...EMPTY };
    for (const key of KEYS) {
      try {
        const value: unknown = JSON.parse(this.storage.getItem(PREFIX + key) ?? 'null');
        if (value !== null && typeof value === typeof EMPTY[key] && Array.isArray(value) === Array.isArray(EMPTY[key])) out[key] = value;
      } catch {
        // Un valor dañado no debe impedir abrir la aplicación.
      }
    }
    const snapshot = out as unknown as Snapshot;
    return { ...snapshot, reservations: forgetPlates(snapshot.reservations, Date.now()) };
  }

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key.startsWith(PREFIX)) this.refresh();
    };
    window.addEventListener('storage', onStorage);
    return () => {
      this.listeners.delete(listener);
      window.removeEventListener('storage', onStorage);
    };
  }

  private refresh() {
    this.cache = this.load();
    this.listeners.forEach((l) => l());
  }

  /** Ejecuta la orden con los datos recién leídos y de a una por vez entre pestañas del mismo navegador. */
  private async run<T>(work: (s: Snapshot) => { patch?: Partial<Snapshot>; result: T; failed: T }): Promise<T> {
    const task = () => {
      const { patch, result, failed } = work(this.load());
      if (patch) {
        try {
          for (const [key, value] of Object.entries(patch)) this.storage.setItem(PREFIX + key, JSON.stringify(value));
        } catch {
          return failed;
        }
      }
      this.refresh();
      return result;
    };
    return navigator.locks ? navigator.locks.request('cupo', async () => task()) : task();
  }
  private save(work: (s: Snapshot) => Partial<Snapshot>): Promise<Saved> {
    return this.run<Saved>((s) => ({ patch: work(s), result: { ok: true }, failed: { ok: false, message: FULL } }));
  }

  book(input: BookInput) {
    return this.run<BookResult>((s) => {
      const failed: BookResult = { ok: false, reason: 'almacenamiento', message: FULL };
      const no = (reason: Extract<BookResult, { ok: false }>['reason'], message: string) => ({
        result: { ok: false, reason, message } as BookResult, failed,
      });
      const now = Date.now();
      const venue = catalog(s).find((v) => v.id === input.venueId);
      const plate = cleanPlate(input.plate);
      if (!venue) return no('datos', 'Este recinto ya no está disponible.');
      if (!PLATE.test(plate)) return no('datos', 'Revisa la patente: usa el formato ABCD12 o AB1234.');
      if (input.start < now - 5 * MIN) return no('datos', 'La hora de llegada ya pasó. Elige una nueva.');
      if (input.start > now + MAX_ADVANCE_DAYS * DAY) return no('datos', `Puedes reservar hasta con ${MAX_ADVANCE_DAYS} días de anticipación.`);

      const world = worldOf(s, now);
      const a = availability(venue, world, input.start, input.minutes);
      if (a.closed) return no('cerrado', 'El recinto no recibe reservas para ese horario.');
      if (!isBookable(a)) return no('sin-lugares', 'Se acaba de ocupar el último lugar para ese horario.');
      let stall: string | null = null;
      if (venue.layout) {
        const free = freeStalls(venue, a);
        stall = input.stall ?? bestStall(venue.layout, free, input.kind)?.stall.id ?? null;
        if (!stall || !free.has(stall)) return no('lugar', 'Ese lugar ya no está libre. Elige otro para continuar.');
      }
      const price = quote(venue, world, input.start, input.minutes);
      if (!sameQuote(price, input.accepted)) return no('precio', 'El precio cambió mientras reservabas. Revísalo antes de confirmar.');

      const reservation: Reservation = {
        id: crypto.randomUUID(),
        code: newCode(s.reservations),
        venueId: venue.id,
        venueName: venue.name,
        stall,
        start: input.start,
        end: input.minutes ? input.start + input.minutes * MIN : null,
        status: 'confirmada',
        plate,
        baseRate: price.base,
        rate: price.rate,
        off: price.off,
        offReason: price.reason,
        estimate: price.total,
        arrivedAt: null,
        exitedAt: null,
        amount: null,
        createdAt: now,
        ...(input.eventSlug ? { eventSlug: input.eventSlug } : {}),
      };
      return { patch: { reservations: trim([reservation, ...s.reservations]) }, result: { ok: true, reservation }, failed };
    });
  }

  act(id: string, action: Action) {
    return this.change(id, (r, venue, s, now) => {
      const tolerance = venue ? policyOf(venue, s).tolerance : 30;
      return transition(r, action, now, tolerance);
    });
  }

  extend(id: string, minutes: number) {
    return this.change(id, (r, venue, s, now) => {
      if (!r.end || !venue || !['confirmada', 'en-recinto'].includes(r.status)) return { ok: false, message: 'Esta reserva no se puede extender.' };
      const others = worldOf({ ...s, reservations: s.reservations.filter((x) => x.id !== r.id) }, now);
      const from = Math.max(r.end, now);
      const a = availability(venue, others, from, Math.ceil((r.end + minutes * MIN - from) / MIN));
      const taken = r.stall
        ? others.reservations.some((x) => x.venueId === r.venueId && x.stall === r.stall && overlaps(x, r.end!, r.end! + minutes * MIN, now))
        : a.free < 1;
      if (a.closed || taken) return { ok: false, message: 'El lugar está comprometido después de tu salida. No se puede extender.' };
      const end = r.end + minutes * MIN;
      // La tarifa confirmada se mantiene: solo cambia la duración.
      return { ok: true, reservation: { ...r, end, estimate: Math.round(((end - r.start) / MIN) * r.rate) } };
    });
  }

  private change(id: string, work: (r: Reservation, venue: Venue | undefined, s: Snapshot, now: number) => TransitionResult) {
    return this.run<TransitionResult>((s) => {
      const failed: TransitionResult = { ok: false, message: FULL };
      const current = s.reservations.find((r) => r.id === id);
      if (!current) return { result: { ok: false, message: 'No encontramos esta reserva en el navegador.' }, failed };
      const result = work(current, catalog(s).find((v) => v.id === current.venueId), s, Date.now());
      if (!result.ok) return { result, failed };
      return { patch: { reservations: s.reservations.map((r) => (r.id === id ? result.reservation : r)) }, result, failed };
    });
  }

  toggleFavorite(id: string) {
    return this.save((s) => ({ favorites: toggle(s.favorites, id) }));
  }
  toggleBlock(id: string, stall: string) {
    return this.run<Saved>((s) => {
      const failed: Saved = { ok: false, message: FULL };
      const now = Date.now();
      const list = s.blocked[id] ?? [];
      const booked = s.reservations.some((r) => r.venueId === id && r.stall === stall && overlaps(r, now, Infinity, now));
      if (!list.includes(stall) && booked) return { result: { ok: false, message: `${stall} tiene una reserva vigente. Resuélvela antes de bloquear.` }, failed };
      return { patch: { blocked: { ...s.blocked, [id]: toggle(list, stall) } }, result: { ok: true }, failed };
    });
  }
  setBlockedCount(id: string, count: number) {
    return this.save((s) => ({ blocked: { ...s.blocked, [id]: Array.from({ length: Math.max(0, count) }, (_, i) => `x${i}`) } }));
  }
  savePolicy(id: string, policy: Policy) {
    return this.save((s) => ({ policies: { ...s.policies, [id]: policy } }));
  }
  saveLayout(id: string, layout: Layout | null) {
    return this.run<Saved>((s) => {
      const failed: Saved = { ok: false, message: FULL };
      const now = Date.now();
      const rest = Object.fromEntries(Object.entries(s.layouts).filter(([key]) => key !== id));
      const next = layout ?? VENUES.find((v) => v.id === id)?.layout;
      const ids = new Set(next ? layoutStalls(next) : []);
      const orphan = s.reservations.find((r) => r.venueId === id && r.stall && overlaps(r, now, Infinity, now) && !ids.has(r.stall));
      if (orphan) return { result: { ok: false, message: `El lugar ${orphan.stall} tiene una reserva vigente. Consérvalo o resuélvela primero.` }, failed };
      const blocked = { ...s.blocked, [id]: (s.blocked[id] ?? []).filter((b) => ids.has(b)) };
      return { patch: { layouts: layout ? { ...rest, [id]: layout } : rest, blocked }, result: { ok: true }, failed };
    });
  }
  saveFeed(id: string, feed: Feed) {
    return this.save((s) => ({ feeds: { ...s.feeds, [id]: feed } }));
  }
  saveVenue(venue: Venue) {
    return this.save((s) => ({ venues: [...s.venues.filter((v) => v.id !== venue.id), venue] }));
  }
  removeVenue(id: string) {
    return this.run<Saved>((s) => {
      const failed: Saved = { ok: false, message: FULL };
      const now = Date.now();
      if (s.reservations.some((r) => r.venueId === id && overlaps(r, now, Infinity, now)))
        return { result: { ok: false, message: 'Tiene reservas vigentes. Ciérralas antes de retirar el espacio.' }, failed };
      return { patch: { venues: s.venues.filter((v) => v.id !== id), favorites: s.favorites.filter((f) => f !== id) }, result: { ok: true }, failed };
    });
  }
  loadSamples(id: string) {
    return this.save((s) => {
      const venue = catalog(s).find((v) => v.id === id);
      if (!venue) return {};
      const reservations = s.reservations.filter((r) => !(r.sample && r.venueId === id));
      return { reservations: trim([...samples(venue, { ...s, reservations }, Date.now()), ...reservations]) };
    });
  }
  clearSamples(id: string) {
    return this.save((s) => ({ reservations: s.reservations.filter((r) => !(r.sample && r.venueId === id)) }));
  }
  setTheme(theme: Snapshot['theme']) {
    return this.save(() => ({ theme }));
  }
}

const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
/** Conserva las reservas vigentes y descarta primero las cerradas más antiguas. */
function trim(list: Reservation[]) {
  if (list.length <= MAX_RESERVATIONS) return list;
  const open = list.filter((r) => ['confirmada', 'en-recinto'].includes(r.status));
  const closed = list.filter((r) => !open.includes(r)).sort((a, b) => b.createdAt - a.createdAt);
  return [...open, ...closed.slice(0, Math.max(0, MAX_RESERVATIONS - open.length))];
}
function newCode(list: Reservation[]) {
  const used = new Set(list.map((r) => r.code));
  const letters = '23456789CDFGHJKMNPQRTVWX';
  for (;;) {
    const bytes = crypto.getRandomValues(new Uint8Array(4));
    const code = 'CU-' + [...bytes].map((b) => letters[b % letters.length]).join('');
    if (!used.has(code)) return code;
  }
}

/** Llegadas de ejemplo para probar portería. Van marcadas y no suman a caja ni al CSV. */
function samples(venue: Venue, s: Snapshot, now: number): Reservation[] {
  // La ocupación de fondo es simulada, así que un ejemplo puede tomar cualquier plaza sin reserva ni bloqueo.
  const free = [...availability(venue, worldOf(s, now), now, 240).stalls]
    .filter(([id, state]) => state !== 'reservado' && state !== 'bloqueado' && kindOfStall(venue.layout!, id) === 'normal')
    .map(([id]) => id);
  const plan = [
    { offset: -50, minutes: 120 },
    { offset: -35, minutes: 180 },
    { offset: -10, minutes: 90 },
    { offset: 5, minutes: 120 },
    { offset: 20, minutes: 240 },
  ];
  return plan
    .filter((_, i) => !venue.layout || free[i])
    .slice(0, venue.capacity)
    .map(({ offset, minutes }, i) => {
      const start = Math.floor((now + offset * MIN) / (5 * MIN)) * 5 * MIN;
      return {
        id: crypto.randomUUID(), code: `EJ-${String(Math.floor(hash01(venue.id + i) * 9000) + 1000)}`, venueId: venue.id, venueName: venue.name,
        stall: venue.layout ? free[i]! : null, start, end: start + minutes * MIN, status: 'confirmada', plate: null,
        baseRate: venue.rate, rate: venue.rate, off: 0, offReason: 'Tarifa normal', estimate: venue.rate * minutes,
        arrivedAt: null, exitedAt: null, amount: null, createdAt: now, sample: true,
      };
    });
}
