import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { EventScreen } from '@/components/event-screen';
import { eventBySlug, EVENTS } from '@/data/events';

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => EVENTS.map((e) => ({ slug: e.slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = eventBySlug((await params).slug);
  return { title: event ? `Estacionar para ${event.title} en ${event.place}` : 'Evento' };
}
export default async function EventPage({ params }: Props) {
  const event = eventBySlug((await params).slug);
  if (!event) notFound();
  return (
    <div className="wrap space-y-6 pt-8">
      <div>
        <Link href="/eventos" className="link inline-flex min-h-11 items-center text-sm">Todos los eventos</Link>
        <h1 className="text-3xl font-black">{event.title} en {event.place}</h1>
        <p className="mt-1 text-soft">{event.comuna}. Evento inventado para la demostración.</p>
      </div>
      <EventScreen slug={event.slug} />
    </div>
  );
}
