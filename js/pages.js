const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const safeUrl = u => /^(https?:\/\/|media\/|blob:|data:image\/jpeg;base64,)/.test(u || '') ? u : '';
const lines = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);
const pair = l => { const i = l.indexOf(':'); return i < 0 ? [l, ''] : [l.slice(0, i), l.slice(i + 1).trim()]; };
const list = s => String(s || '').split(',').map(x => x.trim()).filter(Boolean);
const CV = '<a class="btn" href="media/Hassen_Mohamed_CV.pdf" download>Download CV</a>';
const PHOTO = 'media/hassen-mohamed.jpg';
const film = (p, attrs) => safeUrl(p.video) ? `<video src="${esc(safeUrl(p.video))}" ${safeUrl(p.poster) ? `poster="${esc(p.poster)}"` : ''} playsinline ${attrs}></video>` : '';

const Pages = {
  home: { move: 0, title: '', html: ({ site, projects }) => `
    <section class="home"><h1>${esc(site.name)}</h1><p class="big">${esc(site.headline)}</p><div><p>${esc(site.intro)}</p>${CV}</div></section>
    <section class="doors">${[['projects', 'Projects', `${projects.length} systems, with short demos`], ['about', 'About', 'What each project taught me, and what comes next'], ['contact', 'Contact', site.availability]].map(([h, t, d]) => `<a href="#${h}"><b>${t}</b><span>${esc(d)}</span></a>`).join('')}</section>` },

  projects: { move: 1, title: 'Projects', html: ({ projects }) => `
    <h1>Projects</h1>
    <div class="works"><ul>${projects.map((p, i) => `<li><a href="#${esc(p.id)}" data-i="${i}"><b>${esc(p.name)}</b><span>${esc(p.line)}</span><time>${esc(p.date)}</time></a></li>`).join('')}</ul>
    <div class="preview" aria-hidden="true"></div></div>`,
    ready(el, { projects }) {
      const box = el.querySelector('.preview'); let now = -1;
      const show = i => { if (i === now) return; now = i; const p = projects[i]; el.querySelectorAll('.works a').forEach((a, n) => a.classList.toggle('on', n === i));
        box.innerHTML = film(p, 'muted loop autoplay preload="metadata" tabindex="-1"') || `<ol class="mini">${lines(p.steps).map(s => `<li>${esc(pair(s)[0])}</li>`).join('')}</ol>`; const v = box.querySelector('video'); if (v) { v.muted = true; v.play().catch(() => {}); } };
      el.querySelectorAll('.works a').forEach((a, i) => { a.onpointerenter = a.onfocus = () => show(i); }); if (projects.length) show(0);
    } },

  project: { move: 1, html: ({ projects }, id) => {
    const i = projects.findIndex(p => p.id === id), p = projects[i], next = projects[(i + 1) % projects.length], st = lines(p.steps).map(pair);
    return `<p class="back"><a href="#projects">All projects</a></p>
    <h1>${esc(p.name)}</h1><p class="big">${esc(p.line)}</p>
    ${film(p, 'controls muted loop preload="metadata" class="main"')}
    <div class="two"><div><p class="text">${esc(p.about)}</p>${safeUrl(p.link) ? `<p><a class="btn" href="${esc(p.link)}">Code on GitHub</a></p>` : ''}</div>
    ${p.learned ? `<div class="took"><h2>What I learned</h2><p>${esc(p.learned)}</p></div>` : ''}</div>
    ${st.length ? `<h2>How it's engineered</h2><div class="flow" role="group" aria-label="Steps">${st.map((s, n) => `<button type="button" data-n="${n}" aria-pressed="${!n}">${esc(s[0])}</button>`).join('')}</div><p class="flow-text" aria-live="polite">${esc(st[0][1])}</p>` : ''}
    <div class="two">${[['Engineering decisions and results', p.points], ['Where it can be used', p.uses]].filter(x => lines(x[1]).length).map(([h, b]) => `<div><h2>${h}</h2><ul class="plain">${lines(b).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}</div>
    ${p.note ? `<p class="note">${esc(p.note)}</p>` : ''}
    ${projects.length > 1 ? `<p class="onward"><a href="#${esc(next.id)}">Next project: ${esc(next.name)}</a></p>` : ''}`; },
    ready(el, { projects }, id) {
      const st = lines(projects.find(p => p.id === id).steps).map(pair), out = el.querySelector('.flow-text');
      el.querySelectorAll('.flow button').forEach((b, n, all) => b.onclick = () => { all.forEach(x => x.setAttribute('aria-pressed', x === b)); out.textContent = st[n][1]; });
      const v = el.querySelector('video'); if (v && !matchMedia('(prefers-reduced-motion:reduce)').matches) v.play().catch(() => {});
    } },

  about: { move: 2, title: 'About', html: ({ site }) => `
    <div class="me"><div><h1>About</h1>${String(site.about).split(/\n\s*\n/).map(p => `<p class="text">${esc(p)}</p>`).join('')}</div><img src="${esc(safeUrl(site.photo) || PHOTO)}" alt="Portrait of ${esc(site.name)}"></div>
    <h2>What each project added</h2><p>Choose a project to see what was new and what I learned.</p>
    <div class="journey"><div class="grid" role="group" aria-label="Projects by date"></div><div class="panel" aria-live="polite"></div></div>
    <p class="key"><span><i class="new"></i>First time</span><span><i class="old"></i>Used again</span></p>
    <h2>What comes next</h2><div class="three">${lines(site.vision).map(pair).map(([a, b]) => `<div><h3>${esc(a)}</h3><p>${esc(b)}</p></div>`).join('')}</div>
    <h2>What I work with</h2><dl class="tools">${lines(site.tools).map(pair).map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`,
    ready(el, { projects }) {
      const when = p => Date.parse('1 ' + p.date) || 0, ps = projects.filter(p => list(p.fresh).length || list(p.again).length).sort((a, b) => when(a) - when(b));
      const skills = []; ps.forEach(p => [...list(p.fresh), ...list(p.again)].forEach(s => skills.includes(s) || skills.push(s))); skills.reverse();
      const grid = el.querySelector('.grid'), panel = el.querySelector('.panel'); if (!ps.length) { el.querySelector('.journey').hidden = true; return; }
      grid.style.gridTemplateColumns = `minmax(96px,1.3fr) repeat(${ps.length},minmax(0,1fr))`;
      grid.innerHTML = '<span></span>' + skills.map((s, i) => `<span style="grid-row:${i + 2};grid-column:1">${esc(s)}</span>`).join('') + ps.map((p, i) => `<button class="col" type="button" style="grid-column:${i + 2};grid-row:1/${skills.length + 2}" aria-label="${esc(p.name + ', ' + p.date)}"><em><b>${esc(p.name)}</b>${esc(p.date)}</em>${skills.map(s => `<i class="${list(p.fresh).includes(s) ? 'new' : list(p.again).includes(s) ? 'old' : ''}"></i>`).join('')}</button>`).join('');
      const cols = [...grid.querySelectorAll('.col')], show = i => { const p = ps[i]; cols.forEach((c, n) => c.setAttribute('aria-pressed', n === i)); panel.innerHTML = `<h3>${esc(p.name)}</h3><p>${esc(p.line)}</p><p class="lesson">${esc(p.learned)}</p><p><a href="#${esc(p.id)}">See the project</a></p>`; };
      cols.forEach((c, i) => c.onclick = c.onpointerenter = c.onfocus = () => show(i)); show(ps.length - 1);
    } },

  contact: { move: 3, title: 'Contact', html: ({ site }) => `
    <h1>Contact</h1><p class="big">${esc(site.availability)}</p>
    <div class="mail"><a href="mailto:${esc(site.email)}">${esc(site.email)}</a><button type="button" id="copy">Copy email</button>${CV}</div>
    <div class="doors">${[['LinkedIn', site.linkedin, 'Experience and posts'], ['GitHub', site.github, 'Code for every project']].filter(x => safeUrl(x[1])).map(([t, u, d]) => `<a href="${esc(u)}"><b>${t}</b><span>${d}</span></a>`).join('')}</div>`,
    ready(el, { site }) { el.querySelector('#copy').onclick = () => navigator.clipboard.writeText(site.email).then(() => toast('Email copied'), () => toast('Copying is blocked here. Select the address instead.')); } },
};
