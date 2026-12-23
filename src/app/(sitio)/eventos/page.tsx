import type { Metadata } from 'next';
import Image from 'next/image';
import { EventRows } from '@/components/home';
import skyline from '../../../../public/img/cordillera.webp';

export const metadata: Metadata = { title: 'Eventos' };
export default function EventsPage() {
  return (
    <>
      <section className="on-asphalt relative isolate overflow-hidden bg-asphalt-deep text-paint">
        <Image src={skyline} alt="" fill priority sizes="100vw" className="-z-20 object-cover object-[70%_60%]" />
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-asphalt-deep/90 to-asphalt-deep/25" />
        <div className="wrap py-14 md:py-20">
          <h1 className="max-w-[16ch] text-4xl font-black">Llega al evento con el auto ya resuelto</h1>
          <p className="mt-4 max-w-lg text-lg">Reserva días antes en estacionamientos y casas de vecinos a distancia de caminata. El precio que ves es el que se mantiene.</p>
        </div>
      </section>
      <div className="wrap mt-10">
        <h2 className="mb-4 text-2xl font-black">Próximos eventos</h2>
        <EventRows />
        <p className="mt-4 text-sm text-soft">Eventos inventados para la demostración. No corresponden a la cartelera de estos recintos.</p>
      </div>
    </>
  );
}
