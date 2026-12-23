import type { Metadata } from 'next';
import { Connection } from '@/components/panel/connection';

export const metadata: Metadata = { title: 'Página y conexión' };
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <Connection id={(await params).slug} />;
}
