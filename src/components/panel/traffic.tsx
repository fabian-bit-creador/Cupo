'use client';

import { Download } from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import { toCsv } from '@/domain/csv';
import { number } from '@/domain/format';
import { analyze, binLabel, history, WEEKDAYS } from '@/domain/history';
import { addDays, dayString } from '@/domain/time';
import type { Venue } from '@/domain/types';
import { Button, ButtonLink, Choices, cx, Notice, PageTitle } from '../ui';
import { download, Stats, WithVenue } from './frame';

export const Traffic = ({ id }: { id: string }) => <WithVenue id={id}>{(venue, live) => <Loaded venue={venue} end={addDays(dayString(live.now), -1)} />}</WithVenue>;

// Cinco pasos de un mismo azul. Se salta el tono medio, donde ningún texto contrasta lo suficiente.
const HEAT = ['6%', '22%', '42%', '80%', '100%'];
type Period = '28' | '90' | '365';
function Loaded({ venue, end }: { venue: Venue; end: string }) {
  const [period, setPeriod] = useState<Period>('28');
  const [cell, setCell] = useState<{ d: number; h: number } | null>(null);
  const rows = history(venue, end, Number(period));
  const s = analyze(rows);
  const max = Math.max(...s.hours);
  const heatMax = Math.max(...s.heat.flat());
  const quiet = [s.quietHour * 2, s.quietHour * 2 + 2] as const;
  return (
    <div className="space-y-10">
      <PageTitle title="Afluencia" actions={<Button variant="secondary" onClick={() => download(`cupo-afluencia-simulada-${venue.id}-${end}.csv`, toCsv([['Fecha', 'Día', 'Entradas simuladas', ...s.hours.map((_, i) => binLabel(i))], ...rows.map((r) => [r.date, WEEKDAYS[r.weekday]!, r.total, ...r.bins])]))}><Download className="size-4" aria-hidden="true" />Descargar CSV</Button>}>
        Entradas por hora para decidir turnos y precios. Datos simulados: no incluyen las reservas de este navegador.
      </PageTitle>
      <Choices legend="Período" name="periodo" value={period} onChange={setPeriod} options={[{ value: '28', label: '4 semanas' }, { value: '90', label: '90 días' }, { value: '365', label: '1 año' }]} />
      <Stats items={[
        { label: 'Entradas simuladas', value: number(s.total) },
        { label: 'Promedio por día', value: number(s.daily) },
        { label: 'Horario de más entradas', value: binLabel(s.peakHour).split(' a ')[0]!, note: `hasta las ${binLabel(s.peakHour).split(' a ')[1]}` },
        { label: 'Horario más tranquilo', value: binLabel(s.quietHour).split(' a ')[0]!, note: 'entre 8:00 y 20:00' },
      ]} />
      <section aria-labelledby="por-hora">
        <h2 id="por-hora" className="text-xl">Entradas promedio por horario (simuladas)</h2>
        <ul className="mt-5 grid h-64 grid-cols-12 items-end gap-0.5 border-b border-line-strong sm:gap-1.5" aria-label="Entradas promedio cada dos horas">
          {s.hours.map((v, h) => (
            <li key={h} tabIndex={0} className="group relative flex h-full flex-col justify-end">
              <span className={cx('mb-1 text-center text-xs font-bold tabular-nums', h !== s.peakHour && h !== s.quietHour && 'invisible group-hover:visible group-focus:visible')}>{number(v)}</span>
              <span className="mx-auto block w-full max-w-10 rounded-t-sm bg-signal group-hover:bg-signal-hover" style={{ height: `${(v / max) * 82}%`, minHeight: 2 }} />
              <span className="sr-only">{binLabel(h)}: {number(v)} entradas</span>
            </li>
          ))}
        </ul>
        <div className="grid grid-cols-12 gap-0.5 pt-1.5 text-center text-xs text-soft sm:gap-1.5" aria-hidden="true">{s.hours.map((_, h) => <span key={h}>{h * 2}h</span>)}</div>
      </section>
      <Notice tone="info" title={`De ${binLabel(s.quietHour)} llegan menos autos`}>
        <p>Un descuento en ese horario puede llenar lugares vacíos sin bajar el precio del resto del día.</p>
        <ButtonLink size="sm" variant="secondary" href={`/panel/${venue.id}/tarifas?desde=${quiet[0]}&hasta=${quiet[1]}`}>Crear descuento de {quiet[0]}:00 a {quiet[1]}:00</ButtonLink>
      </Notice>
      <section aria-labelledby="calor">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="calor" className="text-xl">Qué días y horas se llenan (simulado)</h2>
          <p className="min-h-6 text-sm font-semibold" role="status">{cell ? `${WEEKDAYS[cell.d]}, ${binLabel(cell.h)}: ${number(s.heat[cell.d]![cell.h]!)} entradas` : 'Pasa por una celda para ver el dato'}</p>
        </div>
        <div className="relative mt-4 overflow-x-auto" role="group" aria-labelledby="calor" tabIndex={0}>
          <table className="w-full min-w-[36rem] table-fixed border-separate border-spacing-0.5 text-xs">
            <thead><tr><td className="w-10" />{s.hours.map((_, h) => <th key={h} scope="col" className="pb-1 font-semibold text-soft"><span aria-hidden="true">{h * 2}h</span><span className="sr-only">{binLabel(h)}</span></th>)}</tr></thead>
            <tbody>
              {s.heat.map((row, d) => (
                <tr key={d}><th scope="row" className="w-10 pr-2 text-left font-semibold text-soft">{WEEKDAYS[d]}</th>
                  {row.map((v, h) => { const step = Math.min(HEAT.length - 1, Math.floor((v / heatMax) * HEAT.length)); return (
                    <td key={h} onPointerEnter={() => setCell({ d, h })} onPointerLeave={() => setCell(null)} onClick={() => setCell({ d, h })} className={cx('heat h-9 rounded-sm text-center font-semibold tabular-nums hover:outline-2 hover:outline-ink', step > 2 ? 'heat-strong' : 'text-ink')} style={{ '--v': HEAT[step] } as CSSProperties}>{number(v)}</td>
                  ); })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 flex items-center gap-2 text-xs text-soft">Menos entradas<span className="flex gap-0.5" aria-hidden="true">{HEAT.map((v) => <span key={v} className="heat h-4 w-7 rounded-sm" style={{ '--v': v } as CSSProperties} />)}</span>Más entradas</p>
      </section>
    </div>
  );
}
