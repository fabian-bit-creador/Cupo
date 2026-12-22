import { buildLayout, layoutCapacity } from '@/domain/layout';
import type { Feature, Layout, StallKind, Venue } from '@/domain/types';

/**
 * Recintos ficticios sobre sectores reales de Santiago. No son negocios ni convenios.
 * Las coordenadas son aproximadas y las direcciones no llevan a un acceso real.
 */
function withKinds(layout: Layout, kinds: Record<string, StallKind>): Layout {
  for (const [id, kind] of Object.entries(kinds)) {
    const row = layout.levels.flatMap((l) => l.rows).find((r) => r.id === id[0]);
    if (row) row.kinds = { ...row.kinds, [Number(id.slice(1))]: kind };
  }
  return layout;
}

const standard = (extra: Record<string, StallKind> = {}) =>
  withKinds(
    buildLayout(2, 2, 12, [
      { id: 'ascensor', name: 'Ascensor', level: '-1', x: 0.08, side: 'arriba' },
      { id: 'escalera', name: 'Escalera a la calle', level: '-1', x: 0.92, side: 'abajo' },
    ]),
    { A01: 'accesible', A02: 'accesible', ...extra },
  );

const mall = () => {
  const layout = withKinds(
    buildLayout(3, 8, 22, [
      { id: 'supermercado', name: 'Supermercado', level: '-1', x: 0.1, side: 'arriba' },
      { id: 'cine', name: 'Cine y restaurantes', level: '-1', x: 0.9, side: 'arriba' },
      { id: 'tiendas', name: 'Tiendas grandes', level: '-2', x: 0.5, side: 'arriba' },
      { id: 'clinica', name: 'Centro médico', level: '-2', x: 0.92, side: 'abajo' },
      { id: 'metro', name: 'Salida al metro', level: '-3', x: 0.12, side: 'abajo' },
    ]),
    {
      A01: 'accesible', A02: 'accesible', A03: 'accesible', A20: 'accesible', A21: 'accesible', A22: 'accesible',
      I11: 'accesible', I12: 'accesible', P21: 'accesible', P22: 'accesible', X02: 'accesible', X03: 'accesible',
      H01: 'electrico', H02: 'electrico', H03: 'electrico', H04: 'electrico', H05: 'electrico', H06: 'electrico',
    },
  );
  return layout;
};

type Seed = Omit<Venue, 'capacity' | 'features' | 'reference' | 'access'> & {
  capacity?: number;
  features?: Feature[];
  reference: string;
  access?: string;
};
const make = (seed: Seed): Venue => ({
  features: ['techado', 'camara'],
  access: 'Entrada con barrera. Muestra tu código en portería.',
  ...seed,
  capacity: seed.layout ? layoutCapacity(seed.layout) : (seed.capacity ?? 1),
});

export const VENUES: Venue[] = [
  make({
    id: 'nueva-lyon', name: 'Parking Nueva Lyon', kind: 'estacionamiento', address: 'Nueva de Lyon 105', comuna: 'Providencia',
    reference: 'Costanera y metro Los Leones', lat: -33.421, lng: -70.6102, rate: 35, longStay: 20, demand: 'oficina',
    layout: standard({ D11: 'electrico', D12: 'electrico' }), features: ['techado', 'camara', 'accesible', 'electrico', 'personal'], maxHeight: '2,10 m',
  }),
  make({
    id: 'manuel-montt', name: 'Parking Manuel Montt', kind: 'estacionamiento', address: 'Av. Manuel Montt 285', comuna: 'Providencia',
    reference: 'Metro Manuel Montt', lat: -33.432, lng: -70.619, rate: 30, longStay: 10, demand: 'barrio',
    layout: standard(), features: ['techado', 'camara', 'accesible'], maxHeight: '2,00 m',
  }),
  make({
    id: 'el-golf', name: 'Parking El Golf', kind: 'estacionamiento', address: 'Av. El Golf 160', comuna: 'Las Condes',
    reference: 'Metro El Golf', lat: -33.415, lng: -70.594, rate: 45, longStay: 25, demand: 'oficina',
    layout: standard({ D11: 'electrico', D12: 'electrico' }), features: ['techado', 'camara', 'accesible', 'electrico', 'personal'], maxHeight: '2,10 m',
  }),
  make({
    id: 'bellas-artes', name: 'Parking Bellas Artes', kind: 'estacionamiento', address: 'Mosqueto 425', comuna: 'Santiago Centro',
    reference: 'Museo de Bellas Artes y Lastarria', lat: -33.437, lng: -70.645, rate: 28, longStay: 0, demand: 'barrio',
    layout: standard(), features: ['techado', 'camara', 'accesible'], maxHeight: '2,00 m',
  }),
  make({
    id: 'alto-canelo', name: 'Centro Comercial Alto Canelo', kind: 'estacionamiento', address: 'Av. Américo Vespucio 7400', comuna: 'La Florida',
    reference: 'Centro comercial de ejemplo con tres pisos', lat: -33.522, lng: -70.594, rate: 22, longStay: 10, demand: 'mall',
    layout: mall(), schedule: { weekday: [9, 24], weekend: [9, 24] },
    features: ['techado', 'camara', 'accesible', 'electrico', 'personal'], maxHeight: '2,20 m',
    access: 'Entra por la rampa norte. Los pasillos se indican con letras.',
  }),
  make({
    id: 'nacional', name: 'Parking Estadio Nacional', kind: 'estacionamiento', address: 'Av. Grecia 1950', comuna: 'Ñuñoa',
    reference: 'Estadio Nacional', lat: -33.4602, lng: -70.6102, rate: 32, longStay: 15, demand: 'eventos', capacity: 180,
    features: ['personal', 'accesible'], access: 'Entrada por el portón norte. Hay personal durante los eventos.',
  }),
  make({
    id: 'grecia', name: 'Parking Grecia Sur', kind: 'temporal', address: 'Av. Grecia 2200', comuna: 'Ñuñoa',
    reference: 'Estadio Nacional, sector oriente', lat: -33.461, lng: -70.605, rate: 25, longStay: 0, demand: 'eventos', capacity: 90,
    features: ['personal'], schedule: { weekday: [16, 25], weekend: [10, 25] },
    access: 'Patio de una empresa que abre en eventos. Entra por el portón gris.',
  }),
  make({
    id: 'nunoa', name: 'Parking Plaza Ñuñoa', kind: 'estacionamiento', address: 'Av. Irarrázaval 3500', comuna: 'Ñuñoa',
    reference: 'Plaza Ñuñoa', lat: -33.4548, lng: -70.594, rate: 29, longStay: 10, demand: 'barrio', layout: standard(),
    features: ['techado', 'camara', 'accesible'], maxHeight: '2,00 m',
  }),
  make({
    id: 'ohiggins', name: 'Parking Parque O’Higgins', kind: 'estacionamiento', address: 'Av. Viel 1600', comuna: 'Santiago',
    reference: 'Movistar Arena y Parque O’Higgins', lat: -33.4665, lng: -70.6545, rate: 28, longStay: 10, demand: 'eventos', capacity: 140,
    features: ['camara', 'personal', 'accesible'],
  }),
  make({
    id: 'monumental', name: 'Parking Macul Sur', kind: 'temporal', address: 'Av. Marathon 5100', comuna: 'Macul',
    reference: 'Estadio Monumental', lat: -33.5045, lng: -70.6035, rate: 26, longStay: 0, demand: 'eventos', capacity: 75,
    features: ['personal'], schedule: { weekday: [16, 25], weekend: [10, 25] },
    access: 'Recinto que abre en eventos. Hay personal en la entrada.',
  }),
  make({
    id: 'florida', name: 'Parking La Florida', kind: 'estacionamiento', address: 'Av. Vicuña Mackenna 7100', comuna: 'La Florida',
    reference: 'Metro Bellavista de La Florida', lat: -33.518, lng: -70.599, rate: 24, longStay: 15, demand: 'mall', layout: standard(),
    schedule: { weekday: [7, 24], weekend: [8, 24] }, features: ['techado', 'camara', 'accesible'], maxHeight: '2,10 m',
  }),
  make({
    id: 'puente-alto', name: 'Parking Plaza Puente Alto', kind: 'estacionamiento', address: 'Av. Concha y Toro 175', comuna: 'Puente Alto',
    reference: 'Plaza de Puente Alto', lat: -33.609, lng: -70.576, rate: 22, longStay: 10, demand: 'barrio', capacity: 60,
    features: ['personal', 'camara'],
  }),
  make({
    id: 'san-bernardo', name: 'Parking San Bernardo', kind: 'estacionamiento', address: 'O’Higgins 520', comuna: 'San Bernardo',
    reference: 'Plaza de Armas de San Bernardo', lat: -33.593, lng: -70.699, rate: 20, longStay: 15, demand: 'barrio', capacity: 45,
    features: ['personal'],
  }),
  // Vecinos de ejemplo. La dirección exacta se entrega al reservar.
  make({
    id: 'patio-pedro-de-valdivia', name: 'Patio en Pedro de Valdivia Sur', kind: 'vecino', address: 'Cerca de Pedro de Valdivia con Guillermo Mann', comuna: 'Ñuñoa',
    reference: 'Estadio Nacional, acceso poniente', lat: -33.4652, lng: -70.6052, rate: 20, longStay: 0, demand: 'barrio', capacity: 3,
    features: ['porton'], access: 'Antejardín con portón. Te recibe la persona anfitriona.',
  }),
  make({
    id: 'casa-carlos-dittborn', name: 'Entrada de autos en Carlos Dittborn', kind: 'vecino', address: 'Cerca de Carlos Dittborn con Maratón', comuna: 'Ñuñoa',
    reference: 'Estadio Nacional, acceso sur', lat: -33.4688, lng: -70.6085, rate: 18, longStay: 0, demand: 'barrio', capacity: 2,
    features: ['porton', 'techado'], access: 'Cobertizo para dos autos detrás de un portón blanco.',
  }),
  make({
    id: 'patio-rondizzoni', name: 'Patio de taller en Rondizzoni', kind: 'vecino', address: 'Cerca de Av. Rondizzoni con San Ignacio', comuna: 'Santiago',
    reference: 'Movistar Arena, salida sur', lat: -33.4702, lng: -70.6515, rate: 19, longStay: 0, demand: 'barrio', capacity: 6,
    schedule: { weekday: [18, 26], weekend: [9, 26] }, features: ['porton', 'camara'],
    access: 'El taller cierra a las 18:00 y abre su patio en la noche y los fines de semana.',
  }),
  make({
    id: 'casa-manuel-montt', name: 'Estacionamiento de edificio en Bilbao', kind: 'vecino', address: 'Cerca de Francisco Bilbao con Manuel Montt', comuna: 'Providencia',
    reference: 'Barrio Manuel Montt', lat: -33.4385, lng: -70.6172, rate: 21, longStay: 0, demand: 'barrio', capacity: 1,
    schedule: { weekday: [8, 19], weekend: null }, features: ['techado', 'porton', 'camara'],
    access: 'Lugar propio en subterráneo. Conserjería te abre con tu código.',
  }),
];

export const KIND_LABEL: Record<Venue['kind'], string> = {
  estacionamiento: 'Estacionamiento',
  temporal: 'Abre en eventos',
  vecino: 'Vecino verificado',
};
export const FEATURE_LABEL: Record<Feature, string> = {
  techado: 'Techado',
  camara: 'Cámaras',
  accesible: 'Lugares accesibles',
  electrico: 'Carga eléctrica',
  porton: 'Portón',
  personal: 'Personal en el lugar',
};
export const venueById = (id: string) => VENUES.find((v) => v.id === id);
