const Admin = {
  move: 0, title: 'Admin', tab: 'visits', editing: null,
  html: () => `<div class="bar"><h1>Admin</h1><button type="button" class="quiet" id="out">Sign out</button></div>
    ${Store.live ? '' : '<p class="note">Preview: changes and visits are kept in this browser only. Uploaded videos last until you reload.</p>'}
    <div class="tabs" role="tablist">${[['visits', 'Visitors'], ['site', 'Site details'], ['projects', 'Projects']].map(([k, t]) => `<button type="button" role="tab" data-t="${k}" aria-selected="${Admin.tab === k}">${t}</button>`).join('')}</div><div id="tab"></div>`,
  ready(el, data) {
    el.querySelector('#out').onclick = () => { Store.signOut(); App.signedOut(); };
    el.querySelectorAll('[role=tab]').forEach(b => b.onclick = () => { Admin.tab = b.dataset.t; Admin.editing = null; App.draw(); });
    Admin[Admin.tab](el.querySelector('#tab'), data);
  },
  fail: e => { toast(e.message); if (!Store.signedIn()) App.signedOut(true); },

  async visits(box) {
    box.innerHTML = '<p>Loading visits</p>'; let s; try { s = await Store.stats(); } catch (e) { box.innerHTML = '<p>The visits could not be loaded.</p>'; return Admin.fail(e); }
    const max = Math.max(1, ...s.days.map(d => d.views)), rows = (t, a, none) => `<div><h2>${t}</h2>${a.length ? a.map(x => `<p class="rank"><span>${esc(x.name)}</span><b>${x.n}</b><i style="width:${x.n / a[0].n * 100}%"></i></p>`).join('') : `<p>${none}</p>`}</div>`;
    box.innerHTML = `<div class="figures"><p><b>${s.visitors}</b>visitors in total</p><p><b>${s.today}</b>visitors today</p><p><b>${s.views}</b>pages opened</p></div>
      <h2>Pages opened, last 14 days</h2><div class="days">${s.days.map(d => `<div title="${d.day}: ${d.views} pages, ${d.visitors} visitors"><b>${d.views || ''}</b><i style="height:${d.views / max * 100}%"></i><span>${+d.day.slice(8)}</span></div>`).join('')}</div>
      <div class="two">${rows('Most opened', s.pages, 'Nothing yet.')}${rows('Where visitors came from', s.referrers, 'No links from other sites yet.')}</div>`;
  },

  field: (o, [k, label, type = 'text', hint = '']) => `<div class="field"><label for="f-${k}">${label}</label>${hint ? `<small id="h-${k}">${hint}</small>` : ''}${type === 'area' ? `<textarea id="f-${k}" name="${k}" rows="4" ${hint ? `aria-describedby="h-${k}"` : ''}>${esc(o[k])}</textarea>` : `<input id="f-${k}" name="${k}" type="${type}" value="${esc(o[k])}" ${hint ? `aria-describedby="h-${k}"` : ''} ${k === 'name' ? 'required' : ''}>`}</div>`,

  site(box, data) {
    const F = [['name', 'Name'], ['headline', 'Main sentence on the home page', 'area'], ['intro', 'Short introduction', 'area'], ['about', 'About you', 'area', 'Leave an empty line between paragraphs.'], ['vision', 'What comes next', 'area', 'One per line, written as Title: text'], ['tools', 'What you work with', 'area', 'One per line, written as Group: tools'], ['availability', 'What you are open to'], ['email', 'Email', 'email'], ['linkedin', 'LinkedIn link', 'url'], ['github', 'GitHub link', 'url']];
    box.innerHTML = `<form class="edit">${F.map(f => Admin.field(data.site, f)).join('')}<button>Save details</button></form>`;
    box.querySelector('form').onsubmit = async e => { e.preventDefault(); const s = { ...data.site, ...Object.fromEntries(new FormData(e.target)) }; try { await Store.save(data.projects, s); data.site = s; App.brand(); toast('Details saved'); } catch (x) { Admin.fail(x); } };
  },

  projects(box, data) {
    const save = async (l, msg) => { try { await Store.save(l, data.site); data.projects = l; Admin.editing = null; toast(msg); App.draw(); return true; } catch (x) { Admin.fail(x); } };
    if (Admin.editing === null) {
      box.innerHTML = `<p><button type="button" id="add">Add project</button></p><ul class="manage">${data.projects.map((p, i) => `<li><b>${esc(p.name)}</b><span>${p.video ? 'Has a video' : 'No video yet'}</span><div class="row"><button type="button" class="quiet" data-a="up" data-i="${i}" ${i ? '' : 'disabled'} aria-label="Move ${esc(p.name)} up">Move up</button><button type="button" class="quiet" data-a="edit" data-i="${i}" aria-label="Edit ${esc(p.name)}">Edit</button><button type="button" class="quiet" data-a="del" data-i="${i}" aria-label="Delete ${esc(p.name)}">Delete</button></div></li>`).join('')}</ul>`;
      box.querySelector('#add').onclick = () => { Admin.editing = -1; App.draw(); };
      box.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { const i = +b.dataset.i, l = [...data.projects];
        if (b.dataset.a === 'edit') { Admin.editing = i; App.draw(); }
        else if (b.dataset.a === 'up') { [l[i - 1], l[i]] = [l[i], l[i - 1]]; save(l, 'Order saved'); }
        else if (b.dataset.sure) { l.splice(i, 1); save(l, 'Project deleted'); }
        else { b.dataset.sure = 1; b.textContent = 'Delete for good?'; b.onblur = () => { delete b.dataset.sure; b.textContent = 'Delete'; }; } });
      return;
    }
    const p = data.projects[Admin.editing] || {}, F = [['name', 'Project name'], ['date', 'Date', 'text', 'For example: Jan 2027'], ['line', 'One-line description'], ['about', 'Description', 'area'], ['steps', 'How it\'s engineered', 'area', 'One step per line, written as Step: what happens'], ['points', 'Engineering decisions and results', 'area', 'One per line'], ['uses', 'Where it can be used', 'area', 'One per line'], ['learned', 'What you learned', 'area'], ['fresh', 'Skills used for the first time', 'text', 'Separate with commas. Shown in the chart on the About page.'], ['again', 'Skills used again', 'text', 'Separate with commas'], ['note', 'Small note or credit', 'area'], ['link', 'Code link', 'url']];
    box.innerHTML = `<form class="edit"><h2>${Admin.editing < 0 ? 'New project' : 'Edit ' + esc(p.name)}</h2>${F.map(f => Admin.field(p, f)).join('')}
      <div class="field"><label for="f-file">Demo video</label><small>${p.video ? 'Choose a file only to replace the current video.' : 'A short MP4 or WebM, up to 50 MB.'}</small><input id="f-file" type="file" accept="video/mp4,video/webm">${p.video ? '<label class="check"><input type="checkbox" name="novideo"> Remove the current video</label>' : ''}</div>
      <div class="row"><button>Save project</button><button type="button" class="quiet" id="back">Cancel</button></div></form>`;
    box.querySelector('#back').onclick = () => { Admin.editing = null; App.draw(); };
    box.querySelector('form').onsubmit = async e => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), file = box.querySelector('#f-file').files[0], b = e.submitter, q = { ...p, ...f }; delete q.novideo;
      if (file && file.size > 50 * 2 ** 20) return toast('This video is over 50 MB. Choose a smaller one.');
      if (b) { b.disabled = true; b.textContent = 'Saving'; }
      try {
        if (f.novideo) q.video = q.poster = ''; if (file) { q.video = await Store.upload(file); q.poster = ''; }
        const l = [...data.projects], taken = x => ['home', 'projects', 'about', 'contact', 'admin'].includes(x) || l.some(y => y.id === x);
        if (Admin.editing < 0) { const base = q.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'project'; let id = base, n = 2; while (taken(id)) id = base + '-' + n++; q.id = id; l.unshift(q); } else l[Admin.editing] = q;
        if (await save(l, 'Project saved')) return;
      } catch (x) { Admin.fail(x); }
      if (b) { b.disabled = false; b.textContent = 'Save project'; }
    };
  },
};
