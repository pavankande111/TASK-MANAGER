// Tiny dependency-free SVG charts
const Charts = {
  bar(data, { h = 190, color = '#6a5cf3', unit = 'h', W = 600 } = {}) {
    const pad = 28, n = data.length || 1, max = Math.max(1, ...data.map(d => d.value));
    const top = Math.ceil(max), bw = (W - pad) / n;
    let s = `<svg viewBox="0 0 ${W} ${h}" class="chart" preserveAspectRatio="xMidYMid meet">`;
    for (let i = 0; i <= 4; i++) { const y = 10 + (h - 40) * i / 4; s += `<line x1="${pad}" x2="${W}" y1="${y}" y2="${y}" stroke="var(--bd)"/><text x="0" y="${y + 4}" class="ct">${Math.round(top * (1 - i / 4))}</text>`; }
    data.forEach((d, i) => {
      const bh = (h - 40) * d.value / top, x = pad + i * bw + bw * .2, w = bw * .6;
      s += `<rect x="${x}" y="${10 + (h - 40) - bh}" width="${w}" height="${Math.max(bh, 0)}" rx="5" fill="${d.color || color}"><title>${U.esc(d.label)}: ${d.value}${unit}</title></rect>`;
      if (n <= 16 || i % Math.ceil(n / 12) === 0) s += `<text x="${x + w / 2}" y="${h - 8}" text-anchor="middle" class="ct">${U.esc(d.label)}</text>`;
    });
    return s + '</svg>';
  },
  line(data, { h = 190, color = '#6a5cf3' } = {}) {
    const W = 600, pad = 28, n = data.length, max = Math.max(1, ...data.map(d => d.value)), top = Math.ceil(max);
    const px = i => pad + (n < 2 ? (W - pad) / 2 : i * (W - pad - 10) / (n - 1)), py = v => 10 + (h - 40) * (1 - v / top);
    let s = `<svg viewBox="0 0 ${W} ${h}" class="chart">`;
    for (let i = 0; i <= 4; i++) { const y = 10 + (h - 40) * i / 4; s += `<line x1="${pad}" x2="${W}" y1="${y}" y2="${y}" stroke="var(--bd)"/><text x="0" y="${y + 4}" class="ct">${Math.round(top * (1 - i / 4))}</text>`; }
    if (n) {
      const pts = data.map((d, i) => `${px(i)},${py(d.value)}`).join(' ');
      s += `<polygon points="${px(0)},${py(0)} ${pts} ${px(n - 1)},${py(0)}" fill="${color}" opacity=".12"/><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
      data.forEach((d, i) => { s += `<circle cx="${px(i)}" cy="${py(d.value)}" r="4" fill="#fff" stroke="${color}" stroke-width="2.5"><title>${U.esc(d.label)}: ${d.value}h</title></circle>`; if (n <= 12 || i % Math.ceil(n / 10) === 0) s += `<text x="${px(i)}" y="${h - 8}" text-anchor="middle" class="ct">${U.esc(d.label)}</text>`; });
    }
    return s + '</svg>';
  },
  donut(data, { size = 170, center = '' } = {}) {
    const total = U.sum(data, d => d.value) || 1, r = 62, c = 2 * Math.PI * r;
    let off = 0, s = `<svg viewBox="0 0 170 170" width="${size}" height="${size}" class="chart-d"><circle cx="85" cy="85" r="${r}" fill="none" stroke="var(--bd)" stroke-width="22"/>`;
    data.forEach(d => { const len = c * d.value / total; s += `<circle cx="85" cy="85" r="${r}" fill="none" stroke="${d.color}" stroke-width="22" stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-off}" transform="rotate(-90 85 85)"><title>${U.esc(d.label)}: ${d.value}h</title></circle>`; off += len; });
    return s + `<text x="85" y="90" text-anchor="middle" class="cd">${center}</text></svg>`;
  },
  ring(pct, color = '#6a5cf3', size = 74) {
    pct = Math.max(0, Math.min(100, Math.round(pct)));
    const r = 30, c = 2 * Math.PI * r;
    return `<svg viewBox="0 0 80 80" width="${size}" height="${size}"><circle cx="40" cy="40" r="${r}" fill="none" stroke="var(--bd)" stroke-width="8"/><circle cx="40" cy="40" r="${r}" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${c * pct / 100} ${c}" transform="rotate(-90 40 40)"/><text x="40" y="45" text-anchor="middle" font-size="16" font-weight="700" fill="var(--tx)">${pct}%</text></svg>`;
  }
};
