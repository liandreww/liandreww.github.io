// Interaksi situs. Tanpa JavaScript, semua isi tetap terbaca.
{
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;

  // --- Jam Bandung (WIB) ---
  const time = document.querySelector('.clock time');
  const tick = () => { time.textContent = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' }); };
  tick(); setInterval(tick, 10000);

  // --- Alat data di halaman depan ---
  const lens = document.querySelector('#lens');
  if (lens) {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) / 1.2;
    const SOFT = [94, 134, 192], MID = [96, 153, 232], DEEP = [70, 140, 245], LIGHT = [255, 255, 255];
    const N = 420;
    const CLUSTERS = [
      ['Games', .5, .5, .1, 130, DEEP], ['Books', .75, .24, .085, 100, MID], ['Batteries', .22, .7, .07, 70, LIGHT],
      ['Albums', .8, .76, .07, 70, SOFT], ['Kitchen', .22, .27, .06, 50, MID],
    ];
    const HUBS = [['Student', .12, .5], ['Router', .4, .5], ['Tutor', .72, .18], ['Quiz', .86, .5], ['Analytics', .72, .82]];
    const EDGES = [[0, 1], [1, 2], [1, 3], [1, 4]];
    const price = x => .6 - .26 * Math.sin(x * 7.5) * (1 - x * .35) - .09 * Math.sin(x * 19) - x * .1;
    const risky = new Set([33, 74, 118, 155, 201, 246, 290, 331, 377, 402]);
    const owner = CLUSTERS.flatMap(k => Array(k[4]).fill(k));

    // Setiap titik punya tempat, ukuran, dan warna untuk tiap tampilan
    const points = Array.from({ length: N }, (_, i) => {
      const k = owner[i], x = i / (N - 1), next = x > .7, e = EDGES[i % 4];
      const h = HUBS[i % 5], a = rnd() * 6.3, r = Math.sqrt(rnd()) * .062;
      const raw = [rnd(), rnd(), mix(1.6, 3.6, rnd()), [SOFT, MID, DEEP][i % 3]];
      return {
        phase: rnd() * 6.3, speed: mix(.05, .13, rnd()), along: rnd(), edge: i >= 300 ? e : null,
        x: raw[0], y: raw[1], r: raw[2], c: [...raw[3]], vx: 0, vy: 0,
        at: [raw, raw,
          [k[1] + gauss() * k[3], k[2] + gauss() * k[3], 2.8, k[5]],
          [x, price(x) + gauss() * (next ? .008 : .022), next ? 3.2 : 2.2, next ? LIGHT : MID],
          [.03 + (i % 28) / 27 * .94, .12 + Math.floor(i / 28) / 14 * .74, risky.has(i) ? 7 : 2.6, risky.has(i) ? LIGHT : SOFT],
          [h[1] + Math.cos(a) * r, h[2] + Math.sin(a) * r, 2.6, i % 5 === 1 ? LIGHT : DEEP]],
      };
    });

    const c = lens.getContext('2d'), screen = lens.parentElement;
    const views = [...document.querySelectorAll('.views li')], ticks = [...document.querySelectorAll('.dial > i')];
    const dial = document.querySelector('#dial');
    let W = 0, H = 0, view = 0, turns = 0, since = 0, raf = 0, seenNow = false, mx = -999, my = -999;

    const draw = ms => {
      const t = ms / 1000, X = v => 20 + v * (W - 40), Y = v => 14 + v * (H - 44);
      const age = calm ? 1 : clamp((ms - since) / 1100 - .3);
      c.clearRect(0, 0, W, H);
      for (const p of points) {
        let [x, y, r, col] = p.at[view];
        if (view === 5 && p.edge) { // titik mengalir di jalur antar agen
          const [a, b] = p.edge, q = (p.along + (calm ? 0 : t * .16)) % 1;
          x = mix(HUBS[a][1], HUBS[b][1], q); y = mix(HUBS[a][2], HUBS[b][2], q); r = 1.7; col = SOFT;
        }
        const s = calm ? 1 : p.speed;
        p.vx *= .9; p.vy *= .9;
        p.x += (x - p.x) * s + p.vx; p.y += (y - p.y) * s + p.vy; p.r += (r - p.r) * s;
        for (let j = 0; j < 3; j++) p.c[j] += (col[j] - p.c[j]) * s;
        let px = X(p.x) + (calm ? 0 : Math.sin(t + p.phase) * 2), py = Y(p.y) + (calm ? 0 : Math.cos(t * .9 + p.phase) * 2);
        const dx = px - mx, dy = py - my, gap = Math.hypot(dx, dy) || 1;
        if (gap < 60) { px += dx / gap * (60 - gap) * .5; py += dy / gap * (60 - gap) * .5; }
        c.fillStyle = `rgb(${p.c.map(Math.round)})`;
        c.beginPath(); c.arc(px, py, p.r * W / 400, 0, 6.3); c.fill();
      }
      c.globalAlpha = age; c.fillStyle = '#fff'; c.textAlign = 'center'; c.lineJoin = 'round';
      c.font = `600 ${Math.max(12, W * .034)}px "Plus Jakarta Sans", sans-serif`;
      const label = (s, x, y) => { c.lineWidth = 5; c.strokeStyle = '#0f2547'; c.strokeText(s, x, y); c.fillText(s, x, y); };
      if (view === 2) CLUSTERS.forEach(k => label(k[0], X(k[1]), Y(k[2]) + 4));
      if (view === 3) {
        c.lineWidth = 1.5; c.strokeStyle = '#96b8e8'; c.setLineDash([4, 6]);
        c.beginPath(); c.moveTo(X(.7), Y(.04)); c.lineTo(X(.7), Y(.96)); c.stroke(); c.setLineDash([]);
        label('Past prices', X(.35), H - 14); label('Forecast', X(.85), H - 14);
      }
      if (view === 4) label('Bright dots: loans likely to default', W / 2, H - 14);
      if (view === 5) HUBS.forEach(h => label(h[0], X(h[1]), Y(h[2]) + H * .115));
      c.globalAlpha = 1;
      raf = seenNow && view && !calm ? requestAnimationFrame(draw) : 0;
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(draw); };

    const show = i => {
      view = (i + views.length) % views.length; since = performance.now();
      dial.style.setProperty('--turn', `${-125 + turns * 50 + Math.floor(turns / 6) * 60}deg`);
      screen.classList.toggle('data', view > 0);
      views.forEach((v, k) => v.classList.toggle('on', k === view));
      ticks.forEach((v, k) => v.classList.toggle('on', k === view));
      wake();
    };
    const step = d => { turns = Math.max(0, turns + d); if (turns === 0 && d < 0 && view === 0) turns = 5; show(turns % 6); };
    const burst = () => {
      if (!view) step(1);
      for (const p of points) { const a = Math.random() * 6.3, f = Math.random() * .07; p.vx = Math.cos(a) * f; p.vy = Math.sin(a) * f; }
      wake();
    };

    // Berputar sendiri sampai pengunjung menyentuhnya
    let auto = calm ? 0 : setInterval(() => { if (seenNow && !document.hidden) step(1); }, 6500);
    const take = f => () => { clearInterval(auto); f(); };
    dial.addEventListener('click', take(() => step(1)));
    dial.addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (d) { e.preventDefault(); take(() => step(d))(); }
    });
    document.querySelector('#shuffle').addEventListener('click', take(burst));
    document.querySelector('.views').addEventListener('pointerenter', () => clearInterval(auto));
    document.querySelector('.views').addEventListener('focusin', () => clearInterval(auto));
    screen.addEventListener('pointermove', e => { const r = lens.getBoundingClientRect(); mx = e.offsetX ?? e.clientX - r.left; my = e.offsetY ?? e.clientY - r.top; });
    screen.addEventListener('pointerleave', () => { mx = my = -999; });

    const sizer = new ResizeObserver(() => {
      const d = Math.min(devicePixelRatio || 1, 2);
      W = lens.clientWidth; H = lens.clientHeight; lens.width = W * d; lens.height = H * d;
      c.setTransform(d, 0, 0, d, 0, 0); wake();
    });
    sizer.observe(lens);
    const watcher = new IntersectionObserver(e => { seenNow = e[e.length - 1].isIntersecting; if (seenNow) wake(); });
    watcher.observe(lens);
    show(0);
  }

  // --- Monitor: pilih channel ---
  const tabs = [...document.querySelectorAll('.tabs button')];
  if (tabs.length) {
    const screens = [...document.querySelectorAll('.tube img')], chan = document.querySelector('.chan'), chin = document.querySelector('.chin');
    const pick = i => {
      tabs.forEach((b, k) => {
        b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1;
        document.getElementById(b.getAttribute('aria-controls')).classList.toggle('on', k === i);
        screens[k].classList.toggle('on', k === i);
      });
      chan.textContent = `CH 0${i + 1}`;
      chin.style.setProperty('--knob', `${-40 + i * 40}deg`);
    };
    tabs.forEach((b, i) => {
      b.addEventListener('click', () => {
        pick(i);
        if (innerWidth <= 900) document.querySelector('.monitor').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
      });
      b.addEventListener('keydown', e => {
        const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (!d) return;
        e.preventDefault();
        const n = (i + d + tabs.length) % tabs.length;
        pick(n); tabs[n].focus();
      });
    });
    screens.forEach(s => { s.loading = 'eager'; });
    pick(0);
  }

  // --- Podium: tangga naik, piala mendarat, lalu konfeti ---
  const podium = document.querySelector('.podium');
  if (podium) {
    const cv = podium.querySelector('canvas'), g = cv.getContext('2d');
    const paint = ['#2b67c7', '#14305a', '#96b8e8', '#548ad6', '#fff'];
    let bits = [], run = 0;
    const fall = () => {
      const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
      if (cv.width !== Math.round(w * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
      g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
      for (const b of bits) {
        b.vy += .16; b.vx *= .985; b.x += b.vx; b.y += b.vy; b.a += b.s;
        g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.scale(1, Math.cos(b.a * 1.7));
        g.fillStyle = b.c; g.fillRect(-b.w / 2, -b.w / 3, b.w, b.w * .6); g.restore();
      }
      bits = bits.filter(b => b.y < h + 20);
      run = bits.length ? requestAnimationFrame(fall) : 0;
    };
    const cheer = (el, n) => {
      if (calm) return;
      const a = podium.getBoundingClientRect(), r = el.getBoundingClientRect();
      for (let i = 0; i < n; i++) bits.push({
        x: r.left - a.left + r.width / 2, y: r.top - a.top + r.height * .4,
        vx: (Math.random() - .5) * 13, vy: -Math.random() * 7 - 1.5, a: Math.random() * 6, s: (Math.random() - .5) * .3,
        w: 7 + Math.random() * 6, c: paint[i % paint.length],
      });
      if (!run) run = requestAnimationFrame(fall);
    };
    const prizes = [...podium.querySelectorAll('button')];
    prizes.forEach(b => b.addEventListener('click', () => cheer(b, 45)));
    const start = new IntersectionObserver(e => {
      if (!e[e.length - 1].isIntersecting) return;
      start.disconnect(); podium.classList.add('in');
      prizes.forEach((b, i) => setTimeout(() => cheer(b, i ? 22 : 80), 950 + (2 - i) * 320));
    }, { threshold: .35 });
    start.observe(podium);
  }

  // --- Elemen muncul saat masuk layar ---
  const seen = new IntersectionObserver(list => {
    for (const e of list) if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.spot, .moments li, .card, .job, .others > div, tbody tr, .skills > div, .facts > div, .case > div, .onscreen > div, .hello a').forEach(e => {
    e.style.setProperty('--d', `${([...e.parentElement.children].indexOf(e) % 3) * 80}ms`);
    e.classList.add('reveal');
    seen.observe(e);
  });

  // --- Garis waktu pengalaman tergambar mengikuti scroll ---
  // Contact: copy the email, and let the photo wall follow the pointer
  document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; }
    catch { b.textContent = 'Press Ctrl+C'; getSelection().selectAllChildren(b.parentElement.querySelector('strong')); }
    setTimeout(() => { b.textContent = 'Copy'; }, 2500);
  }));
  const wall = document.querySelector('.wall');
  if (wall && !calm) wall.addEventListener('pointermove', e => {
    const r = wall.getBoundingClientRect();
    wall.style.setProperty('--x', ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3));
    wall.style.setProperty('--y', ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3));
  });

  const jobs = document.querySelector('.jobs');
  if (jobs) {
    const grow = () => {
      const r = jobs.getBoundingClientRect();
      jobs.style.setProperty('--p', calm ? 1 : clamp((innerHeight * .65 - r.top) / r.height));
    };
    addEventListener('scroll', grow, { passive: true });
    grow();
  }

  // --- Slide deck: geser, tarik dengan mouse, tombol, atau panah keyboard ---
  document.querySelectorAll('.deck').forEach(deck => {
    const list = deck.querySelector('ul'), n = list.children.length;
    const [prev, next] = deck.querySelectorAll('button'), label = deck.querySelector('span');
    const width = () => list.children[1].offsetLeft - list.children[0].offsetLeft;
    const at = () => clamp(Math.round(list.scrollLeft / width()), 0, n - 1);
    const go = i => list.scrollTo({ left: clamp(i, 0, n - 1) * width(), behavior: calm ? 'auto' : 'smooth' });
    const show = () => {
      const i = at();
      label.textContent = `${i + 1} of ${n}`;
      prev.disabled = i === 0; next.disabled = i === n - 1;
    };
    prev.addEventListener('click', () => go(at() - 1));
    next.addEventListener('click', () => go(at() + 1));
    list.addEventListener('scroll', show, { passive: true });
    list.addEventListener('keydown', e => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (step) { e.preventDefault(); go(at() + step); }
    });
    let start = null;
    list.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button) return;
      start = { x: e.clientX, left: list.scrollLeft, i: at() };
      list.setPointerCapture(e.pointerId); list.classList.add('drag');
    });
    list.addEventListener('pointermove', e => { if (start) list.scrollLeft = start.left - (e.clientX - start.x); });
    const drop = e => {
      if (!start) return;
      const moved = start.x - e.clientX, i = start.i;
      start = null;
      go(Math.abs(moved) > 50 ? i + Math.sign(moved) : i);
      setTimeout(() => list.classList.remove('drag'), calm ? 0 : 450);
    };
    list.addEventListener('pointerup', drop);
    list.addEventListener('pointercancel', drop);
    show();
  });
}
