// The staff, the music and the colours. Colours belong to the four movements and drift with the score.
const Stage = (() => {
  const MOVES = [
    { bg: '#dfe8f1', field: '#b9cde0', ink: '#22303d', accent: '#3f617f', text: 'First movement, Allegro ma non troppo' },
    { bg: '#deeae2', field: '#b7d2c2', ink: '#20332b', accent: '#396753', text: 'Second movement, Molto vivace' },
    { bg: '#ede3ee', field: '#d8c1dd', ink: '#33273a', accent: '#73507c', text: 'Third movement, Adagio molto e cantabile' },
    { bg: '#f2ecd9', field: '#e4d3a6', ink: '#35301f', accent: '#735c22', text: 'Fourth movement, Ode to Joy' },
  ];
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  const P = MOVES.map(m => ({ bg: rgb(m.bg), field: rgb(m.field), ink: rgb(m.ink), accent: rgb(m.accent) }));
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const cv = document.getElementById('staff'), g = cv.getContext('2d'), stage = document.getElementById('stage'), btn = document.getElementById('sound');
  const audio = new Audio('media/ninth.mp3'); audio.loop = true; audio.preload = 'auto'; audio.volume = 0;
  let W = 0, H = 0, page = 0, cur = structuredClone(P[0]), last = 0, wanted = Store.get('sound', true), ctx = null, idle = SCORE.parts[1] - .2, px = null, py = null;

  // Written pitch: every statement of the theme is shown in the same place on the staff.
  const STEP = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6], notes = SCORE.notes.map(([t, d, p]) => {
    const part = SCORE.parts.findLastIndex(x => t >= x - .05), q = p + (part === 1 ? 12 : part === 3 ? -12 : 0);
    return { t, d, p, s: Math.floor(q / 12) * 7 + STEP[q % 12] - (5 * 7 + 2), hit: 0 }; // 0 is the lowest line, E4
  }).sort((a, b) => a.t - b.t);
  const strings = Array.from({ length: 5 }, () => ({ a: 0, ph: 0, x: .5 }));

  const gap = () => Math.min(H / 9, 30), lineY = i => H * .54 + (2 - i) * gap(), noteY = s => H * .54 + (4 - s) * gap() / 2;
  const pluck = (i, x, a) => { const s = strings[Math.max(0, Math.min(4, i))]; s.a = Math.min(9, s.a + a); s.x = x; };

  function tone(step) { // a soft string note when the visitor touches the staff
    if (!ctx || audio.paused) return;
    const scale = [2, 4, 6, 7, 9, 11, 13], n = step + 1, f = 440 * 2 ** ((60 + scale[((n % 7) + 7) % 7] + 12 * Math.floor(n / 7) - 69) / 12), t = ctx.currentTime;
    const o = ctx.createOscillator(), v = ctx.createGain(); o.type = 'triangle'; o.frequency.value = f; v.gain.setValueAtTime(.045, t); v.gain.exponentialRampToValueAtTime(.0004, t + 1.1);
    o.connect(v).connect(ctx.destination); o.start(t); o.stop(t + 1.2);
  }
  function size() { const r = stage.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); if (notes.length) draw(last); }

  function draw(now) {
    const playing = !audio.paused, t = playing ? audio.currentTime : idle, c = k => `rgb(${cur[k].map(Math.round)})`, G = gap(), head = W * (W < 700 ? .3 : .36), speed = W < 700 ? 74 : 118;
    g.clearRect(0, 0, W, H);
    strings.forEach((s, i) => {
      s.a *= .965; s.ph += .42; const y = lineY(i);
      g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= W; x += 10) { const e = Math.exp(-(((x / W - s.x) * 3.2) ** 2)); g.lineTo(x, y + Math.sin(x * .021 + i) * Math.sin(s.ph) * s.a * e); }
      g.strokeStyle = c('ink'); g.globalAlpha = .34 + Math.min(.4, s.a * .06); g.lineWidth = 1.1; g.stroke();
    });
    for (const n of notes) {
      const x = head + (n.t - t) * speed; if (x < -40) continue; if (x > W + 40) break;
      const on = playing && t >= n.t && t < n.t + n.d; if (on && !n.hit) { n.hit = 1; pluck(Math.round(n.s / 2), x / W, 3.4); } if (t < n.t) n.hit = 0;
      const y = noteY(n.s), r = G * .56, past = x < head - 4 && !on;
      g.globalAlpha = past ? Math.max(.1, .55 * x / head) : on ? 1 : .72; g.fillStyle = g.strokeStyle = c(on ? 'accent' : 'ink');
      g.lineWidth = 1.5; if (n.s <= -2) { g.beginPath(); g.moveTo(x - r * 1.8, noteY(-2)); g.lineTo(x + r * 1.8, noteY(-2)); g.stroke(); }
      g.save(); g.translate(x, y); g.rotate(-.35); g.beginPath(); g.ellipse(0, 0, r * (on ? 1.3 : 1.15), r * (on ? .95 : .82), 0, 0, 7); n.d > 1.2 ? (g.lineWidth = 2.2, g.stroke()) : g.fill(); g.restore();
      const up = n.s < 4, sx = x + (up ? 1 : -1) * r * 1.08; g.lineWidth = 1.4; g.beginPath(); g.moveTo(sx, y); g.lineTo(sx, y + (up ? -1 : 1) * G * 3); g.stroke();
    }
    g.globalAlpha = 1;
    colours(t, playing, now);
  }
  function colours(t, playing, now) {
    if (now - last < 90 && now) return; last = now;
    const part = Math.min(3, Math.max(0, SCORE.parts.findLastIndex(x => t >= x))), drift = playing ? .24 : .13 + .1 * Math.sin(now / 9000), other = playing ? part : (page + 1) % 4;
    for (const k in cur) { const to = mix(P[page][k], P[other][k], drift); cur[k] = mix(cur[k], to, still ? 1 : .035); document.documentElement.style.setProperty('--' + k, `rgb(${cur[k].map(x => x.toFixed(1))})`); }
  }
  const loop = n => { if (!document.hidden) { if (audio.paused) idle += .0016; if (idle > SCORE.length - 12) idle = SCORE.parts[1]; draw(n); } requestAnimationFrame(loop); };

  stage.addEventListener('pointermove', e => {
    const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (py !== null) for (let i = 0; i < 5; i++) { const l = lineY(i); if ((py - l) * (y - l) < 0) { pluck(i, x / W, Math.min(6, 2 + Math.abs(y - py) / 6)); tone(i * 2); } }
    px = x; py = y;
  });
  stage.addEventListener('pointerleave', () => py = null);
  stage.addEventListener('pointerdown', e => { const r = stage.getBoundingClientRect(), s = Math.round(4 - (e.clientY - r.top - H * .54) / (gap() / 2)); pluck(Math.round(s / 2), (e.clientX - r.left) / W, 6); setTimeout(() => tone(Math.max(-3, Math.min(10, s))), 0); });

  let fade; const LOUD = .3;
  const label = () => { const on = !audio.paused; btn.textContent = on ? 'Mute music' : 'Play music'; btn.setAttribute('aria-pressed', on); };
  function toVolume(v, done) { clearInterval(fade); fade = setInterval(() => { const d = v - audio.volume; if (Math.abs(d) < .012) { audio.volume = v; clearInterval(fade); done?.(); } else audio.volume += d * .08; }, 50); }
  async function play() { await audio.play(); ctx ||= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); toVolume(LOUD); label(); }
  btn.onclick = e => { e.stopPropagation(); if (audio.paused) { wanted = true; play().catch(() => {}); } else { wanted = false; toVolume(0, () => { audio.pause(); label(); }); btn.textContent = 'Play music'; } Store.put('sound', wanted); };
  // Browsers refuse sound before the visitor touches the page, so it starts at the first click, tap or key.
  const first = e => { if (!wanted || !audio.paused || btn.contains(e.target)) return off(); play().then(off, () => {}); };
  const off = () => ['click', 'keydown'].forEach(x => removeEventListener(x, first, true));
  ['click', 'keydown'].forEach(x => addEventListener(x, first, true));
  if (wanted) play().then(off, () => {});
  document.addEventListener('visibilitychange', () => { if (document.hidden && !audio.paused) { audio.pause(); audio.dataset.back = 1; } else if (audio.dataset.back) { delete audio.dataset.back; play().catch(() => {}); } });

  new ResizeObserver(size).observe(stage);
  if (still) { audio.addEventListener('play', () => colours(0, false, 0)); } else requestAnimationFrame(loop);
  return { set(i) { page = i; document.getElementById('movement').textContent = MOVES[i].text; if (still) colours(0, false, 0); }, MOVES };
})();
