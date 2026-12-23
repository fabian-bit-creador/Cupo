import { SiteShell } from '@/components/shell/site-shell';
import { ButtonLink, Empty } from '@/components/ui';

export default function NotFound() {
  return <SiteShell><div className="wrap pt-12"><Empty title="Esta página no existe" action={<ButtonLink href="/buscar">Buscar un lugar</ButtonLink>}>Revisa el enlace o parte desde la búsqueda.</Empty></div></SiteShell>;
}
