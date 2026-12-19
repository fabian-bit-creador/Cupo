// Resumen de las reservas de prueba. Nunca se copian patentes al registro de gestión.
let ledger = read('ledger', []);
const ledgerLimit = 1000;

function recordBooking(booking, event, exitTime = null) {
  const key = bookingId(booking);
  const item = {
    key,
    site: booking.id,
    floor: booking.floor,
    spot: booking.spot,
    start: booking.start,
    end: booking.end,
    price: booking.price,
    amount: event === 'exit' ? exitQuote(booking, exitTime).amount : null,
    event,
    exitTime,
  };
  ledger = [item, ...ledger.filter((row) => row.key !== key)].slice(0, ledgerLimit);
  write('ledger', ledger);
}

function exitQuote(booking, at) {
  const minutes = Math.max(0, Math.floor((at - booking.start) / MIN));
  return { minutes, amount: Math.round(minutes * booking.rate) };
}

function movementState(row, now) {
  if (row.event === 'cancel') return 'Cancelada';
  if (row.event === 'exit') return 'Salida registrada';
  if (row.start > now) return 'Programada';
  if (row.end && row.end <= now) return 'Plazo cumplido';
  return row.end ? 'En horario' : 'Salida abierta';
}

function operations() {
  show(
    'Reservas y caja',
    `
   <div class="filters">
     <label>Estacionamiento<select id="opSite">${venues.map((site) => `<option value="${site.id}" ${site === v ? 'selected' : ''}>${esc(site.name)}</option>`).join('')}</select></label>
     <label>Fecha de llegada<input type="date" id="opDate" value="${dayString(Date.now())}" required></label>
     <button class="btn outline" id="opExport">${icon('download')} CSV</button>
   </div>
   <div id="opBody" class="stack" aria-live="polite"></div>
   <div class="line"><button class="btn outline" data-do="business">${icon('arrow-left')} Empresas</button>
   <button class="btn outline" id="opReport">Ver afluencia ${icon('chart-column')}</button></div>
  `,
    'analytics operations',
  );
  $('#opSite').onchange = drawOperations;
  $('#opDate').onchange = drawOperations;
  $('#opReport').onclick = () => report(venues.find((s) => s.id === $('#opSite').value));
  drawOperations();
}

function drawOperations() {
  const date = $('#opDate').value;
  const site = venues.find((s) => s.id === $('#opSite').value);
  const now = Date.now();
  const rows = ledger
    .filter((r) => r.site === site.id && dayString(r.start) === date)
    .sort((a, b) => a.start - b.start);
  const filter = site.id + '/' + date;
  const scrollPosition = $('#opBody').dataset.filter === filter ? $('.opRows')?.scrollTop || 0 : 0;
  $('#opBody').dataset.filter = filter;
  const valid = rows.filter((r) => r.event !== 'cancel');
  const cancelled = rows.length - valid.length;
  const exited = valid.filter((r) => r.event === 'exit');
  const estimated = valid.filter((r) => r.event === 'book' && r.end);
  const open = valid.length - exited.length - estimated.length;
  const sum = (items, field) => money(items.reduce((s, r) => s + r[field], 0));
  const kpi = (title, value, sub) =>
    `<div class="kpi"><small>${title}</small><strong>${value}</strong><small>${sub}</small></div>`;
  const free = [1, 2].map((f) => getSpaces(site, f, now, 1).count);
  const cost = (r) =>
    r.event === 'exit'
      ? money(r.amount)
      : r.event === 'cancel'
        ? '—'
        : r.end
          ? money(r.price) + ' est.'
          : 'Al salir';
  $('#opBody').innerHTML = `
    <div class="metrics">
      ${kpi('Libres ahora', free[0] + free[1] + ' de 48', `Piso -1 · ${free[0]}  /  Piso -2 · ${free[1]}`)}
      ${kpi('Reservas sin cancelar', valid.length, `${cancelled} ${cancelled === 1 ? 'cancelada' : 'canceladas'}`)}
      ${kpi('Monto estimado', sum(estimated, 'price'), `${estimated.length} con duración`)}
      ${kpi('Caja simulada', sum(exited, 'amount'), `${exited.length} ${exited.length === 1 ? 'salida registrada' : 'salidas registradas'}`)}
    </div>
    <div class="chart">
      <div class="line"><h3>Movimientos del día</h3><span class="tiny">${date ? labelDate(date) : 'Elige una fecha'}</span></div>
      ${
        rows.length
          ? `<div class="opRows">${rows
              .map(
                (r) => `<div class="movement">
        <div><strong>${esc(r.spot)} · Piso -${esc(r.floor)}</strong><small>${clock(r.start)} ${r.exitTime ? '– ' + clock(r.exitTime) + (dayString(r.exitTime) === date ? '' : ' · ' + dateShort(r.exitTime)) : r.end ? '– ' + endTime(r) : ''}</small></div>
        <span class="${r.event === 'exit' ? 'open' : r.event === 'cancel' ? 'danger' : ''}">${movementState(r, now)}</span>
        <strong>${cost(r)}</strong></div>`,
              )
              .join('')}</div>`
          : '<div class="empty">' +
            icon('calendar-days') +
            '<p>No hay reservas locales para este día. Prueba una reserva o cambia la fecha de llegada.</p></div>'
      }
    </div>
    <div class="notice"><strong>Solo simulaciones de este navegador</strong><br>La caja suma las salidas registradas de reservas sin duración, agrupadas por fecha de llegada. Las reservas con duración son estimaciones, incluso si el plazo ya terminó. Hay ${open} ${open === 1 ? 'reserva sin duración ni salida' : 'reservas sin duración ni salida'}. Sin cobros reales.</div>`;
  if ($('.opRows')) $('.opRows').scrollTop = scrollPosition;
  $('#opExport').disabled = !rows.length;
  $('#opExport').onclick = () =>
    exportTable('Cupo-reservas-' + site.id + '-' + date, [
      [
        'Recinto',
        'Llegada',
        'Hora',
        'Piso',
        'Cupo',
        'Estado',
        'Fin previsto',
        'Salida registrada',
        'Estimado CLP',
        'Caja simulada CLP',
      ],
      ...rows.map((r) => [
        site.id,
        date,
        clock(r.start),
        -r.floor,
        r.spot,
        movementState(r, now),
        r.end ? dayString(r.end) + ' ' + clock(r.end) : '',
        r.exitTime ? dayString(r.exitTime) + ' ' + clock(r.exitTime) : '',
        r.event === 'book' ? r.price : null,
        r.amount,
      ]),
    ]);
}

function exportTable(filename, rows) {
  function cell(value) {
    if (value == null) return '';
    if (typeof value === 'number') return String(value);
    const text = String(value).replace(/^\s*[=+@-]/, (m) => "'" + m);
    return '"' + text.replaceAll('"', '""') + '"';
  }
  const csv = rows.map((row) => row.map(cell).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
Object.assign(handlers, { operations });
