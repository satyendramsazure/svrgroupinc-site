// SVR Group — homepage interactions
(function () {
  window.svrReady = true; // head scripts reveal everything if this never gets set
  document.documentElement.classList.add('js');

  // Footer year
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  // Header background on scroll
  var header = document.querySelector('.site-header');
  function onScroll() { header.classList.toggle('is-scrolled', window.scrollY > 24); }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Mobile menu
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('main-nav');
  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    nav.classList.toggle('is-open', open);
    header.classList.toggle('menu-active', open);
    document.body.classList.toggle('nav-open', open);
  }
  // Keyboard-driven open/close skips the slide: add `menu-instant` for two frames around the change
  function setMenuInstant(open) {
    nav.classList.add('menu-instant');
    setMenu(open);
    requestAnimationFrame(function () { requestAnimationFrame(function () { nav.classList.remove('menu-instant'); }); });
  }
  toggle.addEventListener('click', function (e) {
    var open = toggle.getAttribute('aria-expanded') !== 'true';
    // e.detail === 0 means the click came from the keyboard (Enter/Space), not a pointer
    if (e.detail === 0) setMenuInstant(open); else setMenu(open);
  });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenuInstant(false); toggle.focus(); }
  });
  window.matchMedia('(min-width: 961px)').addEventListener('change', function (mq) { if (mq.matches) setMenu(false); });

  // "Every Day Every Need" day: highlight the moment closest to the visitor's local time
  var moments = document.querySelectorAll('.timeline li[data-hour]');
  if (moments.length) {
    var h = new Date().getHours();
    var current = null;
    moments.forEach(function (li) { if (+li.dataset.hour <= h) current = li; });
    (current || moments[moments.length - 1]).classList.add('is-now');
  }

  // 3D day ring (homepage, wide screens): the nine moments of the "Every Day Every Need" day on a
  // slowly turning ring you can drag. Built from the timeline's own items, so the content lives in
  // one place. The ring is decorative (aria-hidden); the original timeline stays in the page for
  // screen readers and phones. Starts with the visitor's current moment facing front.
  var dayList = document.querySelector('#day .timeline');
  if (dayList && 'IntersectionObserver' in window) {
    var dayItems = Array.prototype.slice.call(dayList.children);
    var N = dayItems.length, STEP_DEG = 360 / N;
    var RADIUS = 360;                 // px from the ring's centre to each card
    var AUTO_DEG_PER_S = 360 / 90;    // one slow turn every 90 s
    var ringWrap = document.createElement('div');
    ringWrap.className = 'day-ring reveal';
    ringWrap.setAttribute('aria-hidden', 'true');
    ringWrap.innerHTML = '<div class="ring-stage"><div class="ring"></div></div><p class="ring-hint">Drag to turn the day</p>';
    var ring = ringWrap.querySelector('.ring');
    var stage = ringWrap.querySelector('.ring-stage');
    var cards = dayItems.map(function (li, i) {
      var c = document.createElement('div');
      c.className = 'ring-card' + (li.classList.contains('is-now') ? ' is-now' : '');
      c.innerHTML = '<span class="ring-time"></span><span class="ring-moment"></span><span class="ring-sector"></span>';
      c.querySelector('.ring-time').textContent = li.querySelector('time').textContent;
      c.querySelector('.ring-moment').textContent = li.querySelector('h3').textContent;
      c.querySelector('.ring-sector').textContent = li.querySelector('p').textContent;
      ring.appendChild(c);
      return c;
    });
    dayList.parentNode.insertBefore(ringWrap, dayList.nextSibling);
    document.getElementById('day').classList.add('has-ring');

    var nowIndex = Math.max(0, cards.findIndex(function (c) { return c.classList.contains('is-now'); }));
    var angle = -nowIndex * STEP_DEG;  // current moment faces the viewer
    var reduceRing = matchMedia('(prefers-reduced-motion: reduce)');
    var ringVisible = false, hovering = false, dragging = false, resumeAt = 0, ringLast = 0, ringRaf = 0;

    // Orbit: each card travels around the circle but always faces the viewer, so all nine stay
    // readable; cards at the back pass behind, smaller (perspective) and fainter.
    var paint = function () {
      cards.forEach(function (c, i) {
        var a = (i * STEP_DEG + angle) * Math.PI / 180;
        var x = Math.sin(a) * RADIUS;
        var z = (Math.cos(a) - 1) * RADIUS;          // front card sits at z = 0 (true size)
        var facing = (Math.cos(a) + 1) / 2;           // 1 = front, 0 = back
        c.style.transform = 'translate3d(' + x.toFixed(1) + 'px, 0, ' + z.toFixed(1) + 'px)';
        c.style.opacity = (0.3 + 0.7 * facing).toFixed(3);
      });
    };
    var tick = function (t) {
      var dt = ringLast ? Math.min(t - ringLast, 64) : 16;
      ringLast = t;
      if (!hovering && !dragging && t >= resumeAt && !reduceRing.matches) angle -= AUTO_DEG_PER_S * dt / 1000;
      paint();
      ringRaf = ringVisible ? requestAnimationFrame(tick) : 0;
      if (!ringRaf) ringLast = 0;
    };
    var startRing = function () { if (!ringRaf && ringVisible) ringRaf = requestAnimationFrame(tick); };
    new IntersectionObserver(function (entries) {
      ringVisible = entries[0].isIntersecting;
      startRing();
    }).observe(ringWrap);
    paint();

    stage.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hovering = true; });
    stage.addEventListener('pointerleave', function () { hovering = false; });
    var dragX = 0;
    stage.addEventListener('pointerdown', function (e) {
      dragging = true; dragX = e.clientX;
      stage.setPointerCapture(e.pointerId);
      stage.classList.add('is-dragging');
    });
    stage.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      angle += (e.clientX - dragX) * 0.3;   // 0.3° per pixel dragged
      dragX = e.clientX;
      if (!ringRaf) paint();
    });
    var endDrag = function () {
      if (!dragging) return;
      dragging = false;
      stage.classList.remove('is-dragging');
      resumeAt = performance.now() + 1500;  // a short rest before the slow turn resumes
    };
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
  }

  // Hero photo drift: the photo eases a few pixels against the cursor for a quiet sense of depth.
  // Mouse/trackpad only, off for reduced motion. Uses the independent `translate` property so it
  // layers cleanly over the CSS settle animation (which owns `transform`). The loop runs only
  // while the photo is still catching up, then stops.
  var hero = document.querySelector('.hero');
  var heroImg = document.querySelector('.hero-img');
  if (hero && heroImg) {
    var finePointer = matchMedia('(hover: hover) and (pointer: fine)');
    var reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
    var MAX = 8;    // px of travel from centre
    var TAU = 250;  // ms: time constant of the ease-out follow (higher = lazier)
    var tx = 0, ty = 0, cx = 0, cy = 0, last = 0, raf = 0;
    var step = function (t) {
      var dt = last ? Math.min(t - last, 64) : 16;
      last = t;
      var k = 1 - Math.exp(-dt / TAU); // frame-rate independent
      cx += (tx - cx) * k;
      cy += (ty - cy) * k;
      heroImg.style.translate = cx.toFixed(2) + 'px ' + cy.toFixed(2) + 'px';
      if (Math.abs(tx - cx) > 0.05 || Math.abs(ty - cy) > 0.05) raf = requestAnimationFrame(step);
      else { raf = 0; last = 0; }
    };
    var kick = function () { if (!raf) raf = requestAnimationFrame(step); };
    var heroRect = null; // cached; cleared on scroll/resize
    var clearRect = function () { heroRect = null; };
    window.addEventListener('scroll', clearRect, { passive: true });
    window.addEventListener('resize', clearRect);
    hero.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || !finePointer.matches || reduceMotion.matches) return;
      var r = heroRect || (heroRect = hero.getBoundingClientRect());
      tx = -((e.clientX - r.left) / r.width - 0.5) * 2 * MAX;
      ty = -((e.clientY - r.top) / r.height - 0.5) * 2 * MAX;
      kick();
    });
    hero.addEventListener('pointerleave', function () { tx = 0; ty = 0; kick(); });
    // If the visitor turns on reduced motion mid-visit, stop and recentre at once
    reduceMotion.addEventListener('change', function (mq) {
      if (!mq.matches) return;
      if (raf) cancelAnimationFrame(raf);
      raf = 0; last = 0; tx = ty = cx = cy = 0;
      heroImg.style.translate = '';
    });
  }

  // 3D tilt glass: cards lean gently toward the cursor (max 6°) and a soft glare follows it
  // across the glass. Mouse only and off for reduced motion. Uses the independent `rotate`
  // property (with perspective set on each card's container in CSS), so it never fights the
  // scroll reveal (`transform`) or the press feedback (`scale`). Each card eases toward its
  // target in a small rAF loop that stops once it settles.
  var tiltFine = matchMedia('(hover: hover) and (pointer: fine)');
  var tiltReduce = matchMedia('(prefers-reduced-motion: reduce)');
  var TILT_MAX = 6;    // degrees
  var TILT_TAU = 90;   // ms: ease-out follow time constant
  document.querySelectorAll('.strategy, #model .layers .tile, .stack .tile, .hero-stats, .pair-card, .office-list li, .focus-grid .tile, .sector-photo-frame, .brand-groups .chips li')
    .forEach(function (card) {
      card.classList.add('tilt');
      var rect = null, tx = 0, ty = 0, cx = 0, cy = 0, last = 0, raf = 0;
      var step = function (t) {
        var dt = last ? Math.min(t - last, 64) : 16;
        last = t;
        var k = 1 - Math.exp(-dt / TILT_TAU);
        cx += (tx - cx) * k;
        cy += (ty - cy) * k;
        var angle = Math.sqrt(cx * cx + cy * cy);
        card.style.rotate = angle < 0.01 ? '' : cx.toFixed(3) + ' ' + cy.toFixed(3) + ' 0 ' + angle.toFixed(2) + 'deg';
        if (Math.abs(tx - cx) > 0.01 || Math.abs(ty - cy) > 0.01) raf = requestAnimationFrame(step);
        else { raf = 0; last = 0; }
      };
      var kick = function () { if (!raf) raf = requestAnimationFrame(step); };
      card.addEventListener('pointerenter', function () { rect = null; });
      card.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse' || !tiltFine.matches || tiltReduce.matches) return;
        var r = rect || (rect = card.getBoundingClientRect());
        var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        tx = (0.5 - py) * 2 * TILT_MAX;   // rotation about X: the edge under the cursor dips away
        ty = (px - 0.5) * 2 * TILT_MAX;   // rotation about Y
        card.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
        card.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
        card.classList.add('is-tilting');
        kick();
      });
      card.addEventListener('pointerleave', function () {
        tx = 0; ty = 0; rect = null;
        card.classList.remove('is-tilting');
        kick();
      });
    });

  // Group brands (homepage). Four layers of effect over the same brand list:
  //  1. Cascade: each row's chips flip in one after another as the row reveals (CSS, uses --i).
  //  2. Spotlight + magnet: a gold spotlight follows the cursor over the list and nearby chips
  //     lean a few pixels toward it (independent `translate`; tilt owns `rotate`, reveal owns `transform`).
  //  3. Brand orbit (wide screens): a sticky stage beside the list where the three brand groups
  //     circle an SVR core on three tilted rings. Drag to spin; it pauses off-screen.
  //  4. Sector art: hovering a row floats in its sector's 3D illustration on the stage and
  //     brings that group's ring forward.
  // The stage is decorative (aria-hidden); the list stays the content for everyone.
  var brandList = document.querySelector('#brands .brand-groups');
  if (brandList) {
    var brandFine = matchMedia('(hover: hover) and (pointer: fine)');
    var brandReduce = matchMedia('(prefers-reduced-motion: reduce)');
    var groups = Array.prototype.slice.call(brandList.querySelectorAll('.brand-group'));
    var allChips = Array.prototype.slice.call(brandList.querySelectorAll('.chips li'));
    brandList.querySelectorAll('.chips').forEach(function (ul) {
      Array.prototype.forEach.call(ul.children, function (li, i) { li.style.setProperty('--i', i); });
    });

    // 2. Spotlight + magnet
    var MAG_R = 150, MAG_PULL = 7;
    var chipPos = null; // page-space centres, measured with the magnet offsets removed
    var measure = function () {
      chipPos = allChips.map(function (li) {
        var r = li.getBoundingClientRect(), o = li._mag || [0, 0];
        return [r.left + r.width / 2 - o[0] + scrollX, r.top + r.height / 2 - o[1] + scrollY];
      });
    };
    var releaseMagnet = function () {
      allChips.forEach(function (li) { if (li._mag) { li._mag = null; li.style.translate = ''; } });
    };
    window.addEventListener('resize', function () { chipPos = null; });
    brandList.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || !brandFine.matches || brandReduce.matches) return;
      var lr = brandList.getBoundingClientRect();
      brandList.style.setProperty('--sx', (e.clientX - lr.left).toFixed(0) + 'px');
      brandList.style.setProperty('--sy', (e.clientY - lr.top).toFixed(0) + 'px');
      brandList.classList.add('is-lit');
      if (!chipPos) measure();
      var mx = e.clientX + scrollX, my = e.clientY + scrollY;
      allChips.forEach(function (li, i) {
        var dx = mx - chipPos[i][0], dy = my - chipPos[i][1], d = Math.sqrt(dx * dx + dy * dy);
        if (d < MAG_R && d > 0.5) {
          var k = Math.pow(1 - d / MAG_R, 2) * MAG_PULL / d;
          li._mag = [dx * k, dy * k];
          li.style.translate = (dx * k).toFixed(1) + 'px ' + (dy * k).toFixed(1) + 'px';
        } else if (li._mag) { li._mag = null; li.style.translate = ''; }
      });
    });
    brandList.addEventListener('pointerleave', function () {
      brandList.classList.remove('is-lit');
      releaseMagnet();
      chipPos = null;
    });
    window.addEventListener('scroll', function () { chipPos = null; }, { passive: true });

    // 3 + 4. Stage with the brand orbit and the sector art
    var layout = document.querySelector('#brands .brands-layout');
    if (layout && 'IntersectionObserver' in window) {
      var stageEl = document.createElement('aside');
      stageEl.className = 'brand-stage';
      stageEl.setAttribute('aria-hidden', 'true');
      stageEl.innerHTML =
        '<div class="orbit"><svg class="orbit-rings orbit-back" viewBox="-200 -210 400 420"></svg>' +
        '<div class="orbit-core"><span>SVR</span></div>' +
        '<svg class="orbit-rings orbit-front" viewBox="-200 -210 400 420"></svg><div class="orbit-beads"></div></div>' +
        '<div class="stage-art"></div>' +
        '<p class="stage-caption"><span class="stage-kicker"></span><span class="stage-title"></span></p>';
      layout.appendChild(stageEl);
      layout.classList.add('has-stage');
      var orbitEl = stageEl.querySelector('.orbit');
      var beadsEl = stageEl.querySelector('.orbit-beads');
      var kicker = stageEl.querySelector('.stage-kicker'), titleEl = stageEl.querySelector('.stage-title');
      var DEFAULT_KICKER = allChips.length + ' ventures · ' + brandList.querySelectorAll('.brand-row').length + ' sectors';
      var DEFAULT_TITLE = 'Drag to spin the group';
      kicker.textContent = DEFAULT_KICKER; titleEl.textContent = DEFAULT_TITLE;

      // Rings: tilted circles around the core, each turning at its own pace
      var R = 168, PERSP = 900, TILT = 66 * Math.PI / 180;
      var RINGS = [{ phi: 0, speed: 6 }, { phi: 60, speed: -4.6 }, { phi: -60, speed: 7.5 }];
      var project = function (ring, theta) {
        var x = R * Math.cos(theta), y = R * Math.sin(theta) * Math.cos(TILT), z = R * Math.sin(theta) * Math.sin(TILT);
        var p = ring.phi * Math.PI / 180, cp = Math.cos(p), sp = Math.sin(p);
        var s = PERSP / (PERSP - z);
        return { x: (x * cp - y * sp) * s, y: (x * sp + y * cp) * s, z: z, s: s };
      };
      // Draw each ring once, split into the half behind the core and the half in front of it
      var back = '', front = '';
      groups.forEach(function (g, gi) {
        var ring = RINGS[gi % RINGS.length], segs = { b: [], f: [] }, cur = null, side = null, prev = null;
        for (var k = 0; k <= 96; k++) {
          var q = project(ring, k / 96 * Math.PI * 2), pt = q.x.toFixed(1) + ' ' + q.y.toFixed(1);
          var s = q.z < 0 ? 'b' : 'f';
          if (s !== side) { cur = prev ? [prev] : []; segs[s].push(cur); side = s; }
          cur.push(pt);
          prev = pt;
        }
        var d = function (list) { return list.map(function (seg) { return 'M' + seg.join(' L'); }).join(' '); };
        back += '<path class="ring-path" data-g="' + gi + '" d="' + d(segs.b) + '"/>';
        front += '<path class="ring-path" data-g="' + gi + '" d="' + d(segs.f) + '"/>';
      });
      stageEl.querySelector('.orbit-back').innerHTML = back;
      stageEl.querySelector('.orbit-front').innerHTML = front;
      var ringPaths = Array.prototype.slice.call(stageEl.querySelectorAll('.ring-path'));

      // One bead (with its brand name) per chip, spaced evenly round its group's ring
      var beads = [];
      groups.forEach(function (g, gi) {
        var names = g.querySelectorAll('.chips li');
        Array.prototype.forEach.call(names, function (li, i) {
          var b = document.createElement('span');
          b.className = 'bead';
          b.innerHTML = '<span class="bead-label"></span>';
          b.firstChild.textContent = li.textContent;
          beadsEl.appendChild(b);
          beads.push({ el: b, g: gi, base: i / names.length * Math.PI * 2 + gi * 0.7 });
        });
      });

      var spin = 0, offsets = RINGS.map(function () { return 0; });
      var activeGroup = -1, orbitVisible = false, orbitRaf = 0, orbitLast = 0, orbitDrag = false, orbitResume = 0;
      var paintOrbit = function () {
        // At rest each ring names only its front-most venture, so three names drift past at a time
        var front = {};
        beads.forEach(function (b) {
          b.q = project(RINGS[b.g % RINGS.length], b.base + offsets[b.g % RINGS.length] + spin);
          if (!front[b.g] || b.q.z > front[b.g].q.z) front[b.g] = b;
        });
        beads.forEach(function (b) {
          var q = b.q;
          var depth = q.z / R;                                  // -1 back … 1 front
          var focus = activeGroup < 0 || activeGroup === b.g ? 1 : 0.22;
          b.el.style.transform = 'translate(' + q.x.toFixed(1) + 'px,' + q.y.toFixed(1) + 'px) scale(' + q.s.toFixed(3) + ')';
          b.el.style.zIndex = q.z < 0 ? 100 + Math.round(q.z / 2) : 700 + Math.round(q.z);
          b.el.style.opacity = ((0.35 + 0.65 * (depth + 1) / 2) * focus).toFixed(3);
          // only each ring's front-most venture is named (only the hovered group's, while one is hovered)
          var lab = front[b.g] === b && (activeGroup < 0 || activeGroup === b.g) ? (depth - 0.3) / 0.4 : 0;
          lab = Math.max(0, Math.min(1, lab));
          b.el.firstChild.style.opacity = lab.toFixed(3);
        });
      };
      var orbitTick = function (t) {
        var dt = orbitLast ? Math.min(t - orbitLast, 64) : 16;
        orbitLast = t;
        if (!orbitDrag && t >= orbitResume && !brandReduce.matches) {
          RINGS.forEach(function (r, i) { offsets[i] += r.speed * Math.PI / 180 * dt / 1000; });
        }
        paintOrbit();
        orbitRaf = orbitVisible ? requestAnimationFrame(orbitTick) : 0;
        if (!orbitRaf) orbitLast = 0;
      };
      new IntersectionObserver(function (entries) {
        orbitVisible = entries[0].isIntersecting;
        if (orbitVisible && !orbitRaf) orbitRaf = requestAnimationFrame(orbitTick);
      }).observe(stageEl);
      paintOrbit();

      var orbitDragX = 0;
      stageEl.addEventListener('pointerdown', function (e) {
        orbitDrag = true; orbitDragX = e.clientX;
        stageEl.setPointerCapture(e.pointerId);
        stageEl.classList.add('is-dragging');
      });
      stageEl.addEventListener('pointermove', function (e) {
        if (!orbitDrag) return;
        spin += (e.clientX - orbitDragX) * 0.008;
        orbitDragX = e.clientX;
        if (!orbitRaf) paintOrbit();
      });
      var endOrbitDrag = function () {
        if (!orbitDrag) return;
        orbitDrag = false;
        stageEl.classList.remove('is-dragging');
        orbitResume = performance.now() + 1500;
      };
      stageEl.addEventListener('pointerup', endOrbitDrag);
      stageEl.addEventListener('pointercancel', endOrbitDrag);

      // Sector art: one image per sector used, cross-faded
      var artEl = stageEl.querySelector('.stage-art'), arts = {};
      brandList.querySelectorAll('.brand-row[data-art]').forEach(function (row) {
        var key = row.dataset.art;
        if (arts[key]) return;
        var img = document.createElement('img');
        img.alt = ''; img.decoding = 'async'; img.loading = 'lazy';
        img.src = 'assets/art/' + key + '.svg';
        artEl.appendChild(img);
        arts[key] = img;
      });
      var clearTimer = 0, shownArt = null;
      var showRow = function (row) {
        clearTimeout(clearTimer);
        var key = row.dataset.art, img = arts[key];
        if (shownArt && shownArt !== img) shownArt.classList.remove('is-on');
        if (img) { img.classList.add('is-on'); shownArt = img; }
        activeGroup = groups.indexOf(row.closest('.brand-group'));
        ringPaths.forEach(function (p) { p.classList.toggle('is-active', +p.dataset.g === activeGroup); });
        stageEl.classList.add('has-art');
        kicker.textContent = row.querySelector('h4').textContent;
        var n = row.querySelectorAll('.chips li').length;
        titleEl.textContent = n + (n === 1 ? ' venture' : ' ventures');
        brandList.querySelectorAll('.brand-row.is-active').forEach(function (r) { if (r !== row) r.classList.remove('is-active'); });
        row.classList.add('is-active');
        if (!orbitRaf) paintOrbit();
      };
      var clearRow = function () {
        clearTimer = setTimeout(function () {
          if (shownArt) shownArt.classList.remove('is-on');
          shownArt = null; activeGroup = -1;
          ringPaths.forEach(function (p) { p.classList.remove('is-active'); });
          stageEl.classList.remove('has-art');
          kicker.textContent = DEFAULT_KICKER; titleEl.textContent = DEFAULT_TITLE;
          brandList.querySelectorAll('.brand-row.is-active').forEach(function (r) { r.classList.remove('is-active'); });
          if (!orbitRaf) paintOrbit();
        }, 220);
      };
      brandList.querySelectorAll('.brand-row[data-art]').forEach(function (row) {
        row.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') showRow(row); });
        row.addEventListener('pointerleave', clearRow);
      });
    }
  }

  // Ventures strip: pause the endless scroll while the hero is off-screen
  var marquee = document.querySelector('.hero-marquee');
  if (marquee && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      marquee.classList.toggle('is-paused', !entries[0].isIntersecting);
    }).observe(marquee);
  }

  // Section rail: a fixed index of the numbered sections ("01 / Purpose" …) that tracks
  // the section crossing the middle of the screen and jumps to any section on click.
  var numbered = Array.prototype.filter.call(document.querySelectorAll('main section[id]'), function (s) {
    var l = s.querySelector('.section-head .label');
    return l && /^\d+\s*\//.test(l.textContent.trim());
  });
  if (numbered.length > 3 && 'IntersectionObserver' in window) {
    var rail = document.createElement('nav');
    rail.className = 'section-rail';
    rail.setAttribute('aria-label', 'Page sections');
    var list = document.createElement('ol');
    var links = {};
    numbered.forEach(function (s) {
      var parts = s.querySelector('.section-head .label').textContent.split('/');
      var a = document.createElement('a');
      a.href = '#' + s.id;
      a.innerHTML = '<span class="rail-label"><span class="rail-num"></span><span class="rail-name"></span></span><span class="rail-tick" aria-hidden="true"></span>';
      a.querySelector('.rail-num').textContent = parts[0].trim();
      a.querySelector('.rail-name').textContent = (parts[1] || '').trim();
      var li = document.createElement('li');
      li.appendChild(a);
      list.appendChild(li);
      links[s.id] = a;
    });
    rail.appendChild(list);
    // Right after the header in the DOM, so keyboard users reach it before the content it indexes
    header.insertAdjacentElement('afterend', rail);

    // The section whose area crosses the vertical middle of the viewport is "current"
    var inView = {};
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { inView[e.target.id] = e.isIntersecting; });
      var current = null;
      numbered.forEach(function (s) { if (inView[s.id]) current = s; });
      Object.keys(links).forEach(function (id) {
        if (current && id === current.id) links[id].setAttribute('aria-current', 'true');
        else links[id].removeAttribute('aria-current');
      });
      rail.classList.toggle('is-shown', !!current);
      rail.classList.toggle('on-dark', !!current && current.classList.contains('dark'));
    }, { rootMargin: '-50% 0px -50% 0px', threshold: 0 });
    numbered.forEach(function (s) { spy.observe(s); });
  }

  // Reveal on scroll
  var items = document.querySelectorAll('.reveal');
  var io = null;

  // Show reveal content inside `container` immediately, skipping its fade (used for anchor jumps)
  function revealNow(container) {
    var targets = [];
    if (container.classList && container.classList.contains('reveal')) targets.push(container);
    Array.prototype.push.apply(targets, container.querySelectorAll('.reveal:not(.is-visible)'));
    if (!targets.length) return;
    var root = document.documentElement;
    root.classList.add('vt-arrive');
    targets.forEach(function (el) {
      if (io) io.unobserve(el);
      el.style.transitionDelay = '';
      el.classList.add('is-visible');
    });
    // Two frames: the visible state paints with transitions off, then transitions return
    requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.remove('vt-arrive'); }); });
  }

  if (!('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    var STEP = 60;      // ms between items that enter together
    var SPREAD = 420;   // a large batch is compressed to cascade within this window (min 30ms/step)
    io = new IntersectionObserver(function (entries) {
      // Items entering in the same frame cascade in document order; later items start immediately
      var visible = entries.filter(function (e) { return e.isIntersecting; });
      var step = visible.length > 1 ? Math.max(30, Math.min(STEP, SPREAD / (visible.length - 1))) : 0;
      visible.forEach(function (entry, k) {
        var el = entry.target;
        io.unobserve(el);
        // Elements that run their own timing in CSS (sector cards, closing photo, data-reveal-own)
        if (!el.classList.contains('strategy') && !el.classList.contains('closing-img') && !el.hasAttribute('data-reveal-own')) {
          var delay = Math.round(k * step);
          el.style.transitionDelay = delay + 'ms';
          // Clear the delay afterwards so it never slows the element's own hover transitions
          setTimeout(function () { el.style.transitionDelay = ''; }, delay + 800);
        }
        el.classList.add('is-visible');
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  }

  // Anchor jumps (header menu, section rail, links from other pages) land on visible content
  function revealTarget(hash) {
    var id = (hash || '').replace(/^#/, '');
    if (!id || id === 'main') return;
    var target = document.getElementById(id);
    if (target) revealNow(target);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a) revealTarget(a.getAttribute('href'));
  });
  revealTarget(location.hash);

  // Keyboard focus never lands on invisible content: reveal the focused item's container at once
  document.addEventListener('focusin', function (e) {
    var hidden = e.target.closest && e.target.closest('.reveal:not(.is-visible)');
    if (hidden) revealNow(hidden);
  });
})();
