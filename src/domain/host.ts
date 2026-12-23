import type { Venue } from './types';

/** Supuesto de la demostración. No es una tarifa comercial definida. */
export const COMMISSION = 15;
export const WEEKS_PER_MONTH = 52 / 12;

export interface Earnings {
  gross: number;
  fee: number;
  net: number;
}
/** Ingreso mensual estimado por lugar, horas ocupadas a la semana y precio por hora. */
export function monthlyEarnings(places: number, hoursPerWeek: number, pricePerHour: number): Earnings {
  const gross = Math.round(places * hoursPerWeek * WEEKS_PER_MONTH * pricePerHour);
  const fee = Math.round((gross * COMMISSION) / 100);
  return { gross, fee, net: gross - fee };
}

export interface HostDraft {
  type: 'antejardin' | 'edificio' | 'patio' | 'terreno';
  name: string;
  reference: string;
  places: number;
  covered: boolean;
  gate: boolean;
  weekday: boolean;
  weekend: boolean;
  from: number;
  to: number;
  price: number;
  owner: boolean;
  building: boolean;
}
export type DraftErrors = Partial<Record<keyof HostDraft | 'place' | 'days', string>>;

export function validateSpace(d: HostDraft, placeFound: boolean): DraftErrors {
  const e: DraftErrors = {};
  if (d.name.trim().length < 4 || d.name.trim().length > 50) e.name = 'Escribe un nombre de 4 a 50 letras.';
  if (!placeFound) e.place = 'Elige un sector de la lista, como Estadio Nacional o Providencia.';
  if (d.reference.trim().length < 4 || d.reference.trim().length > 70) e.reference = 'Escribe dos calles o una referencia, de 4 a 70 letras.';
  if (/\b\d{3,5}\b/.test(d.reference)) e.reference = 'No escribas la numeración: solo las calles cercanas. La dirección exacta se pide después.';
  if (!Number.isInteger(d.places) || d.places < 1 || d.places > 200) e.places = 'Indica entre 1 y 200 lugares.';
  return e;
}
export function validateOffer(d: HostDraft): DraftErrors {
  const e: DraftErrors = {};
  if (!d.weekday && !d.weekend) e.days = 'Elige al menos un grupo de días.';
  if (d.to <= d.from) e.to = 'La hora de cierre debe ser posterior a la de apertura.';
  if (!Number.isInteger(d.price) || d.price < 300 || d.price > 10_000) e.price = 'Escribe un precio por hora entre $300 y $10.000.';
  return e;
}
export function validateRules(d: HostDraft): DraftErrors {
  const e: DraftErrors = {};
  if (!d.owner) e.owner = 'Necesitamos que confirmes que puedes usar el espacio.';
  if (d.type === 'edificio' && !d.building) e.building = 'Revisa el reglamento de tu edificio antes de publicar.';
  return e;
}

/** Convierte el borrador en un recinto por capacidad. La dirección visible es siempre aproximada. */
export function hostVenue(d: HostDraft, place: { name: string; lat: number; lng: number }, id: string, jitter: [number, number]): Venue {
  const hours: [number, number] = [d.from, d.to];
  return {
    id,
    name: d.name.trim(),
    kind: 'vecino',
    address: `Cerca de ${d.reference.trim()}`,
    comuna: place.name,
    reference: place.name,
    // Desplaza el punto unas cuadras para no revelar la casa en el mapa.
    lat: place.lat + (jitter[0] - 0.5) * 0.006,
    lng: place.lng + (jitter[1] - 0.5) * 0.006,
    rate: Math.round((d.price / 60) * 100) / 100,
    longStay: 0,
    capacity: d.places,
    demand: 'barrio',
    features: [...(d.covered ? (['techado'] as const) : []), ...(d.gate ? (['porton'] as const) : [])],
    schedule: { weekday: d.weekday ? hours : null, weekend: d.weekend ? hours : null },
    access: 'La persona anfitriona te recibe y te indica dónde dejar el auto.',
    local: { status: 'en-revision' },
  };
}
