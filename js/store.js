// Data layer. Same API for demo mode (localStorage) and live mode (Firebase Realtime Database).
const Store = (() => {
  const cfg = window.TM_CONFIG, live = !!(cfg.firebase && cfg.firebase.enabled);
  const id8 = () => Math.random().toString(36).slice(2, 10);
  const ls = { get: k => JSON.parse(localStorage.getItem(k) || '[]'), set: (k, v) => localStorage.setItem(k, JSON.stringify(v)) };
  const inR = (d, f, t) => (!f || d >= f) && (!t || d <= t);

  // ---------- Firebase loader ----------
  const loadScript = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Failed to load ' + src)); document.head.appendChild(s); });
  const FB = live ? (async () => {
    const v = '10.12.2';
    for (const m of ['app', 'auth', 'database']) await loadScript(`https://www.gstatic.com/firebasejs/${v}/firebase-${m}-compat.js`);
    firebase.initializeApp(cfg.firebase.config);
    return { auth: firebase.auth(), db: firebase.database() };
  })() : null;
  // Realtime Database helpers: data lives at /<collection>/<id>
  const fbAll = async (n, uid) => { const { db } = await FB; const r = db.ref(n); const snap = await (uid ? r.orderByChild('uid').equalTo(uid) : r).once('value'); return Object.values(snap.val() || {}); };
  const fbSet = async (n, o) => { const { db } = await FB; await db.ref(n + '/' + (o.id || o.uid)).set(JSON.parse(JSON.stringify(o))); };
  const fbDel = async (n, id) => { const { db } = await FB; await db.ref(n + '/' + id).remove(); };

  // ---------- Demo seed ----------
  function seed() {
    if (localStorage.getItem('tm_seeded')) return;
    const users = [
      { uid: 'u_mgr', name: 'Anita Rao', email: 'anita@demo.co', role: 'manager', title: 'Operations Manager' },
      { uid: 'u_1', name: 'Rahul Sharma', email: 'rahul@demo.co', role: 'employee', title: 'Developer' },
      { uid: 'u_2', name: 'Priya Nair', email: 'priya@demo.co', role: 'employee', title: 'Designer' },
      { uid: 'u_3', name: 'Karan Mehta', email: 'karan@demo.co', role: 'employee', title: 'Support Lead' },
      { uid: 'u_4', name: 'Sneha Iyer', email: 'sneha@demo.co', role: 'employee', title: 'Accounts' },
      { uid: 'u_5', name: 'Vikram Singh', email: 'vikram@demo.co', role: 'employee', title: 'Developer' }
    ];
    let s = 42; const rnd = () => (s = (s * 16807) % 2147483647, (s - 1) / 2147483646);
    const tpl = { u_mgr: ['Meeting', 'Admin'], u_1: ['Development', 'Meeting'], u_2: ['Design', 'Meeting'], u_3: ['Support', 'Admin'], u_4: ['Admin', 'Meeting'], u_5: ['Development', 'Support'] };
    const names = { Development: ['Build feature module', 'Fix reported bugs', 'Code review', 'API integration'], Meeting: ['Team stand-up', 'Client call', 'Sprint planning', 'Review meeting'], Support: ['Customer tickets', 'Issue follow-ups', 'Escalation handling'], Design: ['Landing page mockups', 'Icon set', 'Design review'], Admin: ['Reports & invoices', 'Documentation', 'Inventory update'] };
    const tasks = [], att = [], today = U.today();
    users.forEach(u => {
      for (let i = 70; i >= 1; i--) {
        const d = U.addDays(today, -i); if (U.isWeekend(d) || rnd() < .07) continue;
        let t = 9 * 60 + Math.floor(rnd() * 4) * 15; const first = t; const n = 3 + Math.floor(rnd() * 2);
        for (let j = 0; j < n; j++) {
          const cat = tpl[u.uid][Math.floor(rnd() * 2)], len = 60 + Math.floor(rnd() * 5) * 30;
          if (t >= 12 * 60 && t < 13 * 60) t = 13 * 60;
          tasks.push({ id: id8(), uid: u.uid, date: d, title: names[cat][Math.floor(rnd() * names[cat].length)], category: cat, start: U.hm(t), end: U.hm(t + len), status: 'done', notes: '' });
          t += len + (rnd() < .3 ? 15 : 0);
        }
        att.push({ id: u.uid + '_' + d, uid: u.uid, date: d, in: U.hm(first), out: U.hm(t) });
      }
    });
    ls.set('tm_users', users); ls.set('tm_tasks', tasks); ls.set('tm_att', att); localStorage.setItem('tm_seeded', '1');
  }
  if (!live) seed();

  const api = {
    live, FB,
    async users() { return live ? fbAll('users') : ls.get('tm_users'); },
    async user(uid) { return (await api.users()).find(u => u.uid === uid) || null; },
    async upsertUser(u) { if (live) { const old = (await api.users()).find(x => x.uid === u.uid); await fbSet('users', { ...old, ...u }); } else { const a = ls.get('tm_users'), i = a.findIndex(x => x.uid === u.uid); i < 0 ? a.push(u) : a[i] = { ...a[i], ...u }; ls.set('tm_users', a); } return u; },
    async tasks({ uid, from, to } = {}) {
      let a;
      if (live) a = await fbAll('tasks', uid);
      else { a = ls.get('tm_tasks'); if (uid) a = a.filter(t => t.uid === uid); }
      return a.filter(t => inR(t.date, from, to)).sort((x, y) => (x.date + x.start).localeCompare(y.date + y.start));
    },
    async saveTask(t) { t.id = t.id || id8(); if (live) await fbSet('tasks', t); else { const a = ls.get('tm_tasks'), i = a.findIndex(x => x.id === t.id); i < 0 ? a.push(t) : a[i] = t; ls.set('tm_tasks', a); } return t; },
    async delTask(id) { if (live) await fbDel('tasks', id); else ls.set('tm_tasks', ls.get('tm_tasks').filter(t => t.id !== id)); },
    async attendance({ uid, from, to } = {}) {
      let a;
      if (live) a = await fbAll('attendance', uid);
      else { a = ls.get('tm_att'); if (uid) a = a.filter(r => r.uid === uid); }
      return a.filter(r => inR(r.date, from, to));
    },
    async saveAtt(r) { if (live) await fbSet('attendance', r); else { const a = ls.get('tm_att'), i = a.findIndex(x => x.id === r.id); i < 0 ? a.push(r) : a[i] = r; ls.set('tm_att', a); } return r; },
    async todayAtt(uid) { const d = U.today(); return (await api.attendance({ uid, from: d, to: d }))[0] || null; },
    async checkIn(uid) { const d = U.today(); return api.saveAtt({ id: uid + '_' + d, uid, date: d, in: U.nowHM(), out: null }); },
    async checkOut(uid) { const r = await api.todayAtt(uid); if (!r) return null; r.out = U.nowHM(); return api.saveAtt(r); },
    resetDemo() { ['tm_users', 'tm_tasks', 'tm_att', 'tm_seeded', 'tm_session'].forEach(k => localStorage.removeItem(k)); }
  };
  return api;
})();
