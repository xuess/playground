/* ═══════════════════════════════════════════════════════════
   倒流乐园 · FALLING UP
   interactions: dust, flip, lanterns, swing, slide, bubbles,
   memories, hidden stars, konami meteors
   ═══════════════════════════════════════════════════════════ */

(() => {
  'use strict';

  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  /* ── toast ────────────────────────────────────────────── */
  const toastEl = $('#toast');
  let toastTimer;
  const toast = (msg) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3400);
  };

  /* ── star fields ──────────────────────────────────────── */
  $$('.stars').forEach((layer) => {
    const n = Number(layer.dataset.stars) || 40;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span');
      const size = (Math.random() * 1.8 + 0.7).toFixed(2);
      s.style.width = size + 'px';
      s.style.height = size + 'px';
      s.style.left = (Math.random() * 100).toFixed(2) + '%';
      s.style.top = (Math.random() * 100).toFixed(2) + '%';
      s.style.setProperty('--dur', (2.5 + Math.random() * 5).toFixed(2) + 's');
      s.style.setProperty('--delay', (-Math.random() * 8).toFixed(2) + 's');
      frag.appendChild(s);
    }
    layer.appendChild(frag);
  });

  /* ── dust canvas ──────────────────────────────────────── */
  const canvas = $('#dust');
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0;
  const particles = [];
  const meteors = [];

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);

  const sparkColors = ['#ffe6ad', '#ffd489', '#8ff0d0', '#8fd8ff', '#c3a8ff'];

  const spawnMote = () => {
    particles.push({
      type: 'mote',
      x: Math.random() * W,
      y: H + 8,
      vy: -(0.18 + Math.random() * 0.4),
      r: 0.5 + Math.random() * 1.5,
      life: 0,
      maxLife: Infinity,
      color: Math.random() < 0.55 ? '#ffe6ad' : (Math.random() < 0.5 ? '#8fd8ff' : '#c3a8ff'),
      alpha: 0.1 + Math.random() * 0.26,
      seed: Math.random() * 100,
    });
  };

  const burst = (cx, cy, count = 64) => {
    if (reduceMotion) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 0.6 + Math.random() * 3.4;
      particles.push({
        type: 'spark',
        x: cx, y: cy,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: 0.6 + Math.random() * 2.1,
        life: 0,
        maxLife: 55 + Math.random() * 55,
        color: sparkColors[(Math.random() * sparkColors.length) | 0],
        alpha: 0.9,
      });
    }
  };

  const meteorShower = () => {
    if (reduceMotion) return;
    for (let i = 0; i < 16; i++) {
      meteors.push({
        x: W * (0.25 + Math.random() * 0.85),
        y: -30 - Math.random() * 260,
        vx: -(3.4 + Math.random() * 4),
        vy: 3 + Math.random() * 3.4,
        len: 90 + Math.random() * 160,
        life: 0,
        maxLife: 80 + Math.random() * 70,
        delay: i * 7 + Math.random() * 46,
      });
    }
  };

  if (finePointer && !reduceMotion) {
    let last = { x: 0, y: 0, t: -1000 };
    window.addEventListener('pointermove', (e) => {
      const now = performance.now();
      if (now - last.t < 34) return;
      if (Math.hypot(e.clientX - last.x, e.clientY - last.y) < 7) return;
      last = { x: e.clientX, y: e.clientY, t: now };
      for (let i = 0; i < 2; i++) {
        particles.push({
          type: 'spark',
          x: e.clientX + (Math.random() - 0.5) * 8,
          y: e.clientY + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 0.5,
          vy: (Math.random() - 0.5) * 0.5 - 0.05,
          r: 0.6 + Math.random() * 1.2,
          life: 0,
          maxLife: 40 + Math.random() * 30,
          color: Math.random() < 0.6 ? '#ffe6ad' : '#8ff0d0',
          alpha: 0.65,
        });
      }
    }, { passive: true });
  }

  const draw = () => {
    ctx.clearRect(0, 0, W, H);

    if (Math.random() < 0.045) spawnMote();

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life++;

      if (p.type === 'mote') {
        p.y += p.vy;
        p.x += Math.sin((p.life + p.seed) * 0.012) * 0.22;
        if (p.y < -12) { particles.splice(i, 1); continue; }
        ctx.globalAlpha = p.alpha;
      } else {
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.965;
        p.vy = p.vy * 0.965 - 0.012;
        const k = 1 - p.life / p.maxLife;
        if (k <= 0) { particles.splice(i, 1); continue; }
        ctx.globalAlpha = p.alpha * k;
      }

      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.life++;
      if (m.life < m.delay) continue;
      m.x += m.vx;
      m.y += m.vy;
      const k = 1 - m.life / m.maxLife;
      if (k <= 0 || m.x < -200) { meteors.splice(i, 1); continue; }
      const sp = Math.hypot(m.vx, m.vy);
      const tx = m.x - (m.vx / sp) * m.len;
      const ty = m.y - (m.vy / sp) * m.len;
      const grad = ctx.createLinearGradient(m.x, m.y, tx, ty);
      grad.addColorStop(0, `rgba(255,244,217,${0.9 * k})`);
      grad.addColorStop(1, 'rgba(255,244,217,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.fillStyle = '#fff4d9';
      ctx.globalAlpha = k;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    requestAnimationFrame(draw);
  };

  if (!reduceMotion) requestAnimationFrame(draw);

  /* ── hero parallax / tilt ────────────────────────────── */
  const stage = $('#heroStage');
  const hero = $('.hero');

  if (stage && hero && finePointer && !reduceMotion) {
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = null;

    const tick = () => {
      cx += (tx - cx) * 0.07;
      cy += (ty - cy) * 0.07;
      stage.style.transform = `rotateX(${cy.toFixed(2)}deg) rotateY(${cx.toFixed(2)}deg)`;
      if (Math.abs(tx - cx) > 0.02 || Math.abs(ty - cy) > 0.02) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = null;
      }
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 8;
      ty = -((e.clientY - r.top) / r.height - 0.5) * 6;
      kick();
    }, { passive: true });

    hero.addEventListener('pointerleave', () => { tx = 0; ty = 0; kick(); });
  }

  /* ── the flip ────────────────────────────────────────── */
  const world = $('#hgWorld');
  const flipChip = $('#heroFlip');
  const finaleFlip = $('#finaleFlip');
  const secret = $('#finaleSecret');
  let flips = 0;

  const flip = (originEl) => {
    if (!world) return;
    world.classList.toggle('flipped');
    flips++;

    const rect = (originEl || stage || document.body).getBoundingClientRect();
    burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 72);

    if (flipChip) {
      flipChip.innerHTML = flips % 2
        ? '<span class="flip-chip-icon">↻</span> 再倒一次 · 沙子又往上落了'
        : '<span class="flip-chip-icon">↻</span> 点击沙漏 · 把时间倒过来';
    }

    if (flips === 1) toast('时间倒过来了。沙子开始往上落。');
    else if (flips === 2) toast('又倒了一次。这次连影子都跟不上。');

    if (flips >= 3 && secret) {
      secret.hidden = false;
      if (flips === 3) toast('三次。你得到了一个没有作业的下午。');
    }
    if (flips === 6) toast('沙漏说：别数了，这里的时间是数不完的。');
  };

  $('.hourglass-svg')?.addEventListener('click', () => flip());
  flipChip?.addEventListener('click', () => flip(flipChip));
  finaleFlip?.addEventListener('click', () => flip(finaleFlip));

  /* ── zone toys ──────────────────────────────────────── */
  const captionOf = (el) => el.closest('figure')?.querySelector('.vignette-caption');
  const say = (el, msg) => {
    const cap = captionOf(el);
    if (!cap) return;
    cap.textContent = msg;
    cap.classList.add('is-active');
    clearTimeout(cap._t);
    cap._t = setTimeout(() => {
      cap.textContent = cap.dataset.default || '';
      cap.classList.remove('is-active');
    }, 4600);
  };

  // 01 · lanterns
  const lanterns = $$('.lantern');
  lanterns.forEach((l, i) => {
    if (i < 3) l.classList.add('lit');
    l.addEventListener('click', () => {
      l.classList.toggle('lit');
      const n = $$('.lantern.lit').length;
      if (l.classList.contains('lit')) say(l, `${n} 盏灯笼亮着。树影也跟着亮了一格。`);
      else say(l, `${n} 盏灯笼亮着。熄灭的那盏去做梦了。`);
    });
  });

  // 02 · swing
  const swing = $('.swing');
  $('#zone-2 .vignette')?.addEventListener('click', () => {
    if (!swing) return;
    swing.classList.remove('push');
    void swing.getBoundingClientRect();
    swing.classList.add('push');
    say(swing, '荡起来了。最高处有一颗糖，最低处有一句悄悄话。');
  });

  // 03 · slide bead (SMIL animateMotion, triggered on click)
  const bead = $('#slideBead');
  const beadMotion = $('#beadMotion');
  const sendBead = () => {
    try { beadMotion?.beginElement(); } catch (err) { /* noop */ }
    if (bead) say(bead, '光球出发了：它滑下去，又滑上来，出口是入口。');
  };
  $('#zone-3 .vignette')?.addEventListener('click', sendBead);

  // 04 · bubbles
  $$('.lift-bubble').forEach((b) => {
    b.addEventListener('click', () => {
      if (b.classList.contains('pop')) return;
      b.classList.add('pop');
      say(b, '啵。一位乘客安全抵达云层，换乘降落伞。');
      setTimeout(() => b.classList.remove('pop'), 2000);
    });
  });

  // 05 · memories
  $$('.memory').forEach((m) => {
    m.addEventListener('click', () => {
      m.classList.add('touched');
      say(m, `你捡到了：${m.dataset.word}`);
    });
  });

  /* ── three hidden stars ─────────────────────────────── */
  const wishStars = $$('.wish-star');
  let found = 0;

  wishStars.forEach((s) => {
    s.addEventListener('click', () => {
      if (s.classList.contains('found')) return;
      s.classList.add('found');
      found++;
      if (found < wishStars.length) {
        toast(`✦ 收集到一颗被遗忘的星星（${found}/${wishStars.length}）`);
      } else {
        toast('✦ 三颗星集齐了。隐藏奇境「昨日花园」已解锁。');
        const hiddenZone = $('#zone-6');
        if (hiddenZone) {
          hiddenZone.hidden = false;
          setTimeout(() => {
            hiddenZone.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
          }, 500);
        }
      }
    });
  });

  /* ── konami ─────────────────────────────────────────── */
  const seq = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let seqIdx = 0;

  window.addEventListener('keydown', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === seq[seqIdx]) {
      seqIdx++;
      if (seqIdx === seq.length) {
        seqIdx = 0;
        meteorShower();
        toast('☄ 你唤来了一场流星雨。许个愿吧。');
      }
    } else {
      seqIdx = k === seq[0] ? 1 : 0;
    }
  });

  /* ── reveal on scroll ───────────────────────────────── */
  const revealTargets = $$('.m-line, .manifesto-note, .manifesto-sign, .descent-head, .zone-copy, .zone-art, .finale-title, .finale-text, .flip-btn, .footer-top');

  revealTargets.forEach((el, i) => {
    el.classList.add('reveal');
    if (i % 2 === 1) el.classList.add('reveal-delay-1');
  });

  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.16, rootMargin: '0px 0px -6% 0px' });
    revealTargets.forEach((el) => io.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add('in'));
  }
})();
