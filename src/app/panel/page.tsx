import { PanelOverview } from '@/components/panel/overview';
import { PageTitle } from '@/components/ui';

export default function PanelPage() {
  return <div className="wrap space-y-8 pt-8"><PageTitle title="Recintos">Elige uno para ver sus llegadas, tarifas y plano.</PageTitle><PanelOverview /></div>;
}
