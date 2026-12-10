Layout.mount({ page: 'analytics', title: 'Analyses' }, async (main, ctx) => {
  const { user, isManager, users } = ctx, today = U.today();
  const st = ctx.st = ctx.st || { range: 30, uid: isManager ? 'all' : user.uid };
  const from = U.addDays(today, -(st.range - 1));
  const uidQ = st.uid === 'all' ? undefined : st.uid;
  const [tasks, att] = await Promise.all([Store.tasks({ uid: uidQ, from, to: today }), Store.attendance({ uid: uidQ, from, to: today })]);
  const nEmp = st.uid === 'all' ? users.length : 1;
  const totalMin = U.sum(tasks, U.dur), doneN = tasks.filter(t => t.status === 'done').length;
  const attDays = new Set(att.map(a => a.uid + a.date)).size;

  // hours per day
  const perDay = []; const step = st.range > 31 ? 7 : 1;
  for (let i = st.range - 1; i >= 0; i -= step) {
    let min = 0; for (let j = 0; j < step && i - j >= 0; j++) { const k = U.addDays(today, -(i - j)); min += U.sum(tasks.filter(t => t.date === k), U.dur); }
    const k = U.addDays(today, -i), dd = U.parse(k);
    perDay.push({ label: step > 1 ? dd.getDate() + '/' + (dd.getMonth() + 1) : st.range <= 7 ? U.days[dd.getDay()] : String(dd.getDate()), value: U.hrs(min) });
  }
  const catMap = {}; tasks.forEach(t => catMap[t.category] = (catMap[t.category] || 0) + U.dur(t));
  const cats = Object.entries(catMap).sort((a, b) => b[1] - a[1]).map(([c, m]) => ({ label: c, value: U.hrs(m), color: CATS[c] || CATS.Other }));
  const dow = U.days.map((d, i) => { const ts = tasks.filter(t => U.parse(t.date).getDay() === i); return { label: d, value: U.hrs(U.sum(ts, U.dur)) }; });
  const board = users.map(u => { const ts = tasks.filter(t => t.uid === u.uid), m = U.sum(ts, U.dur), dys = new Set(ts.map(t => t.date)).size, dn = ts.filter(t => t.status === 'done').length; return { u, m, dys, n: ts.length, dn }; }).sort((a, b) => b.m - a.m);
  const maxM = Math.max(1, ...board.map(b => b.m));

  main.innerHTML = `
  <div class="row wrap" style="margin-bottom:16px"><h1 class="hero" style="font-size:26px;margin:0">${st.uid === 'all' ? 'Team analytics' : 'Analytics · ' + U.esc((ctx.byId[st.uid] || user).name)}</h1><div class="sp"></div>
    ${isManager ? `<select class="sel" id="emp"><option value="all">Whole team</option>${users.map(u => `<option value="${u.uid}" ${u.uid === st.uid ? 'selected' : ''}>${U.esc(u.name)}</option>`).join('')}</select>` : ''}
    <div class="pill" id="rg">${[7, 30, 90].map(r => `<button data-r="${r}" class="${st.range === r ? 'on' : ''}">${r} days</button>`).join('')}</div></div>
  <div class="grid g4" style="margin-bottom:18px">
    <div class="card stat pu"><span class="l">Total hours</span><span class="v">${Math.round(totalMin / 60)}h</span><span class="n">last ${st.range} days</span></div>
    <div class="card stat"><span class="l">Avg hours / present day</span><span class="v">${attDays ? U.hrs(totalMin / attDays) : 0}h</span><span class="n">${attDays} attendance days</span></div>
    <div class="card stat"><span class="l">Tasks completed</span><span class="v">${tasks.length ? Math.round(doneN / tasks.length * 100) : 0}%</span><span class="n">${doneN} of ${tasks.length} tasks</span></div>
    <div class="card stat"><span class="l">Avg attendance</span><span class="v">${Math.min(100, Math.round(attDays / Math.max(1, nEmp * workdays(from, today)) * 100))}%</span><span class="n">${nEmp} ${nEmp === 1 ? 'person' : 'people'}</span></div>
  </div>
  <div class="grid g3" style="margin-bottom:18px">
    <div class="card" style="grid-column:span 2"><h3>Hours worked ${step > 1 ? '<small>per week</small>' : '<small>per day</small>'}</h3>${Charts.bar(perDay)}</div>
    <div class="card"><h3>Hours by category</h3>${cats.length ? `<div class="row wrap" style="justify-content:center">${Charts.donut(cats, { size: 140, center: Math.round(totalMin / 60) + 'h' })}<div class="legend">${cats.map(c => `<div><i style="background:${c.color}"></i>${c.label} · ${c.value}h</div>`).join('')}</div></div>` : '<div class="empty">No data</div>'}</div>
  </div>
  <div class="grid g3" style="margin-bottom:18px">
    <div class="card"><h3>Busiest weekdays</h3>${Charts.bar(dow, { color: '#8d82f7', h: 190, W: 320 })}</div>
    <div class="card" style="grid-column:span 2"><h3>Trend</h3>${Charts.line(perDay)}</div>
  </div>
  ${isManager && st.uid === 'all' ? `<div class="card"><h3>Employee leaderboard <small>last ${st.range} days</small></h3><table class="tbl"><tr><th>#</th><th>Employee</th><th>Hours</th><th style="width:30%"></th><th>Days</th><th>Tasks</th><th>Done</th></tr>
   ${board.map((b, i) => `<tr><td>${i + 1}</td><td><div class="row"><div class="av">${U.initials(b.u.name)}</div>${U.esc(b.u.name)}</div></td><td><b>${U.hrs(b.m)}h</b></td><td><div class="bar"><i style="width:${b.m / maxM * 100}%"></i></div></td><td>${b.dys}</td><td>${b.n}</td><td>${b.n ? Math.round(b.dn / b.n * 100) : 0}%</td></tr>`).join('')}</table></div>` : ''}`;

  function workdays(a, b) { let n = 0; for (let k = a; k <= b; k = U.addDays(k, 1)) if (!U.isWeekend(k)) n++; return n; }
  main.querySelectorAll('#rg button').forEach(b => b.onclick = () => { st.range = +b.dataset.r; ctx.rerender(); });
  const sel = main.querySelector('#emp'); if (sel) sel.onchange = () => { st.uid = sel.value; ctx.rerender(); };
});
