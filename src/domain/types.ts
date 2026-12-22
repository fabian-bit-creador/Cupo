/** Modelo de Cupo. Los instantes son milisegundos UTC y los importes, pesos chilenos enteros. */

export type VenueKind = 'estacionamiento' | 'temporal' | 'vecino';
export type Demand = 'oficina' | 'barrio' | 'eventos' | 'mall';
export type StallKind = 'normal' | 'accesible' | 'electrico';
export type Feature = 'techado' | 'camara' | 'accesible' | 'electrico' | 'porton' | 'personal';

export interface Row {
  id: string;
  count: number;
  kinds?: Record<number, StallKind>;
}
export interface Level {
  id: string;
  name: string;
  rows: Row[];
}
/** Puerta peatonal. `x` va de 0 (izquierda) a 1 (derecha) del plano. */
export interface Gate {
  id: string;
  name: string;
  level: string;
  x: number;
  side: 'arriba' | 'abajo';
}
export interface Layout {
  levels: Level[];
  gates: Gate[];
}

/** Horario de atención en horas locales. `to` puede pasar de 24 si cierra de madrugada. */
export type Hours = [from: number, to: number];
export interface Schedule {
  weekday: Hours | null;
  weekend: Hours | null;
}

export interface Venue {
  id: string;
  name: string;
  kind: VenueKind;
  address: string;
  comuna: string;
  reference: string;
  lat: number;
  lng: number;
  /** Tarifa base en CLP por minuto. */
  rate: number;
  /** Descuento en % desde dos horas de estadía. */
  longStay: number;
  capacity: number;
  demand: Demand;
  features: Feature[];
  /** Con plano se asigna un espacio. Sin plano se garantiza capacidad. */
  layout?: Layout;
  schedule?: Schedule;
  access: string;
  maxHeight?: string;
  /** Solo para espacios creados en este navegador. */
  local?: { status: 'en-revision' | 'publicado' };
}

export interface Policy {
  advance: number;
  lead: number;
  low: number;
  from: number;
  until: number;
  limit: number;
  begin: string;
  finish: string;
  /** Minutos que se guarda el lugar después de la hora de llegada. */
  tolerance: number;
}

export type FeedSource = 'manual' | 'barrera' | 'camara';
export interface Feed {
  source: FeedSource;
  online: boolean;
}

export type ReservationStatus =
  | 'confirmada'
  | 'en-recinto'
  | 'finalizada'
  | 'cancelada'
  | 'no-llego'
  | 'sin-lugar';

export interface Reservation {
  id: string;
  /** Código corto para portería. No contiene datos personales. */
  code: string;
  venueId: string;
  venueName: string;
  stall: string | null;
  start: number;
  end: number | null;
  status: ReservationStatus;
  /** Se borra al cerrar la reserva: no llega a la caja, los informes ni el CSV. */
  plate: string | null;
  baseRate: number;
  rate: number;
  off: number;
  offReason: string;
  estimate: number | null;
  arrivedAt: number | null;
  exitedAt: number | null;
  amount: number | null;
  createdAt: number;
  eventSlug?: string;
  /** Llegada de ejemplo cargada desde portería. No suma a caja. */
  sample?: boolean;
}

/** Todo lo que se necesita para calcular disponibilidad y precio en un instante. */
export interface World {
  now: number;
  reservations: Reservation[];
  blocked: Record<string, string[]>;
  feeds: Record<string, Feed>;
  policies: Record<string, Policy>;
}
