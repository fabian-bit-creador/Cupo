const $ = (s) => document.querySelector(s);
const esc = (v) =>
  String(v).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const icon = (name) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
document.querySelectorAll('[data-ico]').forEach((el) => (el.outerHTML = icon(el.dataset.ico)));
const money = (n) => '$' + n.toLocaleString('es-CL');
const venues = [
  {
    id: 'nueva-lyon',
    name: 'Parking Nueva Lyon',
    address: 'Nueva de Lyon 105, Providencia',
    rate: 35,
    discount: 20,
  },
  {
    id: 'manuel-montt',
    name: 'Parking Manuel Montt',
    address: 'Av. Manuel Montt 285, Providencia',
    rate: 30,
    discount: 10,
  },
  {
    id: 'el-golf',
    name: 'Parking El Golf',
    address: 'Av. El Golf 160, Las Condes',
    rate: 45,
    discount: 25,
  },
  {
    id: 'bellas-artes',
    name: 'Parking Bellas Artes',
    address: 'Mosqueto 425, Santiago Centro',
    rate: 28,
    discount: 0,
  },
];
const modal = $('#modal'),
  map = $('#map'),
  scrollView = $('.scroll');
let v = venues[0],
  floor = 1,
  selected = 'A06',
  duration = 0,
  timer;
const durations = [30, 60, 90, 120, 180, 240, 360, 480, 720];
const period = (n) =>
  !n
    ? 'Sin definir'
    : n === 30
      ? '30 minutos'
      : n === 60
        ? '1 hora'
        : n === 90
          ? '1 h 30 min'
          : n / 60 + ' horas';
const total = (n, site = v) => quote(site, n).price;
const clock = (ms) =>
  new Intl.DateTimeFormat('es-CL', {
    timeZone: 'America/Santiago',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(ms);
function endTime(b) {
  const day = (ms) => new Date(ms).toLocaleDateString('es-CL', { timeZone: 'America/Santiago' });
  return clock(b.end) + (day(b.start) === day(b.end) ? '' : ' del día siguiente');
}
function read(key, init) {
  try {
    return JSON.parse(localStorage.getItem('cupo.v1.' + key)) ?? init;
  } catch {
    return init;
  }
}
function write(key, val) {
  try {
    localStorage.setItem('cupo.v1.' + key, JSON.stringify(val));
  } catch {
    toast('Los cambios solo durarán mientras la página esté abierta.');
  }
}
let bookings = read('bookings', []),
  blocked = read('blocked', {});
function active() {
  return bookings.filter((b) => !b.end || b.end > Date.now());
}
function toast(msg) {
  clearTimeout(timer);
  $('#toast').textContent = msg;
  timer = setTimeout(() => ($('#toast').textContent = ''), 3500);
}
function show(title, html, kind = '') {
  modal.className = kind;
  $('#content').innerHTML =
    `<div class="heading"><h2 id="dialogtitle">${title}</h2><button class="icon" data-do="close" aria-label="Cerrar">${icon('x')}</button></div><div class="stack">${html}</div>`;
  modal.setAttribute('aria-labelledby', 'dialogtitle');
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  modal.querySelector('.heading button').focus({ preventScroll: true });
}
function tile(action, value, title, sub = '', current = false) {
  const glyph = {
    operations: 'wallet',
    report: 'chart-column',
    rules: 'ticket-percent',
    edit: 'pen-line',
    manage: 'square-parking',
    share: 'share',
    business: 'building-2',
    favorites: 'heart',
    mine: 'calendar-check',
    help: 'circle-help',
    explore: 'map',
    level: 'layers-2',
    venue: 'map-pin',
    customFavorite: 'map-pin',
  }[action];
  return `<button class="tile ${current ? 'active' : ''}" data-do="${action}" data-val="${esc(value)}">${glyph ? `<i class="tileIcon">${icon(glyph)}</i>` : ''}<span><strong>${title}</strong>${sub ? '<small>' + sub + '</small>' : ''}</span>${icon(current ? 'check' : 'chevron-right')}</button>`;
}
const primary = (action, label, symbol = 'arrow-right') =>
  `<button class="btn primary" data-do="${action}">${label}${icon(symbol)}</button>`;
function getSpaces(site = v, f = floor, start = arrivalTime(), length = duration) {
  const end = length ? start + length * 60000 : Infinity;
  const index = venues.indexOf(site);
  const flipX = (index % 2 === 1) !== (f === 2),
    flipY = index >= 2 !== (f === 2);
  const empty = [
    [1, 2, 5, 7, 10],
    [0, 3, 5, 6, 8, 11],
  ];
  const spaces = Array.from({ length: 24 }, (_, i) => {
    const row = +(i >= 12),
      col = i % 12;
    const id = 'ABCD'[row + 2 * (f - 1)] + String(col + 1).padStart(2, '0');
    const car = !empty[flipY ? 1 - row : row].includes(flipX ? 11 - col : col);
    const booked = active().some(
      (b) => b.id === site.id && b.spot === id && b.start < end && (!b.end || b.end > start),
    );
    const closed = blocked[site.id]?.includes(id) || isHeld(site, f, row, col, flipX, flipY, start);
    return { row, col, id, car, booked, closed, free: !car && !booked && !closed };
  });
  return { spaces, flipX, flipY, count: spaces.filter((s) => s.free).length };
}
const countLabel = (n) => (n === 1 ? '1 cupo libre' : n + ' cupos libres');
function render(center = false) {
  document.title = v.name + ' · Cupo (demo)';
  const favorite = storedFavorites().includes(venueHash(v));
  $('#intro').innerHTML = `<div class="venue">
    <button class="backlink" data-do="explore">${icon('arrow-left')} Mapa de cupos</button>
    <h1>${esc(v.name)}</h1>
    <div class="details"><span>${icon('map-pin')}${esc(v.address)}</span><span class="open">Abierto 24 h</span></div>
  </div>
  <div class="heroActions">
    <button class="icon glass" data-do="favorite" aria-pressed="${favorite}" aria-label="${favorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}" title="${favorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}">${icon('heart')}</button>
    <button class="btn glass share" data-do="share" aria-label="Compartir">${icon('share')}<span>Compartir</span></button>
  </div>`;
  $('#counter').textContent = active().length || '';
  $('#floor').innerHTML = icon('layers-2') + 'Piso -' + floor + icon('chevron-down');
  const { spaces, flipX, flipY, count } = getSpaces();
  $('#availability').textContent = countLabel(count);
  $('#availability').classList.toggle('soldOut', !count);
  map.className = (flipX ? 'flipX ' : '') + (flipY ? 'flipY' : '');
  if (!spaces.some((s) => s.free && s.id === selected))
    selected = spaces
      .filter((s) => s.free)
      .sort((a, b) => Math.abs(a.col - 5) - Math.abs(b.col - 5))[0]?.id;
  const centers = [93, 252, 409, 566, 725, 883, 1042, 1200, 1358, 1518, 1677, 1835];
  map.innerHTML = spaces
    .map((s) => {
      const on = s.id === selected,
        x = flipX ? 1922 - centers[11 - s.col] : centers[s.col];
      const state = s.car
        ? 'Ocupado'
        : s.booked
          ? 'Reservado'
          : s.closed
            ? blocked[v.id]?.includes(s.id)
              ? 'Bloqueado'
              : 'Asignado'
            : 'Libre';
      return `<button style="left:${x / 19.22}%" class="space ${s.row ? 'south' : 'north'} ${on ? 'selected' : ''} ${!s.free && !s.car ? 'held' : ''}" ${s.free ? '' : 'disabled'} title="${s.id} · ${state}" aria-label="${s.id} · ${state}" aria-pressed="${on}" data-do="spot" data-val="${s.id}">
    ${on ? '<span class="mark">' + icon('check') + '</span>' : ''}${s.car ? '' : s.booked ? icon('bookmark-check') + s.id : s.closed ? icon('x') + s.id : s.id}<span class="lamp"></span></button>`;
    })
    .join('');
  $('#spotList').innerHTML =
    spaces
      .filter((s) => s.free)
      .map(
        (s) =>
          `<button class="spotChoice" data-do="spot" data-val="${s.id}" aria-pressed="${s.id === selected}">${s.id} ${s.id === selected ? icon('check') : ''}</button>`,
      )
      .join('') || '<p>No quedan cupos en este piso. Prueba en otro piso o cambia de recinto.</p>';
  summary();
  if (center) centerSelection();
}
function centerSelection() {
  const target = $('.space.selected');
  scrollView.scrollLeft = (target?.offsetLeft ?? map.clientWidth / 2) - scrollView.clientWidth / 2;
  syncTrack();
}
function syncTrack() {
  const full = scrollView.scrollWidth;
  if (!full) return;
  const percent = (scrollView.clientWidth * 100) / full;
  $('.mobileHint').hidden = percent >= 100;
  $('.track span').style.cssText = `width:${percent}%;left:${(scrollView.scrollLeft * 100) / full}%`;
  $('[data-do=prev]').disabled = scrollView.scrollLeft < 1;
  $('[data-do=next]').disabled = scrollView.scrollLeft + scrollView.clientWidth >= full - 1;
}
scrollView.addEventListener('scroll', syncTrack, { passive: true });
new ResizeObserver(syncTrack).observe(scrollView);
function storedFavorites() {
  return read('favorites', []);
}
function favorite() {
  const id = venueHash(v),
    list = storedFavorites(),
    added = !list.includes(id);
  write('favorites', added ? [id, ...list] : list.filter((x) => x !== id));
  render();
  $('[data-do=favorite]').focus({ preventScroll: true });
  toast(added ? 'Guardado en favoritos' : 'Eliminado de favoritos');
}
function favorites() {
  const stored = storedFavorites();
  const entries = stored
    .map((id) => {
      const s = venues.find((x) => venueHash(x) === id);
      if (s) return tile('venue', s.id, esc(s.name), esc(s.address) + ' · ' + countLabel(available(s)));
      if (typeof id === 'string' && id.startsWith('#mi-recinto?')) {
        const data = new URLSearchParams(id.split('?')[1]);
        return tile('customFavorite', id, esc(data.get('name')), esc(data.get('address')));
      }
      return '';
    })
    .join('');
  show(
    'Favoritos',
    entries ||
      `<div class="empty">${icon('heart')}<h3>Guarda tus estacionamientos</h3><p>Toca el corazón junto al nombre del recinto para volver a encontrarlo aquí.</p></div>${primary('explore', 'Explorar mapa', 'map')}`,
  );
}
function business() {
  show(
    'Para empresas',
    `<p><strong>${esc(v.name)}</strong><br>Administra el recinto y consulta sus estadísticas.</p>
  ${tile('operations', '', 'Reservas y caja', 'Movimientos, estimaciones y salidas por día')}
  ${tile('report', '', 'Informe de afluencia', 'Horas, fechas y temporadas de mayor uso')}
  ${tile('rules', '', 'Tarifas y descuentos', 'Anticipación y horarios de baja demanda')}
  ${tile('edit', '', 'Personalizar mi página', 'Nombre, dirección, precio y oferta')}
  ${tile('manage', '', 'Administrar cupos', 'Habilita o bloquea espacios de prueba')}
  ${tile('share', '', 'Enlace del estacionamiento', esc(v.name))}
  <div class="notice">Simulación local sin conexión con sensores ni barreras. Los cambios de disponibilidad no se sincronizan con otros dispositivos.</div>`,
  );
}
function edit() {
  show(
    'Personaliza tu página',
    `<form id="edit"><label>Nombre del estacionamiento<input name="title" maxlength="36" value="${esc(v.name)}" required pattern=".*\\S.*"></label>
  <label>Dirección y comuna<input name="street" maxlength="65" value="${esc(v.address)}" required pattern=".*\\S.*"></label>
  <div class="line"><label>CLP por minuto<input type="number" required min="1" max="999" name="rate" value="${v.rate}"></label>
  <label>% dcto. desde 2 h<input type="number" required min="0" max="90" name="promo" value="${v.discount}"></label></div>
  <p class="tiny">Usa solo información comercial pública. Estos datos se incluirán en el enlace de la demo. El plano y el horario son de ejemplo.</p>
  <button class="btn primary">Ver mi página ${icon('arrow-right')}</button></form>`,
  );
  $('#edit').onsubmit = (e) => {
    e.preventDefault();
    const d = new FormData(e.target);
    const site = {
      id: 'mi-recinto',
      name: d.get('title').trim(),
      address: d.get('street').trim(),
      rate: +d.get('rate'),
      discount: +d.get('promo'),
    };
    setCustom(site);
    navigate(site);
  };
}
function setCustom(site) {
  const i = venues.findIndex((s) => s.id === 'mi-recinto');
  if (i >= 0) venues[i] = site;
  else venues.push(site);
}
function manage() {
  const f = floor;
  const holdsReservation = (s) => active().some((b) => b.id === v.id && b.spot === s.id);
  show(
    'Administrar cupos',
    `<p>${esc(v.name)} · Piso -${f}. Pulsa un cupo para bloquearlo o liberarlo en este navegador. Los autos de la foto son fijos. Un bloqueo aplica a todos los horarios. Los cupos con reservas vigentes o futuras están protegidos.</p>
  <div class="controls">${getSpaces()
    .spaces.filter((s) => !s.car)
    .map(
      (s) =>
        `<button class="btn outline ${s.free ? 'highlight' : 'danger'}" ${holdsReservation(s) || (s.closed && !blocked[v.id]?.includes(s.id)) ? 'disabled' : ''} data-do="toggle" data-val="${s.id}">${s.id} · ${holdsReservation(s) ? 'Reserva' : s.closed ? (blocked[v.id]?.includes(s.id) ? 'Bloqueado' : 'Asignado') : 'Libre'}</button>`,
    )
    .join('')}</div>
  <button class="btn outline" data-do="other">Administrar piso -${3 - f}</button>${primary('close', 'Ver plano')}`,
  );
}
function venueHash(site) {
  if (site.id !== 'mi-recinto') return '#' + site.id;
  return (
    '#mi-recinto?' +
    new URLSearchParams({
      name: site.name,
      address: site.address,
      rate: site.rate,
      discount: site.discount,
    })
  );
}
function navigate(site) {
  const hash = venueHash(site);
  if (location.hash === hash) loadSite();
  else location.hash = hash;
}
function loadSite() {
  const [id, q] = location.hash.slice(1).split('?');
  window.scrollTo(0, 0);
  if (id === 'mi-recinto' && q) {
    const d = new URLSearchParams(q),
      name = d.get('name')?.trim(),
      address = d.get('address')?.trim(),
      rate = +d.get('rate'),
      discount = +d.get('discount');
    if (
      name &&
      address &&
      name.length <= 36 &&
      address.length <= 65 &&
      Number.isInteger(rate) &&
      rate > 0 &&
      rate <= 999 &&
      Number.isInteger(discount) &&
      discount >= 0 &&
      discount <= 90
    )
      setCustom({ id, name, address, rate, discount });
  }
  if (document.body.classList.contains('big')) toggleBig();
  v = venues.find((s) => s.id === id) || venues[0];
  floor = 1;
  selected = 'A06';
  modal.close();
  if (!getSpaces().count && getSpaces(v, 2).count) floor = 2;
  render(true);
  if (id === 'mapa') explore();
  if (id === 'favoritos') favorites();
  if (id === 'reservas') mine();
  if (id === 'gestion') operations();
  if (id === 'informes') report();
  if (id === 'precios') rules();
}
function share() {
  const url = location.href.split('#')[0] + venueHash(v);
  const local = location.protocol === 'file:';
  show(
    'Compartir página',
    `<p>${esc(v.name)}</p><label>${local ? 'Ruta local' : 'Enlace de la demo'}<input readonly id="sharelink" value="${esc(url)}"></label>
  <p class="tiny">${local ? 'El archivo local solo funciona en tu dispositivo. Comparte la demo descargable para probarla en otro equipo.' : 'El destinatario necesita acceso a esta página. El enlace comparte el recinto y sus datos básicos.'} Las reservas son locales.</p>
  ${primary('copy', local ? 'Copiar ruta' : 'Copiar enlace', 'copy')}`,
  );
}
function help() {
  show(
    'Cómo funciona',
    `<p><strong>1. Elige un estacionamiento.</strong> Usa Mapa de cupos para buscar por comuna, estadio o destino de la demo. Hazlo antes de salir o con el auto estacionado, nunca al volante.</p>
  <p><strong>2. Selecciona un cupo.</strong> Los verdes están libres. El cupo marcado con un visto es tu selección. Cambia de piso para ver más espacios.</p>
  <p><strong>3. Indica la llegada y, si quieres, la duración.</strong> El total se calcula en pesos chilenos. Las ofertas se aplican automáticamente.</p>
  <p><strong>4. Simula tu reserva.</strong> Usa la patente de prueba. Puedes cancelar en Mis reservas.</p>
  <div class="notice">Los recintos, direcciones, precios, horarios y cupos son ficticios. No hay cobros ni acceso vehicular real.</div>${primary('close', 'Entendido', 'check')}`,
  );
}

function toggleBig() {
  if (!$('#spotList').hidden) handlers.list();
  document.body.classList.toggle('big');
  const big = document.body.classList.contains('big');
  $('.expand').innerHTML = icon(big ? 'minimize' : 'maximize');
  $('.expand').setAttribute('aria-label', big ? 'Reducir plano' : 'Ampliar plano');
  $('.expand').title = $('.expand').getAttribute('aria-label');
  centerSelection();
}
const handlers = {
  close: () => modal.close(),
  home: () => navigate(venues[0]),
  explore: () => explore(),
  mine: () => mine(),
  help,
  business,
  edit,
  reserve: () => reserve(),
  share,
  manage,
  venue: (id) => navigate(venues.find((s) => s.id === id)),
  favorite,
  favorites,
  customFavorite: (id) => {
    if (id.startsWith('#mi-recinto?')) location.hash = id;
  },
  menu: () =>
    show(
      'Menú',
      tile('explore', '', 'Mapa de cupos') +
        tile('favorites', '', 'Favoritos') +
        tile('share', '', 'Compartir página') +
        tile('mine', '', 'Mis reservas') +
        tile('business', '', 'Para empresas') +
        tile('help', '', 'Cómo funciona'),
    ),
  spot: (id) => {
    selected = id;
    render();
    const target = $('#spotList').hidden ? $('.space.selected') : $('.spotChoice[aria-pressed=true]');
    target?.focus({ preventScroll: true });
    if (target && $('#spotList').hidden) {
      const box = target.getBoundingClientRect(),
        edge = scrollView.getBoundingClientRect();
      if (box.left < edge.left || box.right > edge.right) centerSelection();
    }
  },
  list: () => {
    const list = $('#spotList'),
      inList = list.hidden;
    list.hidden = !inList;
    scrollView.hidden = inList;
    $('.lot').classList.toggle('inList', inList);
    $('.listBtn').innerHTML = inList ? icon('layout-grid') + ' Ver plano' : icon('list') + ' Ver lista';
    if (!inList) centerSelection();
  },
  expand: toggleBig,
  prev: () => scrollView.scrollBy({ left: -scrollView.clientWidth * 0.7, behavior: 'smooth' }),
  next: () => scrollView.scrollBy({ left: scrollView.clientWidth * 0.7, behavior: 'smooth' }),
  floor: () =>
    show(
      'Selecciona el piso',
      [1, 2]
        .map((f) => tile('level', f, 'Piso -' + f, countLabel(getSpaces(v, f).count), f === floor))
        .join(''),
    ),
  level: (n) => {
    floor = +n;
    modal.close();
    render(true);
  },
  duration: () => chooseDuration(),
  time: (n) => {
    duration = +n;
    modal.close();
    render(true);
  },
  promo: () => rates(),
  rates: () => rates(),
  report: () => report(),
  rules: () => rules(),
  arrival: () => arrival(),
  cancel: (id) =>
    show(
      '¿Cancelar reserva?',
      `<p>El cupo volverá a estar disponible en la simulación.</p><button class="btn outline danger" data-do="remove" data-val="${id}">Sí, cancelar reserva</button><button class="btn primary" data-do="mine">Conservar reserva</button>`,
    ),
  remove: (id, exitTime = null) => {
    const b = bookings.find((b) => bookingId(b) === id);
    if (!b) return mine();
    recordBooking(b, exitTime === null ? 'cancel' : 'exit', exitTime);
    bookings = bookings.filter((b) => bookingId(b) !== id);
    write('bookings', bookings);
    if (b?.id === v.id && b.floor === floor) selected = b.spot;
    modal.close();
    render(true);
    toast(exitTime === null ? 'Reserva cancelada' : 'Salida registrada · Cupo liberado');
  },
  copy: async () => {
    const input = $('#sharelink');
    try {
      await navigator.clipboard.writeText(input.value);
    } catch {
      input.select();
      if (!document.execCommand('copy')) {
        $('[data-do=copy]').textContent = 'Copia el enlace seleccionado';
        return;
      }
    }
    modal.close();
    toast('Enlace copiado');
  },
  other: () => {
    floor = 3 - floor;
    render(true);
    manage();
  },
  toggle: (id) => {
    if (active().some((b) => b.id === v.id && b.spot === id)) return manage();
    const set = new Set(blocked[v.id]);
    if (set.has(id)) set.delete(id);
    else set.add(id);
    blocked[v.id] = [...set];
    write('blocked', blocked);
    render(true);
    manage();
  },
};
let backdropStart;
modal.addEventListener('pointerdown', (e) => {
  backdropStart = e.target;
});
document.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-do]');
  if (btn && !btn.disabled) handlers[btn.dataset.do](btn.dataset.val);
  if (e.target === modal && e.target === backdropStart) modal.close();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !modal.open && document.body.classList.contains('big')) toggleBig();
});
window.addEventListener('hashchange', loadSite);
window.addEventListener('storage', () => {
  bookings = read('bookings', []);
  blocked = read('blocked', {});
  policies = read('policies', {});
  ledger = read('ledger', []);
  render();
  if (modal.open && $('#opBody')) drawOperations();
  if (modal.open && $('#city')) updateResults();
});
function startApp() {
  setInterval(() => {
    if (modal.open && $('#opBody')) drawOperations();
    const expired = arrivalAt && arrivalAt < Date.now();
    if (expired) arrivalAt = 0;
    if (expired || active().length !== bookings.length) {
      bookings = active();
      render();
      if (modal.open && modal.className === 'network') updateResults();
      if (modal.open && $('#booking')) {
        modal.close();
        toast('Se actualizó la disponibilidad. Revisa la hora de llegada.');
      }
    }
  }, 10000);
  loadSite();
}
