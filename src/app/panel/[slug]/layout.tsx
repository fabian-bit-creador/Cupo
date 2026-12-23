import type { ReactNode } from 'react';
import { PanelFrame } from '@/components/panel/frame';
import { VENUES } from '@/data/venues';

export const generateStaticParams = () => VENUES.map((v) => ({ slug: v.id }));
export default async function VenuePanelLayout({ children, params }: { children: ReactNode; params: Promise<{ slug: string }> }) {
  return <PanelFrame id={(await params).slug}>{children}</PanelFrame>;
}
