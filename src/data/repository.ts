import type { Feed, Layout, Policy, Reservation, StallKind, Venue } from '@/domain/types';
import type { Action, TransitionResult } from '@/domain/reservations';
import type { Quote } from '@/domain/pricing';

/** Datos que la interfaz puede leer. */
export interface Snapshot {
  reservations: Reservation[];
  favorites: string[];
  blocked: Record<string, string[]>;
  feeds: Record<string, Feed>;
  policies: Record<string, Policy>;
  layouts: Record<string, Layout>;
  venues: Venue[];
  theme: 'auto' | 'claro' | 'oscuro';
}

export interface BookInput {
  venueId: string;
  start: number;
  minutes: number;
  stall: string | null;
  kind: StallKind;
  plate: string;
  /** Precio que la persona vio. Si cambió, se pide revisarlo antes de confirmar. */
  accepted: Quote;
  eventSlug?: string;
}
export type BookResult =
  | { ok: true; reservation: Reservation }
  | { ok: false; reason: 'precio' | 'lugar' | 'sin-lugares' | 'cerrado' | 'datos' | 'almacenamiento'; message: string };

export type Saved = { ok: true } | { ok: false; message: string };

/**
 * Contrato entre la interfaz y los datos.
 * Hoy lo cumple `LocalRepository` con el navegador. Un cliente HTTP con el mismo contrato lo reemplaza
 * sin cambiar pantallas: las órdenes son asíncronas y validan disponibilidad y precio por su cuenta.
 */
export interface CupoRepository {
  read(): Snapshot;
  subscribe(listener: () => void): () => void;
  book(input: BookInput): Promise<BookResult>;
  act(reservationId: string, action: Action): Promise<TransitionResult>;
  extend(reservationId: string, minutes: number): Promise<TransitionResult>;
  toggleFavorite(venueId: string): Promise<Saved>;
  toggleBlock(venueId: string, stall: string): Promise<Saved>;
  setBlockedCount(venueId: string, count: number): Promise<Saved>;
  savePolicy(venueId: string, policy: Policy): Promise<Saved>;
  saveLayout(venueId: string, layout: Layout | null): Promise<Saved>;
  saveFeed(venueId: string, feed: Feed): Promise<Saved>;
  saveVenue(venue: Venue): Promise<Saved>;
  removeVenue(venueId: string): Promise<Saved>;
  loadSamples(venueId: string): Promise<Saved>;
  clearSamples(venueId: string): Promise<Saved>;
  setTheme(theme: Snapshot['theme']): Promise<Saved>;
}
