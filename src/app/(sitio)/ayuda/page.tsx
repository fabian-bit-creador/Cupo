import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { PageTitle } from '@/components/ui';

export const metadata: Metadata = { title: 'Ayuda y condiciones' };
const items: { id: string; title: string; body: ReactNode }[] = [
  { id: 'garantia', title: '¿Qué significa que me guardan el lugar?', body: <><p>El recinto descuenta un lugar para tu hora y no lo vende a otra persona. En los que tienen plano ves cuál es. En los demás se garantiza un lugar y te lo indican al llegar.</p><p>Si el recinto deja de enviar datos, pausamos las reservas en vez de prometer algo que no podemos comprobar.</p></> },
  { id: 'atraso', title: '¿Y si me atraso?', body: <p>Guardan tu lugar durante la tolerancia que publica cada recinto, normalmente 30 minutos. Después pueden liberarlo. Si sabes que llegarás más tarde, cancela y reserva para la nueva hora.</p> },
  { id: 'plan-b', title: '¿Y si llego y no hay lugar?', body: <p>Abre tu reserva y toca “Llegué y no hay lugar”. Se cierra sin costo, el recinto queda informado y ves los lugares libres más cercanos para el mismo tiempo. Esas llegadas fallidas se cuentan en el panel del recinto: es la medida más importante del piloto.</p> },
  { id: 'precio', title: '¿Cómo se calcula el precio?', body: <><p>Cada recinto publica una tarifa por minuto. El total estimado multiplica esa tarifa por el tiempo que elegiste y al salir pagas los minutos completos que usaste.</p><p>Si hay más de un descuento posible, aplicamos solo el mayor. La tarifa confirmada no cambia aunque el recinto suba sus precios. El descuento por estadía de dos horas exige quedarse al menos dos horas.</p></> },
  { id: 'cancelar', title: '¿Puedo cancelar?', body: <p>Sí, sin costo hasta que registres tu llegada. El lugar queda libre de inmediato.</p> },
  { id: 'vecinos', title: '¿Es seguro estacionar donde un vecino?', body: <p>La propuesta es publicar solo espacios con identidad verificada, permiso para usar el lugar y fotos revisadas. La dirección exacta se entrega al reservar. En esta demostración los vecinos y su verificación son de ejemplo.</p> },
  { id: 'datos', title: '¿Qué hacen con mi patente?', body: <p>Sirve para que portería te reconozca. Se borra al cerrar la reserva y nunca aparece en la caja, los informes, los enlaces ni los archivos exportados. En esta demostración todo queda en tu navegador.</p> },
  { id: 'hora', title: '¿Qué hora usan?', body: <p>La de Santiago, con sus cambios de horario. Si eliges una hora que se repite al atrasar el reloj, el lugar se guarda desde la primera.</p> },
  { id: 'demo', title: '¿Puedo usar Cupo hoy?', body: <p>Todavía no. Es un prototipo: los recintos, los eventos y la ocupación son ficticios, no hay pagos y ningún estacionamiento recibe tu reserva.</p> },
];
export default function HelpPage() {
  return (
    <div className="wrap max-w-3xl space-y-8 pt-8">
      <PageTitle title="Ayuda y condiciones" />
      <div className="space-y-9">
        {items.map((i) => <section key={i.id} id={i.id}><h2 className="text-xl">{i.title}</h2><div className="mt-2 space-y-3 text-soft">{i.body}</div></section>)}
      </div>
    </div>
  );
}
