const U = {
  pad: n => String(n).padStart(2, '0'),
  key(d) { return d.getFullYear() + '-' + U.pad(d.getMonth() + 1) + '-' + U.pad(d.getDate()); },
  parse(k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); },
  today() { return U.key(new Date()); },
  addDays(k, n) { const d = U.parse(k); d.setDate(d.getDate() + n); return U.key(d); },
  mins(t) { const [h, m] = t.split(':').map(Number); return h * 60 + m; },
  hm(m) { return U.pad(Math.floor(m / 60)) + ':' + U.pad(m % 60); },
  nowHM() { const d = new Date(); return U.pad(d.getHours()) + ':' + U.pad(d.getMinutes()); },
  dur(t) { return Math.max(0, U.mins(t.end) - U.mins(t.start)); },
  fmtMin(min) { const h = Math.floor(min / 60), m = Math.round(min % 60); return m ? `${h}h ${m}m` : `${h}h`; },
  hrs(min) { return Math.round(min / 6) / 10; },
  t12(t) { let [h, m] = t.split(':').map(Number); const ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12; return h + ':' + U.pad(m) + ap; },
  months: ['January','February','March','April','May','June','July','August','September','October','November','December'],
  days: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],
  monthKeys(y, m) { const f = new Date(y, m, 1); const s = new Date(y, m, 1 - f.getDay()); const out = []; for (let i = 0; i < 42; i++) out.push(U.key(new Date(s.getFullYear(), s.getMonth(), s.getDate() + i))); return out; },
  esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); },
  initials(n) { return (n || '?').split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase(); },
  sum(a, f) { return a.reduce((s, x) => s + f(x), 0); },
  isWeekend(k) { const d = U.parse(k).getDay(); return d === 0 || d === 6; }
};
const CATS = {
  Development: '#6a5cf3', Meeting: '#f59e0b', Support: '#10b981', Design: '#ec4899', Admin: '#3b82f6', Other: '#8a88a6'
};
