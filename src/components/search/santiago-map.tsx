'use client';

import { Minus, Plus } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { MAP_HEIGHT, MAP_WIDTH, project, type Point } from '@/domain/geo';
import { cx } from '../ui';

export interface Pin extends Point {
  id: string;
  label: string;
  name: string;
  muted?: boolean;
}
interface View {
  x: number;
  y: number;
  z: number;
}
const MIN_Z = 0.05;
const MAX_Z = 2.4;
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

const STEM = 10;
const LABEL_H = 34;
/** Sube la etiqueta que taparía a otra, para que todas se puedan leer y tocar. */
function spread<T extends { pin: Pin; left: number; top: number }>(items: T[], target?: { left: number; top: number; name: string } | null): (T & { lift: number })[] {
  // El punto del destino y su nombre también ocupan espacio.
  const placed = target ? [{ left: target.left, bottom: target.top + 48 + STEM, half: target.name.length * 4 + 10 }, { left: target.left, bottom: target.top + 14 + STEM, half: 12 }] : [];
  return [...items].sort((a, b) => b.top - a.top).map((item) => {
    const half = (item.pin.label.length * 9 + 22) / 2;
    const free = (lift: number) => placed.every((p) => Math.abs(p.left - item.left) > p.half + half || Math.abs(p.bottom - (item.top - lift)) > LABEL_H);
    let lift = 0;
    while (lift < LABEL_H * 5 && !free(lift)) lift += 6;
    placed.push({ left: item.left, bottom: item.top - lift, half });
    return { ...item, lift };
  });
}

/** Mapa vectorial local: no envía la ubicación ni la búsqueda a un tercero. */
export function SantiagoMap({ pins, target, selected, onSelect, className }: { pins: Pin[]; target?: (Point & { name: string }) | null; selected?: string | null; onSelect?: (id: string) => void; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [moved, setMoved] = useState<{ key: string; view: View } | null>(null);
  const drag = useRef<{ id: number; x: number; y: number; view: View } | null>(null);

  useEffect(() => {
    const el = box.current!;
    const observer = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const key = pins.map((p) => p.id).join() + (target ? target.lat + ',' + target.lng : '');
  const home = useMemo<View>(() => {
    const points = [...pins, ...(target ? [target] : [])].map(project);
    if (!points.length || !size.w) return { x: MAP_WIDTH / 2, y: MAP_HEIGHT / 3, z: 0.12 };
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const z = Math.min((size.w - 190) / Math.max(1, x1 - x0), (size.h - 130) / Math.max(1, y1 - y0));
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: clamp(z, MIN_Z, 1.1) };
  }, [pins, target, size]);

  const view = moved?.key === key ? moved.view : home;
  const go = (next: View) => setMoved({ key, view: { x: clamp(next.x, 0, MAP_WIDTH), y: clamp(next.y, 0, MAP_HEIGHT), z: clamp(next.z, MIN_Z, MAX_Z) } });
  const place = (p: Point) => {
    const [x, y] = project(p);
    return { left: (x - view.x) * view.z + size.w / 2, top: (y - view.y) * view.z + size.h / 2 };
  };

  // React registra la rueda como pasiva: se escucha directo para poder detener el desplazamiento de la página.
  const latest = useRef({ view, go });
  useEffect(() => { latest.current = { view, go }; });
  useEffect(() => {
    const el = box.current!;
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const { view: v, go: move } = latest.current;
      move({ ...v, z: v.z * Math.exp(-e.deltaY / 200) });
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, []);

  const down = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, view };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (d?.id === e.pointerId) go({ ...d.view, x: d.view.x - (e.clientX - d.x) / d.view.z, y: d.view.y - (e.clientY - d.y) / d.view.z });
  };
  const up = () => { drag.current = null; };

  return (
    <div className={cx('on-asphalt relative overflow-hidden rounded-lg bg-asphalt', className)}>
      <div ref={box} role="group" aria-label="Mapa de resultados" className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {size.w > 0 && (
          <svg className="absolute inset-0 size-full" viewBox={`${view.x - size.w / 2 / view.z} ${view.y - size.h / 2 / view.z} ${size.w / view.z} ${size.h / view.z}`} aria-hidden="true">
            <image href="/img/santiago.svg" width={MAP_WIDTH} height={MAP_HEIGHT} />
          </svg>
        )}
        {size.w > 0 && target && (
          <span className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2" style={place(target)}>
            <span className="block size-5 rounded-full border-4 border-paint bg-signal shadow-lg" />
            <span className="absolute left-1/2 top-6 -translate-x-1/2 whitespace-nowrap rounded-sm bg-asphalt-deep/90 px-2 py-0.5 text-xs font-bold text-paint">{target.name}</span>
          </span>
        )}
        {size.w > 0 && spread(pins.map((p) => ({ pin: p, ...place(p) })), target && { ...place(target), name: target.name }).map(({ pin: p, left, top, lift }) => {
          const on = selected === p.id;
          return (
            <div key={p.id} className="pointer-events-none absolute w-0" style={{ left, top }}>
              <span className={cx('absolute bottom-0 w-0.5 -translate-x-1/2', on ? 'bg-lime' : p.muted ? 'bg-asphalt-line' : 'bg-paint')} style={{ height: STEM + lift }} />
              <span className={cx('absolute -bottom-1 size-2 -translate-x-1/2 rounded-full', on ? 'bg-lime' : p.muted ? 'bg-asphalt-line' : 'bg-paint')} />
              <button type="button" onClick={() => onSelect?.(p.id)} aria-pressed={on} aria-label={`${p.name}, ${p.label}`} style={{ bottom: STEM + lift }}
                className={cx(on ? 'z-30' : p.muted ? 'z-10' : 'z-20', 'pointer-events-auto absolute min-h-8 -translate-x-1/2 whitespace-nowrap rounded-md px-2.5 py-1 text-sm font-extrabold shadow-lg', on ? 'bg-lime text-asphalt-deep' : p.muted ? 'bg-asphalt-line text-paint' : 'bg-paint text-asphalt-deep')}>{p.label}</button>
            </div>
          );
        })}
      </div>
      <div className="absolute right-3 top-3 z-30 overflow-hidden rounded-md border border-asphalt-line bg-asphalt-deep text-paint">
        <button type="button" className="grid size-11 place-items-center hover:bg-white/10" aria-label="Acercar el mapa" onClick={() => go({ ...view, z: view.z * 1.5 })}><Plus className="size-5" /></button>
        <button type="button" className="grid size-11 place-items-center border-t border-asphalt-line hover:bg-white/10" aria-label="Alejar el mapa" onClick={() => go({ ...view, z: view.z / 1.5 })}><Minus className="size-5" /></button>
      </div>
      <p className="absolute bottom-0 right-0 z-30 rounded-tl-md bg-asphalt-deep/85 px-2 py-0.5 text-xs text-paint-soft">© OpenStreetMap, OpenFreeMap</p>
    </div>
  );
}
