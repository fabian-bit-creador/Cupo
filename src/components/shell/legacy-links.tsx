'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { VENUES } from '@/data/venues';

const VIEWS: Record<string, string> = {
  mapa: '/buscar', reservas: '/reservas', favoritos: '/guardados', gestion: '/panel', informes: '/panel/nueva-lyon/afluencia', precios: '/panel/nueva-lyon/tarifas',
};
/** Los enlaces de la versión anterior (`/#mapa`, `/#nueva-lyon`) siguen llegando a su lugar. */
export function LegacyLinks() {
  const router = useRouter();
  useEffect(() => {
    const id = window.location.hash.slice(1).split('?')[0] ?? '';
    const target = Object.hasOwn(VIEWS, id) ? VIEWS[id] : id === 'mi-recinto' ? '/ofrecer/publicar' : VENUES.some((v) => v.id === id) ? '/e/' + id : null;
    if (target) router.replace(target);
  }, [router]);
  return null;
}
