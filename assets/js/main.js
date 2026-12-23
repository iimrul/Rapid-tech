/* ==========================================================================
   Rapid Tech — site interactions
   ========================================================================== */
(() => {
  'use strict';

  /* Contact details: change these two values to update every contact link.
     bookingUrl: a calendar link (Calendly, Cal.com and so on). Leave '' to use email. */
  const SITE = { email: 'hello@rapidtech.example', bookingUrl: '' };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const pad2 = n => String(n).padStart(2, '0');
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

  /* ---- Headings: wrap each word so it can rise into place ---- */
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

  /* ---- Scroll steps: shared by the services and the plans ----
     `stage` sits inside `pin`. When the screen is wide and the stage fits in the window,
     the stage pins and the page scroll steps through `items`, one at a time (the scroll
     distance is the pin's ::after in style.css). Otherwise the items are stacked and the
     one crossing the focus height is the current one. data-mode on `pin` tells the
     stylesheet which of the two layouts is in use. */
  const barH = parseFloat(getComputedStyle(root).getPropertyValue('--bar')) || 64;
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

  /* ---- Services: the diagram and the panel change as you scroll ----
     Pinned, the diagram stays put and the details swap beside it. Stacked, the tabs
     stick under the menu and the service you are reading lights up. */
  const svc = $('#svc');
  const svcTabs = $('.svc__tabs');
  const svcHint = $('#svcHint');
  const stabs = $$('.stab');
  const svcNames = stabs.map(t => t.textContent.replace(/^\d+/, '').trim());
  const hintRest = svcHint ? svcHint.textContent : '';
  const showHint = i => {
    if (svcHint) svcHint.textContent = i + 1 < stabs.length ? `Keep scrolling ↓ next: ${pad2(i + 2)} · ${svcNames[i + 1]}` : hintRest;
  };
  const svcSteps = makeSteps({
    pin: $('#svcpin'), stage: svc, items: $$('.spanel'), tabs: stabs,
    onPick: i => { svc.dataset.active = String(i + 1); showHint(i); },
    stacked: () => {
      const top = parseFloat(getComputedStyle(svcTabs).top);   // not a number when the tabs do not stick
      const under = isNaN(top) ? barH : top + svcTabs.offsetHeight;
      return { stick: under + 22, focus: under + (innerHeight - under) * 0.45 };
    },
  });
  showHint(0);
  stabs.forEach((t, i) => t.addEventListener('click', () => svcSteps.go(i)));
  tabKeys(stabs, i => svcSteps.go(i));
  $$('.hit', svc).forEach(h => h.addEventListener('click', () => svcSteps.go(+h.dataset.line - 1)));
  $$('.index__row').forEach(row => row.addEventListener('click', e => {
    if (row.dataset.line === '1') return;   // the plain link already lands on the first service
    e.preventDefault();
    svcSteps.go(+row.dataset.line - 1);
  }));

  /* ---- Process: the line fills, and the counter follows, as you read down the steps ---- */
  const stepsBody = $('.steps__body');
  const stepsNow = $('.steps__now');
  const stepNum = $('#stepNum'), stepName = $('#stepName');
  const stepEls = $$('.step');
  const stepNames = stepEls.map(s => $('h3', s).textContent);
  let stepMarks = [];
  let stepNow = -1;
  const measureSteps = () => {
    /* each step's dot, measured from the top of the list */
    stepMarks = stepEls.map(s => s.offsetTop + (parseFloat(getComputedStyle(s, '::before').top) || 36) + 5);
  };
  const updateSteps = () => {
    if (!stepsBody || !stepMarks.length) return;
    const r = stepsBody.getBoundingClientRect();
    const y = clamp(innerHeight * 0.62 - r.top, 0, r.height);
    stepsBody.style.setProperty('--y', y.toFixed(1) + 'px');
    let now = 0;
    stepEls.forEach((s, i) => {
      const on = y >= stepMarks[i];
      s.classList.toggle('is-on', on);
      if (on) now = i;
    });
    if (now === stepNow) return;
    const first = stepNow < 0;
    stepNow = now;
    stepEls.forEach((s, i) => s.classList.toggle('is-now', i === now));
    stepNum.textContent = pad2(now + 1);
    stepName.textContent = stepNames[now];
    if (first || !lively) return;
    stepsNow.classList.remove('is-tick');
    void stepsNow.offsetWidth;
    stepsNow.classList.add('is-tick');
  };

  /* ---- A line of type that moves with the scroll ---- */
  const band = $('#band');
  const bandLine = band && $('.marq', band);
  let bandRoom = 0;
  if (bandLine) bandLine.innerHTML = bandLine.innerHTML.repeat(3);
  const measureBand = () => { if (bandLine) bandRoom = Math.max(0, Math.min(bandLine.offsetWidth - innerWidth, innerWidth * 0.9)); };
  const updateBand = () => {
    if (!bandLine || reduceMotion) return;
    const r = band.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const p = clamp((innerHeight - r.top) / (innerHeight + r.height));
    bandLine.style.setProperty('--bx', (p * bandRoom).toFixed(1));
  };

  /* ---- Pricing: tabs, switches and the live estimate ---- */
  const money = n => '$' + Math.round(n).toLocaleString('en-US');
  const ptabs = $$('.plans__tabs .ptab');
  const plans = $$('.plan');
  const planSteps = makeSteps({
    pin: $('#planpin'), stage: $('#planstage'), items: plans, tabs: ptabs,
    onPick: () => {},
    stacked: () => ({ stick: barH + 24, focus: innerHeight * 0.55 }),
  });
  ptabs.forEach((t, i) => t.addEventListener('click', () => planSteps.go(i)));
  tabKeys(ptabs, i => planSteps.go(i));
  /* stacked plans: each one arrives when you reach it */
  const watchPlans = () => {
    if (!('IntersectionObserver' in window)) { plans.forEach(p => p.classList.add('is-seen')); return; }
    const seen = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      seen.unobserve(e.target);
      e.target.classList.add('is-seen');
    }), { rootMargin: '0px 0px -10% 0px' });
    plans.forEach(p => seen.observe(p));
  };

  $$('[data-plan]').forEach(plan => {
    const base = +plan.dataset.base;
    const baseDays = +plan.dataset.days;
    const switches = $$('.switch', plan);
    const totalEl = $('[data-total]', plan);
    const etaEl = $('[data-eta]', plan);
    const live = $('[data-live]', plan);
    const priceEl = $('.quote__price', plan);
    const monthly = !!$('.quote__price small', plan);
    const book = $('[data-book]', plan);
    const planName = $('.quote__plan', plan).textContent.trim();
    let quote = '';
    /* with no booking link set, "Book a call" opens an email that carries this estimate */
    const setMail = () => {
      if (!book || SITE.bookingUrl) return;
      const picked = switches.filter(sw => sw.getAttribute('aria-checked') === 'true').map(sw => sw.getAttribute('aria-label'));
      const body = [
        'Hi Rapid Tech,',
        '',
        `I'd like to talk about ${planName}.`,
        '',
        `Add-ons: ${picked.length ? picked.join(', ') : 'none'}`,
        `Estimate shown on your site: ${quote}`,
      ].join('\r\n');
      book.href = `mailto:${SITE.email}?subject=${encodeURIComponent('Project inquiry: ' + planName)}&body=${encodeURIComponent(body)}`;
    };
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
        priceEl.classList.remove('is-tick');
        void priceEl.offsetWidth;
        priceEl.classList.add('is-tick');
      }
      if (announce && live) live.textContent = `Estimate updated: ${money(total)}${monthly ? ' per month' : ''}, ${eta}.`;
    };
    $$('.opt', plan).forEach(opt => opt.addEventListener('click', () => {
      const sw = $('.switch', opt);
      sw.setAttribute('aria-checked', sw.getAttribute('aria-checked') !== 'true');
      calc(true);
    }));
    calc(false);
  });

  /* ---- Section index, the position label in the menu, and the menu highlight ---- */
  const railEl = $('#rail');
  const whereNum = $('#whereNum'), whereName = $('#whereName');
  const secIds = ['top', 'services', 'approach', 'process', 'pricing', 'contact'];
  const secNames = ['Intro', 'Services', 'Approach', 'Process', 'Pricing', 'Contact'];
  const secs = secIds.map(id => document.getElementById(id));
  const railStops = $$('li', railEl);
  const navLinks = $$('.bar__links a');
  let secTops = [];
  let curSec = -1;
  const updateRail = () => {
    const y = scrollY;
    const last = secTops.length - 1;
    let i = 0;
    while (i < last && y >= secTops[i + 1] - 1) i++;
    const t = i < last ? clamp((y - secTops[i]) / Math.max(1, secTops[i + 1] - secTops[i])) : 0;
    if (railEl) railEl.style.setProperty('--f', ((i + t) / last).toFixed(4));
    if (i === curSec) return;
    curSec = i;
    railStops.forEach((li, k) => { li.classList.toggle('is-on', k <= i); li.classList.toggle('is-now', k === i); });
    navLinks.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + secIds[i]));
    if (whereNum) { whereNum.textContent = pad2(i); whereName.textContent = secNames[i]; }
  };

  /* ---- Mist: slow fog behind the whole page ----
     One small WebGL canvas, fixed behind everything. It is drawn far smaller than
     the screen and stretched, which fog hides completely and which keeps it cheap. The
     fog drifts on its own, moves slower than the page as you scroll, is lit near
     the pointer, and is strongest behind the intro and the contact section.
     Without WebGL the canvas keeps the still gradient it has in the stylesheet. */
  const startMist = off => {
    const cv = $('#mist');
    if (!cv || !cv.getContext) return off;
    let gl = null;
    try {
      gl = cv.getContext('webgl', {
        alpha: false, antialias: false, depth: false, stencil: false,
        powerPreference: 'low-power', failIfMajorPerformanceCaveat: true,   // no GPU: keep the still gradient
      });
    } catch (e) { gl = null; }
    if (!gl) return off;
    const still = () => { cv.replaceWith(cv.cloneNode()); return off; };   // a fresh canvas shows the gradient again
    if (gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT).precision < 20) return still();

    const VERT = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }';
    const FRAG = `
      precision highp float;
      uniform vec2 uRes;      // canvas size in pixels
      uniform vec2 uPtr;      // pointer, 0..1 from the bottom left
      uniform float uTime, uScroll, uGain, uLit;

      // hash without sine (Dave Hoskins, MIT)
      float hash(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * .1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3. - 2. * f);
        return mix(mix(hash(i), hash(i + vec2(1., 0.)), u.x),
                   mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), u.x), u.y);
      }
      const mat2 TURN = mat2(1.6, 1.2, -1.2, 1.6);   // rotate and double
      float soft(vec2 p) {                           // three layers: the slow shapes that bend the fog
        float v = .5 * noise(p);
        p = TURN * p + 7.3;
        v += .25 * noise(p);
        p = TURN * p + 7.3;
        return v + .125 * noise(p);
      }
      float fine(vec2 p) {                           // four layers: the fog itself
        float v = .5 * noise(p);
        p = TURN * p + 7.3;
        v += .25 * noise(p);
        p = TURN * p + 7.3;
        v += .125 * noise(p);
        p = TURN * p + 7.3;
        return v + .0625 * noise(p);
      }
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes;
        float asp = uRes.x / uRes.y;
        vec2 p = vec2((uv.x - .5) * asp, uv.y - .5) * 1.55;
        vec2 m = vec2((uPtr.x - .5) * asp, uPtr.y - .5) * 1.55;
        float md = length(p - m);
        float near = exp(-md * md * 2.);             // how close this pixel is to the pointer
        p.y -= uScroll;
        float t = uTime * .032;

        // fog folded through itself twice, so it curls instead of sliding
        vec2 q = vec2(soft(p + vec2(0., t)), soft(p + vec2(5.2, 1.3) - vec2(t * .7, 0.)));
        vec2 r = vec2(soft(p + 2.2 * q + vec2(1.7, 9.2) + t * .55), soft(p + 2.2 * q + vec2(8.3, 2.8) - t * .4));
        float f = fine(p + 2.6 * r + near * .22);

        float fog = smoothstep(.22, .66, f);                          // where the fog is
        float fold = smoothstep(.40, .78, f) * smoothstep(.26, .60, r.y);   // brighter where two layers cross
        vec3 col = vec3(.020, .031, .057);                            // open dark
        col = mix(col, vec3(.036, .090, .185), fog * uGain);          // navy fog
        col = mix(col, vec3(.026, .180, .455), fold * .46 * uGain);   // logo blue in the folds
        col *= 1. + near * uLit * .95;                                // the pointer lights the fog, not the gaps
        float edge = length((uv - .5) * vec2(1.05, 1.)) * 1.55;
        col *= 1. - .4 * smoothstep(.2, 1.25, edge);                  // darker toward the corners
        col += (hash(gl_FragCoord.xy + fract(uTime) * 53.) - .5) / 140.;   // grain, so the gradients never band
        gl_FragColor = vec4(col, 1.);
      }`;

    let U = {};
    const build = () => {
      const shader = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
      };
      const vs = shader(gl.VERTEX_SHADER, VERT), fs = shader(gl.FRAGMENT_SHADER, FRAG);
      if (!vs || !fs) return false;
      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);   // one triangle over the screen
      const at = gl.getAttribLocation(prog, 'p');
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
      U = {};
      ['uRes', 'uPtr', 'uTime', 'uScroll', 'uGain', 'uLit'].forEach(n => { U[n] = gl.getUniformLocation(prog, n); });
      return true;
    };
    if (!build()) return still();

    const IDLE = 0.55;                     // light level while the pointer is away
    let w = 0, h = 0, raf = 0, last = 0, lost = false, time = 37;
    let sc = 0, scT = 0, gain = lively ? 1 : 0.7, gainT = gain, lit = IDLE, litT = IDLE, placed = false;
    let px = 0.72, py = 0.68, pxT = px, pyT = py, held = false;
    const draw = () => {
      if (!w || lost) return;
      gl.uniform1f(U.uTime, time);
      gl.uniform1f(U.uScroll, sc);
      gl.uniform1f(U.uGain, gain);
      gl.uniform1f(U.uLit, lit);
      gl.uniform2f(U.uPtr, px, py);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const size = () => {
      const cw = cv.clientWidth, ch = cv.clientHeight;
      if (!cw || !ch || lost) return;
      const s = Math.min(0.5, Math.sqrt(84000 / (cw * ch)));    // about 84,000 pixels, whatever the screen
      const nw = Math.round(cw * s), nh = Math.round(ch * s);
      if (nw === w && nh === h) return;
      w = nw;
      h = nh;
      cv.width = w;
      cv.height = h;
      gl.viewport(0, 0, w, h);
      gl.uniform2f(U.uRes, w, h);
      draw();
    };
    // called from the scroll loop with the scroll position and the furthest it can go
    const follow = (y, max) => {
      if (!lively) return;
      const vh = Math.max(1, innerHeight);
      scT = y / vh * 0.42;                                       // the fog moves at about a quarter of the page's speed
      const intro = 1 - clamp(y / (vh * 0.9));
      const outro = clamp((y - (max - vh * 1.2)) / (vh * 0.9));
      gainT = 0.5 + 0.5 * Math.max(intro, outro);                // calmer behind the sections people read
      if (!placed) { placed = true; sc = scT; gain = gainT; }
    };
    const tick = now => {
      raf = 0;
      if (document.hidden || lost) return;
      raf = requestAnimationFrame(tick);
      const gap = now - last;
      if (gap < 30) return;                                      // about 30 frames a second is plenty for fog
      last = now;
      const dt = Math.min(0.1, gap / 1000);
      time += dt * (1 + Math.min(2.5, Math.abs(scT - sc) * 5));  // scrolling stirs the fog a little faster
      if (!held) {                                               // no pointer: the light wanders slowly on its own
        pxT = 0.72 + Math.sin(time * 0.13) * 0.16;
        pyT = 0.66 + Math.cos(time * 0.1) * 0.14;
      }
      const k = Math.min(1, dt * 4);
      sc += (scT - sc) * Math.min(1, dt * 7);
      gain += (gainT - gain) * k;
      lit += (litT - lit) * k;
      px += (pxT - px) * k;
      py += (pyT - py) * k;
      draw();
    };
    const run = () => {
      if (!lively || raf || lost || document.hidden) return;
      last = performance.now() - 34;
      raf = requestAnimationFrame(tick);
    };
    if (lively && canHover) {
      addEventListener('pointermove', e => {
        held = true;
        pxT = e.clientX / innerWidth;
        pyT = 1 - e.clientY / innerHeight;
        litT = 1;
      }, { passive: true });
      root.addEventListener('pointerleave', () => { held = false; litT = IDLE; });
    }
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
    cv.addEventListener('webglcontextrestored', () => {
      lost = !build();
      if (lost) return;
      w = h = 0;
      size();
      run();
    });
    document.addEventListener('visibilitychange', run);
    size();
    run();
    return { size, follow };
  };
  let mist = { size() {}, follow() {} };   // stands in when there is no fog to draw
  try {
    mist = startMist(mist);
  } catch (e) {                            // a graphics fault must never take the rest of the page with it
    const cv = $('#mist');
    cv.replaceWith(cv.cloneNode());
  }

  /* ---- Strands: many thin lines that run into one ----
     Drawn on the canvases behind the hero and the contact section. The lines start
     spread out on the left and meet in a single line at the top right, just above
     the first line of text. */
  const rnd = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const ease3 = v => v * v * (3 - 2 * v);
  const TINTS = ['4,101,253', '92,157,255', '201,222,255'];
  const fields = $$('canvas[data-strands]').map((cv, ci) => {
    const ctx = cv.getContext ? cv.getContext('2d') : null;
    if (!ctx) return null;
    const host = cv.parentElement;
    const mark = $('.kicker, .label', host);              // the first line of text
    const floor = host.classList.contains('hero') ? barH : 0;
    const gain = +cv.dataset.strands || 1;
    const N = 22;
    const lines = Array.from({ length: N }, (_, i) => {
      const lead = i % 5 === 2;
      return {
        o: i / (N - 1) - 0.5 + (rnd(i + ci * 40) - 0.5) * 0.03,
        p1: rnd(i * 3 + 1 + ci * 40) * 6.283,
        p2: rnd(i * 7 + 2 + ci * 40) * 6.283,
        a: Math.min(1, (lead ? 0.32 : 0.09 + rnd(i * 11 + 3) * 0.13) * gain),
        tint: lead ? 1 : i % 3 === 0 ? 2 : 0,
        end: 0.79 + rnd(i * 5 + 4 + ci * 40) * 0.1,   // where its curve ends and the straight run begins
      };
    });
    const dots = Array.from({ length: 5 }, (_, k) => ({ line: lines[(k * 5 + 2) % N], v: 0.03 + rnd(k + 90) * 0.025, s: rnd(k + 70) }));
    let w = 0, h = 0, dpr = 1, endY = 0, grads = [], fade = 1;
    const yAt = (l, u, t) => {
      const m = ease3(clamp((u - 0.04) / 0.74));   // 0: spread out, 1: one line
      const sp = 1 - m * 0.996;
      return h * 0.5 + (endY - h * 0.5) * m
        + l.o * h * 0.92 * sp
        + Math.sin(u * 5.1 + l.p1 + t * 0.21) * h * 0.034 * sp
        + Math.sin(u * 11.3 + l.p2 - t * 0.16) * h * 0.012 * sp;
    };
    const size = () => {
      const box = cv.getBoundingClientRect();
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = Math.round(box.width * dpr);
      h = Math.round(box.height * dpr);
      if (!w || !h) return;
      cv.width = w;
      cv.height = h;
      fade = box.width < 700 ? 0.6 : 1;   // on a phone the strands run behind body text, so they are quieter
      const clear = mark ? mark.getBoundingClientRect().top - box.top : box.height * 0.2;
      endY = (floor + Math.max(12, (clear - floor) * 0.45)) * dpr;
      grads = TINTS.map(rgb => {
        const g = ctx.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, `rgba(${rgb},0)`);
        g.addColorStop(0.16, `rgba(${rgb},1)`);
        g.addColorStop(0.84, `rgba(${rgb},1)`);
        g.addColorStop(1, `rgba(${rgb},0)`);
        return g;
      });
    };
    const draw = t => {
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);
      // One device pixel, never more: graphics chips draw hairlines very quickly but
      // take many times longer over anything wider. Sharp screens get brighter lines instead.
      ctx.lineWidth = 1;
      const CURVES = 24;
      lines.forEach(l => {
        // Curves until the strands have met, then one straight run to the edge. Each strand
        // has its joins in different places: lined up, they would show as bright ticks.
        const du = l.end / CURVES;
        let x = 0, y = yAt(l, 0, t);
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let k = 1; k <= CURVES; k++) {
          const xn = k * du * w, yn = yAt(l, k * du, t);
          ctx.quadraticCurveTo((x + xn) / 2, 2 * yAt(l, (k - 0.5) * du, t) - (y + yn) / 2, xn, yn);
          x = xn;
          y = yn;
        }
        ctx.lineTo(w, yAt(l, 1, t));
        ctx.globalAlpha = Math.min(1, l.a * fade * dpr);
        ctx.strokeStyle = grads[l.tint];
        ctx.stroke();
      });
      if (lively) {   // a few points of light travel along the brighter strands
        ctx.fillStyle = '#DCE8FF';
        dots.forEach(d => {
          const u = (d.s + t * d.v) % 1;
          const edge = Math.sin(Math.PI * u);
          for (let j = 0; j < 9; j++) {
            const uu = u - j * 0.0035;
            if (uu < 0) break;
            ctx.globalAlpha = Math.min(1, edge * (1 - j / 9) * 0.8 * gain * fade);
            ctx.beginPath();
            ctx.arc(uu * w, yAt(d.line, uu, t), dpr * (j ? 1 : 1.6), 0, 6.283);
            ctx.fill();
          }
        });
      }
      ctx.globalAlpha = 1;
    };
    return { cv, size, draw };
  }).filter(Boolean);
  let clock = 8;
  let frame = 0, lastTick = 0, rafStrands = 0;
  const onScreen = new Set();
  const tickStrands = now => {
    rafStrands = 0;
    if (!onScreen.size || document.hidden) return;
    rafStrands = requestAnimationFrame(tickStrands);
    if (++frame % 2) return;   // the motion is slow: every other frame is plenty
    clock += Math.min(0.1, (now - lastTick) / 1000);
    lastTick = now;
    onScreen.forEach(f => f.draw(clock));
  };
  const runStrands = () => {
    if (!lively || rafStrands || !onScreen.size || document.hidden) return;
    lastTick = performance.now();
    rafStrands = requestAnimationFrame(tickStrands);
  };
  const sizeStrands = () => fields.forEach(f => { f.size(); f.draw(clock); });
  if (fields.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      const f = fields.find(x => x.cv === e.target);
      if (e.isIntersecting) onScreen.add(f); else onScreen.delete(f);
      runStrands();
    }));
    fields.forEach(f => io.observe(f.cv));
    document.addEventListener('visibilitychange', runStrands);
  }

  /* ---- Reveal on scroll ---- */
  const beginReveals = () => {
    watchPlans();
    const els = $$('.reveal');
    if (!('IntersectionObserver' in window)) { els.forEach(el => el.classList.add('in')); return; }
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        e.target.classList.add('in');
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(el => io.observe(el));
  };

  /* ---- One scroll loop for everything that follows the page ---- */
  let pageMax = 1;   // the furthest the page can scroll
  function measure() {
    svcSteps.measure();
    planSteps.measure();
    measureSteps();
    measureBand();
    const max = pageMax = Math.max(1, root.scrollHeight - innerHeight);
    let prev = 0;
    secTops = secs.map((s, i) => {
      const top = i === 0 ? 0 : Math.min(max, s.getBoundingClientRect().top + scrollY - 90);
      prev = Math.max(prev, top);
      return prev;
    });
  }
  let ticking = false;
  const update = () => {
    ticking = false;
    updateRail();
    svcSteps.update();
    planSteps.update();
    updateSteps();
    updateBand();
    mist.follow(scrollY, pageMax);
  };
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  const remeasure = () => { measure(); mist.size(); sizeStrands(); request(); };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', remeasure);
  addEventListener('load', remeasure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
  measure();
  sizeStrands();
  update();

  /* ---- Start: the headline rises, then everything else reveals as it is reached ---- */
  setTimeout(() => {
    root.classList.add('loaded');
    beginReveals();
  }, 60);
})();
