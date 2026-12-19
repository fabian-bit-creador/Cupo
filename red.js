// Coordenadas aproximadas para la demostración. Los recintos no son negocios reales.
venues.push(
  {
    id: 'nacional',
    name: 'Parking Estadio Nacional',
    address: 'Av. Grecia 1950, Ñuñoa',
    rate: 32,
    discount: 15,
  },
  {
    id: 'nunoa',
    name: 'Parking Plaza Ñuñoa',
    address: 'Av. Irarrázaval 3500, Ñuñoa',
    rate: 29,
    discount: 10,
  },
  {
    id: 'puente-alto',
    name: 'Parking Plaza Puente Alto',
    address: 'Av. Concha y Toro 175, Puente Alto',
    rate: 22,
    discount: 10,
  },
  {
    id: 'san-bernardo',
    name: 'Parking San Bernardo',
    address: 'O’Higgins 520, San Bernardo',
    rate: 20,
    discount: 15,
  },
  {
    id: 'monumental',
    name: 'Parking Macul Sur',
    address: 'Av. Marathon 5100, Macul',
    rate: 26,
    discount: 0,
  },
  {
    id: 'ohiggins',
    name: 'Parking Parque O’Higgins',
    address: 'Av. Viel 1600, Santiago',
    rate: 28,
    discount: 10,
  },
  {
    id: 'florida',
    name: 'Parking La Florida',
    address: 'Av. Vicuña Mackenna 7100, La Florida',
    rate: 24,
    discount: 15,
  },
  { id: 'grecia', name: 'Parking Grecia Sur', address: 'Av. Grecia 2200, Ñuñoa', rate: 25, discount: 0 },
);
const places = [
  [-33.421, -70.6102, 'Costanera Center · Los Leones', 'tobalaba costanera', 0],
  [-33.432, -70.619, 'Metro Manuel Montt', 'manuel montt', 3],
  [-33.415, -70.594, 'Metro El Golf', 'barrio el golf', 6],
  [-33.437, -70.645, 'Museo de Bellas Artes', 'lastarria museo bellas artes', 7],
  [-33.463, -70.613, 'Estadio Nacional', 'estadio nacional coliseo nacional', 12],
  [-33.4548, -70.594, 'Plaza Ñuñoa', 'plaza nunoa', 4],
  [-33.609, -70.576, 'Plaza de Puente Alto', 'plaza puente alto', 5],
  [-33.593, -70.699, 'Plaza de Armas de San Bernardo', 'san bernardo', 8],
  [-33.521, -70.606, 'Estadio Monumental', 'monumental colo colo estadio', 10],
  [-33.462, -70.656, 'Movistar Arena', 'movistar arena parque ohiggins', 8],
  [-33.518, -70.599, 'Mall Plaza Vespucio', 'mall plaza vespucio', 4],
  [-33.461, -70.605, 'Estadio Nacional · Grecia', 'estadio nacional', 6],
];
venues.forEach((s, i) => {
  const [lat, lng, place, alias, holds] = places[i];
  Object.assign(s, { lat, lng, place, alias, holds });
});
const MIN = 60000,
  DAY = 86400000;
let arrivalAt = 0,
  policies = read('policies', {}),
  recentSearch = '';
const arrivalTime = () => arrivalAt || Date.now();
const dayString = (ms) =>
  new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Santiago',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(ms);
const dateShort = (ms) =>
  new Intl.DateTimeFormat('es-CL', {
    timeZone: 'America/Santiago',
    day: 'numeric',
    month: 'short',
  }).format(ms);
const arrivalLabel = () =>
  arrivalAt ? dateShort(arrivalAt) + ' · ' + clock(arrivalAt) : 'Llegada ahora';
const bookingId = (b) => String(b.key || b.start);
function localTime(date, time) {
  const target = Date.parse(date + 'T' + time + ':00Z');
  if (!Number.isFinite(target)) return NaN;
  let t = target + 4 * 3600000;
  for (let i = 0; i < 3; i++) t += target - Date.parse(dayString(t) + 'T' + clock(t) + ':00Z');
  return dayString(t) === date && clock(t) === time ? t : NaN;
}
function isHeld(site, f, row, col, x, y, start) {
  if (!site.holds) return false;
  const list = [
      [1, 2, 5, 7, 10],
      [0, 3, 5, 6, 8, 11],
    ],
    r = y ? 1 - row : row;
  const rank = list[r].indexOf(x ? 11 - col : col) + (r ? 5 : 0);
  const extra = start > Date.now() + MIN * 60 ? 2 : 0;
  return rank * 2 + f <= site.holds + extra;
}
const available = (site, t = arrivalTime(), n = duration) =>
  getSpaces(site, 1, t, n).count + getSpaces(site, 2, t, n).count;
function policy(s) {
  return (
    policies[s.id] || {
      advance: 20,
      lead: 24,
      low: 15,
      from: 10,
      until: 12,
      limit: 75,
      begin: '',
      finish: '',
    }
  );
}
function quote(s, n, start = arrivalTime(), now = Date.now()) {
  const r = policy(s),
    date = dayString(start),
    hour = +clock(start).slice(0, 2);
  const offers = [{ off: 0, name: 'Tarifa normal' }];
  if (n >= 120) offers.push({ off: s.discount, name: 'Estadía de 2 h o más' });
  if (start - now >= r.lead * 60 * MIN) offers.push({ off: r.advance, name: 'Reserva anticipada' });
  if (
    hour >= r.from &&
    hour < r.until &&
    (!r.begin || date >= r.begin) &&
    (!r.finish || date <= r.finish) &&
    (48 - available(s, start, n)) * 100 < 48 * r.limit
  )
    offers.push({ off: r.low, name: 'Baja demanda' });
  const best = offers.sort((a, b) => b.off - a.off)[0];
  const rate = (s.rate * (100 - best.off)) / 100;
  return { ...best, rate, price: n ? Math.round(rate * n) : null };
}
function dealLabel(s) {
  const q = quote(s, duration),
    r = policy(s);
  if (q.off) return q.off + '% dcto. aplicado';
  if (r.advance) return r.advance + '% por reserva anticipada';
  if (s.discount) return s.discount + '% desde 2 h';
  return 'Ver condiciones';
}
const perMin = (q) => '$' + q.rate.toLocaleString('es-CL', { maximumFractionDigits: 2 }) + '/min';
function rates() {
  const r = policy(v);
  show(
    'Tarifas y promociones',
    `<p>${esc(v.name)} · Tarifa base de <strong>${money(v.rate)} CLP/min</strong>.</p>
 ${r.advance ? tile('arrival', '', 'Anticipa y ahorra un ' + r.advance + '%', 'Reserva al menos ' + r.lead + ' horas antes de llegar.') : ''}
 ${v.discount ? tile('time', '120', v.discount + '% desde 2 horas', 'Seleccionar una estadía estimada de 2 horas.') : ''}
 ${r.low ? `<div class="notice">${r.low}% de descuento para llegadas entre las ${r.from}:00 y antes de las ${r.until}:00, con menos del ${r.limit}% de los cupos ocupados o bloqueados. ${r.begin ? 'Desde ' + r.begin + '.' : ''} ${r.finish ? 'Hasta ' + r.finish + '.' : ''}</div>` : ''}
 <p class="tiny">Se aplica solo el mayor descuento elegible en el momento de reservar. La promoción por duración requiere completar al menos dos horas.</p>${primary('close', 'Volver al plano', 'check')}`,
  );
}
function summary() {
  const q = quote(v, duration),
    r = policy(v);
  const offer = q.off
    ? `${q.off}% aplicado · ${q.name}`
    : r.advance
      ? `${r.advance}% de descuento al reservar con ${r.lead} h de anticipación`
      : dealLabel(v);
  const action = selected
    ? primary('reserve', 'Reservar cupo')
    : getSpaces(v, 3 - floor).count
      ? primary('floor', 'Cambiar piso')
      : primary('explore', 'Ver otros recintos');
  $('#summary').innerHTML = `
  <div class="summaryTitle"><h2>Tu reserva</h2><button data-do="rates">Ver tarifas ${icon('chevron-right')}</button></div>
  <div class="reservationBody">
   <div class="slotDetail">${icon('square-parking')}<span>${selected ? 'Cupo <b>' + selected + '</b>' : 'Sin cupos'}</span><span class="floorTag">Piso -${floor}</span></div>
   <div class="controlsGroup">
    <button class="field arrival" data-do="arrival">${icon('calendar-days')}<span><small>Llegada</small>${arrivalAt ? arrivalLabel() : 'Ahora'}</span>${icon('chevron-down')}</button>
    <button class="field duration" data-do="duration">${icon('clock-3')}<span><small>Duración</small>${period(duration)}</span>${icon('chevron-down')}</button>
   </div>
   <button class="promo" data-do="promo">${icon('ticket-percent')}<span>${esc(offer)}</span>${icon('chevron-right')}</button>
  </div>
  <div class="bill">
    <div class="amount">${duration ? `<small>Total estimado</small><strong>${money(q.price)}</strong>` : `${icon('wallet')}<span>Pago al salir</span>`}</div>
    ${action}
  </div>`;
}
function chooseDuration() {
  show(
    'Duración estimada',
    tile('time', '0', 'Sin definir', 'Elige solo la hora de llegada. Pagas según el uso.', !duration) +
      durations
        .map((n) => tile('time', n, period(n), money(total(n)) + ' estimados', n === duration))
        .join(''),
  );
}
function arrival(back = '') {
  const t = arrivalAt || Date.now() + DAY + 60 * MIN;
  show(
    '¿Cuándo llegas?',
    `<div class="choices"><button class="btn outline" data-do="when" data-val="0">Ahora</button><button class="btn outline" data-do="when" data-val="15">En 15 min</button><button class="btn outline" data-do="when" data-val="30">En 30 min</button></div>
 <form id="timing"><div class="line"><label>Fecha<input required name="day" type="date" min="${dayString(Date.now())}" max="${dayString(Date.now() + 90 * DAY)}" value="${dayString(t)}"></label><label>Hora<input required name="hour" type="time" value="${clock(t)}"></label></div>
 <p class="tiny">Hora local de Santiago. Puedes reservar hasta con 90 días de anticipación.</p>
 <div id="preview"></div><button class="btn primary">Aplicar llegada ${icon('check')}</button></form>`,
  );
  const form = $('#timing');
  function refresh() {
    const t = localTime(form.day.value, form.hour.value);
    const ok = Number.isFinite(t) && t > Date.now();
    form.querySelector('button').disabled = !ok;
    if (!ok) {
      $('#preview').innerHTML = '<p class="danger">Selecciona una fecha y hora futuras válidas.</p>';
      return;
    }
    const q = quote(v, duration, t);
    $('#preview').innerHTML =
      back === 'map'
        ? ''
        : `<div class="notice green">${countLabel(available(v, t))} en ${esc(v.name)}${q.off ? ' · ' + q.off + '% de descuento' : ''}</div>`;
  }
  function apply(t) {
    arrivalAt = t;
    modal.close();
    render(true);
    if (back === 'map') explore(recentSearch);
    else if (back === 'book' && selected) reserve(draftPlate);
  }
  form.oninput = refresh;
  refresh();
  form.onsubmit = (e) => {
    e.preventDefault();
    refresh();
    if (!form.querySelector('button').disabled) apply(localTime(form.day.value, form.hour.value));
  };
  form.parentNode.querySelectorAll('[data-do=when]').forEach((el) => {
    el.removeAttribute('data-do');
    el.onclick = () => apply(+el.dataset.val ? Date.now() + MIN * Number(el.dataset.val) : 0);
  });
}
let draftPlate = 'ABCD12';
function reserve(plate = 'ABCD12') {
  if (!selected) return;
  const spot = selected,
    site = v,
    plan = arrivalAt;
  show(
    'Reservar cupo ' + spot,
    `<div class="bookingVenue">${icon('square-parking')}<span><strong>${esc(v.name)} · Piso -${floor}</strong><br>${esc(v.address)}</span></div>
 <form id="booking"><div class="line"><span>Llegada</span><button type="button" data-do="replan" class="highlight">${arrivalAt ? arrivalLabel() : 'Ahora'} ${icon('chevron-down')}</button></div>
 <label>Duración estimada<select id="stay">${[0, ...durations].map((n) => `<option value="${n}" ${duration === n ? 'selected' : ''}>${n ? period(n) : 'Sin hora de salida'}</option>`).join('')}</select></label>
 <label>Patente de prueba<input name="plate" value="${esc(plate)}" required pattern="([A-Za-z]{4}[0-9]{2}|[A-Za-z]{2}[0-9]{4})" title="Usa el formato ABCD12 o AB1234" maxlength="6" autocomplete="off"></label>
 <div id="receipt" class="stack"></div>
 <p class="tiny">Usa una patente ficticia. Esta demostración no genera cobros ni asegura un cupo real.</p>
 <button class="btn primary">Simular reserva ${icon('arrow-right')}</button></form>`,
  );
  const form = $('#booking');
  function receipt() {
    const n = +$('#stay').value,
      q = quote(site, n);
    $('#receipt').innerHTML =
      `${n || q.off ? `<div class="line">Tarifa base<strong>${money(site.rate)} CLP/min</strong></div>` : ''}
  ${q.off ? `<div class="line highlight">${q.name}<strong>−${q.off}%</strong></div>` : ''}
  <div class="line">${n ? 'Total estimado' : 'Pago al salir'}<strong>${n ? money(q.price) + ' CLP' : perMin(q)}</strong></div>
  <p class="tiny">${n ? (q.name === 'Estadía de 2 h o más' ? 'El descuento requiere completar al menos 2 horas.' : 'Calculado según la duración que seleccionaste.') : 'Al terminar, registra tu salida en Mis reservas. Solo se calculan los minutos de uso.'}</p>`;
    form.dataset.quote = JSON.stringify(q);
  }
  $('#stay').onchange = receipt;
  receipt();
  form.onsubmit = (e) => {
    e.preventDefault();
    const now = Date.now(),
      t = plan || now,
      n = +$('#stay').value,
      q = quote(site, n, t, now);
    if (
      v !== site ||
      t < now ||
      arrivalAt !== plan ||
      !getSpaces(site, floor, t, n).spaces.some((s) => s.id === spot && s.free)
    ) {
      modal.close();
      render(true);
      toast('El cupo o la hora ya no están disponibles. Elige otra opción.');
      return;
    }
    if (JSON.stringify(q) !== form.dataset.quote) {
      receipt();
      $('#receipt').insertAdjacentHTML(
        'afterbegin',
        '<p class="danger">La tarifa cambió. Revisa antes de confirmar.</p>',
      );
      return;
    }
    const b = {
      id: v.id,
      key: now + '-' + Math.random().toString(36).slice(2),
      name: v.name,
      spot,
      floor,
      plate: form.elements.plate.value.toUpperCase(),
      start: t,
      end: n ? t + n * MIN : null,
      price: q.price,
      rate: q.rate,
      off: q.off,
    };
    bookings = [b, ...active()];
    write('bookings', bookings);
    recordBooking(b, 'book');
    duration = n;
    render(true);
    show(
      'Reserva simulada',
      `<div class="notice green success">${icon('circle-check')} Cupo ${spot} · Piso -${floor} · ${esc(b.plate)}</div>
  <p>${esc(v.name)}<br>${bookingText(b)}</p>${mapsLink(v)}<p class="tiny">Solo es una simulación. Puedes liberar el cupo en Mis reservas.</p>${primary('mine', 'Ver mis reservas')}`,
    );
  };
}
function bookingText(b) {
  return (
    dateShort(b.start) +
    ' · ' +
    clock(b.start) +
    (b.end
      ? ' – ' + endTime(b) + '<br>Total estimado ' + money(b.price)
      : ' · Sin hora de salida<br>Pago al salir · ' + perMin(b)) +
    (b.off ? ' · ' + b.off + '% dcto.' : '')
  );
}
function mine() {
  show(
    'Mis reservas',
    active().length
      ? '<p>Reservas de prueba en este navegador.</p>' +
          active()
            .map(
              (
                b,
              ) => `<div class="notice book"><h3>${esc(b.name)}</h3><span>Piso -${b.floor} · Cupo ${esc(b.spot)} · ${esc(b.plate)}</span><span>${bookingText(b)}</span>
 ${mapsLink(venues.find((s) => s.id === b.id))}
 ${b.start <= Date.now() && !b.end ? `<button class="btn outline highlight" data-do="leave" data-val="${bookingId(b)}">Registrar salida</button>` : ''}
 <button class="btn outline danger" data-do="cancel" data-val="${bookingId(b)}">Cancelar reserva</button></div>`,
            )
            .join('')
      : `<div class="empty">${icon('calendar-check')}<h3>Aún no tienes reservas</h3><p>Selecciona un estacionamiento para reservar tu primer cupo.</p></div>${primary('explore', 'Explorar mapa', 'map')}`,
  );
}
let exitPreview;
function mapsLink(s) {
  if (!s?.place) return '';
  const query = encodeURIComponent(s.place.split(' · ')[0] + ', Región Metropolitana, Chile');
  return `<div class="sectorLinks"><small>Ver el sector de referencia</small><div>
    <a class="external" target="_blank" rel="noreferrer" href="https://www.google.com/maps/search/?api=1&query=${query}">Google Maps ${icon('arrow-up-right')}</a>
    <a class="external" target="_blank" rel="noreferrer" href="https://www.waze.com/ul?q=${query}">Waze ${icon('arrow-up-right')}</a>
    </div></div>`;
}
Object.assign(handlers, {
  replan: () => {
    draftPlate = $('#booking input').value;
    duration = +$('#stay').value;
    arrival('book');
  },
  leave: (id) => {
    const b = active().find((b) => bookingId(b) === id);
    if (!b || b.end || b.start > Date.now()) return mine();
    exitPreview = { id, at: Date.now() };
    const { minutes, amount } = exitQuote(b, exitPreview.at);
    show(
      'Registrar salida',
      `<p>${esc(b.name)} · ${minutes} min completos a ${perMin(b)}</p><div class="notice green">Importe simulado · ${money(amount)} CLP</div><button data-do="finish" data-val="${id}" class="btn primary">Liberar cupo</button>`,
    );
  },
  finish: (id) => {
    if (exitPreview?.id !== id) return mine();
    handlers.remove(id, exitPreview.at);
    exitPreview = null;
  },
});

const norm = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’']/g, '');
const project = (lat, lng) => [
  (((lng + 180) / 360) * 2048 - 621) * 4096,
  ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) * 1024 - 1225) * 4096,
];
let viewCenter,
  viewScale,
  results = [],
  anchor;
function explore(query = '') {
  show(
    'Mapa de cupos',
    `<div class="mapOptions"><label class="searchField">${icon('search')}<input id="search" type="search" aria-label="Destino" placeholder="¿A dónde vas? Comuna, calle o estadio" value="${esc(query)}"></label>
 <button class="btn outline" data-do="mapTime">${icon('calendar-days')}${arrivalLabel()}</button>
 <label class="check"><input type="checkbox" id="showRates"> Ver tarifas</label></div>
 <div id="idea"></div><div class="pills">${['Estadio Nacional', 'Puente Alto', 'San Bernardo', 'Providencia', 'Ñuñoa'].map((x) => `<button data-do="quick" data-val="${x}">${x}</button>`).join('')}</div>
 <div class="mapSplit"><div class="mapList"><div id="resultCount" aria-live="polite"></div><div id="matches" class="stack"></div></div>
 <div id="city" aria-label="Mapa de Santiago con cupos de ejemplo"><div id="geo"></div>
 <div class="zoom">${['plus', 'minus', 'locate-fixed'].map((x, i) => `<button class="icon" data-do="zoom" data-val="${i}" aria-label="${['Acercar', 'Alejar', 'Centrar'][i]}">${icon(x)}</button>`).join('')}</div>
 <div class="credits"><a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noreferrer">OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a></div></div></div>
 <p class="tiny">Región Metropolitana · Datos de prueba. Pulsa el mapa para ordenar por distancia en línea recta. Los puntos con + agrupan recintos. Usa Cupo solo con el auto estacionado.</p>`,
    'network',
  );
  $('#search').oninput = () => updateResults();
  $('#showRates').onchange = () => drawList();
  let drag;
  const city = $('#city');
  city.onpointerdown = (e) => {
    if (e.target.closest('button,a')) return;
    city.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY, ...viewCenter];
  };
  city.onpointermove = (e) => {
    if (!drag) return;
    viewCenter = [
      drag[2] - (e.clientX - drag[0]) / viewScale,
      drag[3] - (e.clientY - drag[1]) / viewScale,
    ];
    drawMap();
  };
  city.onpointercancel = () => (drag = null);
  city.onpointerup = (e) => {
    if (!drag) return;
    if (Math.hypot(drag[0] - e.clientX, drag[1] - e.clientY) < 5) {
      const box = city.getBoundingClientRect();
      anchor = [
        viewCenter[0] + (e.clientX - box.left - box.width / 2) / viewScale,
        viewCenter[1] + (e.clientY - box.top - box.height / 2) / viewScale,
      ];
      $('#search').value = recentSearch = '';
      $('#idea').innerHTML = '';
      results = venues.filter((s) => s.lat).sort((a, b) => dist(a) - dist(b));
      drawList();
      drawMap();
    }
    drag = null;
  };
  updateResults();
}
const dist = (s) => {
  const [x, y] = project(s.lat, s.lng);
  return Math.hypot(x - anchor[0], y - anchor[1]) * 3.98;
};
function updateResults() {
  if (!$('#search')) return;
  recentSearch = $('#search').value;
  const q = norm(recentSearch.trim()).replace(/[¿?!.]+$/g, '');
  anchor = null;
  const phrase = q.match(
    /\b(hoy|manana|pasado manana)?\s*a las?\s*(\d{1,2})(?::(\d\d))?\s*(?:horas|hrs|h)?\b/,
  );
  const cleaned = phrase ? q.replace(phrase[0], '').trim() : q;
  const idea = $('#idea');
  idea.innerHTML = '';
  if (phrase) {
    const days = phrase[1] === 'pasado manana' ? 2 : phrase[1] === 'manana' ? 1 : 0;
    const t = localTime(dayString(Date.now() + days * DAY), pad(+phrase[2]) + ':' + (phrase[3] || '00'));
    if (!Number.isFinite(t) || t <= Date.now())
      idea.innerHTML = '<span class="danger">Elige una hora futura en formato de 24 horas.</span>';
    else
      idea.innerHTML = `<button class="btn outline highlight" data-do="acceptTime" data-val="${t}">${icon('calendar-days')} Usar llegada · ${dateShort(t)} a las ${clock(t)} ${icon('check')}</button>`;
  }
  const words = cleaned
    .split(/\s+/)
    .filter(
      (w) =>
        ![
          'voy',
          'al',
          'a',
          'la',
          'de',
          'el',
          'en',
          'un',
          'cerca',
          'necesito',
          'quiero',
          'ir',
          'estacionamiento',
          'para',
          'busco',
        ].includes(w),
    );
  results = venues.filter((s) =>
    words.every((w) => norm([s.name, s.address, s.alias, s.place].join(' ')).includes(w)),
  );
  const coord = q.match(/^(-33\.\d+)\s*,\s*(-70\.\d+)$/);
  if (coord) {
    anchor = project(+coord[1], +coord[2]);
    if (anchor[0] < 0 || anchor[0] > 8192 || anchor[1] < 0 || anchor[1] > 12288) anchor = null;
    else results = venues.filter((s) => s.lat).sort((a, b) => dist(a) - dist(b));
  }
  if (!q) results.sort((a, b) => (a === v ? -1 : b === v ? 1 : 0));
  drawList();
  fitMap();
}
function drawList() {
  const prices = $('#showRates').checked;
  $('#resultCount').textContent = anchor
    ? 'Distancia en línea recta'
    : results.length + (results.length === 1 ? ' recinto' : ' recintos') + ' · cupos en ambos pisos';
  $('#matches').innerHTML =
    results
      .map((s) => {
        const c = available(s),
          q = quote(s, duration);
        const d = anchor ? dist(s) : 0;
        return `<article class="placeCard" id="site-${s.id}"><div class="line"><button class="placeName" data-do="venue" data-val="${s.id}">${esc(s.name)}</button><b class="${c ? 'open' : 'danger'}">${c ? c + (c === 1 ? ' libre' : ' libres') : 'Lleno'}</b></div>
  <p>${esc(s.address)} ${anchor ? '· ' + (d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km') : ''}</p>
  ${s.place ? `<small>${esc(s.place)}</small>` : ''}
  <div class="offer">${icon('ticket-percent')} ${prices ? perMin(q) + (duration ? ' · ' + money(q.price) + ' estimado' : '') + ' · ' : ''}${dealLabel(s)}</div>
  ${!c && s.lat ? `<button class="external alt" data-do="alternatives" data-val="${s.id}">${icon('map-pin')} Buscar cupos cercanos</button>` : ''}
  <div class="line"><button data-do="venue" data-val="${s.id}">Ver plano ${icon('chevron-right')}</button><button class="btn primary" data-do="fast" data-val="${s.id}" ${!c ? 'disabled' : ''}>Reservar ${icon('arrow-right')}</button></div></article>`;
      })
      .join('') ||
    '<p>Destino fuera del catálogo de prueba. Pulsa un punto del mapa o prueba con otra comuna.</p><button class="btn outline" data-do="quick" data-val="">Ver todos</button>';
  $('.mapList').scrollTop = 0;
}
function fitMap() {
  const pts = anchor ? [] : results.filter((s) => s.lat).map((s) => project(s.lat, s.lng));
  const ranges = [0, 1].map((i) => pts.map((p) => p[i]));
  const city = $('#city');
  viewCenter =
    anchor ||
    (!pts.length ? project(-33.51, -70.635) : ranges.map((a) => (Math.min(...a) + Math.max(...a)) / 2));
  viewScale = pts.length
    ? Math.min(
        0.42,
        ...ranges.map(
          (a, i) =>
            Math.max(30, (i ? city.clientHeight : city.clientWidth) - 104) /
            Math.max(1, Math.max(...a) - Math.min(...a)),
        ),
      )
    : 0.067;
  drawMap();
}
function drawMap() {
  const city = $('#city'),
    w = city.clientWidth,
    h = city.clientHeight;
  viewScale = Math.max(0.029, Math.min(0.85, viewScale));
  viewCenter = viewCenter.map((x, i) => Math.max(0, Math.min(i ? 12288 : 8192, x)));
  const [left, top] = [w / 2 - viewCenter[0] * viewScale, h / 2 - viewCenter[1] * viewScale];
  const pos = (lat, lng) => {
    const [x, y] = project(lat, lng);
    return [left + x * viewScale, top + y * viewScale];
  };
  let html = `<div class="basemap" style="left:${left}px;top:${top}px;width:${8192 * viewScale}px;height:${12288 * viewScale}px"></div>`;
  const groups = [];
  for (const s of results.filter((s) => s.lat)) {
    const [x, y] = pos(s.lat, s.lng);
    if (x < -10 || x > w + 10 || y < -10 || y > h + 10) continue;
    const group = groups.find((g) => Math.abs(g.x - x) < 50 && Math.abs(g.y - y) < 42);
    if (group) {
      group.sites.push(s);
      continue;
    }
    groups.push({ x, y, sites: [s] });
  }
  const labels = [];
  for (const [lat, lng, label] of [
    [-33.395, -70.614, 'Providencia'],
    [-33.439, -70.681, 'Santiago'],
    [-33.486, -70.585, 'Ñuñoa'],
    [-33.63, -70.589, 'Puente Alto'],
    [-33.609, -70.718, 'San Bernardo'],
    [-33.541, -70.57, 'La Florida'],
    [-33.53, -70.748, 'Maipú'],
    [-33.4, -70.55, 'Las Condes'],
    [-33.505, -70.677, 'San Miguel'],
    [-33.471, -70.651, 'Parque O’Higgins'],
    [-33.448, -70.628, 'Av. Grecia'],
    [-33.585, -70.642, 'El Bosque'],
  ]) {
    const [x, y] = pos(lat, lng);
    if (
      [...labels, ...groups].some((g) => Math.abs(g.x - x) < 84 && Math.abs(g.y - y) < 27) ||
      x < 35 ||
      x > w - 35
    )
      continue;
    labels.push({ x, y });
    html += `<span class="cityLabel" style="top:${y}px;left:${x}px">${label}</span>`;
  }
  if (anchor)
    html += `<span class="targetPoint" style="left:${left + anchor[0] * viewScale}px;top:${top + anchor[1] * viewScale}px"></span>`;
  for (const { x, y, sites } of groups) {
    const n = sites.reduce((acc, s) => acc + available(s), 0),
      many = sites.length > 1;
    const label = esc(sites.map((s) => s.name).join(', ')) + ' · ' + countLabel(n);
    html += `<button class="pin ${many ? 'groupPin' : ''}" style="left:${x}px;top:${y}px" title="${label}" aria-label="${label}" data-do="pin" data-val="${sites.map((s) => s.id).join(',')}">${n}${many ? '<small>+' + '</small>' : ''}</button>`;
  }
  $('#geo').innerHTML = html;
}
Object.assign(handlers, {
  acceptTime: (t) => {
    if (+t <= Date.now()) return updateResults();
    arrivalAt = +t;
    render(true);
    const clean = norm(recentSearch)
      .replace(/\b(hoy|manana|pasado manana)?\s*a las?\s*(\d{1,2})(?::(\d\d))?\s*(?:horas|hrs|h)?\b/, '')
      .trim();
    const keep = $('#showRates').checked;
    explore(clean);
    $('#showRates').checked = keep;
    drawList();
  },
  alternatives: (id) => {
    const site = venues.find((s) => s.id === id);
    anchor = project(site.lat, site.lng);
    results = venues.filter((s) => s.lat && available(s) > 0).sort((a, b) => dist(a) - dist(b));
    $('#search').value = recentSearch = '';
    $('#idea').innerHTML = '';
    drawList();
    fitMap();
  },
  quick: (q) => {
    $('#search').value = q;
    updateResults();
  },
  mapTime: () => arrival('map'),
  pin: (ids) => {
    const list = ids.split(',').map((id) => venues.find((s) => s.id === id));
    if (list.length > 1) {
      results = list;
      anchor = null;
      drawList();
      fitMap();
      return;
    }
    const el = $('#site-' + ids);
    if (!el) return;
    $('#matches').prepend(el);
    $('.mapList').scrollTop = 0;
    document
      .querySelectorAll('.placeCard')
      .forEach((card) => card.classList.toggle('focus', card === el));
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  },
  zoom: (n) => {
    if (n === '2') fitMap();
    else {
      viewScale *= n === '0' ? 1.55 : 1 / 1.55;
      drawMap();
    }
  },
  fast: (id) => {
    const s = venues.find((s) => s.id === id);
    history.replaceState(null, '', venueHash(s));
    loadSite();
    reserve();
  },
});
window.addEventListener('resize', () => {
  if ($('#city') && modal.open) fitMap();
});
