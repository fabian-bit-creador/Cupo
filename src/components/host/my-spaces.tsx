'use client';

import { useLive, useRepository } from '@/data/store';
import { money, places } from '@/domain/format';
import { Badge, Button, ButtonLink } from '../ui';
import { ConfirmButton } from '../ui/confirm';
import { useToast } from '../ui/toast';

/** Espacios publicados en este navegador. Aprobar aquí reemplaza a la revisión de una persona. */
export function MySpaces() {
  const live = useLive();
  const repo = useRepository();
  const toast = useToast();
  const mine = live?.venues.filter((v) => v.local) ?? [];
  if (!mine.length) return null;
  return (
    <section className="wrap mt-10" aria-labelledby="mis-espacios">
      <h2 id="mis-espacios" className="text-2xl font-black">Tus espacios</h2>
      <ul className="mt-4 grid gap-3">
        {mine.map((v) => (
          <li key={v.id} className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line bg-card p-4">
            <div>
              <h3 className="text-lg">{v.name}</h3>
              <p className="text-sm text-soft">{v.address}. {places(v.capacity)} a {money(Math.round(v.rate * 60))} la hora.</p>
              <div className="mt-2">{v.local!.status === 'publicado' ? <Badge tone="free">Publicado</Badge> : <Badge tone="warn">En revisión</Badge>}</div>
            </div>
            <div className="flex flex-wrap gap-2">
              {v.local!.status === 'en-revision'
                ? <Button size="sm" onClick={async () => { const r = await repo.saveVenue({ ...v, local: { status: 'publicado' } }); toast(r.ok ? 'Espacio aprobado y publicado' : r.message); }}>Simular aprobación</Button>
                : <><ButtonLink size="sm" href={'/e/' + v.id} variant="secondary">Ver página</ButtonLink><ButtonLink size="sm" href={'/panel/' + v.id} variant="secondary">Ver llegadas</ButtonLink></>}
              <ConfirmButton size="sm" label="Retirar" title={`¿Retirar ${v.name}?`} confirm="Retirar" onConfirm={async () => { const r = await repo.removeVenue(v.id); toast(r.ok ? 'Espacio retirado' : r.message); }}>Dejará de aparecer en las búsquedas de este navegador.</ConfirmButton>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
