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

  /* ---- Board ticker: greets you by your own clock ---- */
  const depMarq = $('.dep__ticker .marq');
  if (depMarq) {
    const h = new Date().getHours();
    const hello = document.createElement('span');
    hello.textContent = h >= 5 && h < 12 ? 'Good morning' : h >= 12 && h < 17 ? 'Good afternoon' : h >= 17 && h < 22 ? 'Good evening' : 'Night service running';
    depMarq.prepend(hello);
  }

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
  let askLine = 0;            // "Where to?": the line the visitor picked, 0 for none
  let paintAsk = () => {};    // filled in further down, once the lines are known
  const boardIn = () => {
    flaps.forEach((f, i) => setTimeout(() => setFlaps(f, f.text, !lively), lively ? 200 + Math.floor(i / 3) * 220 : 0));
    setTimeout(() => { boardLive = true; paintAsk(); }, 2200);
  };
  const board = $('#board');
  if (board && 'IntersectionObserver' in window) {
    new IntersectionObserver(es => { boardVisible = es[0].isIntersecting; }).observe(board);
  }
  if (lively) {
    setInterval(() => {
      if (!boardLive || !boardVisible || document.hidden || askLine) return;   // a picked line keeps its status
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

  /* ---- Scroll steps: shared by the network map and the ticket machine ----
     `stage` sits inside `pin`. When the screen is wide and the stage fits in the window,
     the stage pins and the page scroll steps through `items`, one at a time (the scroll
     distance is the pin's ::after in style.css). Otherwise the items are stacked and the
     one crossing the focus height is the current one. data-mode on `pin` tells the
     stylesheet which of the two layouts is in use. */
  const barH = parseFloat(getComputedStyle(root).getPropertyValue('--bar')) || 65;
  const mqWide = matchMedia('(min-width: 981px)');
  const tabKeys = (tabs, pick) => tabs.forEach((t, i) => t.addEventListener('keydown', e => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    let j = null;
    if (step) j = (i + step + tabs.length) % tabs.length;
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = tabs.length - 1;
    if (j === null) return;
    e.preventDefault();
    pick(j);
    tabs[j].focus({ preventScroll: true });
  }));
  const makeSteps = ({ pin, stage, items, tabs, onPick, stacked }) => {
    if (!pin || !stage || !items.length) return { measure() {}, update() {}, go() {} };
    const n = items.length;
    let now = 0;
    let pinned = false;
    let stick = 0;    // how far below the top of the window the pinned stage (or an item you jump to) sits
    let focus = 0;    // stacked: an item becomes current once its top passes this height
    let key = '';
    const pick = i => {
      if (i === now) return;
      stage.style.setProperty('--dir', i > now ? 1 : -1);
      now = i;
      tabs.forEach((t, k) => {
        t.setAttribute('aria-selected', k === i);
        t.tabIndex = k === i ? 0 : -1;
      });
      items.forEach((el, k) => el.classList.toggle('is-on', k === i));
      onPick(i, pinned);
    };
    const measure = () => {
      pinned = mqWide.matches;
      pin.dataset.mode = pinned ? 'pin' : 'stack';
      if (pinned && stage.offsetHeight > innerHeight - barH - 20) {   // too tall to pin in this window
        pinned = false;
        pin.dataset.mode = 'stack';
      }
      if (pinned) {
        pin.style.setProperty('--stage-h', stage.offsetHeight + 'px');
        stick = parseFloat(getComputedStyle(stage).top) || 0;
      } else {
        ({ stick, focus } = stacked());
      }
    };
    const update = () => {
      let i = 0, prog = 0;
      if (pinned) {
        const travel = Math.max(1, pin.offsetHeight - stage.offsetHeight);
        const p = clamp((stick - pin.getBoundingClientRect().top) / travel);
        const f = Math.min(p * n, n - 0.001);
        i = Math.floor(f);
        prog = p >= 1 ? 1 : f - i;
      } else {
        items.forEach((el, k) => { if (el.getBoundingClientRect().top <= focus) i = k; });
      }
      pick(i);
      const state = i + ':' + prog.toFixed(3);
      if (state === key) return;
      key = state;
      tabs.forEach((t, k) => t.style.setProperty('--p', k === i ? prog.toFixed(3) : '0'));   // fills the current tab
    };
    /* tabs and other shortcuts scroll to an item, so the page position and the item on
       show never disagree */
    const go = i => {
      let y, jump = reduceMotion;
      if (pinned) {
        const travel = pin.offsetHeight - stage.offsetHeight;
        const top = pin.getBoundingClientRect().top;
        y = top + scrollY - stick + travel * (i + 0.06) / n;
        // while the stage is pinned nothing moves on screen, so go straight there
        jump = jump || (top <= stick + 1 && top >= stick - travel - 1);
      } else {
        y = items[i].getBoundingClientRect().top + scrollY - stick;
      }
      y = Math.max(0, y);
      try { scrollTo({ top: y, behavior: jump ? 'instant' : 'smooth' }); } catch (e) { scrollTo(0, y); }
      if (jump) update();
    };
    return { measure, update, go };
  };

  /* ---- Network map: the lines change as you scroll ----
     Pinned, the map stays put and the line details swap. Stacked, the map sticks above
     the services and the one you are reading lights up. */
  const net = $('#net');
  const netMap = $('.net__map');
  const netHint = $('#netHint');
  const ltabs = $$('.ltab');
  const lineNames = ltabs.map(t => t.textContent.replace(/^\d+/, '').trim());
  const hintRest = netHint ? netHint.textContent : '';
  const showHint = i => {
    if (netHint) netHint.textContent = i + 1 < ltabs.length ? `Keep scrolling ↓ next: Line ${i + 2} · ${lineNames[i + 1]}` : hintRest;
  };
  const netSteps = makeSteps({
    pin: $('#netpin'), stage: net, items: $$('.lpanel'), tabs: ltabs,
    onPick: i => { net.dataset.active = String(i + 1); showHint(i); },
    stacked: () => {
      const top = parseFloat(getComputedStyle(netMap).top);   // not a number when the map does not stick
      if (mqWide.matches || isNaN(top)) return { stick: barH + 25, focus: innerHeight * 0.5 };
      const under = top + netMap.offsetHeight;
      return { stick: under + 18, focus: under + (innerHeight - under) * 0.45 };
    },
  });
  showHint(0);
  ltabs.forEach((t, i) => t.addEventListener('click', () => netSteps.go(i)));
  tabKeys(ltabs, i => netSteps.go(i));
  $$('.hit', net).forEach(h => h.addEventListener('click', () => netSteps.go(+h.dataset.line - 1)));
  $$('.dep__row').forEach(row => row.addEventListener('click', e => {
    if (row.dataset.line === '1') return;   // the plain link already lands on line 1
    e.preventDefault();
    netSteps.go(+row.dataset.line - 1);
  }));

  /* ---- "Where to?": pick a goal and the board points you to a line ---- */
  const chips = $$('.chip');
  const askAns = $('#askAns'), askSay = $('#askSay'), askRide = $('#askRide');
  const askRest = askAns ? askAns.textContent : '';
  const depRows = $$('.dep__row');
  paintAsk = () => {
    if (!boardLive || !askLine) return;
    depRows.forEach(row => {
      const on = +row.dataset.line === askLine;
      const status = flaps.find(f => f.cycle && row.contains(f.el));
      if (status) setFlaps(status, on ? 'Boarding' : 'On time', !lively);
      if (on && lively) flaps.filter(f => !f.cycle && row.contains(f.el)).forEach(reflip);
    });
  };
  const ask = line => {
    askLine = line === askLine ? 0 : line;   // the same choice again clears it
    const name = askLine ? lineNames[askLine - 1] : '';
    chips.forEach(c => c.setAttribute('aria-pressed', +c.dataset.line === askLine));
    depRows.forEach(row => row.classList.toggle('is-pick', +row.dataset.line === askLine));
    askAns.textContent = askLine ? `Now boarding · Line ${askLine} · ${name} · Platform ${askLine}` : askRest;
    askAns.parentNode.classList.toggle('is-set', askLine > 0);
    askSay.textContent = askLine ? `Line ${askLine}, ${name}, is your line.` : '';
    askRide.hidden = !askLine;
    if (askLine) {
      $('span', askRide).textContent = `Ride Line ${askLine}`;
      scramble(askAns);
    }
    paintAsk();
  };
  if (askAns && askSay && askRide) {
    chips.forEach(c => c.addEventListener('click', () => ask(+c.dataset.line)));
    askRide.addEventListener('click', () => netSteps.go(askLine - 1));
  }

  /* ---- Hero tracks: catch a train on each line (a small pointer game) ---- */
  const floatTag = (x, y, text) => {
    const t = document.createElement('i');
    t.className = 'tag';
    t.textContent = text;
    t.style.left = clamp(x, 90, innerWidth - 90) + 'px';
    t.style.top = (y - 16) + 'px';
    document.body.appendChild(t);
    t.animate([
      { opacity: 0, transform: 'translateY(8px)' },
      { opacity: 1, transform: 'translateY(0)', offset: 0.18 },
      { opacity: 1, transform: 'translateY(-10px)', offset: 0.75 },
      { opacity: 0, transform: 'translateY(-22px)' }
    ], { duration: 1200, easing: 'ease-out' }).onfinish = () => t.remove();
  };
  const catchEl = $('#catch');
  const gameTracks = $('.hero .tracks');
  if (catchEl && gameTracks && lively && document.body.animate) {
    const catchMsg = $('#catchMsg'), catchN = $('#catchN');
    const trks = $$('.trk', gameTracks);
    const caught = new Set();
    catchEl.classList.add('is-live');
    gameTracks.classList.add('is-game');
    gameTracks.addEventListener('pointerdown', e => {
      const car = e.target.closest('.car');
      if (!car) return;
      const i = trks.indexOf(car.parentNode);
      const line = `Line ${i + 1} · ${lineNames[i]}`;
      car.animate([{ scale: '1 1' }, { scale: '1.3 2.6' }, { scale: '1 1' }], { duration: 420, easing: 'cubic-bezier(.2, 1.5, .35, 1)' });
      floatTag(e.clientX, e.clientY, line);
      if (caught.has(i)) return;
      caught.add(i);
      car.parentNode.classList.add('is-caught');
      catchN.textContent = `${caught.size}/${trks.length}`;
      if (caught.size < trks.length) { catchMsg.textContent = `${line} caught`; return; }
      catchMsg.textContent = 'All four caught. Told you we run fast.';
      catchEl.classList.add('is-done');
      burst(e.clientX, e.clientY);
    });
  }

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

  /* ---- Day pass (in the terminus): a stop is punched once you have spent a moment
     there, so a stop you jumped past stays open and links back to it ---- */
  const pass = $('#pass');
  const passStops = $$('.pass__stops li');
  const passCount = $('#passCount'), passNote = $('#passNote');
  const passRest = passNote ? passNote.textContent : '';
  let punched = secIds.map(() => false);
  try {
    const saved = sessionStorage.getItem('rt-pass') || '';
    if (saved.length === punched.length) punched = saved.split('').map(c => c === '1');
  } catch (e) {}
  const listOf = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
  const paintPass = () => {
    if (!pass) return;
    const left = secNames.filter((name, i) => !punched[i]);
    const done = punched.length - left.length;
    passStops.forEach((li, i) => {
      li.classList.toggle('is-on', punched[i]);
      $('a', li).setAttribute('aria-label', `${secNames[i]}: ${punched[i] ? 'visited' : 'not visited yet'}`);
    });
    passCount.textContent = `${done} of ${punched.length} stops`;
    pass.classList.toggle('is-done', !left.length);
    passNote.textContent = !left.length ? 'Pass complete. You’ve ridden the whole network.'
      : !done ? passRest
      : left.length === 1 ? `One stop left: ${left[0]}.`
      : `${left.length} stops left: ${listOf(left)}. Pick one to ride it.`;
  };
  const punch = i => {
    if (!pass || punched[i] || document.hidden) return;
    punched[i] = true;
    try { sessionStorage.setItem('rt-pass', punched.map(p => (p ? '1' : '0')).join('')); } catch (e) {}
    paintPass();
    if (!punched.every(Boolean)) return;
    const r = pass.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0) burst(r.left + r.width / 2, r.top + r.height / 2);
  };
  /* the last stop is punched while you are looking at the pass, so you see it happen */
  const lastStop = secIds.length - 1;
  const watchPass = pass && 'IntersectionObserver' in window;
  if (watchPass) {
    let seen = 0;
    new IntersectionObserver(entries => {
      clearTimeout(seen);
      if (entries[0].isIntersecting) seen = setTimeout(() => punch(lastStop), 1100);
    }, { threshold: 0.6 }).observe(pass);
  }
  let dwell = 0;
  const armPunch = i => {
    clearTimeout(dwell);
    if (i < 0 || (watchPass && i === lastStop)) return;
    dwell = setTimeout(() => { if (i === curSec) punch(i); }, 1400);
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) armPunch(curSec); });
  paintPass();

  function measure() {
    const max = Math.max(1, root.scrollHeight - innerHeight);
    let prev = 0;
    secTops = secs.map((s, i) => {
      const top = i === 0 ? 0 : Math.min(max, s.getBoundingClientRect().top + scrollY - 90);
      prev = Math.max(prev, top);
      return prev;
    });
    netSteps.measure();
    fareSteps.measure();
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
    armPunch(i);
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
  /* Pinned, the machine stays put and each fare prints its ticket as you scroll to it.
     Stacked, the fares follow one another (see watchFares below). */
  const farePin = $('#farepin');
  const fareSteps = makeSteps({
    pin: farePin, stage: $('#farestage'), items: fares, tabs: fareTabs,
    onPick: (i, pinned) => { if (pinned) printTicket(fares[i]); },
    stacked: () => ({ stick: barH + 24, focus: innerHeight * 0.55 }),
  });
  fareTabs.forEach((t, i) => t.addEventListener('click', () => fareSteps.go(i)));
  tabKeys(fareTabs, i => fareSteps.go(i));
  /* stacked fares: each one arrives, and prints its ticket, when you reach it */
  const watchFares = () => {
    if (!('IntersectionObserver' in window)) { fares.forEach(f => f.classList.add('is-seen')); return; }
    const seen = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      seen.unobserve(e.target);
      e.target.classList.add('is-seen');
    }), { rootMargin: '0px 0px -10% 0px' });
    fares.forEach(f => seen.observe(f));
    const printed = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting || !farePin || farePin.dataset.mode !== 'stack') return;
      printed.unobserve(e.target);
      printTicket(e.target.closest('.fare'));
    }), { threshold: 0.35 });
    $$('.ticketwrap').forEach(w => printed.observe(w));
  };

  /* ---- Your name on the ticket: typed once, printed on all three ---- */
  let passenger = '';
  const mailers = [];
  const paxInputs = $$('[data-pax]');
  paxInputs.forEach(inp => {
    inp.addEventListener('input', () => {
      passenger = inp.value.replace(/\s+/g, ' ').trim();
      paxInputs.forEach(o => { if (o !== inp) o.value = inp.value; });
      mailers.forEach(m => m());
    });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); });
    inp.addEventListener('change', () => { if (passenger) printTicket(inp.closest('.fare')); });
  });

  $$('[data-plan]').forEach(plan => {
    const base = +plan.dataset.base;
    const baseDays = +plan.dataset.days;
    const switches = $$('.switch', plan);
    const totalEl = $('[data-total]', plan);
    const etaEl = $('[data-eta]', plan);
    const live = $('[data-live]', plan);
    const priceEl = $('.ticket__price', plan);
    const monthly = !!$('.ticket__price small', plan);
    const book = $('[data-book]', plan);
    const planName = $('.ticket__plan', plan).textContent.trim();
    let quote = '';
    /* with no booking link set, "Book a call" opens an email that carries this ticket */
    const setMail = () => {
      if (!book || SITE.bookingUrl) return;
      const picked = switches.filter(sw => sw.getAttribute('aria-checked') === 'true').map(sw => sw.getAttribute('aria-label'));
      const body = [
        'Hi Rapid Tech,',
        '',
        `${passenger ? `I'm ${passenger}. ` : ''}I'd like to talk about ${planName}.`,
        '',
        `Add-ons: ${picked.length ? picked.join(', ') : 'none'}`,
        `Estimate shown on your site: ${quote}`,
      ].join('\r\n');
      book.href = `mailto:${SITE.email}?subject=${encodeURIComponent('Project inquiry: ' + planName)}&body=${encodeURIComponent(body)}`;
    };
    mailers.push(setMail);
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
      quote = `${money(total)}${monthly ? ' per month' : ''}, ${eta}`;
      setMail();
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

  /* ---- The ticket leans toward the pointer and catches the light ---- */
  if (lively && canHover) {
    $$('.ticketwrap').forEach(wrap => {
      const ticket = $('.ticket', wrap);
      wrap.addEventListener('pointermove', e => {
        const r = wrap.getBoundingClientRect();
        const px = clamp((e.clientX - r.left) / r.width);
        const py = clamp((e.clientY - r.top) / r.height);
        ticket.style.setProperty('--ry', ((px - 0.5) * 9).toFixed(2) + 'deg');
        ticket.style.setProperty('--rx', ((0.5 - py) * 7).toFixed(2) + 'deg');
        ticket.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        ticket.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        wrap.classList.add('is-tilt');
      });
      wrap.addEventListener('pointerleave', () => wrap.classList.remove('is-tilt'));
    });
  }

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
    if (el.classList.contains('fares') && farePin && farePin.dataset.mode === 'pin') printTicket($('.fare.is-on'));
  };
  const beginReveals = () => {
    watchFares();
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
  const update = () => { ticking = false; updateRail(); netSteps.update(); fareSteps.update(); updateTrip(); };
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
