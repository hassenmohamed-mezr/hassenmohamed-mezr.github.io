const toast = m => { const t = document.getElementById('toast'); t.textContent = m; t.className = 'on'; clearTimeout(toast.t); toast.t = setTimeout(() => t.className = '', 3200); };
const App = (() => {
  const $ = id => document.getElementById(id), main = $('main'), lock = $('lock');
  // The lock: visiting the pages in this order asks whether the visitor is the admin.
  const COMBINATION = ['home', 'projects', 'contact', 'projects', 'home'];
  let data, trail = [], now = '';

  const where = () => { const h = decodeURIComponent(location.hash.slice(1)); if (h === 'admin') return Store.signedIn() ? ['admin'] : ['home']; if (Pages[h] && h !== 'project') return [h]; return data.projects.some(p => p.id === h) ? ['project', h] : ['home']; };
  function draw() {
    const [name, id] = where(), page = name === 'admin' ? Admin : Pages[name];
    document.body.dataset.page = name; main.className = 'p-' + name; main.innerHTML = page.html(data, id); page.ready?.(main, data, id); Stage.set(page.move);
    const t = id ? data.projects.find(p => p.id === id).name : page.title; document.title = (t ? t + ', ' : '') + data.site.name + (t ? '' : ', AI engineer');
    document.querySelectorAll('nav a').forEach(a => { const on = a.hash === '#' + (id ? 'projects' : name); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    $('admin-link').hidden = !Store.signedIn();
  }
  function go(first) {
    const [name, id] = where(), key = id || name; if (key === now) return; now = key; draw(); scrollTo(0, 0); if (!first) main.focus({ preventScroll: true });
    if (name !== 'admin') Store.visit(key);
    const group = id ? 'projects' : name; if (trail.at(-1) !== group) trail = [...trail, group].slice(-COMBINATION.length);
    if (trail.join() === COMBINATION.join() && !Store.signedIn() && !Store.get('notAdmin', false)) { trail = []; $('ask').hidden = false; $('login').hidden = true; lock.showModal(); }
  }
  $('yes').onclick = () => { $('ask').hidden = true; $('login').hidden = false; $('demo-note').textContent = Store.live ? '' : 'Preview sign-in: username admin, password demo.'; $('login-error').textContent = ''; $('user').focus(); };
  $('no').onclick = () => { Store.put('notAdmin', true); lock.close(); };
  $('cancel').onclick = () => lock.close();
  $('login').onsubmit = async e => { e.preventDefault(); const b = e.submitter; if (b) b.disabled = true;
    try { await Store.signIn($('user').value.trim(), $('pass').value); $('login').reset(); lock.close(); location.hash = 'admin'; } catch (x) { $('login-error').textContent = x.message === 'Failed to fetch' ? 'Could not reach the server. Try again.' : x.message; }
    if (b) b.disabled = false; };
  $('skip').onclick = e => { e.preventDefault(); main.focus(); };
  const brand = () => document.querySelector('.brand').textContent = data.site.name;
  Store.load().then(d => { data = { ...d }; brand(); go(true); addEventListener('hashchange', () => go()); });
  return { draw, brand, signedOut(ask) { now = ''; if (location.hash === '#home') go(); else location.hash = 'home'; if (ask) { $('ask').hidden = false; $('login').hidden = true; lock.showModal(); } } };
})();
