import type { Point } from '@/domain/geo';

export interface Place extends Point {
  name: string;
  alias: string;
}
/** Destinos conocidos. Un geocodificador real reemplaza esta lista sin tocar la búsqueda. */
export const PLACES: Place[] = [
  { name: 'Estadio Nacional', alias: 'estadio nacional coliseo grecia', lat: -33.4644, lng: -70.6106 },
  { name: 'Movistar Arena', alias: 'movistar arena concierto', lat: -33.4627, lng: -70.6622 },
  { name: 'Estadio Monumental', alias: 'estadio monumental colo colo macul pedrero', lat: -33.5066, lng: -70.6059 },
  { name: 'Parque O’Higgins', alias: 'parque ohiggins o higgins', lat: -33.4643, lng: -70.6595 },
  { name: 'Costanera y Los Leones', alias: 'costanera center tobalaba los leones nueva de lyon', lat: -33.4178, lng: -70.6066 },
  { name: 'Metro Manuel Montt', alias: 'manuel montt', lat: -33.4303, lng: -70.6193 },
  { name: 'Barrio El Golf', alias: 'el golf isidora goyenechea', lat: -33.4147, lng: -70.5975 },
  { name: 'Lastarria y Bellas Artes', alias: 'lastarria bellas artes mosqueto museo', lat: -33.4367, lng: -70.6421 },
  { name: 'Plaza Ñuñoa', alias: 'plaza nunoa irarrazaval', lat: -33.4562, lng: -70.5945 },
  { name: 'Centro Comercial Alto Canelo', alias: 'mall centro comercial alto canelo vespucio', lat: -33.522, lng: -70.594 },
  { name: 'La Florida', alias: 'la florida vicuna mackenna bellavista', lat: -33.5185, lng: -70.5985 },
  { name: 'Plaza de Puente Alto', alias: 'puente alto plaza', lat: -33.6095, lng: -70.5757 },
  { name: 'Plaza de San Bernardo', alias: 'san bernardo plaza', lat: -33.5926, lng: -70.6996 },
  { name: 'Providencia', alias: 'providencia', lat: -33.4265, lng: -70.6155 },
  { name: 'Las Condes', alias: 'las condes', lat: -33.4133, lng: -70.5833 },
  { name: 'Santiago Centro', alias: 'santiago centro plaza de armas moneda', lat: -33.4378, lng: -70.6505 },
];
