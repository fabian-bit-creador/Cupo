'use client';

import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import type { Venue, World } from '@/domain/types';
import { catalog, EMPTY, LocalRepository, worldOf } from './local-repository';
import type { CupoRepository, Snapshot } from './repository';
import { VENUES } from './venues';

let shared: CupoRepository | null = null;
/** Punto único de reemplazo: devuelve aquí un cliente HTTP cuando exista el servidor. */
function defaultRepository(): CupoRepository | null {
  if (typeof window === 'undefined') return null;
  return (shared ??= new LocalRepository(safeStorage()));
}
function safeStorage(): Storage {
  try {
    window.localStorage.getItem('cupo');
    return window.localStorage;
  } catch {
    // Navegadores con almacenamiento bloqueado: la sesión funciona en memoria.
    const map = new Map<string, string>();
    return {
      get length() { return map.size; },
      clear: () => map.clear(),
      getItem: (k) => map.get(k) ?? null,
      key: (i) => [...map.keys()][i] ?? null,
      removeItem: (k) => void map.delete(k),
      setItem: (k, v) => void map.set(k, v),
    };
  }
}

const RepositoryContext = createContext<CupoRepository | null>(null);
export function RepositoryProvider({ children, repository }: { children: ReactNode; repository?: CupoRepository }) {
  return <RepositoryContext value={repository ?? defaultRepository()}>{children}</RepositoryContext>;
}

/** Solo se usa al responder a una acción de la persona, cuando el navegador ya está listo. */
export function useRepository(): CupoRepository {
  const repo = useContext(RepositoryContext);
  return repo ?? (serverOnly as CupoRepository);
}
const serverOnly = {
  read: () => EMPTY,
  subscribe: () => () => {},
} as unknown as CupoRepository;

export function useSnapshot(): Snapshot {
  const repo = useRepository();
  return useSyncExternalStore((l) => repo.subscribe(l), () => repo.read(), () => EMPTY);
}

// Un solo reloj compartido: avanza cada 15 segundos y al volver a la pestaña.
let tick = 0;
const clockListeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;
const beat = () => {
  tick = Date.now();
  clockListeners.forEach((l) => l());
};
const onVisible = () => document.visibilityState === 'visible' && beat();
function subscribeClock(listener: () => void) {
  if (!clockListeners.size) {
    timer = setInterval(beat, 15_000);
    document.addEventListener('visibilitychange', onVisible);
  }
  clockListeners.add(listener);
  return () => {
    clockListeners.delete(listener);
    if (!clockListeners.size) {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      tick = 0;
    }
  };
}
/** Hora actual, o null en el servidor y en la primera pintura para que coincidan. */
export const useNow = (): number | null =>
  useSyncExternalStore(subscribeClock, () => (tick ||= Date.now()), () => null);

export interface Live {
  now: number;
  snapshot: Snapshot;
  venues: Venue[];
  world: World;
}
/** Datos y hora juntos. Es null hasta que el navegador puede leerlos. */
export function useLive(): Live | null {
  const now = useNow();
  const snapshot = useSnapshot();
  return useMemo(() => (now === null ? null : { now, snapshot, venues: catalog(snapshot), world: worldOf(snapshot, now) }), [now, snapshot]);
}

/** Recinto por id. Los de ejemplo se conocen desde el servidor; los locales, solo en el navegador. */
export function useVenue(id: string): Venue | null | undefined {
  const live = useLive();
  if (!live) return VENUES.find((v) => v.id === id);
  return live.venues.find((v) => v.id === id) ?? null;
}
