import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Loading } from '@/components/ui';
import { VenueHeader, VenueScreen } from '@/components/venue/venue-screen';
import { VENUES, venueById } from '@/data/venues';

type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => VENUES.map((v) => ({ slug: v.id }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const venue = venueById((await params).slug);
  if (!venue) return { title: 'Recinto' };
  return { title: `${venue.name}, ${venue.comuna}`, description: `Reserva un lugar en ${venue.name}, cerca de ${venue.reference}. Recinto de demostración.` };
}
/** Página propia de cada recinto. Los espacios creados en el navegador se resuelven en el cliente. */
export default async function VenuePage({ params }: Props) {
  const { slug } = await params;
  const venue = venueById(slug);
  return (
    <div className="wrap pt-8">
      <Suspense fallback={<div className="space-y-8">{venue && <VenueHeader venue={venue} />}<Loading className="min-h-96" /></div>}><VenueScreen id={slug} /></Suspense>
    </div>
  );
}
