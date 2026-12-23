import Link from 'next/link';
import type { ReactNode } from 'react';
import { Logo } from './logo';
import { MainNav, TabBar } from './nav';
import { ThemeSelect } from './theme-select';

export const DemoStrip = () => (
  <p className="bg-tope px-4 py-1.5 text-center text-xs font-bold text-asphalt-deep">Demostración: los recintos, eventos y lugares son ficticios.</p>
);

const groups = [
  { title: 'Para estacionar', links: [['/buscar', 'Buscar un lugar'], ['/eventos', 'Eventos'], ['/reservas', 'Reservas'], ['/ayuda', 'Ayuda y condiciones']] },
  { title: 'Para ofrecer lugares', links: [['/ofrecer', 'Ofrece tu espacio'], ['/empresas', 'Estacionamientos y empresas'], ['/panel', 'Panel de gestión']] },
] as const;

export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <>
      <a href="#contenido" className="sr-only z-50 rounded-md bg-lime px-4 py-3 font-bold text-asphalt-deep focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Saltar al contenido</a>
      <div className="no-print">
        <DemoStrip />
        <header className="asphalt on-asphalt">
          <div className="wrap flex min-h-16 items-center justify-between">
            <Logo />
            <MainNav />
            <Link href="/ofrecer" className="inline-flex min-h-11 items-center rounded-md border border-paint-soft/60 px-3.5 text-sm font-bold md:hidden">Ofrece tu espacio</Link>
          </div>
        </header>
      </div>
      <main id="contenido" tabIndex={-1} className="flex-1 outline-none">{children}</main>
      <footer className="asphalt on-asphalt no-print mt-20 pb-28 md:pb-10">
        <div className="wrap grid gap-10 pt-12 sm:grid-cols-[1.4fr_1fr_1fr]">
          <div className="max-w-sm space-y-3 text-sm text-paint-soft">
            <Logo />
            <p>Prototipo para probar reservas de estacionamiento en Santiago. No procesa pagos ni confirma disponibilidad real.</p>
            <p>Tus reservas de prueba quedan solo en este navegador.</p>
            <ThemeSelect />
          </div>
          {groups.map((g) => (
            <nav key={g.title} aria-label={g.title}>
              <h2 className="text-base">{g.title}</h2>
              <ul className="mt-2">
                {g.links.map(([href, label]) => (
                  <li key={href}><Link href={href} className="inline-flex min-h-10 items-center text-sm text-paint-soft underline-offset-4 hover:text-paint hover:underline">{label}</Link></li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <p className="wrap mt-10 text-xs text-paint-soft">Mapa: © OpenStreetMap, OpenFreeMap y OpenMapTiles. Tipografía Overpass. Iconos Lucide.</p>
      </footer>
      <TabBar />
    </>
  );
}
