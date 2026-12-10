Layout.mount({ page: 'tasks', title: "Today's Task" }, async (main, ctx) => {
  const { user, isManager, users } = ctx, qs = new URLSearchParams(location.search), today = U.today();
  const st = ctx.st = ctx.st || { uid: user.uid, date: qs.get('date') || today, cat: 'All', opened: false };
  const H0 = 6, H1 = 22, RH = 60; // grid hours & px per hour
  const d = U.parse(st.date), wkStart = U.addDays(st.date, -d.getDay());
  const wk = Array.from({ length: 7 }, (_, i) => U.addDays(wkStart, i));
  const week = await Store.tasks({ uid: st.uid, from: wk[0], to: wk[6] });
  const day = week.filter(t => t.date === st.date), shown = day.filter(t => st.cat === 'All' || t.category === st.cat);
  const total = U.sum(day, U.dur), done = day.filter(t => t.status === 'done').length;

  // lane layout for overlapping tasks
  const lanes = []; const ev = shown.map(t => ({ t, s: U.mins(t.start), e: U.mins(t.end) })).sort((a, b) => a.s - b.s);
  ev.forEach(x => { let l = lanes.findIndex(end => end <= x.s); if (l < 0) { l = lanes.length; lanes.push(0); } lanes[l] = x.e; x.l = l; });
  ev.forEach(x => { x.n = Math.max(...ev.filter(y => y.s < x.e && y.e > x.s).map(y => y.l)) + 1; });

  const hrs = []; for (let h = H0; h <= H1; h++) hrs.push(h);
  const nowM = new Date().getHours() * 60 + new Date().getMinutes();
  main.innerHTML = `
   <div class="row wrap" style="margin-bottom:14px"><h2 style="margin:0;font-size:24px">${U.parse(wk[0]).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} – ${U.parse(wk[6]).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</h2>
    <button class="btn sm g" id="pw">‹</button><button class="btn sm g" id="nw">›</button><button class="btn sm g" id="tdy">Today</button><div class="sp"></div>
    ${isManager ? `<select class="sel" id="emp">${users.map(u => `<option value="${u.uid}" ${u.uid === st.uid ? 'selected' : ''}>${U.esc(u.name)}</option>`).join('')}</select>` : ''}<button class="btn p" id="add">+ Add task</button></div>
   <div class="wk">${wk.map(k => `<button data-d="${k}" class="${k === st.date ? 'on' : ''} ${k === today ? 'td' : ''}"><small>${U.days[U.parse(k).getDay()]}</small><b>${U.parse(k).getDate()}</b><small>${U.hrs(U.sum(week.filter(t => t.date === k), U.dur))}h</small></button>`).join('')}</div>
   <div class="chips">${['All', ...Object.keys(CATS)].map(c => `<button data-c="${c}" class="${st.cat === c ? 'on' : ''}">${c}</button>`).join('')}</div>
   <div class="row wrap" style="margin-bottom:12px;gap:22px"><div><span class="sm mu">Total logged</span><br><b style="font-size:22px">${U.fmtMin(total)}</b></div><div><span class="sm mu">Confirmed</span><br><b style="font-size:22px">${done}/${day.length}</b></div><div class="sm mu">Tip: tap an empty slot to add a task there.</div></div>
   <div class="dv" id="dv" style="height:${(H1 - H0 + 1) * RH}px">
     ${hrs.map(h => `<div class="hr" style="top:${(h - H0) * RH}px"><span>${U.pad(h)}:00</span></div>`).join('')}
     <div id="slots" style="position:absolute;left:62px;right:10px;top:0;bottom:0">
     ${ev.map(({ t, l, n }) => `<div class="blk ${t.status}" data-t="${t.id}" style="top:${(U.mins(t.start) - H0 * 60) * RH / 60}px;height:${Math.max(30, U.dur(t) * RH / 60 - 3)}px;left:${l * 100 / n}%;width:calc(${100 / n}% - 4px);background:${CATS[t.category]}1f;color:var(--tx);border-color:${CATS[t.category]}">
       <b>${U.esc(t.title)}</b><span class="t">${U.t12(t.start)} – ${U.t12(t.end)} · ${U.fmtMin(U.dur(t))}</span><button class="ok" data-ok="${t.id}">${t.status === 'done' ? '✓ Confirmed' : 'Confirm'}</button></div>`).join('')}
     ${st.date === today && nowM >= H0 * 60 && nowM <= (H1 + 1) * 60 ? `<div class="nowl" style="top:${(nowM - H0 * 60) * RH / 60}px;left:-62px;right:-10px"><span>${U.nowHM()}</span></div>` : ''}
     </div></div>`;

  const redo = () => ctx.rerender(), mo = { canPickUser: isManager, users, onSave: redo };
  const goWeek = n => { st.date = U.addDays(st.date, n * 7); redo(); };
  main.querySelector('#pw').onclick = () => goWeek(-1); main.querySelector('#nw').onclick = () => goWeek(1);
  main.querySelector('#tdy').onclick = () => { st.date = today; redo(); };
  main.querySelectorAll('.wk button').forEach(b => b.onclick = () => { st.date = b.dataset.d; redo(); });
  main.querySelectorAll('.chips button').forEach(b => b.onclick = () => { st.cat = b.dataset.c; redo(); });
  const sel = main.querySelector('#emp'); if (sel) sel.onchange = () => { st.uid = sel.value; redo(); };
  main.querySelector('#add').onclick = () => TaskModal.open({ uid: st.uid, date: st.date, ...mo });
  main.querySelectorAll('.blk').forEach(b => b.onclick = async e => {
    const t = day.find(x => x.id === b.dataset.t);
    if (e.target.dataset.ok) { t.status = t.status === 'done' ? 'todo' : 'done'; await Store.saveTask(t); return redo(); }
    TaskModal.open({ task: t, ...mo });
  });
  main.querySelector('#slots').onclick = e => {
    if (e.target.closest('.blk')) return;
    const r = e.currentTarget.getBoundingClientRect();
    const mins = Math.floor(((e.clientY - r.top) / RH + H0) * 60 / 30) * 30;
    TaskModal.open({ uid: st.uid, date: st.date, start: U.hm(mins), ...mo });
  };
  if (!st.opened && qs.get('add')) { st.opened = true; TaskModal.open({ uid: user.uid, date: st.date, ...mo }); }
});
