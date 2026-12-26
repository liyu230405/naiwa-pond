// A round owns its ticker and its board nodes. Only an active round can score.
export function playRound(
  id,
  area,
  {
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
  },
) {
  let running = true,
    gameRAF = 0;
  const gameTitle = games[id][0];
  const g = {
    id,
    goal: games[id][2],
    points: 0,
    start: now(),
    last: now(),
    ended: false,
    until: 0,
    objects: [],
  };
  area.innerHTML =
    '<div id="game" tabindex="0" role="group" aria-label="' +
    gameTitle +
    '"><div class="status" aria-live="polite"></div></div><p id="description"></p>';
  const stage = area.querySelector('#game'),
    description = area.querySelector('#description'),
    note = stage.querySelector('.status');
  const w = stage.clientWidth || 224,
    h = stage.clientHeight || 137;
  const current = () => running && area.isConnected;
  const setScore = () => {
    broot.querySelector('.level').textContent = g.points + ' / ' + g.goal;
  };
  const setText = (t) => {
    description.textContent = t;
  };
  const toast = (txt, ms = 650) => {
    note.textContent = txt;
    g.until = now() + ms;
  };
  const at = (el, x, y) => {
    el.style.left = Math.round(x) + 'px';
    el.style.top = Math.round(y) + 'px';
  };
  function thing(cls, im = '', label = '') {
    const it = document.createElement(label ? 'button' : 'span');
    it.className = cls;
    if (label) it.setAttribute('aria-label', label);
    if (im) it.innerHTML = icon(im);
    stage.appendChild(it);
    return it;
  }
  stage.classList.add(id === 'firefly' ? 'night' : stats.sky);
  setScore();
  const gamePoint = (evt) => {
    const rect = stage.getBoundingClientRect();
    return clamp(((evt.clientX - rect.left) * w) / rect.width, 18, w - 18);
  };
  function winPoint() {
    if (!current() || g.ended) return;
    g.points++;
    const rec = stats.records[id];
    rec.best = Math.max(g.points, rec.best);
    setScore();
    plop();
    if (g.points < g.goal) {
      write();
      burst('spark', 1);
      return;
    }
    g.ended = true;
    rec.wins = limit(rec.wins + 1);
    earn(5, 'wins');
    animate('cheer', { after: 'proud' });
    burst('heart', 4);
    const end = thing('end');
    end.innerHTML =
      '<strong>' +
      gameTitle +
      '成功！</strong><small>亲密度 +5　已赢 ' +
      rec.wins +
      ' 局</small><button data-op="game-' +
      id +
      '">再玩一局</button>';
    setText('完成 ' + g.goal + ' / ' + g.goal + '　·　Lv.' + lvl() + ' ' + rank());
  }
  function spriteIcon(size = 54) {
    const a = thing('avatar'),
      hat = thing('wear');
    a.style.width = size + 'px';
    a.style.height = (size * 208) / 192 + 'px';
    // Draw the game's token from the already-displayed local skin.
    a.style.backgroundImage = sprite.style.backgroundImage;
    hat.innerHTML = stats.hat === 'none' ? '' : icon(stats.hat);
    a.appendChild(hat);
    return (x, ground, r, c) => {
      const xy = head[r * 8 + c] || head[0];
      a.style.left = x + 'px';
      a.style.bottom = h - ground + 'px';
      a.style.backgroundPosition = pos(r, c);
      hat.style.left = (100 * xy[0]) / 192 + '%';
      hat.style.top = (100 * (xy[1] + 3)) / 208 + '%';
    };
  }
  const gameTimer = (fn) => {
    const loop = (t) => {
      if (!current() || g.ended) return;
      const dt = clamp(t - g.last, 0, 65);
      g.last = t;
      if (g.until && t > g.until) {
        note.textContent = '';
        g.until = 0;
      }
      fn(t, dt);
      if (current() && !g.ended) gameRAF = requestAnimationFrame(loop);
    };
    gameRAF = requestAnimationFrame(loop);
  };
  if (id === 'highfive') {
    setText('奶蛙举手时，点击掌心的亮圈。');
    const draw = spriteIcon(91),
      p = thing('target hand', '', '击掌');
    p.hidden = true;
    const cx = w * 0.5;
    let next = now() + 300;
    p.onclick = () => {
      if (!p.hidden && !g.ended) {
        p.hidden = true;
        next = now() + 520;
        burst('heart', 1);
        stats.claps = limit(stats.claps + 1);
        winPoint();
      }
    };
    gameTimer((t) => {
      if (t >= next) {
        p.hidden = !p.hidden;
        next = t + (p.hidden ? 560 : 1580);
      }
      if (!p.hidden) at(p, cx - 23, h - 96);
      draw(cx, h - 11, 3, p.hidden ? 0 : 2);
    });
  } else if (id === 'bubbles') {
    setText('戳破 8 个上升的泡泡。');
    function bubble(i, progress) {
      const object = (g.objects[i] = {
        el: thing('target bubble', '', '戳破泡泡'),
        progress,
        speed: 0.21 + Math.random() * 0.11,
      });
      at(object.el, ((i + 0.5) * w) / 4, h - 19 - progress * (h - 37));
      const pop = () => {
        if (!current() || g.ended || g.objects[i] !== object) return;
        object.el.remove();
        winPoint();
        if (!g.ended) bubble(i, 0);
      };
      object.el.onpointerdown = (e) => {
        if (e.button === 0) {
          stop(e);
          pop();
        }
      };
      object.el.onclick = (e) => {
        if (e.detail === 0) pop();
      };
    }
    for (let i = 0; i < 4; i++) bubble(i, i * 0.21);
    gameTimer((t, dt) => {
      g.objects.forEach((b, i) => {
        b.progress = reduce.matches ? 0.12 + 0.22 * i : (b.progress + dt * 0.001 * b.speed) % 1;
        at(
          b.el,
          ((i + 0.5) * w) / 4 + (reduce.matches ? 0 : Math.sin(b.progress * 5) * 8),
          h - 19 - b.progress * (h - 37),
        );
      });
    });
  } else if (id === 'firefly') {
    setText('找到 5 只会飞的小亮点。');
    for (let i = 0; i < 12; i++) at(thing('dot'), Math.random() * w, Math.random() * h * 0.7);
    const fly = thing('target bug', 'firefly', '捉萤火虫');
    let phase = 0.13,
      delay = 0;
    fly.hidden = true;
    const catchFly = () => {
      if (g.ended || fly.hidden) return;
      fly.hidden = true;
      phase += 2.103;
      delay = now() + 300;
      winPoint();
    };
    fly.onpointerdown = (e) => {
      if (e.button === 0) {
        stop(e);
        catchFly();
      }
    };
    fly.onclick = (e) => {
      if (e.detail === 0) catchFly();
    };
    gameTimer((t) => {
      if (t >= delay) {
        fly.hidden = false;
        const a = phase + (reduce.matches ? 0 : (t - g.start) / 1190);
        at(fly, w * (0.5 + 0.375 * Math.sin(a)), h * (0.49 + 0.297 * Math.cos(1.72 * a)));
      }
    });
  } else if (id === 'berry') {
    setText('左右移动鼠标或拖动接住 5 颗草莓。');
    const pad = thing('pad'),
      draw = spriteIcon(49),
      item = thing('target berry tiny', 'berry');
    at(item, w / 2, 13);
    let x = w / 2,
      to = x,
      bx = w / 2,
      born = now() + 170,
      hitAt = 0,
      j = 0;
    const next = (time) => {
      hitAt = 0;
      born = time;
      bx = w * [0.26, 0.74, 0.37, 0.8, 0.52, 0.19, 0.67][j++ % 7];
      item.hidden = false;
    };
    stage.onpointermove = stage.onpointerdown = (e) => {
      to = gamePoint(e);
    };
    stage.onkeydown = (e) => {
      if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
        to = clamp(to + (e.key === 'ArrowLeft' ? -24 : 24), 18, w - 18);
        stop(e);
      }
    };
    gameTimer((t, dt) => {
      const dx = to - x;
      x += clamp(dx, -dt * 0.39, dt * 0.39);
      at(pad, x, h - 11);
      if (hitAt) {
        draw(x, h - 10, 4, 2);
        if (t - hitAt > 410) next(t + 110);
        return;
      }
      const rel = clamp((t - born) / (reduce.matches ? 2750 : 1840 - 87 * g.points), 0, 1);
      const y = 13 + (0.54 * rel + 0.46 * rel * rel) * (h - 24);
      at(item, bx, y);
      draw(
        x,
        h - 10,
        Math.abs(dx) < 3 ? 0 : dx < 0 ? 2 : 1,
        Math.abs(dx) < 3 ? 0 : Math.floor(t / 130) % 8,
      );
      if (y >= h - 66 && y < h - 24 && Math.abs(bx - x) < 23) {
        item.hidden = true;
        hitAt = t;
        winPoint();
      } else if (rel >= 1) {
        next(t + 160);
        toast('再接一颗！');
      }
    });
  } else if (id === 'leap') {
    setText('按住蓄力，指针进绿区时松开。');
    const pad = thing('pad'),
      target = thing('pad'),
      draw = spriteIcon(47),
      meter = thing('meter');
    meter.innerHTML = '<i></i><b></b>';
    const fill = meter.firstChild,
      needle = meter.lastChild;
    let from = 39,
      to = 0,
      direction = 1,
      phase = 'ready',
      start = 0,
      goal = 0,
      land = 0,
      success = false;
    const ground = h - 36;
    const reset = () => {
      phase = 'ready';
      to = direction === 1 ? w * (0.69 + Math.random() * 0.153) : w * (0.16 + Math.random() * 0.14);
      goal = clamp((Math.abs(to - from) / w - 0.1) / 0.74, 0.22, 0.85);
      fill.style.left = (goal - 0.125) * 100 + '%';
      needle.style.left = '0%';
      at(pad, from, ground);
      at(target, to, ground);
    };
    const power = (t) => {
      const p = (Math.max(0, t - start) / (reduce.matches ? 2000 : 1290)) % 2;
      return p > 1 ? 2 - p : p;
    };
    const on = () => {
      if (phase === 'ready' && !g.ended) {
        start = now();
        phase = 'charge';
      }
    };
    const off = () => {
      if (phase !== 'charge' || g.ended) return;
      const amt = power(now());
      needle.style.left = amt * 100 + '%';
      phase = 'flight';
      start = now();
      success = Math.abs(amt - goal) <= 0.125;
      land = success ? to : clamp(from + direction * w * (0.1 + amt * 0.74), 18, w - 18);
      plop();
    };
    stage.onpointerdown = (e) => {
      if (e.button === 0 && !g.ended) {
        e.preventDefault();
        stage.setPointerCapture(e.pointerId);
        on();
      }
    };
    stage.onpointerup = off;
    stage.onpointercancel = () => {
      if (phase === 'charge') phase = 'ready';
    };
    stage.onkeydown = (e) => {
      if (e.key === ' ') {
        stop(e);
        on();
      }
    };
    stage.onkeyup = (e) => {
      if (e.key === ' ') {
        stop(e);
        off();
      }
    };
    reset();
    gameTimer((t) => {
      if (phase === 'ready') {
        draw(from, ground, direction > 0 ? 9 : 10, 4);
      } else if (phase === 'charge') {
        draw(from, ground, 4, 4);
        needle.style.left = power(t) * 100 + '%';
      } else if (phase === 'flight') {
        const f = reduce.matches ? 1 : clamp((t - start) / 535, 0, 1);
        draw(
          from + (land - from) * f,
          ground - 4 * f * (1 - f) * 44,
          4,
          f < 0.25 ? 1 : f < 0.7 ? 2 : 3,
        );
        if (f >= 1) {
          phase = 'result';
          start = t;
          if (success) {
            from = to;
            direction *= -1;
            winPoint();
            toast('稳稳落地！');
          } else {
            toast(Math.abs(land - from) > Math.abs(to - from) ? '跳太远了！' : '再多蓄一点力。');
            plop(true);
          }
        }
      } else {
        draw(land, ground + (success ? 0 : 8), success ? 3 : 5, success ? 2 : 4);
        if (t - start > 730) reset();
      }
    });
  } else if (id === 'rhythm') {
    const beats = thing('beats'),
      draw = spriteIcon(58);
    beats.innerHTML = '<button>左</button><button>中</button><button>右</button>';
    const all = Array.from(beats.children);
    let seq = [],
      phase,
      origin = 0,
      index = 0,
      until = 0,
      lit = -1;
    function light(n) {
      if (n === lit) return;
      lit = n;
      all.forEach((e, i) => e.classList.toggle('lit', i === n));
    }
    function teach(repeat) {
      if (!repeat) {
        seq = Array.from({ length: 3 + g.points }, () => Math.floor(Math.random() * 3));
        if (seq.every((i) => i === seq[0])) seq[1] = (seq[0] + 1) % 3;
      }
      origin = now() + 680;
      phase = 'demo';
      index = 0;
      light(-1);
      setText(repeat ? '再看一遍，记住亮灯顺序。' : '先看奶蛙点灯，亮完后按顺序拍。');
    }
    function press(n) {
      if (phase !== 'copy' || g.ended) return;
      if (seq[index] !== n) {
        teach(true);
        return;
      }
      index++;
      light(n);
      plop();
      until = now() + 238;
      if (index === seq.length) {
        winPoint();
        if (!g.ended) teach(false);
      } else {
        setText('轮到你　' + index + ' / ' + seq.length);
      }
    }
    all.forEach((el, n) => (el.onclick = () => press(n)));
    stage.onkeydown = (e) => {
      if (['1', '2', '3'].includes(e.key) && !e.repeat) {
        stop(e);
        press(+e.key - 1);
      }
    };
    teach(false);
    gameTimer((t) => {
      if (phase === 'demo') {
        const d = reduce.matches ? 980 : 705,
          idx = Math.floor((t - origin) / d);
        if (idx >= seq.length) {
          phase = 'copy';
          light(-1);
          setText('按亮灯顺序拍　0 / ' + seq.length);
        } else {
          const next = idx >= 0 && (t - origin) % d < d * 0.69 ? seq[idx] : -1;
          if (next >= 0 && lit !== next) plop();
          light(next);
        }
      } else if (t > until) light(-1);
      if (lit < 0) draw(w / 2, h - 49, 6, 1);
      else if (lit === 1) draw(w / 2, h - 49, 3, 2);
      else draw(w / 2, h - 49, lit === 0 ? 10 : 9, 4);
    });
  }
  stage.focus({ preventScroll: true });
  return () => {
    running = false;
    cancelAnimationFrame(gameRAF);
  };
}
