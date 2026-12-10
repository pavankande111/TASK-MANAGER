const Auth = {
  async current() {
    if (!Store.live) { const id = localStorage.getItem('tm_session'); return id ? Store.user(id) : null; }
    const { auth } = await Store.FB;
    const fu = await new Promise(r => { const un = auth.onAuthStateChanged(u => { un(); r(u); }); });
    if (!fu) return null;
    let u = await Store.user(fu.uid);
    if (!u) {
      const mgr = (TM_CONFIG.managerEmails || []).map(e => e.toLowerCase()).includes((fu.email || '').toLowerCase());
      u = await Store.upsertUser({ uid: fu.uid, name: fu.displayName || fu.email, email: fu.email, role: mgr ? 'manager' : 'employee', title: '', photo: fu.photoURL || '' });
    }
    return u;
  },
  async require() { const u = await Auth.current(); if (!u) { location.replace('index.html'); return new Promise(() => {}); } return u; },
  async google() {
    if (!Store.live) throw new Error('Google sign-in needs Firebase. Add your Firebase config in js/config.js (see README). Use a demo account for now.');
    const { auth } = await Store.FB;
    await auth.signInWithPopup(new firebase.auth.GoogleAuthProvider());
  },
  async demoLogin(uid) { localStorage.setItem('tm_session', uid); },
  async signupLocal(name, email) {
    const all = await Store.users(); let u = all.find(x => x.email.toLowerCase() === email.toLowerCase());
    if (!u) { const mgr = (TM_CONFIG.managerEmails || []).map(e => e.toLowerCase()).includes(email.toLowerCase()); u = await Store.upsertUser({ uid: 'u_' + Math.random().toString(36).slice(2, 9), name, email, role: mgr ? 'manager' : 'employee', title: '' }); }
    localStorage.setItem('tm_session', u.uid);
  },
  async logout() { if (Store.live) await (await Store.FB).auth.signOut(); localStorage.removeItem('tm_session'); location.href = 'index.html'; }
};
