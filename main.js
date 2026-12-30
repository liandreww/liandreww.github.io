// Animasi situs. Tanpa JavaScript, semua isi tetap terbaca.
{
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t);

  // Acak tapi selalu sama di setiap kunjungan
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) / 1.2;

  // Kanvas yang hanya bergerak saat terlihat di layar
  function stage(canvas, draw) {
    const ctx = canvas.getContext('2d');
    const s = { w: 0, h: 0, x: -999, y: -999, on: false };
    let raf = 0;
    const frame = t => {
      ctx.clearRect(0, 0, s.w, s.h);
      draw(ctx, s, t / 1000);
      raf = s.on && !calm ? requestAnimationFrame(frame) : 0;
    };
    s.redraw = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const sizer = new ResizeObserver(() => {
      const d = Math.min(devicePixelRatio || 1, 2);
      s.w = canvas.clientWidth; s.h = canvas.clientHeight;
      canvas.width = s.w * d; canvas.height = s.h * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      s.redraw();
    });
    sizer.observe(canvas);
    const watcher = new IntersectionObserver(e => {
      s.on = e[e.length - 1].isIntersecting;
      if (s.on) s.redraw();
    });
    watcher.observe(canvas);
    const area = canvas.parentElement;
    area.addEventListener('pointermove', e => {
      const r = canvas.getBoundingClientRect();
      s.x = e.clientX - r.left; s.y = e.clientY - r.top;
    });
    area.addEventListener('pointerleave', () => { s.x = s.y = -999; });
    return s;
  }

  // --- Hero: titik melayang yang saling terhubung di dekat kursor ---
  const heroCanvas = document.querySelector('#hero-dots');
  if (heroCanvas) {
    const dots = Array.from({ length: 110 }, () => ({
      x: rnd(), y: rnd(), r: mix(1.6, 4.2, rnd()), a: rnd() * 6.3, v: mix(.15, .5, rnd()), dx: 0, dy: 0,
    }));
    stage(heroCanvas, (c, s, t) => {
      const n = Math.min(dots.length, Math.round(s.w / 11));
      const near = [];
      for (let i = 0; i < n; i++) {
        const d = dots[i];
        const x = d.x * s.w + Math.sin(t * d.v + d.a) * 22;
        const y = d.y * s.h + Math.cos(t * d.v * .8 + d.a) * 22;
        const gap = Math.hypot(s.x - x, s.y - y);
        const pull = gap < 190 ? (1 - gap / 190) * .28 : 0;
        d.dx = mix(d.dx, (s.x - x) * pull, .08);
        d.dy = mix(d.dy, (s.y - y) * pull, .08);
        const p = { x: x + d.dx, y: y + d.dy, k: gap < 190 ? 1 - gap / 190 : 0 };
        if (p.k) near.push(p);
        c.globalAlpha = .2 + p.k * .65;
        c.fillStyle = '#2b67c7';
        c.beginPath(); c.arc(p.x, p.y, d.r + p.k * 2, 0, 6.3); c.fill();
      }
      c.strokeStyle = '#2b67c7';
      for (let i = 0; i < near.length; i++) for (let j = i + 1; j < near.length; j++) {
        const a = near[i], b = near[j];
        if (Math.hypot(a.x - b.x, a.y - b.y) > 150) continue;
        c.globalAlpha = Math.min(a.k, b.k) * .7;
        c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
      }
      c.globalAlpha = 1;
    });
  }

  // --- Cerita: titik yang sama berubah bentuk di tiap langkah ---
  const story = document.querySelector('#story-dots');
  if (story) {
    const N = 420;
    const SOFT = [150, 184, 232], MID = [84, 138, 214], DEEP = [43, 103, 199], INK = [20, 48, 90];
    const CLUSTERS = [
      ['Games', .5, .5, .1, 130, DEEP], ['Books', .74, .22, .085, 100, MID], ['Batteries', .2, .7, .07, 70, INK],
      ['Albums', .8, .76, .07, 70, SOFT], ['Kitchen', .2, .26, .06, 50, MID],
    ];
    const HUBS = [
      ['Student', .1, .5], ['Router', .38, .5], ['Tutor', .72, .16], ['Quiz', .86, .5], ['Analytics', .72, .84],
    ];
    const EDGES = [[0, 1], [1, 2], [1, 3], [1, 4]];
    const price = x => .56 - .26 * Math.sin(x * 7.5) * (1 - x * .35) - .09 * Math.sin(x * 19) - x * .1;
    const risky = new Set([33, 74, 118, 155, 201, 246, 290, 331, 377, 402]);

    const cluster = [];
    for (const k of CLUSTERS) for (let i = 0; i < k[4]; i++) cluster.push(k);

    // Tiap titik punya posisi, ukuran, dan warna untuk setiap langkah
    const points = Array.from({ length: N }, (_, i) => {
      const k = cluster[i], x = i / (N - 1), future = x > .7;
      const hub = i % 5, e = EDGES[i % 4], along = rnd(), angle = rnd() * 6.3, rad = Math.sqrt(rnd()) * .062;
      const onEdge = i >= 300;
      return {
        phase: rnd() * 6.3, lag: rnd() * .3, ox: 0, oy: 0,
        at: [
          [rnd(), rnd(), mix(1.8, 4, rnd()), [SOFT, MID, DEEP][i % 3]],
          [k[1] + gauss() * k[3], k[2] + gauss() * k[3], 3.2, k[5]],
          [x, price(x) + gauss() * (future ? .008 : .022), future ? 3.6 : 2.6, future ? DEEP : SOFT],
          [.03 + (i % 28) / 27 * .94, .1 + Math.floor(i / 28) / 14 * .8, risky.has(i) ? 8 : 3.2, risky.has(i) ? INK : SOFT],
          onEdge
            ? [mix(HUBS[e[0]][1], HUBS[e[1]][1], along), mix(HUBS[e[0]][2], HUBS[e[1]][2], along), 1.8, SOFT, e, along]
            : [HUBS[hub][1] + Math.cos(angle) * rad, HUBS[hub][2] + Math.sin(angle) * rad, 3, hub === 1 ? INK : DEEP],
        ],
      };
    });

    const steps = [...document.querySelectorAll('.step')];
    let goal = 0, now = 0;
    const s = stage(story, (c, s, t) => {
      now = calm ? Math.round(goal) : mix(now, goal, .1);
      const size = Math.min(s.w, s.h * 1.25), pad = 30;
      const X = v => (s.w - size) / 2 + pad + v * (size - pad * 2);
      const Y = v => 22 + v * (s.h - 58);
      const i0 = clamp(Math.floor(now), 0, 3), f = now - i0;
      const show = i => clamp(1 - Math.abs(now - i) * 3.2);

      if (show(2)) {
        c.globalAlpha = show(2); c.strokeStyle = '#2b67c7'; c.lineWidth = 1.5; c.setLineDash([5, 6]);
        c.beginPath(); c.moveTo(X(.7), Y(0)); c.lineTo(X(.7), Y(1)); c.stroke(); c.setLineDash([]);
      }
      for (const p of points) {
        const A = p.at[i0], B = p.at[i0 + 1];
        const k = ease(clamp((f - p.lag) / .7));
        let bx = B[0], by = B[1];
        if (B[4] && !calm) { // titik mengalir di sepanjang jalur agen
          const [a, b] = B[4], q = (B[5] + t * .16) % 1;
          bx = mix(HUBS[a][1], HUBS[b][1], q); by = mix(HUBS[a][2], HUBS[b][2], q);
        }
        const x = X(mix(A[0], bx, k)) + Math.sin(t + p.phase) * 2.4;
        const y = Y(mix(A[1], by, k)) + Math.cos(t * .9 + p.phase) * 2.4;
        const dx = x - s.x, dy = y - s.y, gap = Math.hypot(dx, dy) || 1;
        const push = gap < 80 ? (80 - gap) * .5 : 0;
        p.ox = mix(p.ox, dx / gap * push, .14); p.oy = mix(p.oy, dy / gap * push, .14);
        c.globalAlpha = .9;
        c.fillStyle = `rgb(${A[3].map((v, j) => Math.round(mix(v, B[3][j], k)))})`;
        c.beginPath(); c.arc(x + p.ox, y + p.oy, mix(A[2], B[2], k), 0, 6.3); c.fill();
      }

      c.textAlign = 'center'; c.fillStyle = '#14305a';
      c.font = '600 14px "Plus Jakarta Sans", sans-serif';
      const label = (text, x, y, a) => {
        if (!a) return;
        c.globalAlpha = a; c.lineWidth = 5; c.strokeStyle = '#fff'; c.lineJoin = 'round';
        c.strokeText(text, x, y); c.fillText(text, x, y);
      };
      for (const k of CLUSTERS) label(k[0], X(k[1]), Y(k[2]) + 5, show(1));
      label('Past prices', X(.35), Y(1) + 20, show(2));
      label('Forecast', X(.85), Y(1) + 20, show(2));
      label('Dark dots: loans likely to default', X(.5), Y(1) + 20, show(3));
      for (const h of HUBS) label(h[0], X(h[1]), Y(h[2]) + Math.min(size * .1, 50) + 8, show(4));
      c.globalAlpha = 1;
    });

    const track = () => {
      const line = innerHeight * (innerWidth > 800 ? .5 : .72);
      const mids = steps.map(e => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; });
      let g = 0;
      for (let i = 0; i < mids.length - 1; i++) g += clamp((line - mids[i]) / (mids[i + 1] - mids[i]));
      // Bentuk diam sejenak di tiap langkah, lalu berubah di antaranya
      const b = Math.floor(g);
      goal = Math.min(4, b + clamp((g - b - .2) / .6));
      steps.forEach((e, i) => e.classList.toggle('now', i === Math.round(g)));
      if (calm) s.redraw();
    };
    addEventListener('scroll', track, { passive: true });
    addEventListener('resize', track);
    track();
  }

  // --- Elemen muncul saat masuk layar ---
  const seen = new IntersectionObserver(list => {
    for (const e of list) if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
  }, { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('.project, .job, .others > div, tbody tr, .skills > div, .case > div').forEach(e => {
    const i = [...e.parentElement.children].indexOf(e);
    e.style.setProperty('--d', `${(i % 4) * 70}ms`);
    e.classList.add('reveal');
    seen.observe(e);
  });

  // --- Garis waktu pengalaman tergambar mengikuti scroll ---
  const jobs = document.querySelector('.jobs');
  if (jobs) {
    const grow = () => {
      const r = jobs.getBoundingClientRect();
      jobs.style.setProperty('--p', calm ? 1 : clamp((innerHeight * .65 - r.top) / r.height));
    };
    addEventListener('scroll', grow, { passive: true });
    grow();
  }

  // --- Pilihan dashboard ---
  const tabs = [...document.querySelectorAll('.tabs button')];
  const pick = i => tabs.forEach((b, k) => {
    b.setAttribute('aria-selected', k === i);
    b.tabIndex = k === i ? 0 : -1;
    document.getElementById(b.getAttribute('aria-controls')).classList.toggle('on', k === i);
  });
  tabs.forEach((b, i) => {
    b.addEventListener('click', () => pick(i));
    b.addEventListener('keydown', e => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const n = (i + step + tabs.length) % tabs.length;
      pick(n); tabs[n].focus();
    });
  });
  if (tabs.length) pick(0);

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

  // --- Menu menandai bagian yang sedang dibaca ---
  const links = [...document.querySelectorAll('.top nav a')];
  const spy = new IntersectionObserver(list => {
    for (const e of list) {
      const a = links.find(l => l.hash === `#${e.target.id}`);
      if (a) a.classList.toggle('here', e.isIntersecting);
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('section[id]').forEach(e => spy.observe(e));

  // --- Gambar project miring mengikuti kursor, foto bergeser halus ---
  if (!calm && matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.shot').forEach(e => {
      e.addEventListener('pointermove', v => {
        const r = e.getBoundingClientRect();
        e.style.setProperty('--ry', `${((v.clientX - r.left) / r.width - .5) * 9}deg`);
        e.style.setProperty('--rx', `${((v.clientY - r.top) / r.height - .5) * -9}deg`);
      });
      e.addEventListener('pointerleave', () => { e.style.removeProperty('--rx'); e.style.removeProperty('--ry'); });
    });
  }
}
