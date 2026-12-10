Layout.mount({ page: 'attendance', title: 'Attendance' }, async (main, ctx) => {
  const { user, isManager, users } = ctx, today = U.today(), now = new Date();
  const st = ctx.st = ctx.st || { uid: user.uid, y: now.getFullYear(), m: now.getMonth() };
  const emp = ctx.byId[st.uid] || user, yFrom = st.y + '-01-01', yTo = st.y + '-12-31';
  const [att, tasks, teamTasks] = await Promise.all([
    Store.attendance({ uid: emp.uid, from: yFrom, to: yTo }), Store.tasks({ uid: emp.uid, from: yFrom, to: yTo }),
    Store.tasks({ from: st.y + '-' + U.pad(st.m + 1) + '-01', to: st.y + '-' + U.pad(st.m + 1) + '-31' })
  ]);
  // minutes per day = logged tasks (fallback: check-in/out span)
  const mins = {}; tasks.forEach(t => mins[t.date] = (mins[t.date] || 0) + U.dur(t));
  const rec = Object.fromEntries(att.map(a => [a.date, a]));
  att.forEach(a => { if (!mins[a.date] && a.out) mins[a.date] = U.mins(a.out) - U.mins(a.in); });
  const present = new Set([...Object.keys(rec), ...Object.keys(mins)]);
  const vals = Object.values(mins), totalMin = U.sum(vals, v => v), longest = vals.length ? Math.max(...vals) : 0;
  const todayRec = rec[today];
  // best worker this month
  const byEmp = {}; teamTasks.forEach(t => byEmp[t.uid] = (byEmp[t.uid] || 0) + U.dur(t));
  const best = Object.entries(byEmp).sort((a, b) => b[1] - a[1])[0];

  const cell = k => {
    const d = U.parse(k), out = d.getMonth() !== st.m; if (out) return `<td class="out">${d.getDate()}</td>`;
    const mm = mins[k] || 0, cls = [];
    if (U.isWeekend(k)) cls.push('we'); if (present.has(k)) cls.push(mm > 9 * 60 ? 'ot' : 'pr'); else if (k < today && !U.isWeekend(k)) cls.push('ab'); if (k === today) cls.push('td');
    return `<td class="${cls.join(' ')}">${d.getDate()}${mm ? `<small>${U.hrs(mm)}h</small>` : ''}</td>`;
  };
  const heat = mo => { const f = new Date(st.y, mo, 1), n = new Date(st.y, mo + 1, 0).getDate(); let h = ''; for (let i = 0; i < f.getDay(); i++) h += '<i class="o"></i>'; for (let d = 1; d <= n; d++) { const k = st.y + '-' + U.pad(mo + 1) + '-' + U.pad(d), v = (mins[k] || 0) / 60; h += `<i class="${v ? 'l' + (v < 4 ? 1 : v < 7 ? 2 : v < 9 ? 3 : 4) : ''}" title="${k}: ${U.hrs(mins[k] || 0)}h"></i>`; } return h; };
  const keys = U.monthKeys(st.y, st.m);

  main.innerHTML = `
  <div class="row wrap" style="margin-bottom:16px">${isManager ? `<select class="sel" id="emp">${users.map(u => `<option value="${u.uid}" ${u.uid === emp.uid ? 'selected' : ''}>${U.esc(u.name)}</option>`).join('')}</select>` : ''}<div class="sp"></div>
    ${emp.uid === user.uid ? `<span class="sm mu">${todayRec ? 'In ' + U.t12(todayRec.in) + (todayRec.out ? ' · Out ' + U.t12(todayRec.out) : '') : 'Not checked in today'}</span><button class="btn p" id="ci" ${todayRec && todayRec.out ? 'disabled' : ''}>${!todayRec ? 'Check in' : !todayRec.out ? 'Check out' : 'Done for today'}</button>` : ''}</div>
  <div class="prof"><div class="who"><div class="av">${U.initials(emp.name)}</div><b>${U.esc(emp.name)}</b><div class="sm" style="opacity:.8">${U.esc(emp.title || (emp.role === 'manager' ? 'Manager' : 'Employee'))}</div></div>
    <div class="stats"><div>Year total days<b>${present.size}</b><i style="background:#34d399"></i></div><div>Year total hours<b>${Math.round(totalMin / 60)}</b><i style="background:#2dd4bf"></i></div><div>Longest day hours<b>${U.hrs(longest)}</b><i style="background:#818cf8"></i></div><div>Average day hours<b>${present.size ? U.hrs(totalMin / present.size) : 0}</b><i style="background:#f472b6"></i></div></div></div>
  <div class="grid" style="grid-template-columns:1fr 1.15fr;align-items:start">
    <div class="card"><div class="mh"><button id="pm">‹</button><div><div class="sm mu" style="font-weight:400;text-align:center">Attendance of</div>${U.months[st.m]} ${st.y}</div><button id="nx">›</button></div>
      <table class="acal"><tr>${U.days.map(d => `<th>${d[0]}</th>`).join('')}</tr>${[0, 1, 2, 3, 4, 5].map(r => '<tr>' + keys.slice(r * 7, r * 7 + 7).map(cell).join('') + '</tr>').join('')}</table>
      <div class="row wrap sm mu" style="margin-top:12px;gap:14px"><span><i style="display:inline-block;width:10px;height:10px;background:#aab0f5;border-radius:3px"></i> Present</span><span><i style="display:inline-block;width:10px;height:10px;background:#e6bfa5;border-radius:3px"></i> Over 9h</span><span><i style="display:inline-block;width:10px;height:10px;background:#f77fb0;border-radius:3px"></i> Absent</span></div></div>
    <div class="heat">${U.months.map((n, i) => `<div class="hm" data-m="${i}">${n.slice(0, 3)}<div class="c">${heat(i)}</div></div>`).join('')}</div>
  </div>
  <div class="grid g2" style="margin-top:18px">
    <div class="card"><h3>This month</h3><div class="row" style="gap:26px"><div><div class="sm mu">Days present</div><b style="font-size:24px">${keys.filter(k => U.parse(k).getMonth() === st.m && present.has(k)).length}</b></div><div><div class="sm mu">Hours</div><b style="font-size:24px">${U.hrs(U.sum(keys.filter(k => U.parse(k).getMonth() === st.m), k => mins[k] || 0))}</b></div><div><div class="sm mu">Absent</div><b style="font-size:24px">${keys.filter(k => U.parse(k).getMonth() === st.m && k < today && !U.isWeekend(k) && !present.has(k)).length}</b></div></div></div>
    <div class="card badge"><div class="w">🏅</div><div><div class="sm mu">Best hard worker · ${U.months[st.m]}</div>${best && ctx.byId[best[0]] ? `<b style="font-size:18px">${U.esc(ctx.byId[best[0]].name)}</b><div class="sm mu">${U.hrs(best[1])} hours logged</div>` : '<div class="mu">No data yet</div>'}</div></div>
  </div>`;
  const redo = () => ctx.rerender();
  main.querySelector('#pm').onclick = () => { st.m--; if (st.m < 0) { st.m = 11; st.y--; } redo(); };
  main.querySelector('#nx').onclick = () => { st.m++; if (st.m > 11) { st.m = 0; st.y++; } redo(); };
  main.querySelectorAll('.hm').forEach(h => h.onclick = () => { st.m = +h.dataset.m; redo(); });
  const sel = main.querySelector('#emp'); if (sel) sel.onchange = () => { st.uid = sel.value; redo(); };
  const ci = main.querySelector('#ci'); if (ci) ci.onclick = async () => { if (!todayRec) await Store.checkIn(user.uid); else await Store.checkOut(user.uid); redo(); };
});
