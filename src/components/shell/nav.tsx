'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bookmark, CalendarDays, Search, Ticket } from 'lucide-react';
import { useLive } from '@/data/store';
import { isClosed } from '@/domain/reservations';
import { cx } from '../ui';

const main = [
  { href: '/buscar', label: 'Buscar' },
  { href: '/eventos', label: 'Eventos' },
  { href: '/ofrecer', label: 'Ofrece tu espacio' },
  { href: '/empresas', label: 'Empresas' },
];
const tabs = [
  { href: '/buscar', label: 'Buscar', icon: Search },
  { href: '/eventos', label: 'Eventos', icon: CalendarDays },
  { href: '/reservas', label: 'Reservas', icon: Ticket },
  { href: '/guardados', label: 'Guardados', icon: Bookmark },
];
const active = (path: string, href: string) => path === href || path.startsWith(href + '/');

function useOpenCount() {
  const live = useLive();
  return live ? live.snapshot.reservations.filter((r) => !r.sample && !isClosed(r) && (!r.end || r.end > live.now || r.status === 'en-recinto')).length : 0;
}
const Count = ({ n }: { n: number }) =>
  n ? <span className="grid min-w-5 place-items-center rounded-sm bg-lime px-1 text-xs font-black text-asphalt-deep"><span className="sr-only">Vigentes: </span>{n}</span> : null;

export function MainNav() {
  const path = usePathname();
  const open = useOpenCount();
  const item = 'inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-bold text-paint hover:bg-white/10';
  const underline = 'in-aria-[current]:underline in-aria-[current]:decoration-lime in-aria-[current]:decoration-4 in-aria-[current]:underline-offset-8';
  return (
    <nav aria-label="Principal" className="hidden items-center gap-1 md:flex">
      {main.map((l) => <Link key={l.href} href={l.href} aria-current={active(path, l.href) ? 'page' : undefined} className={item}><span className={underline}>{l.label}</span></Link>)}
      <span className="mx-2 h-6 w-0.5 bg-asphalt-line" aria-hidden="true" />
      <Link href="/guardados" aria-current={active(path, '/guardados') ? 'page' : undefined} className={item}><span className={underline}>Guardados</span></Link>
      <Link href="/reservas" aria-current={active(path, '/reservas') ? 'page' : undefined} className={item}><span className={underline}>Reservas</span><Count n={open} /></Link>
    </nav>
  );
}

/** Barra inferior del teléfono. Se oculta donde existe una barra para reservar. */
export function TabBar() {
  const path = usePathname();
  const open = useOpenCount();
  if (path.startsWith('/e/') || path.startsWith('/reservar/')) return null;
  return (
    <nav aria-label="Accesos rápidos" className="on-asphalt no-print fixed inset-x-0 bottom-0 z-40 border-t-2 border-asphalt-line bg-asphalt-deep pb-[env(safe-area-inset-bottom)] text-paint md:hidden">
      <ul className="grid grid-cols-4">
        {tabs.map(({ href, label, icon: Icon }) => {
          const on = active(path, href);
          return (
            <li key={href}>
              <Link href={href} aria-current={on ? 'page' : undefined} className={cx('relative flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-bold', on ? 'text-lime' : 'text-paint')}>
                <Icon className="size-5" aria-hidden="true" />
                {label}
                {href === '/reservas' && <span className="absolute left-1/2 top-1.5 ml-2"><Count n={open} /></span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
