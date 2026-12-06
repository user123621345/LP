/* larpwallet.pro — site.js (no dependencies). Everything here is an enhancement:
   every page reads and works without it. */
(function () {
  'use strict';
  var doc = document;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;

  /* ── Header: hairline once the page scrolls ── */
  var hdr = doc.querySelector('[data-hdr]');
  if (hdr) {
    var ticking = false;
    var onScroll = function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        hdr.classList.toggle('is-scrolled', window.scrollY > 8);
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ── Mobile menu ── */
  var btn = doc.querySelector('[data-menu]');
  var nav = doc.getElementById('nav');
  if (btn && nav) {
    var setOpen = function (open) {
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      nav.classList.toggle('is-open', open);
    };
    btn.addEventListener('click', function () { setOpen(btn.getAttribute('aria-expanded') !== 'true'); });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { setOpen(false); btn.focus(); }
    });
    doc.addEventListener('click', function (e) {
      if (btn.getAttribute('aria-expanded') === 'true' && !nav.contains(e.target) && !btn.contains(e.target)) setOpen(false);
    });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
  }

  /* ── Reveal on scroll ── */
  var reveals = doc.querySelectorAll('[data-reveal]');
  if (reveals.length) {
    if (!hasIO || reduced) {
      reveals.forEach(function (el) { el.classList.add('is-in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      reveals.forEach(function (el) { io.observe(el); });
    }
  }

  /* ── Rolling balance ──
     <p class="odo" data-odo="12849031.17,50761054.17" data-pct="2.41,0.77"> with a
     static fallback inside; [data-odo-chg] shows the day's move for each value. */
  var odo = doc.querySelector('[data-odo]');
  if (odo) {
    var values = odo.getAttribute('data-odo').split(',').map(Number);
    var pcts = (odo.getAttribute('data-pct') || '').split(',').map(Number);
    var chg = doc.querySelector('[data-odo-chg]');
    var fmt = function (v) {
      var parts = v.toFixed(2).split('.');
      return { int: Number(parts[0]).toLocaleString('en-US'), cents: parts[1] };
    };
    var cols = [];
    var col = function (parent) {
      var d = doc.createElement('span');
      d.className = 'odo__d';
      var strip = doc.createElement('span');
      strip.className = 'odo__strip';
      for (var n = 0; n < 10; n++) {
        var s = doc.createElement('span');
        s.textContent = String(n);
        strip.appendChild(s);
      }
      d.appendChild(strip);
      parent.appendChild(d);
      cols.push(strip);
    };
    var stat = function (parent, ch) {
      var s = doc.createElement('span');
      s.className = 'odo__s';
      s.textContent = ch;
      parent.appendChild(s);
    };
    var build = function (v) {
      var f = fmt(v);
      cols = [];
      odo.textContent = '';
      stat(odo, '$');
      f.int.split('').forEach(function (ch) { if (/\d/.test(ch)) col(odo); else stat(odo, ch); });
      var c = doc.createElement('span');
      c.className = 'odo__c';
      stat(c, '.');
      col(c); col(c);
      odo.appendChild(c);
      odo.setAttribute('data-shape', f.int.replace(/\d/g, '0'));
    };
    var show = function (v, i) {
      var f = fmt(v);
      if (odo.getAttribute('data-shape') !== f.int.replace(/\d/g, '0')) build(v);
      var digits = (f.int + f.cents).replace(/\D/g, '').split('').map(Number);
      cols.forEach(function (strip, k) {
        strip.style.transitionDelay = (reduced ? 0 : k * 45) + 'ms';
        strip.style.transform = 'translateY(' + (-digits[k]) + 'em)';
      });
      if (chg && pcts[i] != null && !isNaN(pcts[i])) {
        var p = pcts[i] / 100;
        var delta = v - v / (1 + p);
        chg.textContent = '+$' + delta.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) +
          ' (' + pcts[i].toFixed(2) + '%) today';
      }
    };
    build(values[0]);
    cols.forEach(function (strip) { strip.style.transform = 'translateY(0)'; });
    var idx = 0, timer = null, started = false;
    var tick = function () {
      if (doc.hidden) return;
      show(values[idx], idx);
      idx = (idx + 1) % values.length;
    };
    var start = function () {
      if (timer) return;
      if (!started) { started = true; setTimeout(tick, 120); }
      if (!reduced && values.length > 1) timer = setInterval(tick, 3600);
    };
    var stop = function () { clearInterval(timer); timer = null; };
    if (hasIO) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) start(); else stop(); });
      }, { threshold: 0.4 }).observe(odo);
    } else {
      start();
    }
  }

  /* ── Wallet lineup: previous / next buttons ── */
  doc.querySelectorAll('[data-lineup]').forEach(function (box) {
    var track = box.querySelector('.lineup__track');
    var prev = box.querySelector('[data-prev]');
    var next = box.querySelector('[data-next]');
    if (!track || !prev || !next) return;
    var step = function () {
      var card = track.querySelector('li');
      return card ? card.getBoundingClientRect().width + 16 : 320;
    };
    var update = function () {
      var max = track.scrollWidth - track.clientWidth - 2;
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max;
    };
    prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: reduced ? 'auto' : 'smooth' }); });
    next.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: reduced ? 'auto' : 'smooth' }); });
    track.addEventListener('scroll', function () { requestAnimationFrame(update); }, { passive: true });
    window.addEventListener('resize', update);
    update();
  });

  /* ── Guide contents: highlight the section being read ── */
  var toc = doc.querySelector('.toc');
  if (toc && hasIO) {
    var links = {};
    toc.querySelectorAll('a[href^="#"]').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    var heads = Array.prototype.filter.call(doc.querySelectorAll('.prose h2[id]'), function (h) { return links[h.id]; });
    var current = null;
    var mark = function (id) {
      if (current === id) return;
      if (current && links[current]) links[current].classList.remove('is-active');
      current = id;
      if (id && links[id]) links[id].classList.add('is-active');
    };
    var tio = new IntersectionObserver(function () {
      var top = null;
      heads.forEach(function (h) { if (h.getBoundingClientRect().top < window.innerHeight * 0.35) top = h.id; });
      mark(top || (heads[0] && heads[0].id));
    }, { rootMargin: '0px 0px -60% 0px', threshold: [0, 1] });
    heads.forEach(function (h) { tio.observe(h); });
    window.addEventListener('scroll', function () {
      var top = null;
      heads.forEach(function (h) { if (h.getBoundingClientRect().top < window.innerHeight * 0.35) top = h.id; });
      mark(top || (heads[0] && heads[0].id));
    }, { passive: true });
  }
})();
