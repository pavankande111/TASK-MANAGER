Layout.mount({ page: 'dashboard', title: 'Dashboard' }, async (main, ctx) => {
  const { user, isManager, byId } = ctx, today = U.today(), wkFrom = U.addDays(today, -6);
  const [tasks, att, allAtt] = await Promise.all([
    Store.tasks({ uid: user.uid, from: U.addDays(today, -35), to: U.addDays(today, 35) }),
    Store.attendance({ uid: user.uid, from: U.addDays(today, -35), to: today }),
    isManager ? Store.attendance({ from: today, to: today }) : []
  ]);
  const tt = tasks.filter(t => t.date === today), todayAtt = att.find(a => a.date === today);
  const dayMin = tt.reduce((s, t) => s + U.dur(t), 0), done = tt.filter(t => t.status === 'done').length;
  const weekMin = U.sum(tasks.filter(t => t.date >= wkFrom && t.date <= today), U.dur);
  const target = TM_CONFIG.weeklyTargetHours, weekPct = weekMin / 60 / target * 100, taskPct = tt.length ? done / tt.length * 100 : 0;
  const first = user.name.split(' ')[0];

  const notes = [];
  if (!todayAtt) notes.push(['⏰', "You haven't checked in today", 'Tap Check in to start your day']);
  else if (!todayAtt.out) notes.push(['🟢', 'Checked in at ' + U.t12(todayAtt.in), "Don't forget to check out"]);
  if (!tt.length) notes.push(['📝', 'No tasks logged today', 'Add what you are working on']);
  const pend = tt.filter(t => t.status !== 'done').length; if (pend) notes.push(['⏳', pend + ' task' + (pend > 1 ? 's' : '') + ' not confirmed yet', 'Mark them done when finished']);
  if (isManager) { const n = ctx.users.length - allAtt.length; if (n > 0) notes.push(['👥', n + ' team members not checked in', 'See the team card below']); }
  if (!notes.length) notes.push(['✅', "You're all caught up", 'Nice work today']);

  const days = []; for (let i = 6; i >= 0; i--) { const d = U.addDays(today, -i); days.push({ label: U.days[U.parse(d).getDay()], value: U.hrs(U.sum(tasks.filter(t => t.date === d), U.dur)) }); }
  const marks = new Set(tasks.map(t => t.date)), now = new Date();

  main.innerHTML = `
  <div class="grid g-hero">
    <div><h1 class="hero">Hi, ${U.esc(first)}!<br>What are your plans for today?</h1><p class="sub">${U.parse(today).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}. Log your tasks and hours here — your manager sees the totals in Analyses.</p>
      <div class="row wrap"><button class="btn p" id="ci">${!todayAtt ? 'Check in' : !todayAtt.out ? 'Check out' : 'Checked out ✓'}</button><a class="btn o" href="tasks.html?add=1">+ Add task</a></div></div>
    <div class="card stat pu"><span class="l">Hours today</span><span class="v">${U.fmtMin(dayMin)}</span><span class="n">${tt.length} task${tt.length === 1 ? '' : 's'} logged</span></div>
    <div class="card stat"><span class="l">Tasks done</span><span class="v">${done}/${tt.length}</span><span class="n">${todayAtt ? 'In ' + U.t12(todayAtt.in) + (todayAtt.out ? ' · Out ' + U.t12(todayAtt.out) : ' · working') : 'Not checked in'}</span></div>
    <div class="card stat"><span class="l">Last 7 days</span><span class="v">${U.hrs(weekMin)}h</span><span class="n">Target ${target}h / week</span></div>
  </div>
  <div class="grid g3" style="margin-bottom:18px">
    <div class="card"><h3>Notifications</h3>${notes.map(n => `<div class="item"><div class="ic">${n[0]}</div><div><b>${n[1]}</b><span>${n[2]}</span></div></div>`).join('')}</div>
    <div class="card"><h3>Today's tasks <a class="tag" href="tasks.html">Open</a></h3>${tt.length ? tt.slice(0, 5).map(t => `<div class="item"><div class="ic" style="background:${CATS[t.category]}22;color:${CATS[t.category]}">●</div><div class="sp"><b>${U.esc(t.title)}</b><span>${U.t12(t.start)} – ${U.t12(t.end)} · ${U.fmtMin(U.dur(t))}</span></div>${t.status === 'done' ? '<span class="tag ok">Done</span>' : '<span class="tag warn">Pending</span>'}</div>`).join('') : '<div class="empty">No tasks yet today.<br><a class="tag" href="tasks.html?add=1">Add your first task</a></div>'}</div>
    <div class="card"><h3><span id="mt"></span><span><button class="btn sm g" id="pm">‹</button> <button class="btn sm g" id="nx">›</button></span></h3><div id="mc"></div></div>
  </div>
  <div class="grid g3" style="align-items:start">
    <div class="card" style="grid-column:span 2"><h3>Hours — last 7 days <small>${U.hrs(weekMin)}h total</small></h3>${Charts.bar(days)}</div>
    <div class="grid" style="grid-template-columns:1fr 1fr;align-content:start">
      <div class="card" style="text-align:center"><div class="sm mu" style="margin-bottom:6px">Tasks done today</div>${Charts.ring(taskPct, '#10b981')}<div class="sm mu" style="margin-top:6px">${done} of ${tt.length}</div></div>
      <div class="card" style="text-align:center"><div class="sm mu" style="margin-bottom:6px">Weekly target</div>${Charts.ring(weekPct, '#6a5cf3')}<div class="sm mu" style="margin-top:6px">${U.hrs(weekMin)} / ${target}h</div></div>
      ${isManager ? `<div class="card" style="grid-column:1/-1"><h3>Team today <small>${allAtt.length}/${ctx.users.length} in</small></h3>${ctx.users.map(u => { const a = allAtt.find(x => x.uid === u.uid); return `<div class="row" style="padding:5px 0"><div class="av">${U.initials(u.name)}</div><span class="sp">${U.esc(u.name)}</span>${a ? `<span class="tag ${a.out ? '' : 'ok'}">${a.out ? 'Out ' + U.t12(a.out) : 'In ' + U.t12(a.in)}</span>` : '<span class="tag bad">Absent</span>'}</div>`; }).join('')}</div>` : ''}
    </div>
  </div>`;

  let cy = now.getFullYear(), cm = now.getMonth();
  const drawCal = () => { main.querySelector('#mt').textContent = U.months[cm] + ' ' + cy; main.querySelector('#mc').innerHTML = Layout.miniCal(cy, cm, { marks, selected: today }); main.querySelectorAll('#mc button').forEach(b => b.onclick = () => location.href = 'tasks.html?date=' + b.dataset.d); };
  main.querySelector('#pm').onclick = () => { cm--; if (cm < 0) { cm = 11; cy--; } drawCal(); };
  main.querySelector('#nx').onclick = () => { cm++; if (cm > 11) { cm = 0; cy++; } drawCal(); }; drawCal();
  main.querySelector('#ci').onclick = async () => {
    if (!todayAtt) { await Store.checkIn(user.uid); Layout.toast('Checked in at ' + U.t12(U.nowHM())); }
    else if (!todayAtt.out) { await Store.checkOut(user.uid); Layout.toast('Checked out. Good work today!'); } else return;
    ctx.rerender();
  };
});
