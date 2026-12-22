import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Logo } from '@/components/shell/logo';
import { DemoStrip } from '@/components/shell/site-shell';

export const metadata: Metadata = { title: { default: 'Panel', template: '%s | Panel Cupo' } };
export default function PanelLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <a href="#contenido" className="sr-only z-50 rounded-md bg-lime px-4 py-3 font-bold text-asphalt-deep focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Saltar al contenido</a>
      <div className="no-print">
        <DemoStrip />
        <header className="asphalt on-asphalt">
          <div className="wrap flex min-h-16 items-center justify-between gap-2">
            <Logo suffix="Panel" />
            <nav aria-label="Panel" className="flex text-sm font-bold sm:gap-1"><Link href="/panel" className="inline-flex min-h-11 items-center rounded-md px-2 hover:bg-white/10 sm:px-3">Recintos</Link><Link href="/" className="inline-flex min-h-11 items-center rounded-md px-2 hover:bg-white/10 sm:px-3">Salir</Link></nav>
          </div>
        </header>
      </div>
      <main id="contenido" tabIndex={-1} className="flex-1 pb-16 outline-none">{children}</main>
      <footer className="wrap no-print"><p className="border-t border-line py-6 text-xs text-soft">Panel de demostración sin inicio de sesión. Los datos quedan en este navegador y no se comparten con otros equipos.</p></footer>
    </>
  );
}
