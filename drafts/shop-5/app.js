(() => {
  const doc = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const locked = () => doc.style.overflow === 'hidden';

  const gnb = $('#gnb');
  let anchorY = window.scrollY;
  const onScroll = () => {
    if (!gnb) return;
    const y = window.scrollY;
    gnb.classList.toggle('is-scrolled', y > 8);
    if (locked()) { anchorY = y; return; }
    if (y <= 240) { gnb.classList.remove('is-hidden'); anchorY = y; return; }
    if (y - anchorY > 12) { gnb.classList.add('is-hidden'); anchorY = y; }
    else if (anchorY - y > 12) { gnb.classList.remove('is-hidden'); anchorY = y; }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const drawer = $('#drawer');
  const scrim = $('.scrim');
  const openers = $$('[data-drawer-open]');
  let lastOpener = null;
  const focusables = () => $$('a[href], button:not([disabled])', drawer);
  const openDrawer = (from) => {
    lastOpener = from || $('.gnb-menu');
    drawer.removeAttribute('inert');
    drawer.setAttribute('aria-hidden', 'false');
    drawer.classList.add('is-open');
    scrim.classList.add('is-on');
    openers.forEach((b) => b.setAttribute('aria-expanded', 'true'));
    doc.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    const first = $('.dr-nav a', drawer);
    setTimeout(() => first && first.focus({ preventScroll: true }), reduce ? 0 : 60);
  };
  const closeDrawer = () => {
    if (!drawer.classList.contains('is-open')) return;
    drawer.classList.remove('is-open');
    scrim.classList.remove('is-on');
    drawer.setAttribute('aria-hidden', 'true');
    drawer.setAttribute('inert', '');
    openers.forEach((b) => b.setAttribute('aria-expanded', 'false'));
    doc.style.overflow = '';
    document.body.style.overflow = '';
    let back = lastOpener;
    if (!back || !back.offsetParent) back = $('.gnb-menu');
    if (back && back.offsetParent) back.focus({ preventScroll: true });
  };
  if (drawer && scrim) {
    openers.forEach((b) => b.addEventListener('click', () => openDrawer(b)));
    $$('[data-drawer-close]').forEach((b) => b.addEventListener('click', closeDrawer));
    document.addEventListener('keydown', (e) => {
      if (!drawer.classList.contains('is-open')) return;
      if (e.key === 'Escape') { e.preventDefault(); closeDrawer(); return; }
      if (e.key === 'Tab') {
        const f = focusables();
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    $$('.dr-nav a, .dr-prod', drawer).forEach((a) => a.addEventListener('click', () => {
      if ((a.getAttribute('href') || '').startsWith('#')) closeDrawer();
    }));
    window.__drawer = { open: openDrawer, close: closeDrawer };
  }

  const fmt = (n) => n.toLocaleString('en-US');
  const countUp = (el) => {
    const end = Number(el.dataset.count);
    if (reduce || !Number.isFinite(end)) { el.textContent = fmt(end); return; }
    if (!el.style.minWidth) {
      el.style.display = 'inline-block';
      el.style.minWidth = el.getBoundingClientRect().width + 'px';
    }
    const t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / 1200);
      const e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(end * e));
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = fmt(end);
    };
    el.textContent = '0';
    requestAnimationFrame(step);
  };

  const hero = $('.hero');
  const slides = $$('.hero .slide');
  const bar = $('.h-bar');
  const num = $('.h-num b');
  const first = Math.max(0, slides.findIndex((s) => s.classList.contains('is-on')));
  let cur = first;
  const restartBar = () => {
    if (!bar || reduce) return;
    bar.classList.remove('run');
    void bar.offsetWidth;
    bar.classList.add('run');
  };
  const show = (n) => {
    if (n === cur || slides.length < 2) return;
    const prev = slides[cur];
    cur = (n + slides.length) % slides.length;
    const next = slides[cur];
    slides.forEach((s) => { if (s !== prev) s.classList.remove('is-prev'); });
    prev.classList.remove('is-on');
    prev.classList.add('is-prev');
    next.classList.add('is-on');
    setTimeout(() => prev.classList.remove('is-prev'), reduce ? 0 : 820);
    if (num) num.textContent = String(((cur - first + slides.length) % slides.length) + 1).padStart(2, '0');
    $$('[data-count]', next).forEach(countUp);
    restartBar();
  };
  if (hero && bar && slides.length > 1 && !reduce) {
    bar.addEventListener('animationend', () => show(cur + 1));
    restartBar();
    $$('[data-count]', slides[cur]).forEach(countUp);
    let x0 = null, y0 = 0;
    hero.addEventListener('touchstart', (e) => {
      const t = e.touches[0];
      x0 = t.clientX; y0 = t.clientY;
      hero.classList.add('is-hold');
    }, { passive: true });
    hero.addEventListener('touchend', (e) => {
      hero.classList.remove('is-hold');
      if (x0 === null) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - x0, dy = t.clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) show(cur + (dx < 0 ? 1 : -1));
    }, { passive: true });
    hero.addEventListener('touchcancel', () => { x0 = null; hero.classList.remove('is-hold'); }, { passive: true });
  }

  const rv = $$('.rv');
  const groups = new Map();
  rv.forEach((el) => {
    const p = el.parentElement;
    if (!groups.has(p)) groups.set(p, []);
    groups.get(p).push(el);
  });
  groups.forEach((list) => {
    const same = list.filter((el) => el.matches('.card, .ing, .rt-i, .ip-rules li, .m5-bn-i, .m5-ss-i'));
    same.forEach((el, i) => el.style.setProperty('--d', (i * 80) + 'ms'));
  });
  const reveal = (el, fast) => {
    if (el.classList.contains('in')) return;
    if (fast) el.classList.add('fast');
    el.classList.add('in');
    if (!reduce) $$('[data-count]', el).forEach(countUp);
  };
  if (reduce || !('IntersectionObserver' in window)) {
    rv.forEach((el) => el.classList.add('in'));
  } else {
    let alive = false;
    const io = new IntersectionObserver((entries) => {
      alive = true;
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        reveal(en.target, false);
        io.unobserve(en.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
    const vh = window.innerHeight;
    rv.forEach((el) => {
      if (el.getBoundingClientRect().top < vh) reveal(el, true);
      else io.observe(el);
    });
    setTimeout(() => { if (!alive) rv.forEach((el) => el.classList.add('in')); }, 1200);
  }

  $$('.m5-opts').forEach((g) => {
    const sync = () => $$('.m5-opt', g).forEach((o) => {
      const r = $('input', o);
      o.classList.toggle('is-on', !!(r && r.checked));
    });
    g.addEventListener('change', sync);
    sync();
  });

  const pageName = () => {
    const set = document.body.dataset.notePage;
    if (set) return set;
    const p = location.pathname;
    if (/\/brand\//.test(p)) return '브랜드 이야기';
    if (/\/ingredients\//.test(p)) return '원료 이야기';
    return '쇼핑몰 메인';
  };
  let note = null, noteBack = null, notePrev = null;
  const closeNote = () => {
    if (!note || note.hidden) return;
    note.hidden = true;
    if (!(drawer && drawer.classList.contains('is-open'))) {
      doc.style.overflow = '';
      document.body.style.overflow = '';
    }
    const put = (t) => {
      if (!t || !t.isConnected || typeof t.focus !== 'function') return false;
      t.focus({ preventScroll: true });
      return document.activeElement === t;
    };
    if (!put(noteBack)) put(notePrev);
  };
  const buildNote = () => {
    note = document.createElement('div');
    note.className = 'dn';
    note.hidden = true;
    note.setAttribute('role', 'dialog');
    note.setAttribute('aria-modal', 'true');
    note.setAttribute('aria-labelledby', 'dn-title');
    note.setAttribute('aria-describedby', 'dn-desc');
    note.innerHTML = '<div class="dn-dim" data-dn-close></div><div class="dn-card" tabindex="-1"><span class="dn-chip"></span><p class="dn-title" id="dn-title">아직 열리지 않는 시안 화면이에요</p><p class="dn-desc" id="dn-desc"></p><button class="dn-ok" type="button" data-dn-close>확인</button></div>';
    $('.dn-desc', note).textContent = '지금 보시는 페이지는 이너에라 ' + pageName() + ' 시안이에요. 메뉴와 버튼은 실제 쇼핑몰을 만들 때 연결돼요.';
    document.body.appendChild(note);
    $$('[data-dn-close]', note).forEach((b) => b.addEventListener('click', closeNote));
  };
  const labelOf = (el) => {
    const raw = el.getAttribute('data-note') || el.getAttribute('aria-label') || el.textContent || '';
    const v = raw.replace(/\s+/g, ' ').trim();
    if (!v) return '이 메뉴';
    return v.length > 24 ? v.slice(0, 23) + '…' : v;
  };
  const openNote = (el) => {
    if (!note) buildNote();
    noteBack = el;
    notePrev = document.activeElement;
    $('.dn-chip', note).textContent = labelOf(el);
    note.hidden = false;
    doc.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    $('.dn-ok', note).focus({ preventScroll: true });
  };
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('a[href="#"], [data-note]');
    if (!t || (note && note.contains(t))) return;
    e.preventDefault();
    openNote(t);
  });
  document.addEventListener('keydown', (e) => {
    if (!note || note.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeNote(); return; }
    if (e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); $('.dn-ok', note).focus(); }
  }, true);
  window.__note = { open: openNote, close: closeNote };
})();
