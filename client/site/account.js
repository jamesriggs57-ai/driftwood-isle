// The Vinatix account box, on the front page and every game page. Needs <button id="acct" hidden> and <dialog id="box"> on the page.
// The Vinatix account: one email sign-in for every game on this site. The server side is in server/src/index.js.
(() => {
  const btn = document.getElementById('acct'), box = document.getElementById('box');
  if (!box.showModal) return;
  let user = null, email = '', name = '', isNew = false;
  const call = async (path, method, body) => {
    try {
      const r = await fetch('/api/' + path, { method: method || 'GET', headers: body ? { 'content-type': 'application/json' } : {}, body: body && JSON.stringify(body) });
      const d = await r.json().catch(() => ({})); return Object.assign({}, d, { ok: r.ok });
    } catch (e) { return { ok: false, error: 'You seem to be offline.' }; }
  };
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(Boolean)); return e; };
  const check = async () => {
    const r = await call('account'); if (!r.ok || !('user' in r)) return;
    user = r.user; btn.textContent = user ? user.displayName : 'Sign in'; btn.hidden = false;
  };
  // a page of the box: a title, a line, fields, and buttons. go runs on submit and returns what went wrong, if anything
  const page = (title, line, fields, label, go, more) => {
    const says = el('p', { className: 'says' }); says.setAttribute('role', 'alert');
    const main = el('button', { className: 'btn', textContent: label });
    const run = async f => { if (main.disabled) return; main.disabled = true; says.textContent = ''; const wrong = await f(); main.disabled = false; if (wrong) says.textContent = wrong; };
    const form = el('form', { noValidate: true, onsubmit: e => { e.preventDefault(); run(go); } }, el('h2', { textContent: title }), el('p', { textContent: line }), ...fields, says,
      el('div', { className: 'row' }, main, ...more.map(([t, f]) => el('button', { type: 'button', className: 'link', textContent: t, onclick: () => run(f) }))));
    box.replaceChildren(form); if (!box.open) box.showModal();
    const first = form.querySelector('input'); if (first) first.focus();
    return () => run(go);
  };
  const close = () => { box.close(); };
  const field = (label, props) => { const i = el('input', Object.assign({ placeholder: label }, props)); i.setAttribute('aria-label', label); return i; };
  const send = async () => {
    const r = await call('auth/start', 'POST', Object.assign({ email, from: 'home' }, isNew ? { name, displayName: name } : {}));
    if (r.ok) return void codePage(r.devCode);
    if (r.needName) { isNew = true; return void emailPage(); }
    return r.error || 'Something went wrong. Try again.';
  };
  const emailPage = () => {
    const mail = field('Your email', { type: 'email', value: email, maxLength: 200, autocomplete: 'email' }), nick = field('Your name', { type: 'text', value: name, maxLength: 16, autocomplete: 'nickname' });
    page('Sign in', isNew ? 'You\'re new here. Pick the name friends see in every game.' : 'One account for every game on vinatix.com. Used Driftwood Isle before? It\'s the same account. We email you a code, no password.', isNew ? [nick, mail] : [mail], 'Email me a code', async () => {
      email = mail.value.trim(); if (!email) return 'Type your email first.';
      if (isNew) { name = nick.value.trim(); if (name.length < 2) return 'Your name needs at least 2 letters.'; }
      return send();
    }, [['Not now', close]]);
  };
  const codePage = dev => {
    const code = field('The 6 digit code', { type: 'text', className: 'code', inputMode: 'numeric', maxLength: 7, placeholder: '123456', autocomplete: 'one-time-code' });
    const go = page('Check your email', dev ? 'Test server, no email is sent. Your code is ' + dev + '.' : 'We sent a 6 digit code to ' + email + '. It works for 15 minutes.', [code], 'Sign in', async () => {
      const c = code.value.replace(/\D/g, ''); if (c.length !== 6) return 'The code has 6 digits.';
      const r = await call('auth/code', 'POST', { email, code: c }); if (!r.ok) return r.error || 'Something went wrong. Try again.';
      await check(); if (!user) return 'Signed in, but this browser did not keep it. Are cookies turned off?';
      close();
    }, [['Send a new code', send], ['Use a different email', emailPage]]);
    code.oninput = () => { if (code.value.replace(/\D/g, '').length === 6) go(); };
  };
  const gone = async () => { try { localStorage.removeItem('dw-signedin'); } catch (e) {} await check(); close(); };
  const userPage = () => page(user.displayName, 'Signed in as ' + user.email + '. This works in Driftwood Isle, Blobnoxious and Block Drop. Splash Par is on its own site and has no sign-in here.', [], 'Done', close, [
    ['Sign out', async () => { const r = await call('auth/logout', 'POST'); if (!r.ok) return r.error || 'Could not sign out. Try again.'; await gone(); }],
    ['Delete my account', deletePage]]);
  const deletePage = () => {
    const sure = field('Type DELETE', { type: 'text', autocomplete: 'off' });
    page('Delete your account?', 'This deletes your Driftwood island, friends and mail, and everything saved in the other games, for good.', [sure], 'Delete it all', async () => {
      if (sure.value.trim() !== 'DELETE') return 'Type DELETE to confirm.';
      const r = await call('me', 'DELETE', { confirm: 'DELETE' }); if (!r.ok) return r.error || 'Could not delete it. Try again.';
      await gone();
    }, [['Keep it', userPage]]);
  };
  btn.onclick = () => user ? userPage() : emailPage();
  // the email also has a link. If it was used in another tab, notice on coming back to this one
  document.addEventListener('visibilitychange', async () => { if (!document.hidden && !btn.hidden && !user) { await check(); if (user && box.open) close(); } });
  check();
})();
