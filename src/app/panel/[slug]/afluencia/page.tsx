import type { Metadata } from 'next';
import { Traffic } from '@/components/panel/traffic';

export const metadata: Metadata = { title: 'Afluencia' };
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <Traffic id={(await params).slug} />;
}
