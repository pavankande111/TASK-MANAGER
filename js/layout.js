const ICONS = {
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  attendance: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/><path d="M16 3l2 2 3-3" opacity=".0"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  tasks: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 9l2 2 4-4M8 16h8"/>',
  analytics: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  bell: '<path d="M6 9a6 6 0 0112 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 004 0"/>',
  out: '<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>'
};
const NAV = [['dashboard', 'Dashboard', 'dashboard.html'], ['attendance', 'Attendance', 'attendance.html'], ['calendar', 'Work Calendar', 'calendar.html'], ['tasks', "Today's Task", 'tasks.html'], ['analytics', 'Analyses', 'analytics.html']];
const svg = n => `<svg viewBox="0 0 24 24">${ICONS[n]}</svg>`;

const Layout = {
  toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); },
  modal(html, cls = 'modal') {
    const o = document.createElement('div'); o.className = 'ov'; o.innerHTML = `<div class="${cls}">${html}</div>`;
    const close = () => o.remove(); o.addEventListener('mousedown', e => { if (e.target === o) close(); });
    document.body.appendChild(o); return { el: o.firstChild, close };
  },
  miniCal(y, m, { marks = new Set(), selected = '' } = {}) {
    const keys = U.monthKeys(y, m), today = U.today();
    let h = '<table class="mini"><tr>' + 'SMTWTFS'.split('').map(d => `<th>${d}</th>`).join('') + '</tr>';
    keys.forEach((k, i) => {
      if (i % 7 === 0) h += '<tr>';
      const d = U.parse(k), cls = [d.getMonth() !== m ? 'out' : '', k === today ? 'today' : '', k === selected ? 'sel' : ''].join(' ');
      h += `<td class="${cls}"><button data-d="${k}" class="${marks.has(k) ? 'm' : ''}">${d.getDate()}</button></td>`;
      if (i % 7 === 6) h += '</tr>';
    });
    return h + '</table>';
  },
  async mount({ page, title }, render) {
    const user = await Auth.require();
    document.documentElement.dataset.theme = localStorage.getItem('tm_theme') || 'light';
    const isManager = user.role === 'manager';
    const app = document.getElementById('app');
    const av = u => `<div class="av" ${u.photo ? `style="background-image:url('${U.esc(u.photo)}')"` : ''}>${u.photo ? '' : U.initials(u.name)}</div>`;
    app.innerHTML = `<div class="shell">
      <aside class="side"><div class="logo">W</div>
        <nav class="nav">${NAV.map(([k, l, h]) => `<a href="${h}" class="${k === page ? 'on' : ''}" aria-label="${l}">${svg(k)}<span>${l}</span></a>`).join('')}</nav>
        <button class="out" id="lo" aria-label="Log out">${svg('out')}</button></aside>
      <main class="main">
        <div class="top"><h2>${title}</h2><div class="sp"></div>
          <div class="pill" id="th"><button data-t="light">Light</button><button data-t="dark">Dark</button></div>
          <a class="btn p" href="tasks.html?add=1">+ Add new task</a>
          <div class="user">${av(user)}<span>${U.esc(user.name)} · ${isManager ? 'Manager' : 'Employee'}</span></div>
        </div>
        <div id="page"></div></main></div>`;
    const setTh = t => { document.documentElement.dataset.theme = t; localStorage.setItem('tm_theme', t); app.querySelectorAll('#th button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); };
    app.querySelectorAll('#th button').forEach(b => b.onclick = () => setTh(b.dataset.t)); setTh(document.documentElement.dataset.theme);
    document.getElementById('lo').onclick = () => Auth.logout();
    const users = await Store.users();
    const ctx = { user, users, isManager, av, byId: Object.fromEntries(users.map(u => [u.uid, u])) };
    const main = document.getElementById('page');
    ctx.rerender = () => render(main, ctx);
    try { await render(main, ctx); } catch (e) { console.error(e); main.innerHTML = `<div class="empty">Something went wrong: ${U.esc(e.message)}</div>`; }
  }
};
