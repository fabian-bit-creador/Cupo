import { addDays, dayString, resolveLocal, weekdayOf } from '@/domain/time';

/** Eventos inventados. Las fechas se calculan desde hoy para que la demo siempre tenga agenda. */
export interface EventSeed {
  slug: string;
  title: string;
  place: string;
  comuna: string;
  lat: number;
  lng: number;
  /** 0 = domingo. */
  weekday: number;
  week: number;
  time: string;
  hours: number;
  /** Minutos antes del inicio en que conviene llegar. */
  early: number;
}
export const EVENTS: EventSeed[] = [
  { slug: 'festival-estadio-nacional', title: 'Festival de verano', place: 'Estadio Nacional', comuna: 'Ñuñoa', lat: -33.4644, lng: -70.6106, weekday: 6, week: 0, time: '20:00', hours: 4, early: 90 },
  { slug: 'concierto-movistar-arena', title: 'Concierto en la arena', place: 'Movistar Arena', comuna: 'Santiago', lat: -33.4627, lng: -70.6622, weekday: 5, week: 0, time: '21:00', hours: 3, early: 60 },
  { slug: 'clasico-monumental', title: 'Partido de fútbol', place: 'Estadio Monumental', comuna: 'Macul', lat: -33.5066, lng: -70.6059, weekday: 0, week: 0, time: '18:00', hours: 3, early: 90 },
  { slug: 'feria-parque-ohiggins', title: 'Feria gastronómica', place: 'Parque O’Higgins', comuna: 'Santiago', lat: -33.4643, lng: -70.6595, weekday: 6, week: 1, time: '12:00', hours: 6, early: 30 },
];
export interface CityEvent extends EventSeed {
  start: number;
  end: number;
  arrive: number;
  /** Duración sugerida de la reserva, en minutos. */
  stay: number;
}

export function schedule(seed: EventSeed, now: number): CityEvent {
  const today = dayString(now);
  const ahead = ((seed.weekday - weekdayOf(today) + 7) % 7 || 7) + seed.week * 7;
  const local = resolveLocal(addDays(today, ahead), seed.time);
  const start = local.ok ? local.ms : now + ahead * 86_400_000;
  const early = seed.early * 60_000;
  return { ...seed, start, end: start + seed.hours * 3_600_000, arrive: start - early, stay: seed.early + seed.hours * 60 + 30 };
}
export const agenda = (now: number) => EVENTS.map((e) => schedule(e, now)).sort((a, b) => a.start - b.start);
export const eventBySlug = (slug: string) => EVENTS.find((e) => e.slug === slug);
