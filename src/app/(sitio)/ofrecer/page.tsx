import type { Metadata } from 'next';
import { EarningsCalculator } from '@/components/host/earnings';
import { MySpaces } from '@/components/host/my-spaces';
import { ButtonLink } from '@/components/ui';

export const metadata: Metadata = { title: 'Ofrece tu espacio', description: 'Ofrece tu antejardín, patio o estacionamiento a personas que buscan dónde dejar el auto.' };
const steps = [
  ['Describe tu espacio', 'Cuántos autos caben, en qué horario y a qué precio. Toma unos minutos.'],
  ['Lo revisamos', 'Confirmamos identidad, permiso para usar el espacio y fotos. Hasta entonces nadie lo ve.'],
  ['Recibes autos', 'Ves quién llega y a qué hora. Abres con el código de la reserva y registras la salida.'],
];
const rules = [
  ['Nadie ve tu dirección exacta', 'En la búsqueda aparece una ubicación aproximada. La recibe solo quien reservó.'],
  ['Tú decides cuándo', 'Ofreces los horarios que quieras y puedes retirar el espacio si no hay reservas vigentes.'],
  ['Si no puedes recibir', 'La persona conserva un plan B: le mostramos el estacionamiento libre más cercano.'],
  ['Tu edificio también opina', 'Si es una copropiedad, el reglamento debe permitir que entren autos de otras personas.'],
];
export default function HostPage() {
  return (
    <>
      <section className="asphalt on-asphalt">
        <div className="wrap grid items-center gap-10 py-12 lg:grid-cols-[1.1fr_1fr] lg:py-16">
          <div>
            <h1 className="max-w-[14ch] text-4xl font-black">Tu espacio vacío le sirve a alguien</h1>
            <p className="mt-4 max-w-lg text-lg text-paint-soft">Un antejardín cerca del estadio, el estacionamiento que no usas en la semana o el patio de tu local cuando cierra.</p>
            <ButtonLink href="/ofrecer/publicar" variant="lime" className="mt-7">Publicar mi espacio</ButtonLink>
          </div>
          <EarningsCalculator />
        </div>
      </section>
      <MySpaces />
      <section className="wrap mt-14" aria-labelledby="como">
        <h2 id="como" className="text-2xl font-black">Cómo funciona</h2>
        <ol className="mt-6 grid gap-8 md:grid-cols-3">
          {steps.map(([title, text], i) => <li key={title} className="border-t-4 border-ink pt-4"><p className="text-2xl font-black">{i + 1}</p><h3 className="mt-1 text-lg">{title}</h3><p className="mt-1 text-soft">{text}</p></li>)}
        </ol>
      </section>
      <section className="wrap mt-14" aria-labelledby="reglas">
        <h2 id="reglas" className="text-2xl font-black">Reglas claras para ambas partes</h2>
        <dl className="mt-6 grid gap-x-10 gap-y-7 md:grid-cols-2">
          {rules.map(([title, text]) => <div key={title}><dt className="text-lg font-extrabold">{title}</dt><dd className="mt-1 max-w-md text-soft">{text}</dd></div>)}
        </dl>
      </section>
    </>
  );
}
