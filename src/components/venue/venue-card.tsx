import { Footprints } from 'lucide-react';
import Link from 'next/link';
import type { Option } from '@/domain/search';
import { isBookable } from '@/domain/availability';
import { cx } from '../ui';
import { FreeBadge, KindBadge, Price, SaveButton } from './bits';

export function VenueCard({ option, href, highlighted, showWalk = true, walkTo }: { option: Option; href: string; highlighted?: boolean; showWalk?: boolean; walkTo?: string }) {
  const { venue, walk, availability, quote } = option;
  const open = isBookable(availability);
  return (
    <article id={'recinto-' + venue.id} className={cx('relative rounded-lg border bg-card p-4 transition-colors has-[a:hover]:border-signal', highlighted ? 'border-signal ring-2 ring-signal' : 'border-line')}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className={cx('text-lg leading-snug', !open && 'text-soft')}>
            <Link href={href} className="after:absolute after:inset-0 after:rounded-lg">{venue.name}</Link>
          </h3>
          <p className="mt-0.5 text-sm text-soft">{venue.address}, {venue.comuna}</p>
        </div>
        <div className="relative z-10 -mr-2 -mt-2 shrink-0"><SaveButton venue={venue} /></div>
      </div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="min-w-0 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <FreeBadge availability={availability} />
            <KindBadge kind={venue.kind} />
          </div>
          {showWalk && (
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              <Footprints className="size-4 shrink-0" aria-hidden="true" />
              {walk > 45 ? `A ${Math.round(option.meters / 1000)} km` : `${walk} min a pie`}{walkTo ? ` de ${walkTo}` : ''}
            </p>
          )}
        </div>
        <Price quote={quote} className="shrink-0 text-right" />
      </div>
    </article>
  );
}
