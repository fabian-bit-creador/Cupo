'use client';

import { Download } from 'lucide-react';
import { useState } from 'react';
import type { Live } from '@/data/store';
import { movementsCsv } from '@/domain/csv';
import { money } from '@/domain/format';
import { policyOf } from '@/domain/pricing';
import { isClosed, liveStatus, summarizeDay } from '@/domain/reservations';
import { addDays, clock, dateLong, dayString, endLabel, resolveLocal } from '@/domain/time';
import type { Venue } from '@/domain/types';
import { statusTone } from '../reservations';
import { Badge, Button, Empty, Field, PageTitle } from '../ui';
import { download, Stats, WithVenue } from './frame';

export const Cash = ({ id }: { id: string }) => <WithVenue id={id}>{(venue, live) => <Loaded venue={venue} live={live} />}</WithVenue>;

function Loaded({ venue, live }: { venue: Venue; live: Live }) {
  const today = dayString(live.now);
  const [day, setDay] = useState(today);
  const s = summarizeDay(live.snapshot.reservations, venue.id, day);
  const real = s.rows.filter((r) => !r.sample);
  const noon = resolveLocal(day, '12:00');
  return (
    <div className="space-y-8">
      <PageTitle title="Reservas y caja" actions={<Button variant="secondary" disabled={!real.length} onClick={() => download(`cupo-${venue.id}-${day}.csv`, movementsCsv(real))}><Download className="size-4" aria-hidden="true" />Descargar CSV</Button>}>
        Ordenado por fecha de llegada, aunque la salida sea al día siguiente. El archivo no incluye patentes.
      </PageTitle>
      <Field id="fecha-caja" label="Fecha de llegada" className="max-w-56"><input id="fecha-caja" type="date" className="field" value={day} max={addDays(today, 90)} onChange={(e) => e.target.value && setDay(e.target.value)} /></Field>
      <Stats items={[
        { label: 'Reservas válidas', value: String(s.valid), note: s.cancelled ? `${s.cancelled} canceladas aparte` : 'sin canceladas' },
        { label: 'Caja simulada', value: money(s.cash), note: s.exits === 1 ? '1 salida registrada' : `${s.exits} salidas registradas` },
        { label: 'Estimado por cobrar', value: money(s.estimated), note: 'no suma a la caja' },
        { label: 'No llegaron', value: String(s.noShows) },
      ]} />
      {!real.length ? <Empty title={`Sin reservas para el ${noon.ok ? dateLong(noon.ms) : day}`}>Aquí verás las reservas hechas en este navegador. Los ejemplos de portería no aparecen.</Empty> : (
        <div className="relative overflow-x-auto rounded-lg border border-line bg-card" role="group" aria-label="Reservas del día" tabIndex={0}>
          <table className="w-full min-w-[42rem] text-left text-sm">
            <caption className="sr-only">Reservas del día</caption>
            <thead className="border-b border-line text-soft"><tr>{['Código', 'Llegada', 'Salida prevista', 'Lugar', 'Estado', 'Importe'].map((h, i) => <th key={h} className={'p-4 font-semibold' + (i === 5 ? ' text-right' : '')}>{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">
              {real.map((r) => { const status = liveStatus(r, live.now, policyOf(venue, live.world).tolerance); return (
                <tr key={r.id}>
                  <th scope="row" className="p-4 font-extrabold tracking-wide">{r.code}</th>
                  <td className="p-4 tabular-nums">{clock(r.start)}</td>
                  <td className="p-4 tabular-nums">{r.end ? endLabel(r.start, r.end) : 'Sin definir'}</td>
                  <td className="p-4">{r.stall ?? 'Por capacidad'}</td>
                  <td className="p-4"><Badge tone={statusTone(r, status)}>{status}</Badge></td>
                  <td className="p-4 text-right font-bold tabular-nums">{r.amount !== null ? money(r.amount) : !isClosed(r) && r.estimate !== null ? <span className="font-normal text-soft">{money(r.estimate)} estimado</span> : ''}</td>
                </tr>
              ); })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
