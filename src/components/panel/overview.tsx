'use client';

import Link from 'next/link';
import { useLive } from '@/data/store';
import { KIND_LABEL } from '@/data/venues';
import { availability } from '@/domain/availability';
import { number } from '@/domain/format';
import { isClosed, summarizeDay } from '@/domain/reservations';
import { dayString } from '@/domain/time';
import { Loading } from '../ui';

export function PanelOverview() {
  const live = useLive();
  if (!live) return <Loading className="min-h-96" />;
  const today = dayString(live.now);
  const rows = live.venues.map((v) => ({ v, a: availability(v, live.world, live.now, 30), day: summarizeDay(live.snapshot.reservations, v.id, today) }));
  return (
    <div className="relative overflow-x-auto rounded-lg border border-line bg-card">
      <table className="w-full min-w-[40rem] text-left text-sm">
        <thead className="border-b border-line text-soft"><tr><th className="p-4 font-semibold">Recinto</th><th className="p-4 font-semibold">Tipo</th><th className="p-4 text-right font-semibold">Libres ahora</th><th className="p-4 text-right font-semibold">Por llegar hoy</th><th className="p-4 text-right font-semibold">Adentro</th></tr></thead>
        <tbody className="divide-y divide-line">
          {rows.map(({ v, a, day }) => (
            <tr key={v.id} className="relative hover:bg-sunken">
              <th scope="row" className="p-4 text-base font-extrabold"><Link href={'/panel/' + v.id} className="after:absolute after:inset-0">{v.name}</Link><span className="block text-xs font-normal text-soft">{v.comuna}</span></th>
              <td className="p-4">{KIND_LABEL[v.kind]}</td>
              <td className="p-4 text-right font-bold tabular-nums">{a.closed ? 'Cerrado' : `${number(a.free)} de ${number(a.capacity)}`}</td>
              <td className="p-4 text-right tabular-nums">{day.rows.filter((r) => r.status === 'confirmada').length}</td>
              <td className="p-4 text-right tabular-nums">{live.snapshot.reservations.filter((r) => r.venueId === v.id && r.status === 'en-recinto' && !isClosed(r)).length}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
