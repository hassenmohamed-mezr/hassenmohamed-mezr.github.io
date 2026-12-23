// One place for reading and saving. Uses Supabase when configured, and this browser otherwise.
const Store = (() => {
  const { supabaseUrl: url, supabaseKey: key } = window.CONFIG, live = !!(url && key);
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem('hm.' + k)) ?? d; } catch { return d; } };
  const put = (k, v) => { try { localStorage.setItem('hm.' + k, JSON.stringify(v)); return true; } catch { return false; } };
  let token = null;
  try { token = sessionStorage.getItem('hm.token'); } catch {}
  const remember = t => { token = t; try { t ? sessionStorage.setItem('hm.token', t) : sessionStorage.removeItem('hm.token'); } catch {} };

  async function api(path, { method = 'GET', body, headers = {}, raw } = {}) {
    const r = await fetch(url + path, { method, headers: { apikey: key, ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(raw ? {} : { 'Content-Type': 'application/json' }), ...headers }, body: raw || (body && JSON.stringify(body)) });
    if (r.status === 401 && token) { remember(null); throw Error('Your sign-in has ended. Sign in again.'); }
    if (!r.ok) throw Error('The change was not saved. Check your connection and try again.');
    const t = await r.text(); return t ? JSON.parse(t) : null;
  }
  const visitor = () => { let v = get('visitor'); if (!v) { v = crypto.randomUUID(); put('visitor', v); } return v; };

  return {
    live, get, put,
    signedIn: () => !!token,
    async load() {
      const d = window.CONTENT;
      if (!live) return { site: { ...d.site, ...get('site', {}) }, projects: get('projects', d.projects) };
      try {
        const [s, p] = await Promise.all([api('/rest/v1/site?select=data&id=eq.1'), api('/rest/v1/projects?select=data&order=position')]);
        return { site: { ...d.site, ...(s[0]?.data || {}) }, projects: s[0] ? p.map(x => x.data) : d.projects };
      } catch { return d; }
    },
    async signIn(user, pass) {
      if (!live) { if (user !== 'admin' || pass !== 'demo') throw Error('Wrong username or password.'); remember('demo'); return; }
      const r = await fetch(url + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: user, password: pass }) });
      if (!r.ok) throw Error('Wrong email or password.');
      remember((await r.json()).access_token);
      if (!await api('/rest/v1/rpc/is_admin', { method: 'POST', body: {} })) { remember(null); throw Error('This account is not the admin.'); }
    },
    signOut() { if (live && token) fetch(url + '/auth/v1/logout', { method: 'POST', headers: { apikey: key, Authorization: 'Bearer ' + token } }).catch(() => {}); remember(null); },
    async save(projects, site) {
      if (!live) { if (!put('site', site) || !put('projects', projects)) throw Error('This browser would not save the change.'); return; }
      await api('/rest/v1/rpc/save_projects', { method: 'POST', body: { list: projects, site_data: site } });
    },
    async upload(file) {
      if (!live) return URL.createObjectURL(file);
      const path = Date.now() + '-' + file.name.toLowerCase().replace(/[^a-z0-9.]+/g, '-');
      await api('/storage/v1/object/media/' + path, { method: 'POST', raw: file, headers: { 'Content-Type': file.type } });
      return url + '/storage/v1/object/public/media/' + path;
    },
    photo(file) { // the preview keeps the photo itself, so it survives a reload
      return live ? this.upload(file) : new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(Error('This photo could not be read.')); r.readAsDataURL(file); });
    },
    visit(page) {
      if (token) return; // the admin's own visits are not counted
      let from = ''; try { from = document.referrer ? new URL(document.referrer).hostname : ''; } catch {}
      const v = { visitor: visitor(), page: page.slice(0, 60), referrer: from.slice(0, 80) };
      if (live) api('/rest/v1/visits', { method: 'POST', body: v, headers: { Prefer: 'return=minimal' } }).catch(() => {});
      else put('visits', [...get('visits', []), { ...v, at: new Date().toISOString() }].slice(-3000));
    },
    async stats() {
      if (live) return api('/rest/v1/rpc/visit_stats', { method: 'POST', body: { tz: Intl.DateTimeFormat().resolvedOptions().timeZone } });
      const all = get('visits', []), day = d => new Date(d).toLocaleDateString('en-CA'), uniq = a => new Set(a.map(x => x.visitor)).size;
      const top = f => Object.entries(all.reduce((o, x) => { const k = f(x); if (k) o[k] = (o[k] || 0) + 1; return o; }, {})).map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n).slice(0, 8);
      const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 13 + i); const k = day(d), r = all.filter(x => day(x.at) === k); return { day: k, visitors: uniq(r), views: r.length }; });
      return { visitors: uniq(all), views: all.length, today: days[13].visitors, days, pages: top(x => x.page), referrers: top(x => x.referrer) };
    },
  };
})();
