import type { Metadata } from 'next';
import { Places } from '@/components/panel/places';

export const metadata: Metadata = { title: 'Lugares' };
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <Places id={(await params).slug} />;
}
