'use client';

import { Bookmark } from 'lucide-react';
import { useRepository, useSnapshot } from '@/data/store';
import { KIND_LABEL } from '@/data/venues';
import type { Availability, Closed } from '@/domain/availability';
import { money, perMinute, places } from '@/domain/format';
import type { Quote } from '@/domain/pricing';
import { clock } from '@/domain/time';
import type { Venue } from '@/domain/types';
import { Badge, cx } from '../ui';
import { useToast } from '../ui/toast';

export function SaveButton({ venue, labelled }: { venue: Pick<Venue, 'id' | 'name'>; labelled?: boolean }) {
  const repo = useRepository();
  const toast = useToast();
  const saved = useSnapshot().favorites.includes(venue.id);
  return (
    <button type="button" aria-pressed={saved} aria-label={labelled ? undefined : `Guardar ${venue.name}`}
      onClick={async () => { const r = await repo.toggleFavorite(venue.id); toast(r.ok ? (saved ? 'Quitado de guardados' : 'Guardado') : r.message); }}
      className={cx('inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md text-sm font-bold hover:bg-sunken', labelled && 'border border-line-strong bg-card px-4')}>
      <Bookmark className={cx('size-5', saved && 'fill-signal text-signal')} aria-hidden="true" />
      {labelled && (saved ? 'Guardado' : 'Guardar')}
    </button>
  );
}

const CLOSED_LABEL: Record<Closed, string> = {
  cerrado: 'Cerrado a esa hora',
  'cierra-antes': 'Cierra antes de tu salida',
  'sin-conexion': 'Sin datos del recinto',
  'en-revision': 'En revisión',
};
export const closedText = (a: Availability) => (a.closed === 'cierra-antes' && a.closesAt ? `Cierra a las ${clock(a.closesAt)}` : a.closed ? CLOSED_LABEL[a.closed] : null);

export function FreeBadge({ availability: a }: { availability: Availability }) {
  if (a.closed) return <Badge tone="plain">{closedText(a)}</Badge>;
  if (!a.free) return <Badge tone="stop">Completo</Badge>;
  const few = a.free <= Math.max(1, a.capacity * 0.08);
  return <Badge tone={few ? 'warn' : 'free'}>{few ? `Quedan ${a.free}` : `${places(a.free)} libres`}</Badge>;
}
export const KindBadge = ({ kind }: { kind: Venue['kind'] }) => (kind === 'estacionamiento' ? null : <Badge tone="signal">{KIND_LABEL[kind]}</Badge>);

export function Price({ quote, className }: { quote: Quote; className?: string }) {
  return (
    <div className={className}>
      <p className="text-xl font-black tabular-nums">{quote.total === null ? perMinute(quote.rate) : money(quote.total)}</p>
      <p className="text-xs text-soft">
        {quote.off > 0 ? `${quote.off} % menos` : quote.total === null ? 'Pagas los minutos que uses' : perMinute(quote.rate)}
      </p>
    </div>
  );
}
