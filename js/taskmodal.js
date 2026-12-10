const TaskModal = {
  open({ task, date, start, uid, canPickUser = false, users = [], onSave }) {
    const t = task || { uid, date: date || U.today(), title: '', category: 'Development', start: start || '10:00', end: '', status: 'todo', notes: '' };
    if (!t.end) t.end = U.hm(Math.min(23 * 60 + 45, U.mins(t.start) + 60));
    const { el, close } = Layout.modal(`<h3>${task ? 'Edit task' : 'Add task'}</h3>
      <div class="fld"><label>What did you work on?</label><input id="f-title" value="${U.esc(t.title)}" placeholder="e.g. Client report"></div>
      ${canPickUser ? `<div class="fld"><label>Employee</label><select id="f-uid">${users.map(u => `<option value="${u.uid}" ${u.uid === t.uid ? 'selected' : ''}>${U.esc(u.name)}</option>`).join('')}</select></div>` : ''}
      <div class="two"><div class="fld"><label>Category</label><select id="f-cat">${Object.keys(CATS).map(c => `<option ${c === t.category ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
      <div class="fld"><label>Date</label><input type="date" id="f-date" value="${t.date}"></div></div>
      <div class="two"><div class="fld"><label>Start time</label><input type="time" id="f-start" value="${t.start}"></div>
      <div class="fld"><label>End time</label><input type="time" id="f-end" value="${t.end}"></div></div>
      <div class="fld"><label>Status</label><select id="f-st"><option value="todo" ${t.status !== 'done' ? 'selected' : ''}>In progress / pending</option><option value="done" ${t.status === 'done' ? 'selected' : ''}>Confirmed (done)</option></select></div>
      <div class="fld"><label>Notes (optional)</label><textarea id="f-notes" rows="2">${U.esc(t.notes || '')}</textarea></div>
      <div class="sm mu" id="f-dur"></div>
      <div class="acts">${task ? '<button class="btn bad" id="f-del">Delete</button>' : ''}<div class="sp"></div><button class="btn g" id="f-x">Cancel</button><button class="btn p" id="f-ok">Save</button></div>`);
    const $ = i => el.querySelector('#' + i);
    const upd = () => { const d = U.mins($('f-end').value || '0:0') - U.mins($('f-start').value || '0:0'); $('f-dur').textContent = d > 0 ? 'Duration: ' + U.fmtMin(d) : 'End time must be after start time'; };
    ['f-start', 'f-end'].forEach(i => $(i).oninput = upd); upd();
    $('f-x').onclick = close;
    if (task) $('f-del').onclick = async () => { if (confirm('Delete this task?')) { await Store.delTask(task.id); close(); onSave && onSave(); } };
    $('f-ok').onclick = async () => {
      const n = { ...t, title: $('f-title').value.trim(), category: $('f-cat').value, date: $('f-date').value, start: $('f-start').value, end: $('f-end').value, status: $('f-st').value, notes: $('f-notes').value };
      if (canPickUser) n.uid = $('f-uid').value;
      if (!n.title) return Layout.toast('Please enter a task title');
      if (!n.date || !n.start || !n.end || U.mins(n.end) <= U.mins(n.start)) return Layout.toast('End time must be after start time');
      await Store.saveTask(n); close(); Layout.toast('Task saved'); onSave && onSave();
    };
    setTimeout(() => $('f-title').focus(), 30);
  }
};
