Layout.mount({ page: 'calendar', title: 'Work Calendar' }, async (main, ctx) => {
  const { user, isManager, users } = ctx, now = new Date(), today = U.today();
  const st = ctx.st = ctx.st || { uid: user.uid, y: now.getFullYear(), m: now.getMonth(), q: '', off: new Set() };
  const keys = U.monthKeys(st.y, st.m);
  const all = await Store.tasks({ uid: st.uid, from: keys[0], to: keys[41] });
  const vis = all.filter(t => !st.off.has(t.category) && (!st.q || t.title.toLowerCase().includes(st.q.toLowerCase())));
  const by = {}; vis.forEach(t => (by[t.date] = by[t.date] || []).push(t));
  const marks = new Set(Object.keys(by));
  const col = c => CATS[c] || CATS.Other;

  main.innerHTML = `<div class="cal">
   <div class="lp">
     ${isManager ? `<select class="sel" id="emp" style="width:100%">${users.map(u => `<option value="${u.uid}" ${u.uid === st.uid ? 'selected' : ''}>${U.esc(u.name)}</option>`).join('')}</select>` : `<div class="row"><div class="av">${U.initials(user.name)}</div><b>${U.esc(user.name)}</b></div>`}
     <button class="btn o" id="add" style="width:100%">+ Add Task</button>
     <div><div class="mh"><button id="mp">‹</button><span>${U.months[st.m]} ${st.y}</span><button id="mn">›</button></div>${Layout.miniCal(st.y, st.m, { marks, selected: today })}</div>
     <div><b style="font-size:15px">Categories</b><div style="margin-top:6px">${Object.keys(CATS).map(c => `<label class="chk"><input type="checkbox" data-c="${c}" ${st.off.has(c) ? '' : 'checked'} style="accent-color:${CATS[c]}">${c}</label>`).join('')}</div></div>
   </div>
   <div>
     <div class="row wrap" style="margin-bottom:14px"><h2 style="margin:0;font-size:24px">${U.months[st.m]} ${st.y}</h2><button class="btn sm g" id="p2">‹</button><button class="btn sm g" id="n2">›</button><button class="btn sm g" id="td">Today</button><div class="sp"></div><input class="search" id="q" placeholder="Find tasks…" value="${U.esc(st.q)}"></div>
     <div class="mgrid">${U.days.map(d => `<div class="hd">${d}</div>`).join('')}${keys.map(k => {
       const d = U.parse(k), ts = by[k] || [], hrs = U.sum(ts, U.dur);
       return `<div class="dc ${d.getMonth() !== st.m ? 'out' : ''} ${k === today ? 'td' : ''}" data-d="${k}"><span class="n">${d.getDate()}</span>${hrs ? `<span class="sm mu" style="float:right">${U.hrs(hrs)}h</span>` : ''}
        ${ts.slice(0, 3).map(t => `<button class="chip" data-t="${t.id}" style="background:${col(t.category)}22;color:${col(t.category)}" title="${U.esc(t.title)}">${U.t12(t.start)} ${U.esc(t.title)}</button>`).join('')}${ts.length > 3 ? `<div class="more">+${ts.length - 3} more</div>` : ''}</div>`;
     }).join('')}</div>
   </div></div>`;

  const redo = () => ctx.rerender();
  const shift = n => { st.m += n; if (st.m < 0) { st.m = 11; st.y--; } if (st.m > 11) { st.m = 0; st.y++; } redo(); };
  main.querySelector('#mp').onclick = main.querySelector('#p2').onclick = () => shift(-1);
  main.querySelector('#mn').onclick = main.querySelector('#n2').onclick = () => shift(1);
  main.querySelector('#td').onclick = () => { st.y = now.getFullYear(); st.m = now.getMonth(); redo(); };
  const sel = main.querySelector('#emp'); if (sel) sel.onchange = () => { st.uid = sel.value; redo(); };
  const q = main.querySelector('#q'); q.oninput = () => { st.q = q.value; clearTimeout(ctx.qt); ctx.qt = setTimeout(() => { redo(); setTimeout(() => { const n = main.querySelector('#q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 0); }, 250); };
  main.querySelectorAll('[data-c]').forEach(c => c.onchange = () => { c.checked ? st.off.delete(c.dataset.c) : st.off.add(c.dataset.c); redo(); });
  const modalOpts = { canPickUser: isManager, users, onSave: redo };
  main.querySelector('#add').onclick = () => TaskModal.open({ uid: st.uid, ...modalOpts });
  main.querySelectorAll('.lp .mini button').forEach(b => b.onclick = () => location.href = 'tasks.html?date=' + b.dataset.d);
  main.querySelectorAll('.dc').forEach(c => c.onclick = e => {
    const chip = e.target.closest('.chip');
    if (!chip) return TaskModal.open({ uid: st.uid, date: c.dataset.d, ...modalOpts });
    e.stopPropagation(); const t = all.find(x => x.id === chip.dataset.t), o = ctx.byId[t.uid] || user;
    const { el, close } = Layout.modal(`<h3>${U.esc(t.title)}</h3><div style="opacity:.8">${U.parse(t.date).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })} · ${U.t12(t.start)} – ${U.t12(t.end)}</div>
      <div class="l"><i>⏱</i><span>${U.fmtMin(U.dur(t))} · ${t.category}</span></div><div class="l"><i>👤</i><span>${U.esc(o.name)}</span></div><div class="l"><i>${t.status === 'done' ? '✅' : '⏳'}</i><span>${t.status === 'done' ? 'Confirmed' : 'Pending'}</span></div>
      ${t.notes ? `<div class="l"><i>📝</i><span>${U.esc(t.notes)}</span></div>` : ''}<div class="acts"><div class="sp"></div><button class="btn" id="cl">Close</button><button class="btn" id="ed">Edit</button></div>`, 'popup');
    el.querySelector('#cl').onclick = close; el.querySelector('#ed').onclick = () => { close(); TaskModal.open({ task: t, ...modalOpts }); };
  });
});
