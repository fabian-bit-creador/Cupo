let reportSite,
  reportDays = 30,
  reportRows = [],
  reportEnd = '';
const weekdays = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const fmt = (n) => Math.round(n).toLocaleString('es-CL');
const pad = (n) => String(n).padStart(2, '0');
const labelDate = (d) => d.split('-').reverse().join('/');
const hourLabel = (i) => pad(i * 2) + ':00–' + pad(i * 2 + 2) + ':00';
function historyRows(site, end, days) {
  // Serie sintética reproducible, independiente de las reservas de prueba.
  const index = venues.indexOf(site) + 1,
    last = Date.parse(end + 'T12:00Z');
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(last - (days - 1 - i) * DAY),
      day = (date.getUTCDay() + 6) % 7;
    const serial = +date / DAY;
    const event = ['nacional', 'monumental', 'ohiggins', 'grecia'].includes(site.id);
    const monthFactor = [0.82, 0.73, 1.07, 1, 0.95, 0.91, 0.82, 0.95, 1, 1.1, 1.13, 1.05][
      date.getUTCMonth()
    ];
    const profile = event
      ? [2, 1, 1, 4, 7, 8, 10, 13, 17, 27, 30, 9]
      : [2, 1, 1, 8, 24, 19, 15, 18, 22, 17, 8, 4];
    const bins = profile.map((val, h) => {
      const noise =
        Math.sin((serial * 59 + h * 77) * index * 0.713) * 0.22 + Math.cos(serial * index) * 0.1;
      return Math.max(
        0,
        Math.round(
          val *
            monthFactor *
            (day >= 5 ? (event ? 1.46 : 0.58) : 1) *
            (1 + noise) *
            (1.02 - (index % 4) * 0.07),
        ),
      );
    });
    return { date: date.toISOString().slice(0, 10), day, bins, total: bins.reduce((a, b) => a + b, 0) };
  });
}
function report(site = v) {
  reportSite = site;
  const yesterday = dayString(Date.now() - DAY);
  if (!reportEnd) reportEnd = yesterday;
  show(
    'Informe de afluencia',
    `<div class="filters">
 <label>Estacionamiento<select id="reportSite">${venues.map((s) => `<option value="${s.id}" ${s === site ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
 <label>Período<select id="reportDays">${[7, 30, 90, 365].map((n) => `<option value="${n}" ${n === reportDays ? 'selected' : ''}>${n} días</option>`).join('')}</select></label>
 <label>Hasta<input type="date" id="reportEnd" max="${yesterday}" min="2020-01-01" value="${reportEnd}" required></label>
 <button class="btn outline" data-do="download">${icon('download')} CSV</button></div>
 <div id="figures" class="stack"></div>
 <div class="line"><button class="btn outline" data-do="business">${icon('arrow-left')} Empresas</button><button class="btn primary" data-do="toRules">Configurar tarifas ${icon('arrow-right')}</button></div>`,
    'analytics',
  );
  $('.filters').onchange = () => {
    if (!$('#reportEnd').checkValidity()) {
      $('#reportEnd').reportValidity();
      return;
    }
    reportDays = +$('#reportDays').value;
    reportSite = venues.find((s) => s.id === $('#reportSite').value);
    reportEnd = $('#reportEnd').value;
    drawReport();
  };
  drawReport();
}
function drawReport() {
  const rows = (reportRows = historyRows(reportSite, reportEnd, reportDays));
  const total = rows.reduce((n, r) => n + r.total, 0),
    peak = rows.reduce((a, b) => (a.total >= b.total ? a : b));
  const avgBins = rows[0].bins.map((_, i) => rows.reduce((n, r) => n + r.bins[i], 0) / rows.length);
  const top = avgBins.indexOf(Math.max(...avgBins));
  const low = avgBins.indexOf(Math.min(...avgBins.slice(4, 10)), 4);
  const heat = weekdays.map((_, d) => {
    const list = rows.filter((r) => r.day === d);
    return avgBins.map((_, i) => list.reduce((n, r) => n + r.bins[i], 0) / list.length);
  });
  const max = Math.max(...heat.flat());
  const kpi = (glyph, label, big, sub) =>
    `<div class="kpi"><small>${icon(glyph)} ${label}</small><strong>${big}</strong><small>${sub}</small></div>`;
  const group = reportDays > 90;
  const trend = group
    ? Array.from(new Set(rows.map((r) => r.date.slice(0, 7)))).map((key) => {
        const dates = rows.filter((r) => r.date.startsWith(key));
        return {
          label: key.split('-').reverse().join('/'),
          count: dates.reduce((n, r) => n + r.total, 0) / dates.length,
          days: dates.length,
        };
      })
    : rows.map((r) => ({ label: labelDate(r.date), count: r.total }));
  const ceiling = Math.max(...trend.map((t) => t.count));
  const local = active().filter((b) => b.id === reportSite.id);
  $('#figures').innerHTML =
    `<div class="caption">Historial simulado · ${labelDate(rows[0].date)} al ${labelDate(reportEnd)} · No incluye reservas locales</div>
 <div class="metrics">${kpi('car-front', 'Entradas', fmt(total), fmt(total / rows.length) + ' entradas al día')}
 ${kpi('clock-3', 'Hora punta', hourLabel(top), fmt(avgBins[top]) + ' entradas en promedio')}
 ${kpi('calendar-days', 'Día más activo', labelDate(peak.date), weekdays[peak.day] + ' · ' + peak.total + ' vehículos')}
 ${kpi('square-parking', 'Libres ahora', available(reportSite, Date.now(), 1) + ' de 48', local.length + ' reservas locales vigentes')}</div>
 <div class="chart"><div class="line"><h3>${group ? 'Promedio diario por mes' : 'Entradas por fecha'}</h3><span id="dateReadout"></span></div>
 <div id="trend">${trend.map((t, i) => `<button data-point="${i}" aria-label="${t.label}, ${fmt(t.count)} entradas" style="height:${(100 * t.count) / ceiling}%"></button>`).join('')}</div>
 <div class="line tiny"><span>${trend[0].label}</span><span>${trend.at(-1).label}</span></div></div>
 <div class="chart"><div class="line"><h3>Entradas por día y hora</h3><span id="heatReadout"></span></div>
 <div class="heat"><span></span>${avgBins.map((_, h) => '<small>' + pad(2 * h) + '</small>').join('')}
 ${heat.map((bins, d) => `<small>${weekdays[d]}</small>${bins.map((n, h) => `<button data-cell="${d}-${h}" aria-label="${weekdays[d]} ${hourLabel(h)}, ${fmt(n)} entradas" style="background:rgba(187,250,84,${0.04 + (0.94 * n) / max});color:${n / max > 0.48 ? '#141917' : '#fff'}">${fmt(n)}</button>`).join('')}`).join('')}</div>
 <div class="tiny">Promedio de vehículos en bloques de 2 horas. Más claro indica más entradas.</div></div>
 <div class="notice green suggest"><span><strong>Franja diurna más tranquila · ${hourLabel(low)}</strong><br>${fmt(avgBins[low])} entradas en promedio. Prueba un descuento si también hay cupos libres.</span><button data-do="suggest" data-val="${low}" class="btn outline">Usar horario</button></div>`;
  function pickBar(i) {
    const t = trend[i];
    $('#dateReadout').textContent =
      t.label + ' · ' + fmt(t.count) + (group ? ' por día (' + t.days + ' días)' : ' entradas');
    document.querySelectorAll('#trend button').forEach((b, j) => b.classList.toggle('on', i === j));
  }
  function pickCell(d, h) {
    $('#heatReadout').textContent =
      weekdays[d] + ' ' + hourLabel(h) + ' · ' + fmt(heat[d][h]) + ' en promedio';
  }
  document.querySelectorAll('[data-point]').forEach((b) => {
    b.onclick = b.onmouseenter = b.onfocus = () => pickBar(+b.dataset.point);
  });
  document.querySelectorAll('[data-cell]').forEach((b) => {
    b.onclick = b.onmouseenter = b.onfocus = () => pickCell(...b.dataset.cell.split('-').map(Number));
  });
  pickBar(trend.findIndex((t) => t.count === ceiling));
  pickCell(
    heat.findIndex((a) => a.includes(max)),
    heat.find((a) => a.includes(max)).indexOf(max),
  );
}
function rules(site = v, windowIndex) {
  const r = { ...policy(site) };
  if (windowIndex !== undefined) {
    r.from = windowIndex * 2;
    r.until = r.from + 2;
  }
  const num = (key, label, max = 90, min = 0) =>
    `<label>${label}<input type="number" name="${key}" required min="${min}" max="${max}" value="${r[key]}"></label>`;
  show(
    'Tarifas y descuentos',
    `<p><strong>${esc(site.name)}</strong> · ${money(site.rate)} CLP/min</p>
 <form id="rules"><div class="ruleBlock"><h3>Reserva anticipada</h3><div class="line">${num('advance', 'Descuento (%)')}${num('lead', 'Horas de anticipación', 720, 1)}</div></div>
 <div class="ruleBlock"><h3>Temporada u horario de baja demanda</h3><div class="line">${num('low', 'Descuento (%)')}${num('limit', 'Ocupación menor a (%)', 100, 1)}</div>
 <div class="line">${num('from', 'Hora inicial (0 a 23)', 23)}${num('until', 'Hora final (1 a 24)', 24, 1)}</div>
 <div class="line"><label>Desde (opcional)<input type="date" name="begin" value="${r.begin}"></label><label>Hasta (opcional)<input type="date" name="finish" value="${r.finish}"></label></div></div>
 <p class="tiny">Usa 0% para desactivar una oferta. Las fechas incluyen ambos días y se usa la hora de llegada en Santiago. La ocupación incluye reservas y bloqueos de los dos pisos. Se aplica el descuento mayor, sin sumar promociones. Las reservas anteriores conservan su precio.</p>
 <div class="notice green" id="example"></div>
 <button class="btn primary">Guardar reglas ${icon('check')}</button></form>
 <button class="btn outline" data-do="backReport">Ver informe de este recinto</button>`,
    'pricing',
  );
  const form = $('#rules');
  function values() {
    const o = Object.fromEntries(new FormData(form));
    for (const key of ['advance', 'lead', 'low', 'limit', 'from', 'until']) o[key] = Number(o[key]);
    return o;
  }
  function preview() {
    const o = values();
    form.elements.until.setCustomValidity(
      o.until <= o.from ? 'La hora final debe ser posterior al inicio.' : '',
    );
    form.elements.finish.setCustomValidity(
      o.finish && o.begin && o.finish < o.begin ? 'Revisa el orden de las fechas.' : '',
    );
    $('#example').textContent =
      'Ejemplo de 60 min en baja demanda · ' +
      money(Math.round(site.rate * 60 * (1 - o.low / 100))) +
      ' CLP';
  }
  form.oninput = preview;
  preview();
  form.onsubmit = (e) => {
    e.preventDefault();
    policies[site.id] = values();
    write('policies', policies);
    modal.close();
    navigate(site);
    toast('Reglas guardadas en este navegador');
  };
  $('[data-do=backReport]').removeAttribute('data-do');
  $('.pricing .stack > button').onclick = () => report(site);
}
Object.assign(handlers, {
  toRules: () => rules(reportSite),
  suggest: (i) => rules(reportSite, +i),
  download: () => {
    const lines = [
      ['Fecha', 'Dia', 'Entradas simuladas', ...reportRows[0].bins.map((_, i) => hourLabel(i))],
      ...reportRows.map((r) => [r.date, weekdays[r.day], r.total, ...r.bins]),
    ];
    const url = URL.createObjectURL(
      new Blob(['\ufeff' + lines.map((row) => row.join(';')).join('\r\n')], {
        type: 'text/csv;charset=utf-8',
      }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Cupo-demo-' + reportSite.id + '-' + reportEnd + '.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  },
});
