import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, ButtonLink } from '@/components/ui';

export const metadata: Metadata = { title: 'Estacionamientos y empresas', description: 'Página propia, portería, plano editable y tarifas para estacionamientos, centros comerciales y recintos de eventos.' };
const arrivals = [['18:15', 'B07', 'Te esperan'], ['18:30', 'A12', 'Confirmada'], ['18:30', 'C03', 'Confirmada'], ['18:45', 'B11', 'Confirmada']] as const;
const tools = [
  ['Portería', 'Quién llega y a qué hora, con un código corto. Marcas llegadas y salidas desde el teléfono.', '/panel/nueva-lyon', 'Abrir portería'],
  ['Plano editable', 'Dibujas pisos, filas, lugares accesibles y cargadores. El conductor ve su plaza y cómo llegar.', '/panel/alto-canelo/lugares', 'Editar un plano'],
  ['Afluencia y tarifas', 'Encuentras el horario vacío y creas un descuento que rige solo ahí.', '/panel/nueva-lyon/afluencia', 'Ver afluencia'],
  ['Reservas y caja', 'Cada día por separado, con archivo para tu planilla y sin patentes.', '/panel/nueva-lyon/caja', 'Ver la caja'],
  ['Página propia', 'Una dirección para tu recinto que se podrá enlazar desde Google Maps, redes o un letrero.', '/panel/nueva-lyon/pagina', 'Ver la página'],
] as const;
const fits = [
  ['Estacionamientos', 'Vende los horarios vacíos sin cambiar tu barrera.'],
  ['Centros comerciales', 'Guía a cada auto a la zona más cercana a su puerta.'],
  ['Estadios y arenas', 'Reparte la llegada entre recintos y evita la cola en un solo acceso.'],
  ['Edificios y clínicas', 'Abre los lugares de visita que nadie usa a ciertas horas.'],
];
export default function BusinessPage() {
  return (
    <>
      <section className="asphalt on-asphalt">
        <div className="wrap grid items-center gap-12 py-14 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <h1 className="max-w-[18ch] text-4xl font-black">Llena los horarios vacíos y cumple cada reserva</h1>
            <p className="mt-4 max-w-xl text-lg text-paint-soft">Un panel para recibir reservas en estacionamientos de cualquier tamaño, desde un patio de 20 lugares hasta un centro comercial de tres pisos.</p>
            <div className="mt-7 flex flex-wrap gap-3"><ButtonLink href="/panel" variant="lime">Probar el panel</ButtonLink><ButtonLink href="/e/alto-canelo" variant="asphalt">Ver lo que ve el conductor</ButtonLink></div>
          </div>
          <figure className="off-asphalt hidden rounded-lg bg-card p-5 text-ink lg:block">
            <figcaption className="text-lg font-extrabold">Por llegar <span className="font-semibold text-soft">(ejemplo)</span></figcaption>
            <ul className="mt-3 divide-y divide-line">
              {arrivals.map(([time, stall, status]) => <li key={stall} className="flex items-center gap-4 py-3"><span className="text-xl font-black tabular-nums">{time}</span><span className="flex-1 font-semibold">Lugar {stall}</span><Badge tone="free">{status}</Badge></li>)}
            </ul>
            <p className="mt-2 border-t-2 border-ink pt-3"><span className="text-2xl font-black">42 de 43</span> <span className="text-sm text-soft">llegaron y tenían su lugar</span></p>
          </figure>
        </div>
      </section>
      <section className="wrap mt-14" aria-labelledby="herramientas">
        <h2 id="herramientas" className="text-2xl font-black sm:text-3xl">Lo que resuelve en el día a día</h2>
        <dl className="mt-6 border-t-2 border-ink">
          {tools.map(([title, text, href, label]) => (
            <div key={title} className="grid items-baseline gap-x-8 gap-y-1 border-b border-line py-5 md:grid-cols-[15rem_1fr_auto]"><dt className="text-lg font-extrabold">{title}</dt><dd className="max-w-xl text-soft">{text}</dd><dd><Link href={href} className="link inline-flex min-h-11 items-center text-sm">{label}</Link></dd></div>
          ))}
        </dl>
      </section>
      <section className="wrap mt-14 grid gap-10 lg:grid-cols-2">
        <div>
          <h2 className="text-2xl font-black">Primero capacidad, después el lugar exacto</h2>
          <p className="mt-3 text-soft">Prometer la plaza B07 exige saber que está vacía. Por eso se parte garantizando un lugar y se avanza al plano cuando hay detección por plaza.</p>
          <p className="mt-3 text-soft">Si el recinto deja de enviar datos, Cupo pausa las ventas. Y medimos una sola promesa por sobre las demás: de quienes llegaron con reserva, cuántos tenían su lugar.</p>
        </div>
        <dl className="grid gap-6 sm:grid-cols-2">{fits.map(([title, text]) => <div key={title} className="border-t-4 border-ink pt-3"><dt className="text-lg font-extrabold">{title}</dt><dd className="mt-1 text-sm text-soft">{text}</dd></div>)}</dl>
      </section>
    </>
  );
}
