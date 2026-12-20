/* ==========================================================================
   Rapid Tech — site interactions ("Rapid Transit")
   ========================================================================== */
(() => {
  'use strict';

  /* Contact details: change these two values to update every contact link.
     bookingUrl: a calendar link (Calendly, Cal.com and so on). Leave '' to use email. */
  const SITE = { email: 'hello@rapidtech.example', bookingUrl: '' };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const root = document.documentElement;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lively = !reduceMotion;
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---- Contact links and year ---- */
  $$('[data-email]').forEach(a => { a.href = `mailto:${SITE.email}`; a.textContent = SITE.email; });
  $$('[data-book]').forEach(a => {
    if (SITE.bookingUrl) { a.href = SITE.bookingUrl; a.target = '_blank'; a.rel = 'noopener'; }
    else a.href = `mailto:${SITE.email}?subject=Project%20inquiry`;
  });
  $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

  /* ---- Kinetic headings: wrap each word so it can slide up ---- */
  let wi = 0;
  const wrapWord = content => {
    const w = document.createElement('span');
    const inner = document.createElement('span');
    w.className = 'w';
    inner.style.setProperty('--wi', wi++);
    if (typeof content === 'string') inner.textContent = content; else inner.appendChild(content);
    w.appendChild(inner);
    return w;
  };
  const splitNode = el => {
    Array.from(el.childNodes).forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          frag.appendChild(/^\s+$/.test(part) ? document.createTextNode(' ') : wrapWord(part));
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) {
        if (n.hasAttribute('data-word')) {
          const mark = document.createComment('');
          n.replaceWith(mark);
          mark.replaceWith(wrapWord(n));
        } else splitNode(n);
      }
    });
  };
  $$('[data-split]').forEach(el => {
    if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    wi = 0;
    splitNode(el);
  });

  /* ---- Scrolling tickers: repeat the content so the loop is seamless ---- */
  $$('.marq').forEach(m => { m.innerHTML = m.innerHTML.repeat(4); });

  /* ---- Text scramble for the small sign labels ---- */
  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const scramble = el => {
    if (!lively) return;
    const final = el.textContent;
    const total = 14;
    let f = 0;
    const tick = () => {
      f++;
      if (f >= total) { el.textContent = final; return; }
      el.textContent = final.split('').map((ch, i) =>
        (ch === ' ' || i < (f / total) * final.length) ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0]).join('');
      setTimeout(tick, 38);
    };
    tick();
  };

  /* ---- Confetti: the paper punched out of a ticket ---- */
  const COLORS = ['#0465FD', '#4A90FF', '#8DB8FF', '#C9DEFF', '#EEF2F9'];
  const burst = (x, y) => {
    if (!lively || !document.body.animate) return;
    for (let i = 0; i < 18; i++) {
      const b = document.createElement('i');
      const s = 5 + Math.random() * 7;
      const a = Math.random() * Math.PI * 2;
      const d = 40 + Math.random() * 90;
      b.className = 'bit';
      b.style.cssText = `left:${x}px;top:${y}px;width:${s}px;height:${s}px;margin:${-s / 2}px;background:${COLORS[i % COLORS.length]};border-radius:${i % 3 ? '50%' : '2px'}`;
      document.body.appendChild(b);
      b.animate([
        { transform: 'translate(0,0) rotate(0)', opacity: 1 },
        { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d + 70}px) rotate(${Math.random() * 540 - 270}deg)`, opacity: 0 }
      ], { duration: 700 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => b.remove();
    }
  };

  /* ---- Menu (small screens) ---- */
  const bar = $('#nav');
  const menuBtn = $('.bar__toggle');
  const setMenu = open => {
    bar.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', open);
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  menuBtn.addEventListener('click', () => setMenu(!bar.classList.contains('is-open')));
  $$('.bar__links a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* ---- Station clock and board time: your real local time ---- */
  const NS = 'http://www.w3.org/2000/svg';
  const ticks = $('#clkTicks');
  if (ticks) {
    for (let i = 0; i < 60; i++) {
      const major = i % 5 === 0;
      const a = i * 6 * Math.PI / 180;
      const r1 = major ? 41 : 46;
      const l = document.createElementNS(NS, 'line');
      l.setAttribute('x1', (60 + Math.sin(a) * r1).toFixed(2));
      l.setAttribute('y1', (60 - Math.cos(a) * r1).toFixed(2));
      l.setAttribute('x2', (60 + Math.sin(a) * 50).toFixed(2));
      l.setAttribute('y2', (60 - Math.cos(a) * 50).toFixed(2));
      if (major) l.setAttribute('class', 'is-major');
      ticks.appendChild(l);
    }
  }
  const handH = $('#clkH'), handM = $('#clkM'), handS = $('#clkS'), depTime = $('#depTime');
  const pad = n => String(n).padStart(2, '0');
  const secondsToday = d => d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
  const clockStart = secondsToday(new Date());
  let clockTicks = 0;
  const tickClock = () => {
    const d = new Date();
    if (depTime) depTime.textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    if (!handS) return;
    /* angles only ever grow, so the hands never spin backwards */
    const gone = clockTicks++;
    handS.style.transform = `rotate(${((clockStart % 60) + gone) * 6}deg)`;
    handM.style.transform = `rotate(${(((clockStart / 60) % 60) + gone / 60) * 6}deg)`;
    handH.style.transform = `rotate(${(((clockStart / 3600) % 12) + gone / 3600) * 30}deg)`;
  };
  tickClock();
  setInterval(tickClock, 1000);

  /* ---- Departure board: split-flap letters ---- */
  $$('.dep__row').forEach(row => {
    const parts = $$('.flaps', row).map(f => f.textContent.trim());
    row.setAttribute('aria-label', `Line ${row.dataset.line}: ${parts.join(', ')}`);
  });
  const FLAP = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const flaps = $$('.flaps').map(el => {
    const n = +el.dataset.n;
    const text = el.textContent.trim();
    el.textContent = '';
    el.style.setProperty('--n', n);
    el.classList.add('is-built');
    el.setAttribute('aria-hidden', 'true');
    const cells = Array.from({ length: n }, () => {
      const c = document.createElement('span');
      c.className = 'flap';
      el.appendChild(c);
      return c;
    });
    return { el, n, text, now: '', cells, cycle: el.dataset.cycle ? el.dataset.cycle.split('|') : null, ci: 0 };
  });
  const setFlaps = (f, text, instant) => {
    const target = text.toUpperCase().padEnd(f.n).slice(0, f.n);
    f.now = text;
    f.cells.forEach((cell, i) => {
      const to = target[i] === ' ' ? '' : target[i];
      if (cell.dataset.to === to) return;
      cell.dataset.to = to;
      if (instant) { cell.textContent = to; return; }
      const steps = 3 + ((Math.random() * 5) | 0);
      let k = 0;
      const step = () => {
        if (cell.dataset.to !== to) return; /* a newer change took over */
        k++;
        cell.textContent = k >= steps ? to : FLAP[(Math.random() * FLAP.length) | 0];
        if (cell.animate) cell.animate([{ transform: 'scaleY(.15)', filter: 'brightness(1.7)' }, { transform: 'none', filter: 'none' }], { duration: 70 });
        if (k < steps) setTimeout(step, 48);
      };
      setTimeout(step, i * 30);
    });
  };
  const reflip = f => { f.cells.forEach(c => { c.dataset.to = '?'; }); setFlaps(f, f.now); };
  let boardLive = false;
  let boardVisible = true;
  const boardIn = () => {
    flaps.forEach((f, i) => setTimeout(() => setFlaps(f, f.text, !lively), lively ? 200 + Math.floor(i / 3) * 220 : 0));
    setTimeout(() => { boardLive = true; }, 2200);
  };
  const board = $('#board');
  if (board && 'IntersectionObserver' in window) {
    new IntersectionObserver(es => { boardVisible = es[0].isIntersecting; }).observe(board);
  }
  if (lively) {
    setInterval(() => {
      if (!boardLive || !boardVisible || document.hidden) return;
      const pool = flaps.filter(f => f.cycle);
      const f = pool[(Math.random() * pool.length) | 0];
      f.ci = (f.ci + 1) % f.cycle.length;
      setFlaps(f, f.cycle[f.ci]);
    }, 3600);
    if (canHover) {
      $$('.dep__row').forEach(row => {
        const mine = flaps.filter(f => row.contains(f.el) && !f.cycle);
        row.addEventListener('pointerenter', () => { if (boardLive) mine.forEach(reflip); });
      });
    }
  }

  /* ---- Network map: the lines change as you scroll ----
     Wide, tall screens: the map pins and the page scroll steps through the four lines.
     Everywhere else: the services are stacked, the map sticks above them and the one
     you are reading lights up. The breakpoint matches the one in style.css. */
  const net = $('#net');
  const netPin = $('#netpin');
  const netMap = $('.net__map');
  const netHint = $('#netHint');
  const ltabs = $$('.ltab');
  const lpanels = $$('.lpanel');
  const lineNames = ltabs.map(t => t.textContent.replace(/^\d+/, '').trim());
  const hintRest = netHint ? netHint.textContent : '';
  const mqPin = matchMedia('(min-width: 981px) and (min-height: 620px)');
  const mqWide = matchMedia('(min-width: 981px)');
  let lineNow = '1';
  let netStick = 0;   // how far below the top of the window the pinned map (or a service you jump to) sits
  let netFocus = 0;   // stacked layout: a service lights up once its top passes this height
  let netKey = '';
  const tabKeys = (tabs, pick) => tabs.forEach((t, i) => t.addEventListener('keydown', e => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    let j = null;
    if (step) j = (i + step + tabs.length) % tabs.length;
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = tabs.length - 1;
    if (j === null) return;
    e.preventDefault();
    pick(tabs[j]);
    tabs[j].focus({ preventScroll: true });
  }));
  const showHint = () => {
    if (!netHint) return;
    const i = +lineNow;
    netHint.textContent = i < ltabs.length ? `Keep scrolling ↓ next: Line ${i + 1} · ${lineNames[i]}` : hintRest;
  };
  const setLine = id => {
    if (!net || id === lineNow) return;
    net.style.setProperty('--dir', +id > +lineNow ? 1 : -1);
    lineNow = id;
    net.dataset.active = id;
    ltabs.forEach(t => {
      const on = t.dataset.line === id;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
    });
    lpanels.forEach(p => p.classList.toggle('is-on', p.dataset.line === id));
    showHint();
  };
  const measureNet = () => {
    if (!net || !netPin) return;
    if (mqPin.matches) {
      netPin.style.setProperty('--net-h', net.offsetHeight + 'px');
      netStick = parseFloat(getComputedStyle(net).top) || 0;
      return;
    }
    const top = parseFloat(getComputedStyle(netMap).top);   // not a number when the map does not stick
    const under = mqWide.matches || isNaN(top) ? NaN : top + netMap.offsetHeight;
    netStick = isNaN(under) ? 90 : under + 18;
    netFocus = isNaN(under) ? innerHeight * 0.5 : under + (innerHeight - under) * 0.45;
  };
  const updateNet = () => {
    if (!net || !netPin) return;
    const n = ltabs.length;
    let id = 1, prog = 0;
    if (mqPin.matches) {
      const travel = Math.max(1, netPin.offsetHeight - net.offsetHeight);
      const p = clamp((netStick - netPin.getBoundingClientRect().top) / travel);
      const f = Math.min(p * n, n - 0.001);
      id = Math.floor(f) + 1;
      prog = p >= 1 ? 1 : f - Math.floor(f);
    } else {
      lpanels.forEach((el, i) => { if (el.getBoundingClientRect().top <= netFocus) id = i + 1; });
    }
    setLine(String(id));
    const key = id + ':' + prog.toFixed(3);
    if (key === netKey) return;
    netKey = key;
    ltabs.forEach((t, i) => t.style.setProperty('--p', i + 1 === id ? prog.toFixed(3) : '0'));
  };
  /* tabs, the map and the departure board all scroll to a line, so the page position
     and the line on show never disagree */
  const goLine = id => {
    if (!net || !netPin) return;
    const i = +id - 1;
    let y, jump = reduceMotion;
    if (mqPin.matches) {
      const travel = netPin.offsetHeight - net.offsetHeight;
      const top = netPin.getBoundingClientRect().top;
      y = top + scrollY - netStick + travel * (i + 0.06) / ltabs.length;
      // while the map is pinned nothing moves on screen, so go straight there
      jump = jump || (top <= netStick + 1 && top >= netStick - travel - 1);
    } else {
      y = lpanels[i].getBoundingClientRect().top + scrollY - netStick;
    }
    y = Math.max(0, y);
    try { scrollTo({ top: y, behavior: jump ? 'instant' : 'smooth' }); } catch (e) { scrollTo(0, y); }
    if (jump) update();
  };
  showHint();
  ltabs.forEach(t => t.addEventListener('click', () => goLine(t.dataset.line)));
  tabKeys(ltabs, t => goLine(t.dataset.line));
  $$('.hit', net).forEach(h => h.addEventListener('click', () => goLine(h.dataset.line)));
  $$('.dep__row').forEach(row => row.addEventListener('click', e => {
    if (row.dataset.line === '1') return;   // the plain link already lands on line 1
    e.preventDefault();
    goLine(row.dataset.line);
  }));
  const map = $('.map');
  if (reduceMotion && map && map.pauseAnimations) map.pauseAnimations();

  /* ---- Route: the train follows your scroll ---- */
  const tripBody = $('.trip__body');
  const stops = $$('.stop');
  const stopNames = stops.map(s => $('h3', s).textContent);
  const tripLed = $('#tripLed'), tripLabel = $('#tripLabel');
  const mqVertical = matchMedia('(max-width: 899px)');
  let dots = [];
  let ledState = '';
  const measureTrip = () => { dots = stops.map(s => (mqVertical.matches ? s.offsetTop : s.offsetLeft) + 12); };
  const updateTrip = () => {
    if (!tripBody || !dots.length) return;
    const r = tripBody.getBoundingClientRect();
    const vh = innerHeight;
    const first = dots[0], last = dots[dots.length - 1];
    let x, started;
    if (mqVertical.matches) {
      const raw = vh * 0.55 - r.top;
      started = raw > first;
      x = clamp(raw, first, last);
    } else {
      const p = clamp((vh * 0.82 - r.top) / (vh * 0.5));
      started = p > 0.004;
      x = first + p * (last - first);
    }
    tripBody.style.setProperty('--x', x.toFixed(1) + 'px');
    let reached = 0;
    stops.forEach((s, i) => {
      const on = started && x >= dots[i] - 1;
      s.classList.toggle('is-on', on);
      if (on) reached = i + 1;
    });
    const at = reached > 0 && (reached === stops.length || x - dots[reached - 1] < 34);
    const label = at ? 'Now at' : 'Next station';
    const name = stopNames[at ? reached - 1 : reached];
    if (ledState !== label + name && tripLed) {
      ledState = label + name;
      tripLabel.textContent = label;
      tripLed.textContent = name;
      scramble(tripLed);
    }
  };

  /* ---- Strip map, "next stop" sign and menu highlight ---- */
  const railEl = $('#rail');
  const nextStop = $('#nextStop');
  const secIds = ['top', 'lines', 'charter', 'route', 'fares', 'contact'];
  const secNames = ['Platform', 'Services', 'Why us', 'Process', 'Pricing', 'Contact'];
  const secs = secIds.map(id => document.getElementById(id));
  const railStops = $$('li', railEl);
  const navLinks = $$('.bar__links a');
  let secTops = [];
  let curSec = -1;
  function measure() {
    const max = Math.max(1, root.scrollHeight - innerHeight);
    let prev = 0;
    secTops = secs.map((s, i) => {
      const top = i === 0 ? 0 : Math.min(max, s.getBoundingClientRect().top + scrollY - 90);
      prev = Math.max(prev, top);
      return prev;
    });
    measureNet();
    measureTrip();
  }
  const updateRail = () => {
    const y = scrollY;
    const last = secTops.length - 1;
    let i = 0;
    while (i < last && y >= secTops[i + 1] - 1) i++;
    const t = i < last ? clamp((y - secTops[i]) / Math.max(1, secTops[i + 1] - secTops[i])) : 0;
    railEl.style.setProperty('--f', ((i + t) / last).toFixed(4));
    if (i === curSec) return;
    curSec = i;
    railStops.forEach((li, k) => li.classList.toggle('is-on', k <= i));
    navLinks.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + secIds[i]));
    if (nextStop) {
      nextStop.textContent = i < last ? secNames[i + 1] : 'Terminus';
      scramble(nextStop);
    }
  };

  /* ---- Fares: tabs, switches and the printed ticket ---- */
  const money = n => '$' + Math.round(n).toLocaleString('en-US');
  const fareTabs = $$('.faretab');
  const fares = $$('.fare');
  const printTicket = fare => {
    const wrap = fare && $('.ticketwrap', fare);
    if (!wrap || !lively) return;
    wrap.classList.remove('is-printing');
    void wrap.offsetWidth;
    wrap.classList.add('is-printing');
  };
  $$('.ticketwrap').forEach(w => w.addEventListener('animationend', e => {
    if (e.animationName === 'print') w.classList.remove('is-printing');
  }));
  const selectFare = (tab, print) => {
    fareTabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
    });
    fares.forEach(f => {
      const on = f.id === tab.getAttribute('aria-controls');
      f.hidden = !on;
      if (on && print) printTicket(f);
    });
    measure();
  };
  fareTabs.forEach(t => t.addEventListener('click', () => selectFare(t, true)));
  tabKeys(fareTabs, t => selectFare(t, true));

  $$('[data-plan]').forEach(plan => {
    const base = +plan.dataset.base;
    const baseDays = +plan.dataset.days;
    const switches = $$('.switch', plan);
    const totalEl = $('[data-total]', plan);
    const etaEl = $('[data-eta]', plan);
    const live = $('[data-live]', plan);
    const priceEl = $('.ticket__price', plan);
    const monthly = !!$('.ticket__price small', plan);
    let shown = null;
    let raf = 0;
    const calc = announce => {
      let total = base;
      let days = baseDays;
      switches.forEach(sw => {
        const on = sw.getAttribute('aria-checked') === 'true';
        const li = $(`[data-for="${sw.dataset.key}"]`, plan);
        sw.closest('.opt').classList.toggle('is-on', on);
        if (li) li.classList.toggle('off', !on);
        if (on) { total += +sw.dataset.add; days += +sw.dataset.days; }
      });
      const weeks = Math.max(1, Math.ceil(days / 5));
      const eta = `≈ ${weeks} week${weeks === 1 ? '' : 's'}`;
      etaEl.textContent = eta;
      cancelAnimationFrame(raf);
      if (shown === null || !lively) {
        shown = total;
        totalEl.textContent = money(total);
      } else {
        const from = shown;
        const t0 = performance.now();
        const run = now => {
          const p = clamp((now - t0) / 450);
          shown = from + (total - from) * (1 - Math.pow(1 - p, 3));
          totalEl.textContent = money(shown);
          if (p < 1) raf = requestAnimationFrame(run); else shown = total;
        };
        raf = requestAnimationFrame(run);
        priceEl.classList.remove('is-pop');
        void priceEl.offsetWidth;
        priceEl.classList.add('is-pop');
      }
      if (announce && live) live.textContent = `Estimate updated: ${money(total)}${monthly ? ' per month' : ''}, ${eta}.`;
    };
    $$('.opt', plan).forEach(opt => opt.addEventListener('click', () => {
      const sw = $('.switch', opt);
      const on = sw.getAttribute('aria-checked') !== 'true';
      sw.setAttribute('aria-checked', on);
      calc(true);
      if (on) {
        const r = sw.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + r.height / 2);
      }
    }));
    calc(false);
  });
  if (fareTabs.length) selectFare(fareTabs[0], false);

  /* ---- Footer nameplate: letters lift as the pointer passes ---- */
  const plate = $('.plate');
  if (plate) {
    const text = plate.textContent;
    plate.textContent = '';
    const letters = text.split('').map(ch => {
      const s = document.createElement('span');
      s.textContent = ch === ' ' ? '\u00A0' : ch;
      plate.appendChild(s);
      return s;
    });
    if (lively && canHover) {
      plate.addEventListener('pointermove', e => {
        const centres = letters.map(s => { const r = s.getBoundingClientRect(); return r.left + r.width / 2; });
        const reach = plate.getBoundingClientRect().width * 0.22;
        letters.forEach((s, i) => {
          const k = clamp(1 - Math.abs(centres[i] - e.clientX) / reach);
          s.style.translate = `0 ${(-k * 16).toFixed(1)}%`;
          s.style.color = k > 0.45 ? 'var(--blue-2)' : '';
        });
      });
      plate.addEventListener('pointerleave', () => letters.forEach(s => { s.style.translate = ''; s.style.color = ''; }));
    }
  }

  /* ---- Reveal on scroll ---- */
  const onReveal = el => {
    el.classList.add('in');
    $$('[data-scramble]', el).forEach(scramble);
    if (el === net) setTimeout(() => net.classList.add('is-drawn'), lively ? 1500 : 0);
    if (el === board) boardIn();
    if (el.classList.contains('fares')) printTicket(fares.find(f => !f.hidden));
  };
  const beginReveals = () => {
    const els = $$('.reveal');
    if (!('IntersectionObserver' in window)) { els.forEach(onReveal); return; }
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        onReveal(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(el => io.observe(el));
  };

  /* ---- One scroll loop for everything that follows the page ---- */
  let ticking = false;
  const update = () => { ticking = false; updateRail(); updateNet(); updateTrip(); };
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  const remeasure = () => { measure(); request(); };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', remeasure);
  addEventListener('load', remeasure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
  measure();
  update();

  /* ---- Intro: the doors open once per browser session ---- */
  const doors = $('.doors');
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    root.classList.add('loaded');
    beginReveals();
  };
  if (doors && lively && !root.classList.contains('no-intro')) {
    setTimeout(() => {
      doors.classList.add('is-open');
      try { sessionStorage.setItem('rt-doors', '1'); } catch (e) {}
      setTimeout(start, 380);
      setTimeout(() => doors.remove(), 1400);
    }, 750);
  } else {
    if (doors) doors.remove();
    setTimeout(start, 60);
  }
})();
