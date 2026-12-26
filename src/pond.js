// Local interaction layer. Runs only in the native pet view and only for this frog.
export function mountPond(config, playRound, emotions, preview) {
  'use strict';
  const ROUTE = new URLSearchParams(location.search).get('initialRoute') || '';
  const isOverlay =
    location.protocol === 'app:' &&
    (ROUTE === '/avatar-overlay' ||
      ROUTE.startsWith('/avatar-overlay/') ||
      location.pathname.endsWith('/avatar-overlay-composition-surface.html'));
  if (preview) {
    if (location.protocol !== 'file:' || !document.querySelector('[data-naiwa-fixture]'))
      return 'not-preview';
  } else if (!isOverlay) return 'not-pet';
  const BUILD = config.revision,
    marker = Symbol.for('naiwa.pond.renderer.v1');
  const ACTIVE = config.petId;
  const petSelector = '[data-avatar-mascot="true"] [data-codex-pet-id]';
  const accepts = (node) => node && ACTIVE === node.getAttribute('data-codex-pet-id');
  if (window[marker]?.build === BUILD) return window[marker].report();
  window[marker]?.dispose?.();

  const { iconSource, common, directCss, boardCss, head } = config;
  const syms =
    '<svg class="symbols" aria-hidden="true" width="0" height="0" xmlns="http://www.w3.org/2000/svg"><defs>' +
    iconSource +
    '</defs></svg>';
  const icon = (name) =>
    '<svg aria-hidden="true" viewBox="0 0 36 36"><use width="36" height="36" href="#i-' +
    name +
    '"></use></svg>';
  const hats = { none: '不戴帽子', leaf: '荷叶帽', berry: '草莓帽', crown: '小皇冠' };
  const skies = { sun: '晴天', rain: '小雨', night: '星夜' };
  const games = {
    highfive: ['击个掌', 'wave', 3],
    bubbles: ['戳泡泡', 'bubbles', 8],
    berry: ['接草莓', 'berry', 5],
    firefly: ['捉萤火虫', 'firefly', 5],
    leap: ['跳荷叶', 'leaf', 3],
    rhythm: ['跟拍节奏', 'rhythm', 3],
  };
  const clamp = (n, a, b) => Math.max(a, Math.min(n, b));
  const limit = (x) => (Number.isSafeInteger(x) ? clamp(x, 0, 10000000) : 0);
  const idIn = (obj, k) => typeof k === 'string' && Object.hasOwn(obj, k);
  const prefKey = preview ? 'naiwa.pond.preview.v1' : 'naiwa.pond.v2.' + ACTIVE;
  const now = () => performance.now();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const choose = (xs) => xs[Math.floor(Math.random() * xs.length)];
  const pos = (r, c) => (c / 7) * 100 + '% ' + r * 10 + '%';
  function read() {
    let o = {};
    try {
      o = JSON.parse(localStorage.getItem(prefKey) || '{}') || {};
    } catch {}
    const records = {};
    for (const k in games)
      records[k] = { wins: limit(o.records?.[k]?.wins), best: limit(o.records?.[k]?.best) };
    const past = o.mood || {};
    const careAt =
      Number.isSafeInteger(past.careAt) && past.careAt > 0
        ? Math.min(Date.now(), past.careAt)
        : Date.now();
    const mood = {
      auto: past.auto !== false,
      careAt,
      recent: Array.isArray(past.recent)
        ? past.recent
            .filter((t) => Number.isSafeInteger(t) && t <= Date.now() && Date.now() - t <= 120000)
            .slice(-2)
        : [],
    };
    return {
      mood,
      xp: limit(o.xp),
      snacks: limit(o.snacks),
      touches: limit(o.touches),
      claps: limit(o.claps),
      wins: limit(o.wins),
      wakes: limit(o.wakes),
      hat: idIn(hats, o.hat) ? o.hat : 'none',
      sky: idIn(skies, o.sky) ? o.sky : 'sun',
      sound: o.sound === true,
      quiet: o.quiet === true,
      records,
    };
  }
  function styleIn(target, css) {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    target.adoptedStyleSheets = [...target.adoptedStyleSheets, sheet];
    return () => {
      target.adoptedStyleSheets = target.adoptedStyleSheets.filter((x) => x !== sheet);
    };
  }
  let instance = null,
    observing = null,
    cleanupTimer = 0;
  const eligible = () =>
    Array.from(document.querySelectorAll(petSelector)).find(
      (el) =>
        accepts(el) &&
        el.closest('[data-avatar-overlay-hit-region="mascot"]') &&
        !el.closest('[inert]'),
    );
  function attach(sprite) {
    const avatar = sprite.closest('[data-avatar-mascot="true"]');
    const hit = sprite.closest('[data-avatar-overlay-hit-region="mascot"]');
    const dragRoot = hit.parentElement || hit;
    const lifetime = new AbortController(),
      listen = (e, t, fn, capture = false) =>
        e.addEventListener(t, fn, { capture, signal: lifetime.signal });
    const stats = read();
    let workingStorage = true;
    // Install only the two accessory buttons inside the host's existing pet hit area.
    const host = document.createElement('div');
    host.className = 'no-drag';
    host.setAttribute('data-naifrog-pond', BUILD);
    Object.assign(host.style, {
      position: 'absolute',
      inset: '0',
      pointerEvents: 'none',
      zIndex: '12',
      overflow: 'visible',
    });
    const shadow = host.attachShadow({ mode: 'open' });
    styleIn(shadow, common + '\n' + directCss);
    shadow.innerHTML =
      syms +
      '<div class="pet"><div id="weather"></div><div id="headwear" hidden></div><div id="splash"></div><div id="float"></div><div id="stars"><span></span></div><span class="tag" role="status" hidden></span><button id="fruit" class="chip" aria-label="拖草莓到奶蛙嘴边，也可以直接点击" title="拖到肚子上喂它，也能点一下">' +
      icon('berry') +
      '</button><button id="door" class="chip" aria-label="奶蛙池塘，打开游戏和养成" title="奶蛙池塘 · 小游戏和养成">' +
      icon('leaf') +
      '</button><button id="palm" aria-label="击掌" title="击掌！" hidden></button></div>';
    const one = (q) => shadow.querySelector(q),
      ui = one('.pet'),
      badge = one('.tag'),
      fruit = one('#fruit'),
      door = one('#door'),
      palm = one('#palm'),
      headwear = one('#headwear'),
      weather = one('#weather'),
      fx = one('#splash'),
      float = one('#float');
    const scope = '[data-avatar-mascot="true"] [data-naifrog-pose="' + BUILD + '"]';
    const unstyle = styleIn(
      document,
      scope +
        '{background-position:var(--nf-pose)!important;translate:0 var(--nf-up,0px)!important;transform-origin:50% 92%;will-change:translate;}',
    );
    avatar.appendChild(host);
    const timers = new Set();
    function later(fn, delay) {
      const id = setTimeout(() => {
        timers.delete(id);
        if (!lifetime.signal.aborted) fn();
      }, delay);
      timers.add(id);
      return id;
    }
    function cancel(id) {
      if (id) clearTimeout(id);
      timers.delete(id);
    }
    let toastTimer = 0,
      fadeTimer = 0,
      returnTimer = 0,
      raf = 0,
      poseName = '',
      sleeping = false,
      autoNap = 0,
      zz = 0,
      poseVersion = 0,
      animFrame = -1;
    let activeStroke = null,
      swipe = null,
      fruitDrag = null,
      skipClick = false,
      lastTap = null,
      combo = 0,
      jumpTime = -5000,
      mouthTime = 0;
    let panel = null,
      broot = null,
      game = null,
      boardPage = 'home';
    let context = null;
    const lvl = () => Math.min(99, Math.floor(stats.xp / 30) + 1);
    const rank = () =>
      ['新朋友', '小伙伴', '好搭档', '知心蛙', '池塘明星', '挚友'][
        Math.min(5, Math.floor((lvl() - 1) / 2))
      ];
    function write() {
      one('#stars span').textContent = '♥ ' + stats.xp + ' · Lv.' + lvl();
      try {
        localStorage.setItem(prefKey, JSON.stringify(stats));
        workingStorage = true;
      } catch {
        workingStorage = false;
      }
    }
    function earn(points, key) {
      rememberTouch();
      const before = lvl();
      if (key) stats[key] = limit(stats[key] + 1);
      stats.xp = limit(stats.xp + points);
      write();
      if (lvl() > before) {
        burst('spark', 7);
        later(() => say('升级啦！Lv.' + lvl(), 1700), 620);
      }
      if (panel && !game && ['home', 'stats'].includes(boardPage)) render(boardPage);
    }
    function plop(low = false) {
      if (!stats.sound || document.hidden) return;
      try {
        const c = context ?? (context = new AudioContext());
        if (c.state === 'suspended') c.resume().catch(() => {});
        const osc = c.createOscillator(),
          gain = c.createGain(),
          time = c.currentTime;
        const f = (low ? 268 : 445) * (1 + Math.random() * 0.12);
        osc.frequency.setValueAtTime(f, time);
        osc.frequency.exponentialRampToValueAtTime(f * 2.26, time + 0.086);
        gain.gain.setValueAtTime(0.0001, time);
        gain.gain.exponentialRampToValueAtTime(0.058, time + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(time);
        osc.stop(time + 0.13);
        osc.onended = () => {
          osc.disconnect();
          gain.disconnect();
        };
      } catch {
        stats.sound = false;
        write();
      }
    }
    function near() {
      cancel(fadeTimer);
      ui.classList.remove('resting');
      fadeTimer = later(() => {
        if (!ui.classList.contains('near') && !panel && !fruitDrag) ui.classList.add('resting');
      }, 2600);
    }
    function say(txt, ms = 1120) {
      cancel(toastTimer);
      if (!txt) {
        badge.hidden = true;
        return;
      }
      const r = avatar.getBoundingClientRect(),
        top = window.screenY + r.top;
      const availTop = Number.isFinite(screen.availTop) ? screen.availTop : 0;
      badge.classList.toggle('low', r.top < 56 || top < availTop + 58);
      badge.textContent = txt;
      badge.hidden = false;
      const w = badge.getBoundingClientRect().width;
      const lo = Math.max(0, (screen.availLeft || 0) - window.screenX);
      const hi = Math.min(innerWidth, (screen.availLeft || 0) + screen.availWidth - window.screenX);
      const center = r.left + r.width / 2;
      const offset = hi - lo > w + 6 ? clamp(center, lo + w / 2 + 3, hi - w / 2 - 3) - center : 0;
      badge.style.left = 'calc(50% + ' + Math.round(offset) + 'px)';
      if (ms > 0) toastTimer = later(() => (badge.hidden = true), ms);
    }
    function particle(symbol, x, y, dx, dy, duration = 720, delay = 0) {
      if (reduce.matches || document.hidden || fx.childElementCount > 18) return;
      const el = document.createElement('span');
      el.className = 'pop';
      if (symbol === 'z') el.textContent = 'Z';
      else el.innerHTML = icon(symbol);
      el.style.cssText = 'left:' + x + '%;top:' + y + '%;width:17%;height:16%';
      fx.appendChild(el);
      const end =
        'translate(' + dx + 'px,' + dy + 'px) scale(.8) rotate(' + (dx > 0 ? 12 : -12) + 'deg)';
      el.animate(
        [
          { opacity: 0, transform: 'scale(.2)' },
          {
            opacity: 1,
            transform: 'translate(' + dx * 0.44 + 'px,' + dy * 0.48 + 'px) scale(1.12)',
            offset: 0.4,
          },
          { opacity: 0, transform: end },
        ],
        { duration, delay, fill: 'both', easing: 'ease-out' },
      ).onfinish = () => el.remove();
    }
    function burst(name = 'heart', n = 3) {
      for (let i = 0; i < n; i++) {
        const side = i % 2 ? 1 : -1;
        particle(
          name,
          43 + side * (13 + Math.random() * 12),
          21 + Math.random() * 28,
          side * (10 + Math.random() * 18),
          -22 - Math.random() * 29,
          660 + i * 24,
          i * 79,
        );
      }
    }
    function naturalFrame() {
      const r = sprite.style.backgroundPosition.match(/(-?\d+(?:\.\d+)?)%/g);
      if (r && r.length >= 2)
        return (
          clamp(Math.round(parseFloat(r[1]) / 10), 0, 10) * 8 +
          clamp(Math.round(parseFloat(r[0]) * 0.07), 0, 7)
        );
      return 0;
    }
    function locateHat() {
      if (headwear.hidden) return;
      if (storyCell) {
        fitStoryHat();
        return;
      }
      const index = animFrame >= 0 ? animFrame : naturalFrame(),
        xy = head[index] || head[0];
      headwear.style.left = (100 * xy[0]) / 192 + '%';
      headwear.style.top = (100 * (xy[1] + 3)) / 208 + '%';
      headwear.style.rotate =
        (index === 49 ? -10 : index === 50 ? 9 : index >= 32 && index <= 35 ? 16 : 0) + 'deg';
    }
    function dress() {
      headwear.hidden = stats.hat === 'none';
      headwear.dataset.hat = stats.hat;
      headwear.innerHTML = headwear.hidden ? '' : icon(stats.hat);
      ui.style.setProperty(
        '--hatH',
        headwear.hidden ? '0px' : avatar.getBoundingClientRect().height * 0.18 + 'px',
      );
      locateHat();
    }
    function sky() {
      weather.className = stats.sky;
      weather.innerHTML = icon(stats.sky);
      const n = stats.sky === 'sun' ? 0 : stats.sky === 'rain' ? 8 : 6;
      for (let i = 0; i < n; i++) {
        const dot = document.createElement('i');
        dot.style.left = (i % 2 ? 80 : 2) + ((i * 19) % 16) + '%';
        dot.style.top = 12 + ((i * 13) % 46) + '%';
        dot.style.animationDelay = -i * 0.317 + 's';
        weather.appendChild(dot);
      }
    }
    function frame(row, col, lift = 0) {
      if (!sprite.isConnected) return;
      sprite.setAttribute('data-naifrog-pose', BUILD);
      sprite.style.setProperty('--nf-pose', pos(row, col));
      const value = -Math.round(reduce.matches ? 0 : lift) + 'px';
      sprite.style.setProperty('--nf-up', value);
      headwear.style.translate = '0 ' + value;
      animFrame = row * 8 + col;
      locateHat();
    }
    function clearPose() {
      clearStory();
      ++poseVersion;
      cancelAnimationFrame(raf);
      raf = 0;
      cancel(returnTimer);
      cancel(zz);
      palm.hidden = true;
      animFrame = -1;
      poseName = '';
      sleeping = false;
      sprite.removeAttribute('data-naifrog-pose');
      sprite.style.removeProperty('--nf-pose');
      sprite.style.removeProperty('--nf-up');
      headwear.style.translate = '';
      delete ui.dataset.pose;
      locateHat();
    }
    // The reactions are registered to the existing skin element. This layer
    // never replaces the native drag controller or the task status data.
    const { storyTexture, storyMap } = config;
    const { moods, storyIDs, STORY_N, moodSteps, returning, lines } = emotions;
    const mem = stats.mood;
    const image = new Image();
    let artReady = false,
      artError = false,
      story = '',
      storyIndex = -1,
      storyCell = null,
      storyTimer = 0,
      storyPeekTimer = 0,
      autoStory = false;
    let tappedHeads = [],
      tappedBelly = [],
      lastPassive = '',
      nextPassiveAt = 0,
      shyAgain = 0;
    let lastCare = Math.min(Date.now(), mem.careAt || Date.now());
    const storyRule =
      scope +
      '[data-nf-mood]{background-image:url("' +
      storyTexture +
      '")!important;background-size:600% ' +
      100 * STORY_N +
      '%!important;background-repeat:no-repeat!important;}';
    const removeArt = styleIn(document, storyRule);
    image.onload = () => {
      if (lifetime.signal.aborted) return;
      artReady = image.naturalWidth === 1152 && image.naturalHeight === 208 * STORY_N;
      artError = !artReady;
    };
    image.onerror = () => {
      artError = true;
    };
    image.src = storyTexture;
    function rememberTouch() {
      lastCare = Date.now();
      mem.careAt = lastCare;
      lastPassive = '';
      nextPassiveAt = 0;
      planNap();
    }
    function streak(kind) {
      const t = now();
      if (kind === 'head') {
        tappedBelly = [];
        tappedHeads = tappedHeads.filter((x) => t - x < 6000);
        tappedHeads.push(t);
        if (tappedHeads.length >= 3 && t >= shyAgain) {
          tappedHeads = [];
          shyAgain = t + 2800;
          return 'shy';
        }
      } else {
        tappedHeads = [];
        tappedBelly = tappedBelly.filter((x) => t - x < 6000);
        tappedBelly.push(t);
        if (tappedBelly.length >= 5) {
          tappedBelly = [];
          return 'pout';
        }
      }
      return '';
    }
    function recordSnack() {
      const t = Date.now();
      mem.recent = mem.recent.filter((x) => x <= t && t - x <= 120000);
      mem.recent.push(t);
      if (mem.recent.length >= 3) {
        mem.recent = [];
        return true;
      }
      return false;
    }
    function clearStory() {
      cancel(storyTimer);
      cancel(storyPeekTimer);
      storyTimer = storyPeekTimer = 0;
      if (!story) return;
      story = '';
      storyIndex = -1;
      storyCell = null;
      autoStory = false;
      sprite.removeAttribute('data-nf-mood');
      delete ui.dataset.mood;
      headwear.style.visibility = '';
      headwear.style.rotate = '';
      headwear.style.translate = '';
      badge.style.bottom = '';
    }
    function fitStoryHat() {
      if (!storyCell || !story) return;
      const [cx, cy] = storyCell;
      headwear.style.visibility =
        story === 'leaf' || (story === 'sleepy' && storyIndex >= 3) ? 'hidden' : '';
      headwear.style.left = (100 * cx) / 192 + '%';
      headwear.style.top = (100 * (cy + 3)) / 208 + '%';
      const angle =
        story === 'waiting'
          ? [0, -11, 2, -6, 14, 11][storyIndex]
          : story === 'hug'
            ? [0, 3, 4, 4, -4, -3][storyIndex]
            : story === 'shy'
              ? [0, 4, 0, -7, -8, 10][storyIndex]
              : story === 'pout'
                ? [0, 0, -3, 9, -10, -3][storyIndex]
                : 0;
      headwear.style.rotate = angle + 'deg';
      headwear.style.translate = '0 0';
    }
    function drawStory(k, c) {
      const row = storyIDs.indexOf(k);
      if (row < 0) return;
      story = k;
      storyIndex = c;
      storyCell = storyMap[k][c];
      animFrame = -1;
      ui.dataset.mood = k;
      sprite.setAttribute('data-naifrog-pose', BUILD);
      sprite.setAttribute('data-nf-mood', k);
      sprite.style.setProperty(
        '--nf-pose',
        (c / 5) * 100 + '% ' + (row / (STORY_N - 1)) * 100 + '%',
      );
      sprite.style.setProperty('--nf-up', '0px');
      fitStoryHat();
    }
    function isOnHead(x, y) {
      if (!storyCell) return y <= 0.37;
      if (story === 'sleepy' && storyIndex >= 3) return x < 0.55;
      if (story === 'leaf') return y <= 0.49;
      return y <= (storyCell[1] + storyCell[4] * 0.36) / 208;
    }
    function runMood(k, options = {}) {
      if (!idIn(moods, k) || !accepts(sprite)) return;
      if (!artReady) {
        if (k === 'sleepy') {
          fallbackSleep(options.auto === true);
          return;
        }
        if (k === 'hug' || k === 'waiting' || k === 'pout') {
          clearPose();
          poseName = 'pause';
          ui.dataset.pose = poseName;
          frame(5, 5);
          returnTimer = later(clearPose, 2500);
        } else animate('wave');
        return;
      }
      clearPose();
      const preview = !!options.preview,
        mode = options.from,
        auto = !!options.auto;
      autoStory = auto;
      const version = poseVersion;
      poseName = k === 'sleepy' ? (auto ? 'nap' : 'sleep') : k;
      ui.dataset.pose = poseName;
      sleeping = k === 'sleepy' && !preview;
      if (!preview && !auto && k !== 'sleepy') {
        rememberTouch();
        write();
      }
      if (!preview) {
        cancel(autoNap);
        autoNap = 0;
      }
      if (!preview && k === 'sleepy' && !auto) {
        mem.careAt = lastCare = Date.now();
        write();
      }
      const returningHome = !!mode && !!returning[mode];
      let series = returningHome ? returning[mode] : moodSteps[k].map(([c, ms]) => [k, c, ms]);
      if (auto && k === 'hug') {
        const soft = series.slice(2, 10);
        series = [...series.slice(0, 2), ...soft, ...soft, ...soft, ...soft, ...series.slice(10)];
      } else if (auto && k === 'waiting') {
        series = [...series.slice(0, 7), ...series.slice(2)];
      }
      if (reduce.matches) {
        if (returningHome)
          series = [
            [mode, mode === 'sleepy' ? 5 : 4, 600],
            ['welcome', 5, 1650],
          ];
        else if (k === 'sleepy') series = [['sleepy', 4, 2600]];
        else series = [[k, moods[k][1], auto ? 15500 : 3000]];
      }
      if (!auto) {
        if (returningHome) say(mode === 'sleepy' ? '唔……' : mode === 'pout' ? '……' : '嗯？', 890);
        else say(choose(lines[k]), k === 'sleepy' ? 1120 : 1680);
        if (!preview && k !== 'sleepy') plop(k === 'full');
      } else say('');
      let n = 0,
        breathed = false;
      const finish = () => {
        if (version !== poseVersion) return;
        clearPose();
        if (auto) {
          lastPassive = k;
          nextPassiveAt = Date.now() + (k === 'waiting' ? 66000 : k === 'hug' ? 30000 : 22000);
        }
        planNap();
      };
      function next() {
        if (version !== poseVersion || !accepts(sprite)) return;
        if (n >= series.length) {
          if (sleeping && (!auto || Date.now() - lastCare >= 1800000)) {
            series = reduce.matches
              ? [['sleepy', 4, 13000]]
              : [
                  ['sleepy', 3, 2150],
                  ['sleepy', 4, 2700],
                  ['sleepy', 3, 2600],
                  ['sleepy', 4, 2800],
                  ['sleepy', 3, 2400],
                ];
            n = 0;
          } else {
            finish();
            return;
          }
        }
        const [state, cell, wait] = series[n++];
        drawStory(state, cell);
        if (sleeping && cell >= 3 && cell < 5 && !reduce.matches && (!breathed || cell === 4)) {
          breathed = true;
          particle('z', 21, 49, -8, -26, 1750);
        }
        if (
          returningHome &&
          state === 'welcome' &&
          ((cell === 2 && !reduce.matches) || (cell === 5 && reduce.matches))
        ) {
          say(
            mode === 'pout' ? '好吧，和好！' : mode === 'sleepy' ? '醒啦，抱一下。' : '你来啦！',
            1540,
          );
          burst('heart', 5);
        }
        if (k === 'proud' && cell === 2) burst('spark', 5);
        if (k === 'shy' && cell === 5) burst('heart', 3);
        storyTimer = later(next, preview ? Math.min(wait, 820) : wait);
      }
      next();
    }
    function peek() {
      if (story === 'hug' || story === 'waiting' || (story === 'sleepy' && sleeping)) {
        const k = story,
          c = storyIndex;
        if ((k === 'sleepy' && c < 3) || c === 5) return;
        const peekCell = k === 'sleepy' ? 5 : 4;
        if (c === peekCell || reduce.matches) return;
        drawStory(k, peekCell);
        cancel(storyPeekTimer);
        storyPeekTimer = later(() => {
          if (story === k && storyIndex === peekCell) drawStory(k, c);
        }, 760);
      }
    }
    // Each transition is scheduled once. Urgent work and user input win.
    function planNap() {
      cancel(autoNap);
      autoNap = 0;
      if (!mem.auto || sleeping || lifetime.signal.aborted) return;
      const t = Date.now(),
        minutes = Math.max(0, (t - lastCare) / 60000);
      if (t < lastCare) {
        lastCare = t;
        mem.careAt = t;
        write();
      }
      const due =
        minutes < 3
          ? lastCare + 180000
          : minutes < 12
            ? Math.min(lastCare + 720000, Math.max(t + 700, nextPassiveAt))
            : minutes < 30
              ? Math.min(lastCare + 1800000, Math.max(t + 700, nextPassiveAt))
              : Math.max(t + 700, nextPassiveAt);
      autoNap = later(
        () => {
          if (!mem.auto || sleeping) return;
          const active = sprite.dataset.codexPetState || 'idle';
          if (
            document.hidden ||
            panel ||
            activeStroke ||
            fruitDrag ||
            poseName ||
            ui.classList.contains('near') ||
            !['idle', 'waving'].includes(active)
          ) {
            nextPassiveAt = Date.now() + 13000;
            planNap();
            return;
          }
          const elapsed = Date.now() - lastCare;
          if (elapsed < 179900) {
            planNap();
            return;
          }
          const mood =
            elapsed >= 1800000
              ? 'sleepy'
              : elapsed >= 720000
                ? 'hug'
                : stats.sky === 'rain' && lastPassive !== 'leaf'
                  ? 'leaf'
                  : 'waiting';
          runMood(mood, { auto: true });
        },
        Math.max(450, due - t),
      );
    }
    function moodName() {
      return (
        (story && moods[story]?.[0]) ||
        {
          hop: '小雀跃',
          wave: '打招呼',
          laugh: '乐开花',
          tickle: '怕痒',
          clap: '好默契',
          feed: '开饭啦',
          sleep: '打盹',
          cheer: '庆祝',
        }[poseName] ||
        '自在'
      );
    }

    function sleep(automatic = false) {
      runMood('sleepy', { auto: automatic });
    }
    function fallbackSleep(automatic = false) {
      clearPose();
      cancel(autoNap);
      sleeping = true;
      poseName = automatic ? 'nap' : 'sleep';
      ui.dataset.pose = poseName;
      frame(0, 2);
      if (!automatic) {
        say('呼噜……');
        plop(true);
      }
      function breathe() {
        if (!sleeping) return;
        particle('z', 68, 21, 10, -29, 1620);
        zz = later(breathe, 1790);
      }
      breathe();
    }
    function animate(name, opt = {}) {
      clearPose();
      planNap();
      near();
      poseName = name;
      ui.dataset.pose = name;
      const start = now(),
        version = poseVersion;
      const impact = 575 + Math.min(2, combo) * 40;
      const spans = {
        wave: 1560,
        laugh: 1430,
        feed: 1730,
        hop: impact + 405,
        tickle: 1900,
        clap: 1120,
        cheer: 1250,
      };
      const length = spans[name] || 1100;
      if (name === 'wave') say(opt.wake ? '醒啦！' : '来击个掌！');
      if (name === 'laugh') say(choose(['哈哈哈哈！', '肚皮好痒！', '再戳一下？']));
      if (name === 'tickle') say('哈哈，别挠啦！');
      if (name === 'feed') say('啊呜！', 720);
      if (name === 'clap') say('啪！好搭档！');
      if (name === 'cheer') say('好耶！');
      if (!['feed', 'hop'].includes(name)) plop();
      if (name === 'laugh' || name === 'clap' || name === 'tickle')
        burst(name === 'clap' ? 'spark' : 'heart', name === 'tickle' ? 6 : 3);
      let fed = false,
        landed = false;
      const loop = (t) => {
        if (poseVersion !== version || !sprite.isConnected) return;
        const ms = Math.max(0, t - start);
        if (ms >= length) {
          const after = opt.after;
          clearPose();
          if (after) runMood(after);
          return;
        }
        let row = 0,
          col = 0,
          up = 0;
        if (name === 'wave') {
          row = 3;
          col = ms < 115 ? 0 : ms > 1350 ? 3 : 1 + (Math.floor(ms / 157) % 2);
          palm.hidden = !(ms > 115 && ms < 1360);
        } else if (name === 'hop') {
          const progress = clamp((ms - 86) / (impact - 86), 0, 1);
          up =
            4 * progress * (1 - progress) * Math.max(9, Math.min(27, avatar.clientHeight * 0.19));
          row = 4;
          col =
            ms < 86
              ? 4
              : progress < 0.23
                ? 1
                : progress < 0.72
                  ? 2
                  : progress < 1
                    ? 3
                    : ms < impact + 210
                      ? 4
                      : 0;
          if (ms >= impact && !landed) {
            landed = true;
            plop(true);
            burst('spark', combo === 3 ? 7 : 3);
            say(combo === 3 ? '三连跳！' : '蹦！', 690);
          }
        } else if (name === 'feed') {
          if (ms < 340) {
            row = 6;
            col = ms < 140 ? 0 : 1;
          } else if (ms < 740) {
            row = 4;
            col = ms < 530 ? 1 : 2;
          } else {
            row = 8;
            col = ms < 1250 ? 4 : 5;
          }
          if (ms >= 490 && !fed) {
            fed = true;
            plop(true);
            if (recordSnack()) opt.after = 'full';
            earn(3, 'snacks');
            burst('heart', stats.snacks % 3 ? 3 : 6);
            say(stats.snacks % 3 === 0 ? '草莓肚装满啦！' : '好甜！♥ +3', 1120);
          }
        } else if (name === 'clap' || name === 'cheer') {
          row = 3;
          col = ms < 700 ? 2 : 3;
          up = 10 * Math.sin(Math.PI * clamp(ms / 600, 0, 1));
        } else {
          row = 4;
          col =
            ms < 96
              ? 0
              : ms > length - 210
                ? 4
                : 1 + (Math.floor(ms / (name === 'tickle' ? 82 : 126)) % 3);
          if (name === 'tickle') up = 4 * Math.abs(Math.sin(ms * 0.022));
        }
        if (reduce.matches)
          col = { wave: 2, hop: 2, laugh: 3, tickle: 1, cheer: 2, clap: 2 }[name] ?? col;
        const next = row * 8 + col;
        if (next !== animFrame || up > 0 || name === 'hop' || name === 'clap') frame(row, col, up);
        if (name === 'hop' || name === 'clap' || name === 'tickle')
          raf = requestAnimationFrame(loop);
        else returnTimer = later(() => loop(now()), 43);
      };
      loop(start);
    }
    function serve(startAt) {
      if (now() - mouthTime < 570) return;
      mouthTime = now();
      animate('feed');
      const r = avatar.getBoundingClientRect();
      const d = document.createElement('div');
      d.className = 'drop';
      d.innerHTML = icon('berry');
      const a = startAt || { x: r.width * 0.12, y: r.height * 0.81 };
      const bx = r.width * 0.55,
        by = r.height * 0.17;
      d.style.left = a.x + 'px';
      d.style.top = a.y + 'px';
      fx.append(d);
      if (reduce.matches) {
        d.style.left = bx + 'px';
        d.style.top = by + 'px';
        later(() => d.remove(), 470);
        return;
      }
      const steps = Array.from({ length: 16 }, (_, i) => {
        const s = i / 15;
        const x = (bx - a.x) * s,
          y = (by - a.y) * s - Math.min(25, r.height * 0.17) * s * 4 * (1 - s);
        return {
          transform:
            'translate(-50%,-50%) translate(' +
            x +
            'px,' +
            y +
            'px) rotate(' +
            s * 250 +
            'deg) scale(' +
            (1 - 0.9 * s ** 6) +
            ')',
          opacity: 1 - s ** 7,
        };
      });
      d.animate(steps, { duration: 510, fill: 'both' }).onfinish = () => d.remove();
    }
    const stop = (e) => {
      e.stopPropagation();
      if (e.cancelable) e.preventDefault();
    };
    function clap() {
      earn(3, 'claps');
      animate('clap', { after: stats.claps % 3 === 0 ? 'proud' : null });
    }
    listen(palm, 'pointerdown', (e) => {
      if (e.button === 0) {
        stop(e);
        clap();
      }
    });
    listen(palm, 'click', (e) => {
      if (e.detail === 0) clap();
      stop(e);
    });
    function stopFruit() {
      fruitDrag = null;
      fruit.classList.remove('drag');
      ui.classList.remove('feeding');
      float.replaceChildren();
    }
    listen(fruit, 'pointerdown', (e) => {
      if (e.button !== 0) return;
      stop(e);
      skipClick = false;
      stopFruit();
      fruitDrag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
      fruit.setPointerCapture(e.pointerId);
    });
    listen(fruit, 'pointermove', (e) => {
      if (!fruitDrag || e.pointerId !== fruitDrag.id) return;
      if (!fruitDrag.moved && Math.hypot(e.clientX - fruitDrag.x, e.clientY - fruitDrag.y) < 3)
        return;
      stop(e);
      if (!fruitDrag.moved) {
        fruitDrag.moved = true;
        fruit.classList.add('drag');
        const d = document.createElement('span');
        d.className = 'drop';
        d.innerHTML = icon('berry');
        float.append(d);
      }
      const r = avatar.getBoundingClientRect(),
        px = e.clientX - r.left,
        py = e.clientY - r.top;
      float.firstChild.style.left = px + 'px';
      float.firstChild.style.top = py + 'px';
      ui.classList.toggle('feeding', inFrog(px / r.width, py / r.height));
    });
    listen(fruit, 'pointerup', (e) => {
      const d = fruitDrag;
      if (!d || d.id !== e.pointerId) return;
      stop(e);
      const r = avatar.getBoundingClientRect(),
        x = e.clientX - r.x,
        y = e.clientY - r.y;
      stopFruit();
      skipClick = true;
      if (!d.moved || inFrog(x / r.width, y / r.height)) serve(d.moved ? { x, y } : null);
    });
    listen(fruit, 'pointercancel', stopFruit);
    listen(fruit, 'lostpointercapture', stopFruit);
    listen(fruit, 'click', (e) => {
      if (!skipClick || e.detail === 0) serve();
      skipClick = false;
      stop(e);
    });
    listen(door, 'click', (e) => {
      stop(e);
      panel ? closePanel() : openPanel('home');
    });
    for (const kind of ['pointerdown', 'pointerup', 'click', 'dblclick', 'contextmenu']) {
      listen(host, kind, (e) => e.stopPropagation());
    }
    function inFrog(x, y) {
      if (y < 0.01 || y > 0.976) return false;
      if (storyCell) {
        const [cx, cy, left, w, h] = storyCell;
        if (y < (cy - 5) / 208) return false;
        const halfWidth = story === 'sleepy' && storyIndex >= 3 ? 0.44 : 0.34;
        return (
          (Math.abs(x - 0.5) <= halfWidth && x >= (left - 9) / 192 && x <= (left + w + 9) / 192) ||
          (Math.abs(x - cx / 192) < 0.16 && y < (cy + 65) / 208)
        );
      }
      const width = y < 0.24 ? 0.228 : y < 0.39 ? 0.278 : y < 0.815 ? 0.35 : 0.28;
      return Math.abs(x - 0.5) <= width;
    }
    function alt(e) {
      return e.ctrlKey || e.shiftKey || e.metaKey || e.altKey;
    }
    function ignored(e) {
      if (!accepts(sprite) || !host.isConnected || e.target === host || !e.target?.closest)
        return true;
      const guard = e.target.closest(
        '.no-drag,button,a,input,textarea,[contenteditable="true"],[data-testid="avatar-overlay-notification-badge"],[data-quick-chat-glass-group]',
      );
      return !!guard || e.target.closest('[data-avatar-overlay-hit-region]') !== hit;
    }
    // Keep a native drag native. Only a short, stationary press becomes a tap.
    function direct(e) {
      if (e.button !== 0 || e.isPrimary === false || alt(e) || ignored(e) || fruitDrag) return;
      const r = avatar.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width,
        y = (e.clientY - r.top) / r.height;
      if (!inFrog(x, y)) return;
      if (activeStroke) release();
      const a = {
        id: e.pointerId,
        sx: e.screenX,
        sy: e.screenY,
        x,
        y,
        held: false,
        moved: false,
        head: isOnHead(x, y),
        time: now(),
        startedSleeping: sleeping,
        atMood: story,
      };
      activeStroke = a;
      cancel(autoNap);
      swipe = null;
      if (panel && !game) closePanel();
      if (!sleeping && a.head)
        a.hold = later(() => {
          if (a === activeStroke && !a.moved) {
            a.held = true;
            sleep();
          }
        }, 720);
      // Let Codex start and capture its own native drag. Only a stationary release is a tap.
    }
    function release() {
      if (activeStroke) cancel(activeStroke.hold);
      activeStroke = null;
      ui.classList.remove('running');
      near();
      if (!sleeping) planNap();
    }
    function move(e) {
      const a = activeStroke;
      if (a && a.id === e.pointerId) {
        if (!a.moved && (Math.abs(e.screenX - a.sx) >= 4 || Math.abs(e.screenY - a.sy) >= 4)) {
          a.moved = true;
          cancel(a.hold);
          ui.classList.add('running');
          clearPose();
          say('');
          closePanel();
          lastTap = null;
        }
        return;
      }
      if (e.buttons || fruitDrag || sleeping || ignored(e) || alt(e)) return;
      const rect = avatar.getBoundingClientRect(),
        x = (e.clientX - rect.left) / rect.width,
        y = (e.clientY - rect.top) / rect.height;
      if (y < 0.39 || y > 0.82 || x < 0.2 || x > 0.8) {
        swipe = null;
        return;
      }
      const t = now();
      if (!swipe || t - swipe.when > 970) {
        swipe = { x, when: t, dir: 0, turns: 0, swing: 0, travel: 0 };
        return;
      }
      const diff = x - swipe.x;
      if (Math.abs(diff) < 0.012) return;
      const d = Math.sign(diff);
      if (d !== swipe.dir) {
        if (swipe.swing > 0.08) swipe.turns++;
        swipe.dir = d;
        swipe.swing = 0;
      }
      swipe.swing += Math.abs(diff);
      swipe.travel += Math.abs(diff);
      swipe.x = x;
      if (swipe.turns >= 2 && swipe.travel > 0.4 && poseName !== 'tickle') {
        swipe = null;
        earn(2, 'touches');
        animate('tickle');
      }
    }
    function handleTap(a) {
      if (a.held) return;
      const before = a.atMood || story;
      if (a.head && now() - a.time >= 710 && !a.startedSleeping) {
        sleep();
        return;
      }
      if (a.startedSleeping || sleeping) {
        lastTap = null;
        tappedHeads = [];
        tappedBelly = [];
        earn(1, 'wakes');
        runMood('welcome', { from: 'sleepy' });
        return;
      }
      if (
        before === 'hug' ||
        before === 'waiting' ||
        (before === 'pout' && a.head) ||
        (before === 'sleepy' && a.atMood === 'sleepy')
      ) {
        lastTap = null;
        tappedHeads = [];
        tappedBelly = [];
        earn(1, 'touches');
        runMood('welcome', { from: before });
        return;
      }
      const t = now(),
        twice =
          lastTap && t - lastTap.t <= 365 && Math.hypot(lastTap.x - a.x, lastTap.y - a.y) < 0.33;
      lastTap = { x: a.x, y: a.y, t };
      const reaction = streak(a.head ? 'head' : 'belly');
      if (reaction) {
        earn(1, 'touches');
        runMood(reaction);
        return;
      }
      if (twice) {
        lastTap = null;
        combo = t - jumpTime < 2800 ? (combo % 3) + 1 : 1;
        jumpTime = t;
        earn(combo === 3 ? 4 : 2, 'touches');
        animate('hop');
      } else {
        earn(1, 'touches');
        animate(a.head ? 'wave' : 'laugh');
      }
    }
    function finish(e) {
      const a = activeStroke;
      if (!a || a.id !== e.pointerId) return;
      const moved = a.moved || Math.abs(e.screenX - a.sx) >= 4 || Math.abs(e.screenY - a.sy) >= 4;
      release();
      if (moved || alt(e) || !accepts(sprite)) return;
      // Release the already-started drag through its cancellation path so this tap
      // does not simultaneously open the quick chat. Native drags are never cancelled.
      stop(e);
      const target =
        e.target instanceof HTMLElement && dragRoot.contains(e.target) ? e.target : dragRoot;
      target.dispatchEvent(
        new PointerEvent('pointercancel', {
          bubbles: true,
          composed: true,
          pointerId: e.pointerId,
          pointerType: e.pointerType,
          isPrimary: true,
          buttons: 0,
          clientX: e.clientX,
          clientY: e.clientY,
          screenX: e.screenX,
          screenY: e.screenY,
        }),
      );
      if (target.hasPointerCapture?.(e.pointerId)) target.releasePointerCapture(e.pointerId);
      handleTap(a);
    }
    listen(hit, 'pointerdown', direct, true);
    listen(dragRoot, 'pointermove', move, true);
    listen(dragRoot, 'pointerup', finish, true);
    const lost = (e) => {
      if (activeStroke?.id === e.pointerId) release();
    };
    listen(dragRoot, 'pointercancel', lost, true);
    listen(dragRoot, 'lostpointercapture', lost, true);
    listen(hit, 'pointerenter', () => {
      ui.classList.add('near');
      near();
      peek();
    });
    listen(hit, 'pointerleave', () => {
      swipe = null;
      ui.classList.remove('near');
      near();
    });
    listen(window, 'blur', () => {
      release();
      stopFruit();
    });
    function activity() {
      const n = sprite.dataset.codexPetState;
      if (['waiting', 'failed', 'review', 'running'].includes(n) && (sleeping || autoStory)) {
        clearPose();
        nextPassiveAt = Date.now() + 25000;
        planNap();
      }
      if (['waiting', 'failed'].includes(n) && story) {
        clearPose();
        say('');
        planNap();
      }
      if (n === 'running-left' || n === 'running-right') {
        if (activeStroke) activeStroke.moved = true;
        clearPose();
        say('');
      }
      if (n === 'failed' || n === 'waiting') {
        if (game) closePanel();
      }
    }
    const frameWatch = new MutationObserver((events) => {
      if (events.some((v) => v.attributeName === 'data-codex-pet-state')) activity();
      if (animFrame < 0) locateHat();
    });
    frameWatch.observe(sprite, {
      attributes: true,
      attributeFilter: ['style', 'data-codex-pet-state'],
    });
    const dimensions = new ResizeObserver(() => {
      dress();
      positionPanel();
    });
    dimensions.observe(avatar);
    // Confine the popover to both the display work area and the renderer.
    function positionPanel() {
      if (!panel || !panel.isConnected) return;
      const r = avatar.getBoundingClientRect(),
        box = panel.getBoundingClientRect(),
        w = box.width,
        h = box.height;
      const avail = preview
        ? { x: 0, y: 0, right: innerWidth, bottom: innerHeight }
        : {
            x: Math.max(0, (screen.availLeft || 0) - window.screenX),
            y: Math.max(0, (screen.availTop || 0) - window.screenY),
            right: Math.min(
              innerWidth,
              (screen.availLeft || 0) + screen.availWidth - window.screenX,
            ),
            bottom: Math.min(
              innerHeight,
              (screen.availTop || 0) + screen.availHeight - window.screenY,
            ),
          };
      if (avail.right - avail.x < w + 6 || r.left > avail.right || r.right < avail.x) {
        avail.x = 0;
        avail.right = innerWidth;
      }
      if (avail.bottom - avail.y < h + 8 || r.top > avail.bottom || r.bottom < avail.y) {
        avail.y = 0;
        avail.bottom = innerHeight;
      }
      let left = r.left - w - 6,
        top = r.top + r.height * 0.52 - h * 0.5;
      if (left < avail.x + 4) {
        left = r.right + 6;
        if (left + w > avail.right - 4) {
          left = r.left + r.width / 2 - w / 2;
          top = r.top - h - 12;
          // If neither side fits, use the side with more space.
          if (top < avail.y + 4 && avail.bottom - r.bottom > r.top - avail.y) {
            top = r.bottom + 11;
          }
        }
      }
      left = clamp(left, avail.x + 4, avail.right - w - 4);
      top = clamp(top, avail.y + 4, avail.bottom - h - 8);
      panel.style.left = Math.round(left) + 'px';
      panel.style.top = Math.round(top) + 'px';
    }
    function closePanel() {
      if (!panel) return;
      stopGame();
      panel.remove();
      panel = null;
      broot = null;
      door.classList.remove('active');
      door.setAttribute('aria-expanded', 'false');
      near();
    }
    function openPanel(page) {
      if (!panel) {
        panel = document.createElement('aside');
        panel.setAttribute('data-avatar-overlay-hit-region', 'naiwa-pond');
        panel.setAttribute('data-naifrog-board', BUILD);
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-label', '奶蛙池塘');
        panel.className = 'no-drag';
        Object.assign(panel.style, {
          position: 'fixed',
          display: 'block',
          width: Math.min(244, innerWidth - 12) + 'px',
          pointerEvents: 'auto',
          zIndex: '2147482800',
          top: '0px',
          left: '0px',
        });
        broot = panel.attachShadow({ mode: 'open' });
        styleIn(
          broot,
          common +
            '\n' +
            boardCss +
            '\n.posture{background-image:url("' +
            storyTexture +
            '");background-size:600% ' +
            100 * STORY_N +
            '%;}',
        );
        broot.innerHTML =
          syms +
          '<article><header><button class="round" data-op="back" title="返回" aria-label="返回">' +
          icon('back') +
          '</button><strong>奶蛙池塘</strong><span class="level"></span><button class="round" data-op="close" aria-label="收起" title="收起">' +
          icon('close') +
          '</button></header><section id="area"></section></article>';
        broot.addEventListener('click', onPanelClick);
        broot.addEventListener('keydown', (e) => {
          if (e.key === 'Escape') {
            closePanel();
            stop(e);
          }
        });
        document.body.appendChild(panel);
        door.classList.add('active');
        door.setAttribute('aria-expanded', 'true');
      }
      render(page);
    }
    listen(window, 'resize', positionPanel);
    listen(
      document,
      'pointerdown',
      (e) => {
        if (
          panel &&
          !e.composedPath().includes(panel) &&
          !e.composedPath().includes(host) &&
          !e.composedPath().includes(hit)
        )
          closePanel();
      },
      true,
    );
    listen(document, 'visibilitychange', () => {
      if (document.hidden) {
        release();
        stopFruit();
        closePanel();
        clearPose();
        say('');
        fx.replaceChildren();
      } else planNap();
    });
    const btn = (op, im, title, cls = 'action', pressed = null) =>
      '<button data-op="' +
      op +
      '" class="' +
      cls +
      '"' +
      (pressed === null ? '' : ' aria-pressed="' + String(pressed) + '"') +
      '>' +
      icon(im) +
      title +
      '</button>';
    const profile = () =>
      '<section class="profile"><div class="score"><em>' +
      rank() +
      '</em><span>亲密度 ' +
      stats.xp +
      '</span></div><div class="track"><i style="width:' +
      (lvl() === 99 ? 100 : Math.round(((stats.xp % 30) * 100) / 30)) +
      '%"></i></div><div class="score"><span>' +
      (lvl() < 99 ? '再得 ' + (30 - (stats.xp % 30)) + ' 点升级' : '已满级') +
      '</span><span>' +
      stats.wins +
      ' 局胜利</span></div></section>';
    function render(page) {
      if (!panel) return;
      stopGame();
      boardPage = page;
      const q = (s) => broot.querySelector(s),
        area = q('#area');
      q('header strong').textContent =
        {
          home: '奶蛙池塘',
          stats: '养成记录',
          wear: '衣帽间',
          play: '玩一局',
          guide: '和奶蛙玩',
          weather: '池塘天气',
          actions: '工作表情',
          feelings: '奶蛙的小情绪',
        }[page] ||
        games[page]?.[0] ||
        '奶蛙池塘';
      q('[data-op=back]').hidden = page === 'home';
      q('.level').textContent = 'Lv.' + lvl();
      if (page === 'home') {
        area.innerHTML =
          profile() +
          '<button class="moodShortcut" data-op="feelings">' +
          icon('heart') +
          '<span>心情</span><b>' +
          moodName() +
          '</b><i>›</i></button>' +
          '<div class="tools">' +
          btn('feed', 'berry', '投喂') +
          btn('sleep', 'night', sleeping ? '叫醒' : '哄睡') +
          btn('wear', 'crown', '帽子') +
          btn('weather', stats.sky, '天气') +
          btn('actions', 'work', '工作') +
          '</div>' +
          '<div class="modes">' +
          btn('play', 'game', '玩一局', 'primary') +
          btn('stats', 'heart', '养成', '') +
          btn('guide', 'help', '玩法', '') +
          '</div>' +
          '<p class="tip">' +
          (workingStorage ? '戳肚子逗笑 · 摸头击掌 · 双击蹦高' : '这次的进度仅保存在当前会话中') +
          '</p>';
      } else if (page === 'feelings') {
        const all = storyIDs
          .map((k, r) => {
            const frame = moods[k][1];
            const position = frame * 20 + '% ' + (r * 100) / (STORY_N - 1) + '%';
            return (
              '<button type="button" class="moodPick" data-op="mood-' +
              k +
              '" title="' +
              moods[k][2] +
              '"><span class="posture" style="background-position:' +
              position +
              '"></span><span>' +
              moods[k][0] +
              '</span></button>'
            );
          })
          .join('');
        area.innerHTML =
          '<div class="moodList">' +
          all +
          '</div><p class="moodHelp">点表情就能试。空闲 3 分钟发呆，12 分钟抱膝，30 分钟打盹。</p><button class="moodAuto" data-op="moodAuto" aria-pressed="' +
          mem.auto +
          '">自动心情<span>' +
          (mem.auto ? '开' : '关') +
          '</span></button>';
      } else if (page === 'wear' || page === 'weather') {
        const options = page === 'wear' ? hats : skies,
          selected = page === 'wear' ? stats.hat : stats.sky;
        area.innerHTML =
          '<div class="grid ' +
          (page === 'wear' ? 'pair' : '') +
          '">' +
          Object.entries(options)
            .map(([k, v]) => btn('style-' + k, k, v, 'action', k === selected))
            .join('') +
          '</div><p class="tip">选好后会自动记住。</p>';
      } else if (page === 'stats') {
        const items = [
          ['抚摸', stats.touches],
          ['草莓', stats.snacks],
          ['击掌', stats.claps],
          ['叫醒', stats.wakes],
        ];
        area.innerHTML =
          profile() +
          '<div class="stats">' +
          items.map(([k, v]) => '<div>' + k + '<b>' + v + '</b></div>').join('') +
          '</div>' +
          '<div class="stats">' +
          Object.entries(games)
            .map(
              ([k, [name, im, goal]]) =>
                '<div>' + name + '<b>' + stats.records[k].best + '/' + goal + '</b></div>',
            )
            .join('') +
          '</div>' +
          '<p>下方是单局最高分。过关加 5 点，喂草莓加 3 点，每 30 点升一级。</p>';
      } else if (page === 'play') {
        area.innerHTML =
          '<div class="grid">' +
          Object.entries(games)
            .map(([key, [label, img]]) => btn('game-' + key, img, label))
            .join('') +
          '</div><p class="tip">每局过关可获得 5 点亲密度。</p>';
      } else if (page === 'actions') {
        area.innerHTML =
          '<div class="grid pair">' +
          btn('show-7', 'idea', '认真思考') +
          btn('show-6', 'wait', '等待确认') +
          btn('show-8', 'done', '检查成果') +
          btn('show-5', 'fail', '遇到报错') +
          '</div><p>预览奶蛙的工作表情，不会改变实际任务。</p>';
      } else if (page === 'guide') {
        area.innerHTML =
          '<p>轻点头顶，等它举手后点手掌。戳肚皮逗笑，双击跳高。鼠标在肚子上来回扫可挠痒。</p><p>按住头顶约一秒哄睡，点一下叫醒。点「心情」可试九种表情。拖草莓到嘴边或肚子上投喂。</p><p>拖奶蛙移动，按住 Shift 再点保留 Codex 原来的点击。右键菜单照常用。</p><div class="modes">' +
          btn(
            'sound',
            stats.sound ? 'sound' : 'mute',
            stats.sound ? '水滴声开' : '水滴声关',
            '',
            stats.sound,
          ) +
          btn('quiet', 'leaf', stats.quiet ? '显示按钮' : '淡出按钮', '', stats.quiet) +
          '</div>';
      } else if (idIn(games, page))
        game = playRound(page, area, {
          games,
          now,
          icon,
          stats,
          head,
          limit,
          reduce,
          pos,
          clamp,
          write,
          earn,
          plop,
          burst,
          animate,
          rank,
          lvl,
          stop,
          sprite,
          broot,
        });
      positionPanel();
    }
    function onPanelClick(e) {
      const b = e.target.closest('button[data-op]');
      if (!b || !broot) return;
      const op = b.dataset.op;
      if (op === 'close') {
        closePanel();
        return;
      }
      if (op === 'back') {
        render(game ? 'play' : 'home');
        return;
      }
      if (op === 'sleep') {
        if (sleeping) {
          earn(1, 'wakes');
          runMood('welcome', { from: 'sleepy' });
        } else sleep();
        closePanel();
        return;
      }
      if (op === 'moodAuto') {
        mem.auto = !mem.auto;
        if (!mem.auto && autoStory) clearPose();
        if (mem.auto) rememberTouch();
        write();
        planNap();
        render('feelings');
        return;
      }
      if (op.startsWith('mood-')) {
        const k = op.slice(5);
        if (!idIn(moods, k)) return;
        const hint = broot.querySelector('.moodHelp');
        if (hint) hint.textContent = moods[k][2];
        broot
          .querySelectorAll('.moodPick')
          .forEach((v) => v.setAttribute('aria-pressed', String(v === b)));
        positionPanel();
        runMood(k, { preview: true });
        return;
      }
      if (op === 'feed') {
        serve();
        return;
      }
      if (op === 'sound') {
        stats.sound = !stats.sound;
        write();
        plop();
        render('guide');
        return;
      }
      if (op === 'quiet') {
        stats.quiet = !stats.quiet;
        write();
        syncDim();
        render('guide');
        return;
      }
      if (op.startsWith('style-')) {
        const k = op.slice(6);
        if (boardPage === 'wear' && idIn(hats, k)) {
          stats.hat = k;
          dress();
          burst('spark', 2);
        }
        if (boardPage === 'weather' && idIn(skies, k)) {
          stats.sky = k;
          sky();
          if (k === 'rain') runMood('leaf');
          else if (story === 'leaf') clearPose();
        }
        write();
        plop();
        render(boardPage);
        return;
      }
      if (op.startsWith('show-')) {
        const row = Number(op.slice(5));
        if (![5, 6, 7, 8].includes(row)) return;
        clearPose();
        planNap();
        const token = poseVersion;
        poseName = 'preview';
        ui.dataset.pose = poseName;
        let index = 0;
        const play = () => {
          if (token !== poseVersion) return;
          if (index >= (row === 5 ? 8 : 6)) {
            clearPose();
            return;
          }
          frame(row, index++);
          returnTimer = later(play, 240);
        };
        play();
        return;
      }
      if (op.startsWith('game-') && idIn(games, op.slice(5))) {
        render(op.slice(5));
        return;
      }
      if (['play', 'wear', 'weather', 'stats', 'guide', 'actions', 'feelings'].includes(op))
        render(op);
    }
    function syncDim() {
      ui.classList.toggle('hideIdle', stats.quiet);
    }
    function stopGame() {
      if (!game) return;
      game();
      game = null;
    }
    write();
    dress();
    sky();
    syncDim();
    near();
    planNap();
    door.setAttribute('aria-expanded', 'false');
    const boardUpdate = () => {
      if (panel) positionPanel();
    };
    listen(avatar, 'transitionend', boardUpdate);
    const buildOK = () =>
      host.isConnected && shadow.contains(door) && shadow.contains(fruit) && sprite.isConnected;
    return {
      sprite,
      host,
      report: () =>
        buildOK() ? (artReady ? 'emotions-ready' : artError ? 'art-error' : 'mounted') : 'detached',
      destroy() {
        lifetime.abort();
        clearPose();
        closePanel();
        stopFruit();
        frameWatch.disconnect();
        dimensions.disconnect();
        for (const id of timers) clearTimeout(id);
        timers.clear();
        host.remove();
        unstyle();
        removeArt();
        if (context) context.close().catch(() => {});
      },
    };
  }
  function refresh() {
    const next = eligible();
    if (instance && (instance.sprite !== next || !instance.host.isConnected)) {
      instance.destroy();
      instance = null;
    }
    if (!instance && next) {
      instance = attach(next);
    }
  }
  let lease = 0;
  function report() {
    clearTimeout(lease);
    if (!preview) lease = setTimeout(() => api.dispose(), 85000);
    return instance ? instance.report() : 'awaiting-frog';
  }
  const api = {
    build: BUILD,
    report,
    dispose() {
      observing?.disconnect();
      clearTimeout(lease);
      clearTimeout(cleanupTimer);
      instance?.destroy();
      instance = null;
      if (window[marker] === api) delete window[marker];
    },
  };
  if (!document.documentElement || !document.body) return 'awaiting-body';
  window[marker] = api;
  observing = new MutationObserver(() => {
    if (
      instance?.host.isConnected &&
      instance.sprite.isConnected &&
      accepts(instance.sprite) &&
      instance.sprite.closest('[data-avatar-overlay-hit-region="mascot"]') &&
      !instance.sprite.closest('[inert]')
    )
      return;
    clearTimeout(cleanupTimer);
    cleanupTimer = setTimeout(refresh, 70);
  });
  observing.observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['data-codex-pet-id', 'data-avatar-overlay-hit-region', 'inert'],
  });
  try {
    refresh();
  } catch (e) {
    api.dispose();
    throw e;
  }
  return report();
}
