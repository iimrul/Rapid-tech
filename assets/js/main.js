/* ==========================================================================
   Rapid Tech — site interactions
   ========================================================================== */
(() => {
  'use strict';

  /* ---- Edit these two values ------------------------------------------- */
  const SITE = {
    email: 'hello@rapidtech.example', // your contact address
    bookingUrl: '',                   // e.g. a Calendly link; empty = buttons open an email instead
  };
  /* ---------------------------------------------------------------------- */

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const lively = !reduceMotion;
  const root = document.documentElement;

  /* ---- Contact links ---------------------------------------------------- */
  const mailto = `mailto:${SITE.email}?subject=${encodeURIComponent('Project inquiry')}`;
  $$('[data-book]').forEach((a) => {
    a.href = SITE.bookingUrl || mailto;
    if (SITE.bookingUrl) { a.target = '_blank'; a.rel = 'noopener'; }
  });
  $$('[data-email]').forEach((a) => { a.href = `mailto:${SITE.email}`; a.textContent = SITE.email; });
  $$('[data-year]').forEach((el) => { el.textContent = String(new Date().getFullYear()); });

  /* ---- Kinetic type: wrap each heading word so it can spring in --------- */
  const splitWords = (el) => {
    let index = 0;
    const makeWord = (content, cls) => {
      const outer = document.createElement('span');
      outer.className = 'w';
      const inner = document.createElement('span');
      if (cls) inner.className = cls;
      inner.style.setProperty('--wi', String(index++));
      if (typeof content === 'string') inner.textContent = content; else inner.appendChild(content);
      outer.appendChild(inner);
      return outer;
    };
    const walk = (parent, cls) => {
      Array.from(parent.childNodes).forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          const frag = document.createDocumentFragment();
          node.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            frag.appendChild(/^\s+$/.test(part) ? document.createTextNode(' ') : makeWord(part, cls));
          });
          parent.replaceChild(frag, node);
        } else if (node.nodeType === Node.ELEMENT_NODE && node.tagName !== 'BR') {
          if (node.hasAttribute('data-word')) {          // keep as one unit (highlight, rotator)
            const holder = document.createComment('');
            parent.replaceChild(holder, node);
            parent.replaceChild(makeWord(node, ''), holder);
          } else if (node.hasAttribute('data-keep')) {   // keep the wrapper (a line)
            walk(node, cls);
          } else {                                       // styled span: move its style onto the words
            walk(node, [cls, node.className].filter(Boolean).join(' '));
            if (node.classList.contains('grad')) {
              const words = $$('.w > span', node);
              const n = Number(node.dataset.slices) || words.length;
              words.forEach((s, k) => {                  // one gradient continued across the words
                s.style.backgroundSize = `${n * 100}% 100%`;
                s.style.backgroundPosition = `${n > 1 ? (k / (n - 1)) * 100 : 0}% 0`;
              });
            }
            node.replaceWith(...node.childNodes);
          }
        }
      });
    };
    walk(el, '');
  };
  $$('[data-split]').forEach(splitWords);

  /* ---- Hero: rotating last word ---------------------------------------- */
  let startRotator = () => {};
  const rot = $('.rot');
  if (rot) {
    const words = (rot.dataset.words || rot.textContent).split('|');
    rot.classList.remove('grad');
    rot.textContent = '';
    const sizer = document.createElement('span');
    sizer.className = 'rot__size';
    sizer.textContent = words[0];
    rot.appendChild(sizer);
    const els = words.map((word, i) => {
      const s = document.createElement('span');
      s.className = `rot__w${i === 0 ? ' is-on' : ''}`;
      s.textContent = word;
      rot.appendChild(s);
      return s;
    });
    let idx = 0;
    const fit = () => { rot.style.width = `${els[idx].offsetWidth}px`; };
    fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    window.addEventListener('resize', fit);
    startRotator = () => {
      if (!lively || els.length < 2) return;
      setInterval(() => {
        if (document.hidden) return;
        const prev = els[idx];
        idx = (idx + 1) % els.length;
        prev.classList.remove('is-on');
        prev.classList.add('is-out');
        els[idx].classList.add('is-on');
        fit();
        setTimeout(() => {                               // park the old word below, unseen
          prev.style.transition = 'none';
          prev.classList.remove('is-out');
          void prev.offsetWidth;
          prev.style.transition = '';
        }, 700);
      }, 2400);
    };
  }

  /* ---- Navigation ------------------------------------------------------- */
  const nav = $('#nav');
  const toggle = $('.nav__toggle');
  const setMenu = (open) => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  toggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  $$('.nav__links a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  document.addEventListener('click', (e) => { if (!nav.contains(e.target)) setMenu(false); });

  /* ---- Label "decode" effect ------------------------------------------- */
  const GLYPHS = '<>/\\_-=+*#01';
  const scramble = (el) => {
    const text = el.dataset.text || el.textContent;
    el.dataset.text = text;
    if (reduceMotion) return;
    let frame = 0;
    const last = text.length * 1.4 + 8;
    const tick = () => {
      let out = '';
      for (let i = 0; i < text.length; i++) {
        out += text[i] === ' ' || frame > i * 1.4 + 6 ? text[i] : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
      frame += 1;
      if (frame <= last) requestAnimationFrame(tick); else el.textContent = text;
    };
    tick();
  };

  /* ---- Numbers that count up ------------------------------------------- */
  const countUp = (el) => {
    const target = Number(el.dataset.count);
    const dec = Number(el.dataset.dec || 0);
    const show = (v) => {
      el.textContent = (el.dataset.pre || '') + v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + (el.dataset.suf || '');
    };
    if (reduceMotion) { show(target); return; }
    const t0 = performance.now();
    const step = (now) => {
      const k = clamp((now - t0) / 1500, 0, 1);
      show(target * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  /* ---- Reveal on scroll ------------------------------------------------- */
  const onReveal = (el) => {
    el.classList.add('in');
    if (el.classList.contains('eyebrow')) { const label = $('[data-scramble]', el); if (label) scramble(label); }
    $$('[data-count]', el).forEach(countUp);
  };
  const revealTargets = $$('.reveal, .svc, .pop, .drop');
  const beginReveals = () => {
    if (!('IntersectionObserver' in window)) { revealTargets.forEach(onReveal); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        onReveal(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold: 0, rootMargin: '0px 0px -10% 0px' });
    revealTargets.forEach((el) => io.observe(el));

    // highlight the nav link of the section in view
    const links = new Map($$('.nav__links a').map((a) => [a.getAttribute('href').slice(1), a]));
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const link = links.get(entry.target.id);
        if (link) link.classList.toggle('is-active', entry.isIntersecting);
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });
  };

  /* ---- Intro curtain, then start the page ------------------------------ */
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    root.classList.add('loaded');
    beginReveals();
    startRotator();
  };
  const intro = $('.intro');
  let seenIntro = false;
  try { seenIntro = Boolean(sessionStorage.getItem('rt-intro')); } catch (e) { /* storage blocked */ }
  if (!intro || seenIntro || reduceMotion) {
    if (intro) intro.remove();
    requestAnimationFrame(() => requestAnimationFrame(start));
    setTimeout(start, 400);
  } else {
    try { sessionStorage.setItem('rt-intro', '1'); } catch (e) { /* storage blocked */ }
    const num = $('.intro__num', intro);
    const t0 = performance.now();
    const DURATION = 1050;
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      num.textContent = '100';
      intro.classList.add('is-done');
      setTimeout(start, 280);
      setTimeout(() => intro.remove(), 1300);
    };
    const tick = (now) => {
      const k = clamp((now - t0) / DURATION, 0, 1);
      num.textContent = String(Math.round(k * 100)).padStart(3, '0');
      if (k < 1) requestAnimationFrame(tick); else close();
    };
    requestAnimationFrame(tick);
    setTimeout(close, DURATION + 600); // still opens if the tab was in the background
  }

  /* ---- Marquees: repeat the items for a seamless loop ------------------ */
  $$('.marquee__track').forEach((track) => { track.innerHTML += track.innerHTML; });
  $$('.band__track').forEach((track) => {
    track.innerHTML = track.innerHTML.repeat(5);
    track.innerHTML += track.innerHTML;
  });

  /* ---- Footer wordmark: one span per letter ---------------------------- */
  $$('.wordmark-xl').forEach((el) => {
    const text = el.textContent;
    el.textContent = '';
    Array.from(text).forEach((ch, i) => {
      const s = document.createElement('span');
      s.textContent = ch === ' ' ? '\u00A0' : ch;
      s.style.setProperty('--i', String(i));
      el.appendChild(s);
    });
    el.classList.add('is-split');
  });

  /* ---- Cursor spotlight on cards --------------------------------------- */
  $$('[data-spot]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  /* ---- Mouse-only extras: 3D tilt, magnetic buttons, cursor follower ---- */
  if (lively && finePointer) {
    $$('[data-tilt]').forEach((el) => {
      el.addEventListener('pointerenter', () => { el.style.transition = 'transform .12s ease-out, box-shadow .4s'; });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(900px) rotateX(${(-py * 7).toFixed(2)}deg) rotateY(${(px * 9).toFixed(2)}deg) translateY(-6px)`;
      });
      el.addEventListener('pointerleave', () => {
        el.style.transition = 'transform .7s cubic-bezier(.2, 1.5, .35, 1), box-shadow .4s';
        el.style.transform = '';
      });
    });

    $$('.btn:not(.btn--block), .badge').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        el.style.transform = `translate(${(dx * 0.22).toFixed(1)}px, ${(dy * 0.3).toFixed(1)}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });

    const cursor = document.createElement('div');
    cursor.className = 'cursor';
    cursor.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cursor);
    let tx = 0; let ty = 0; let cx = 0; let cy = 0; let cursorRaf = 0; let cursorShown = false;
    const follow = () => {
      cx += (tx - cx) * 0.22;
      cy += (ty - cy) * 0.22;
      cursor.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
      cursorRaf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.3 ? requestAnimationFrame(follow) : 0;
    };
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX; ty = e.clientY;
      if (!cursorShown) { cursorShown = true; cx = tx; cy = ty; cursor.classList.add('is-on'); }
      const hot = e.target instanceof Element && e.target.closest('a, button, .opt, .stage, .sticker');
      cursor.classList.toggle('is-hot', Boolean(hot));
      if (!cursorRaf) cursorRaf = requestAnimationFrame(follow);
    }, { passive: true });
    root.addEventListener('mouseleave', () => { cursorShown = false; cursor.classList.remove('is-on'); });
    window.addEventListener('pointerdown', () => cursor.classList.add('is-down'));
    window.addEventListener('pointerup', () => cursor.classList.remove('is-down'));
  }

  /* ---- Badge spins faster on hover ------------------------------------- */
  $$('.badge').forEach((badge) => {
    const ring = $('.badge__ring', badge);
    const setRate = (rate) => { if (ring.getAnimations) ring.getAnimations().forEach((a) => { a.playbackRate = rate; }); };
    badge.addEventListener('pointerenter', () => setRate(4));
    badge.addEventListener('pointerleave', () => setRate(1));
  });

  /* ---- Stickers can be dragged around ---------------------------------- */
  $$('.sticker').forEach((el) => {
    let ox = 0; let oy = 0; let sx = 0; let sy = 0; let dragging = false;
    el.addEventListener('pointerdown', (e) => {
      dragging = true;
      sx = e.clientX - ox; sy = e.clientY - oy;
      el.setPointerCapture(e.pointerId);
      el.classList.add('is-drag');
    });
    el.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      ox = e.clientX - sx; oy = e.clientY - sy;
      el.style.translate = `${ox}px ${oy}px`;
    });
    const drop = () => { dragging = false; el.classList.remove('is-drag'); };
    el.addEventListener('pointerup', drop);
    el.addEventListener('pointercancel', drop);
  });

  /* ---- Confetti --------------------------------------------------------- */
  const CONFETTI = ['#0465FD', '#C6FF3A', '#6FE3FF', '#0E203B', '#4B3BFF'];
  const burst = (x, y) => {
    if (reduceMotion || !document.body.animate) return;
    for (let i = 0; i < 22; i++) {
      const bit = document.createElement('i');
      bit.className = 'bit';
      const angle = Math.random() * Math.PI * 2;
      const dist = 50 + Math.random() * 110;
      const size = 7 + Math.random() * 8;
      bit.style.cssText = `left:${x}px;top:${y}px;width:${size.toFixed(0)}px;height:${size.toFixed(0)}px;background:${CONFETTI[i % CONFETTI.length]};border-radius:${Math.random() < 0.5 ? '50%' : '2px'}`;
      document.body.appendChild(bit);
      bit.animate([
        { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${(Math.cos(angle) * dist).toFixed(0)}px), calc(-50% + ${(Math.sin(angle) * dist - 24).toFixed(0)}px)) rotate(${(Math.random() * 540 - 270).toFixed(0)}deg) scale(.2)`, opacity: 0 },
      ], { duration: 650 + Math.random() * 450, easing: 'cubic-bezier(.1, .8, .3, 1)' }).onfinish = () => bit.remove();
    }
  };

  /* ---- Hero stage: orbiting services, streaks, parallax, boost --------- */
  const stage = $('#stage');
  const stageWrap = $('.stage-wrap');
  if (stage) {
    const rings = $$('.ring', stage);
    const bodies = $$('[data-ring]', stage).map((el) => ({
      el,
      ring: Number(el.dataset.ring),
      phase: Number(el.dataset.phase),
      speed: Number(el.dataset.speed),
      isSat: el.classList.contains('sat'),
    }));
    bodies.forEach((b) => { b.el.style.left = '0'; b.el.style.top = '0'; });

    let geo = [];
    const measure = () => {
      // each ring is centred on its own left/top, so those offsets are the orbit centre
      geo = rings.map((r) => ({ cx: r.offsetLeft, cy: r.offsetTop, rx: r.offsetWidth / 2, ry: r.offsetHeight / 2 }));
    };
    const place = (t) => {
      for (const b of bodies) {
        const g = geo[b.ring];
        if (!g) continue;
        const a = b.phase + t * b.speed;
        const s = Math.sin(a);
        const depth = (s + 1) / 2; // 0 = far side, 1 = near side
        const x = g.cx + g.rx * Math.cos(a);
        const y = g.cy + g.ry * s;
        const scale = b.isSat ? 0.8 + 0.2 * depth : 0.55 + 0.65 * depth;
        b.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
        b.el.style.opacity = (0.5 + 0.5 * depth).toFixed(2);
        b.el.style.zIndex = s >= 0 ? '3' : '1';
      }
    };

    const canvas = $('.stage__streaks', stage);
    const ctx = canvas.getContext('2d');
    let cw = 0;
    let ch = 0;
    let streaks = [];
    const newStreak = (anywhere) => ({
      x: anywhere ? Math.random() * cw : -40,
      y: Math.random() * ch,
      len: 60 + Math.random() * 200,
      v: 240 + Math.random() * 560,
      a: 0.08 + Math.random() * 0.34,
      w: Math.random() < 0.2 ? 1.6 : 1,
    });
    const sizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = stage.clientWidth;
      ch = stage.clientHeight;
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      streaks = Array.from({ length: cw < 600 ? 14 : 28 }, () => newStreak(true));
    };
    const drawStreaks = (dt, stretch) => {
      ctx.clearRect(0, 0, cw, ch);
      for (const s of streaks) {
        s.x += s.v * dt;
        const len = s.len * stretch;
        if (s.x - len > cw) Object.assign(s, newStreak(false));
        const grad = ctx.createLinearGradient(s.x - len, 0, s.x, 0);
        grad.addColorStop(0, 'rgba(120, 190, 255, 0)');
        grad.addColorStop(1, `rgba(196, 230, 255, ${Math.min(1, s.a * stretch)})`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = s.w;
        ctx.beginPath();
        ctx.moveTo(s.x - len, s.y);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();
      }
    };

    let running = false;
    let onScreen = true;
    let theta = 0;   // orbit clock; runs faster while boosted
    let boost = 1;
    let prev = 0;
    const loop = (now) => {
      if (!running) return;
      const dt = Math.min(0.05, (now - prev) / 1000 || 0);
      prev = now;
      boost += (1 - boost) * Math.min(1, dt * 1.8);
      theta += dt * boost;
      place(theta);
      drawStreaks(dt * (1 + (boost - 1) * 0.7), 1 + (boost - 1) * 0.35);
      requestAnimationFrame(loop);
    };
    const sync = () => {
      const should = onScreen && !document.hidden && !reduceMotion;
      if (should && !running) { running = true; prev = performance.now(); requestAnimationFrame(loop); }
      if (!should) running = false;
    };

    const layout = () => {
      measure();
      sizeCanvas();
      if (!running) { place(reduceMotion ? 0.9 : theta); drawStreaks(0, 1); }
    };
    layout();
    if ('ResizeObserver' in window) new ResizeObserver(layout).observe(stage);
    else window.addEventListener('resize', layout);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; sync(); }).observe(stage);
    }
    document.addEventListener('visibilitychange', sync);
    sync();

    if (lively) {
      // click or tap the stage for a burst of speed
      stage.addEventListener('click', (e) => {
        boost = 10;
        stage.classList.remove('is-boost');
        void stage.offsetWidth;
        stage.classList.add('is-boost');
        setTimeout(() => stage.classList.remove('is-boost'), 950);
        burst(e.clientX, e.clientY);
      });
      if (finePointer) {
        stageWrap.addEventListener('pointermove', (e) => {
          const r = stageWrap.getBoundingClientRect();
          stage.style.setProperty('--px', clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1).toFixed(3));
          stage.style.setProperty('--py', clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1).toFixed(3));
        });
        stageWrap.addEventListener('pointerleave', () => {
          stage.style.setProperty('--px', '0');
          stage.style.setProperty('--py', '0');
        });
      }
    }
  }

  /* ---- Automation diagram: hold still when motion is reduced ----------- */
  if (reduceMotion) $$('svg.flow').forEach((svg) => { if (svg.pauseAnimations) svg.pauseAnimations(); });

  /* ---- Process board: thread that draws itself as you scroll ----------- */
  const board = $('#board');
  let boardGeo = null;
  const buildBoard = () => {
    if (!board) return;
    const svg = $('.board__path', board);
    const track = $('.board__track', board);
    const prog = $('.board__progress', board);
    const tip = $('.board__tip', board);
    const notes = $$('.note', board);
    const W = board.clientWidth;
    const H = board.clientHeight;
    const pts = [[W / 2, 0], ...notes.map((n) => [n.offsetLeft + n.offsetWidth / 2, n.offsetTop + 16]), [W / 2, H]];

    let d = `M ${pts[0][0]} ${pts[0][1]}`;
    const lens = [0];
    for (let i = 1; i < pts.length; i++) {
      const [x1, y1] = pts[i - 1];
      const [x2, y2] = pts[i];
      const my = (y1 + y2) / 2;
      d += ` C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`;
      track.setAttribute('d', d);
      lens.push(track.getTotalLength());
    }
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    prog.setAttribute('d', d);
    const total = lens[lens.length - 1];
    prog.style.strokeDasharray = `${total}`;
    boardGeo = { prog, tip, notes, pts, lens, total, H };
  };
  const updateBoard = (vh) => {
    if (!boardGeo) return;
    const { prog, tip, notes, pts, lens, total, H } = boardGeo;
    const yLine = reduceMotion ? H : clamp(vh * 0.62 - board.getBoundingClientRect().top, 0, H);
    let drawn = total;
    for (let i = 1; i < pts.length; i++) {
      if (yLine <= pts[i][1]) {
        const t = clamp((yLine - pts[i - 1][1]) / Math.max(1, pts[i][1] - pts[i - 1][1]), 0, 1);
        drawn = lens[i - 1] + t * (lens[i] - lens[i - 1]);
        break;
      }
    }
    prog.style.strokeDashoffset = `${total - drawn}`;
    if (tip) {
      const p = prog.getPointAtLength(drawn);
      tip.setAttribute('cx', p.x.toFixed(1));
      tip.setAttribute('cy', p.y.toFixed(1));
      tip.style.opacity = drawn > 4 && drawn < total - 4 ? '1' : '0';
    }
    notes.forEach((n, i) => n.classList.toggle('is-on', yLine >= pts[i + 1][1] - 4));
  };

  /* ---- Services: cards shrink back as the next one slides over --------- */
  const svcs = $$('.svc');
  const stickyMq = window.matchMedia('(min-width: 900px) and (min-height: 640px)');
  const updateStack = () => {
    const active = stickyMq.matches && !reduceMotion;
    svcs.forEach((card, i) => {
      const next = svcs[i + 1];
      if (!active || !next) { card.style.transform = ''; card.style.filter = ''; return; }
      const h = card.offsetHeight;
      const cover = clamp((card.getBoundingClientRect().top + h - next.getBoundingClientRect().top) / h, 0, 1);
      card.style.transform = cover > 0.001 ? `scale(${(1 - cover * 0.05).toFixed(4)})` : '';
      card.style.filter = cover > 0.001 ? `brightness(${(1 - cover * 0.45).toFixed(3)})` : '';
    });
  };

  /* ---- Marquee bands speed up and lean with scroll speed --------------- */
  const bandTracks = $$('.band__track');
  const bands = $$('.band');
  let velocity = 0;
  let velRaf = 0;
  const applyVelocity = () => {
    const rate = 1 + Math.min(7, Math.abs(velocity) / 420);
    bandTracks.forEach((t) => { if (t.getAnimations) t.getAnimations().forEach((a) => { a.playbackRate = rate; }); });
    const skew = clamp(-velocity / 110, -14, 14).toFixed(2);
    bands.forEach((b) => b.style.setProperty('--skew', `${skew}deg`));
  };
  const settleVelocity = () => {
    velocity *= 0.9;
    if (Math.abs(velocity) < 6) velocity = 0;
    applyVelocity();
    velRaf = velocity ? requestAnimationFrame(settleVelocity) : 0;
  };

  /* ---- Doodles drift at their own pace --------------------------------- */
  const doodles = lively ? $$('.doodle').map((el) => ({ el, speed: Number(el.dataset.par) || 0.15 })) : [];
  const updateDoodles = (vh) => {
    for (const d of doodles) {
      const host = d.el.offsetParent;
      if (!host) continue; // hidden on small screens
      const top = host.getBoundingClientRect().top + d.el.offsetTop;
      if (top < -400 || top > vh + 400) continue;
      d.el.style.transform = `translate3d(0, ${((top - vh / 2) * -d.speed).toFixed(1)}px, 0)`;
    }
  };

  /* ---- One scroll handler for everything scroll-linked ----------------- */
  const progress = $('#progress');
  let lastY = window.scrollY;
  let lastT = performance.now();
  const update = () => {
    const y = window.scrollY;
    const vh = window.innerHeight;
    const max = document.documentElement.scrollHeight - vh;
    nav.classList.toggle('is-scrolled', y > 24);
    if (progress) progress.style.transform = `scaleX(${max > 0 ? clamp(y / max, 0, 1) : 0})`;

    if (stage && stageWrap && !reduceMotion) {
      const p = clamp(1 - (stageWrap.getBoundingClientRect().top - vh * 0.18) / (vh * 0.7), 0, 1);
      stage.style.setProperty('--tilt', `${((1 - p) * 16).toFixed(2)}deg`);
      stage.style.setProperty('--zoom', (0.93 + 0.07 * p).toFixed(4));
    }

    if (lively) {
      const now = performance.now();
      const dt = Math.max(16, now - lastT);
      velocity = velocity * 0.6 + ((y - lastY) / dt) * 1000 * 0.4;
      if (!velRaf && velocity) velRaf = requestAnimationFrame(settleVelocity);
      lastT = now;
    }
    lastY = y;

    updateStack();
    updateBoard(vh);
    updateDoodles(vh);
  };
  let queued = false;
  const requestUpdate = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; update(); });
  };
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', () => { buildBoard(); requestUpdate(); });
  window.addEventListener('load', () => { buildBoard(); update(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { buildBoard(); update(); });
  buildBoard();
  update();

  /* ---- Pricing configurator -------------------------------------------- */
  const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;
  $$('[data-plan]').forEach((plan) => {
    const priceEl = $('[data-total]', plan);
    const etaEl = $('[data-eta]', plan);
    const liveEl = $('[data-live]', plan);
    const base = Number(plan.dataset.base);
    const baseDays = Number(plan.dataset.days);
    let shown = null;
    let raf = 0;

    const showPrice = (target, animate) => {
      cancelAnimationFrame(raf);
      if (!animate || reduceMotion || shown === null) { shown = target; priceEl.textContent = money(target); return; }
      const from = shown;
      const t0 = performance.now();
      const step = (now) => {
        const k = clamp((now - t0) / 520, 0, 1);
        shown = from + (target - from) * (1 - Math.pow(1 - k, 3));
        priceEl.textContent = money(shown);
        if (k < 1) raf = requestAnimationFrame(step); else shown = target;
      };
      raf = requestAnimationFrame(step);
      priceEl.classList.remove('is-pop');
      void priceEl.offsetWidth;
      priceEl.classList.add('is-pop');
    };

    const recalc = (animate) => {
      let total = base;
      let days = baseDays;
      $$('.switch', plan).forEach((sw) => {
        const on = sw.getAttribute('aria-checked') === 'true';
        if (on) { total += Number(sw.dataset.add); days += Number(sw.dataset.days); }
        sw.closest('.opt').classList.toggle('is-on', on);
        const item = $(`[data-for="${sw.dataset.key}"]`, plan);
        if (item) item.classList.toggle('off', !on);
      });
      const weeks = Math.max(1, Math.round(days / 5));
      const eta = `≈ ${weeks} week${weeks === 1 ? '' : 's'}`;
      etaEl.textContent = eta;
      showPrice(total, animate);
      if (animate && liveEl) liveEl.textContent = `Estimate ${money(total)}, about ${weeks} week${weeks === 1 ? '' : 's'}`;
    };

    plan.addEventListener('click', (e) => {
      const row = e.target.closest('.opt');
      if (!row || !plan.contains(row)) return;
      const sw = $('.switch', row);
      const on = sw.getAttribute('aria-checked') !== 'true';
      sw.setAttribute('aria-checked', String(on));
      recalc(true);
      if (on) {
        const r = sw.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + r.height / 2);
      }
    });
    recalc(false);
  });
})();
