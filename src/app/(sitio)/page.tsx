import Link from 'next/link';
import type { CSSProperties } from 'react';
import { Board, EventRows } from '@/components/home';
import { SearchForm } from '@/components/search/search-form';
import { LegacyLinks } from '@/components/shell/legacy-links';
import { ButtonLink } from '@/components/ui';

const PAINS = [
  ['No sé si habrá lugar cuando llegue', 'Reservas un lugar para tu hora. El estacionamiento lo guarda 30 minutos si te atrasas.', '/buscar', 'Buscar un lugar'],
  ['En el mall doy vueltas buscando', 'Eliges a qué puerta vas y el plano te muestra el piso, la fila y el recorrido hasta tu lugar.', '/e/alto-canelo', 'Ver un centro comercial'],
  ['En los eventos cobran lo que quieren', 'Ves estacionamientos y vecinos verificados cerca del recinto, con el precio publicado.', '/eventos', 'Ver eventos'],
  ['No sé cuánto voy a pagar', 'El total aparece antes de confirmar y no cambia después, aunque suba la tarifa.', '/ayuda', 'Cómo se calcula'],
  ['¿Y si llego y está lleno?', 'Lo informas desde tu reserva y te mostramos el lugar libre más cercano a esa misma hora.', '/ayuda#plan-b', 'Cómo funciona el plan B'],
] as const;

const Car = ({ col, sur }: { col: number; sur?: boolean }) => (
  <div aria-hidden="true" className={`tile ${sur ? 'tile-sur' : ''} aspect-[158/286] h-full shrink-0 border-x-2 border-paint/85`} style={{ '--col': col } as CSSProperties} />
);

export default function HomePage() {
  return (
    <>
      <LegacyLinks />
      <section className="asphalt on-asphalt overflow-hidden">
        <div className="wrap pb-8 pt-10 md:pb-10 md:pt-14">
          <h1 className="max-w-[15ch] text-4xl font-black md:text-5xl">Sal sabiendo dónde vas a estacionar</h1>
          <p className="mt-4 max-w-xl text-lg text-paint-soft">Reserva un lugar en estacionamientos y casas de vecinos de Santiago. Ves el precio total antes de salir.</p>
        </div>
        {/* El buscador ocupa la plaza libre entre los autos estacionados. */}
        <div className="relative flex justify-center">
          <div className="hidden h-[25.5rem] flex-1 justify-end overflow-hidden lg:flex"><Car col={9} /><Car col={6} /><Car col={4} /><Car col={8} /></div>
          <div className="w-full border-t-4 border-lime bg-lime/10 px-4 py-5 sm:px-6 lg:flex lg:w-[43rem] lg:shrink-0 lg:items-center lg:border-x-4 lg:py-6">
            <div className="off-asphalt mx-auto w-full max-w-xl rounded-lg bg-card p-4 text-ink sm:p-5"><SearchForm /></div>
          </div>
          <div className="hidden h-[25.5rem] flex-1 overflow-hidden lg:flex"><Car col={0} /><Car col={3} /><Car col={11} /><Car col={8} /></div>
        </div>
      </section>

      <section className="wrap mt-14" aria-labelledby="dolores">
        <h2 id="dolores" className="text-2xl font-black sm:text-3xl">Lo que complica estacionar, resuelto antes de salir</h2>
        <dl className="mt-6 border-t-2 border-ink">
          {PAINS.map(([pain, fix, href, label]) => (
            <div key={pain} className="grid gap-x-10 gap-y-2 border-b border-line py-5 md:grid-cols-[1fr_1.5fr]">
              <dt className="text-lg font-extrabold leading-snug">{pain}</dt>
              <dd className="max-w-xl"><p className="text-soft">{fix}</p><Link href={href} className="link mt-1 inline-flex min-h-10 items-center text-sm">{label}</Link></dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="wrap mt-16" aria-labelledby="ahora">
        <h2 id="ahora" className="text-2xl font-black">Lugares libres ahora</h2>
        <p className="mb-5 mt-1 text-soft">Para llegar ahora y quedarte dos horas. Ocupación simulada.</p>
        <Board />
      </section>

      <section className="wrap mt-16 grid gap-8 lg:grid-cols-[1fr_1.6fr]" aria-labelledby="eventos">
        <div>
          <h2 id="eventos" className="text-2xl font-black">Estaciona cerca de tu evento</h2>
          <p className="mt-2 text-soft">Los días de concierto o partido se llena todo temprano. Reserva con días de anticipación y camina los últimos minutos.</p>
          <ButtonLink href="/eventos" variant="secondary" className="mt-5">Ver todos los eventos</ButtonLink>
        </div>
        <EventRows limit={3} />
      </section>

      <section className="wrap mt-16 grid gap-4 md:grid-cols-2" aria-label="Ofrece lugares">
        <div className="rounded-lg bg-signal p-6 text-signal-ink sm:p-8">
          <h2 className="text-2xl font-black">¿Te sobra un espacio en casa?</h2>
          <p className="mt-2 max-w-md">Un antejardín, un patio o el estacionamiento que no usas. Tú decides el precio y los horarios.</p>
          <ButtonLink href="/ofrecer" variant="lime" className="mt-6">Ofrece tu espacio</ButtonLink>
        </div>
        <div className="asphalt on-asphalt rounded-lg p-6 sm:p-8">
          <h2 className="text-2xl font-black">¿Administras un estacionamiento?</h2>
          <p className="mt-2 max-w-md text-paint-soft">Página propia, portería para recibir reservas, plano editable y tarifas para los horarios vacíos.</p>
          <ButtonLink href="/empresas" variant="lime" className="mt-6">Conoce el panel</ButtonLink>
        </div>
      </section>
    </>
  );
}
