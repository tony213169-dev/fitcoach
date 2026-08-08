'use strict';

function renderLineChart(container, points) {
  const valid = (points || []).filter(
    (p) => p.value !== '' && p.value != null && !isNaN(parseFloat(p.value))
  ).map((p) => ({ date: p.date, value: parseFloat(p.value) }));

  if (!valid.length) {
    container.innerHTML = '<div class="empty small">未有體重數據</div>';
    return;
  }

  const W = 340;
  const H = 190;
  const P = { top: 22, right: 18, bottom: 30, left: 44 };
  const iw = W - P.left - P.right;
  const ih = H - P.top - P.bottom;

  const values = valid.map((p) => p.value);
  const min = Math.floor(Math.min.apply(null, values));
  const max = Math.ceil(Math.max.apply(null, values));
  const range = (max - min) || 1;
  const pad = range * 0.18;
  const yMin = min - pad;
  const yMax = max + pad;
  const yRange = (yMax - yMin) || 1;

  const xStep = valid.length > 1 ? iw / (valid.length - 1) : 0;
  const coords = valid.map((p, i) => ({
    x: P.left + i * xStep,
    y: P.top + ih - ((p.value - yMin) / yRange) * ih
  }));

  const line = coords.map((c, i) => (i ? 'L' : 'M') + c.x.toFixed(1) + ',' + c.y.toFixed(1)).join(' ');
  const last = coords[coords.length - 1];
  const area = line + ' L' + last.x.toFixed(1) + ',' + (P.top + ih) + ' L' + coords[0].x.toFixed(1) + ',' + (P.top + ih) + ' Z';

  let grid = '';
  for (let i = 0; i <= 4; i += 1) {
    const y = P.top + (ih * i) / 4;
    const val = yMax - (yRange * i) / 4;
    grid += '<line x1="' + P.left + '" y1="' + y.toFixed(1) + '" x2="' + (W - P.right) + '" y2="' + y.toFixed(1) + '" stroke="var(--border)" stroke-width="1"/>';
    grid += '<text x="' + (P.left - 8) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" class="chart-label">' + Math.round(val) + '</text>';
  }

  const dots = coords.map((c) => '<circle cx="' + c.x.toFixed(1) + '" cy="' + c.y.toFixed(1) + '" r="3.5" fill="var(--accent)"/>').join('');
  const lastVal = valid[valid.length - 1].value;
  const lastLabelX = Math.min(last.x, W - P.right - 4);
  const lastLabelAnchor = last.x > W - P.right - 14 ? 'end' : 'start';
  const lastLabel = '<text x="' + lastLabelX.toFixed(1) + '" y="' + (last.y - 9).toFixed(1) + '" text-anchor="' + lastLabelAnchor + '" class="chart-label" font-weight="700">' + lastVal + ' kg</text>';

  let xLabels = '<text x="' + P.left + '" y="' + (H - 8) + '" class="chart-label">' + shortChartDate(valid[0].date) + '</text>';
  if (valid.length > 1) {
    xLabels += '<text x="' + (W - P.right) + '" y="' + (H - 8) + '" text-anchor="end" class="chart-label">' + shortChartDate(valid[valid.length - 1].date) + '</text>';
  }

  container.innerHTML =
    '<svg viewBox="0 0 ' + W + ' ' + H + '" class="chart">' +
    grid +
    '<path d="' + area + '" fill="var(--accent)" opacity="0.12"/>' +
    '<path d="' + line + '" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>' +
    dots + lastLabel + xLabels +
    '</svg>';
}

function shortChartDate(iso) {
  if (!iso) return '';
  const parts = String(iso).split('-').map(Number);
  return parts[1] + '/' + parts[2];
}
