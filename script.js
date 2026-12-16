(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var d = document.documentElement;

  // Small seeded random, so the city and stars look the same on every visit.
  var seed = 1989;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }

  function el(name, attrs, parent) {
    var node = document.createElementNS(NS, name);
    for (var k in attrs) node.setAttribute(k, attrs[k]);
    parent.appendChild(node);
    return node;
  }

  // Stars
  var stars = document.querySelector('.stars');
  for (var i = 0; i < 90; i++) {
    el('circle', {
      cx: (rand() * 1600).toFixed(1),
      cy: (rand() * 600).toFixed(1),
      r: (0.6 + rand() * 1.2).toFixed(2),
      opacity: (0.4 + rand() * 0.6).toFixed(2)
    }, stars);
  }

  // City skyline along the bottom, with Torre Latinoamericana near the left.
  var city = document.querySelector('.city');
  var x = 0, towerDone = false;
  while (x < 1600) {
    var w = 18 + Math.floor(rand() * 40);
    var h = 18 + Math.floor(rand() * 60);
    if (!towerDone && x > 650) { w = 22; h = 150; towerDone = true; } // Torre Latino
    var top = 600 - h;
    el('rect', { x: x, y: top, width: w, height: h }, city);
    if (h === 150) {
      el('rect', { x: x + 9, y: top - 30, width: 4, height: 30 }, city); // antenna
    }
    // Lit windows (only visible at night)
    for (var wy = top + 6; wy < 594; wy += 9) {
      for (var wx = x + 4; wx < x + w - 5; wx += 7) {
        if (rand() < 0.18) el('rect', { x: wx, y: wy, width: 3, height: 4, class: 'win' }, city);
      }
    }
    x += w + Math.floor(rand() * 4);
  }

  // Clouds and shooting stars, now and then
  var reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clouds = document.querySelector('.clouds');
  var meteors = document.querySelector('.meteors');

  function makeCloud() {
    var g = el('g', {}, clouds);
    var size = 0.6 + Math.random() * 0.9;
    var y = 120 + Math.random() * 340;
    var inner = el('g', { transform: 'translate(0,' + y.toFixed(0) + ') scale(' + size.toFixed(2) + ')' }, g);
    // A long flat base with soft puffs on top
    var width = 180 + Math.random() * 140;
    el('ellipse', { cx: 0, cy: 0, rx: (width / 2).toFixed(0), ry: 14 }, inner);
    var puffs = 5 + Math.floor(Math.random() * 4);
    for (var p = 0; p < puffs; p++) {
      var t = p / (puffs - 1);              // 0..1 along the cloud
      var r = 14 + 22 * Math.sin(Math.PI * t) + Math.random() * 8; // bigger in the middle
      el('circle', {
        cx: (-width * 0.4 + t * width * 0.8 + (Math.random() * 12 - 6)).toFixed(0),
        cy: (-r * 0.45).toFixed(0),
        r: r.toFixed(0)
      }, inner);
    }
    return g;
  }

  function spawnCloud(startPart) {
    var g = makeCloud();
    if (reduceMotion) { g.setAttribute('transform', 'translate(' + (200 + Math.random() * 1200).toFixed(0) + ',0)'); return; }
    var duration = 90000 + Math.random() * 60000;
    var anim = g.animate(
      [{ transform: 'translate(-300px, 0)' }, { transform: 'translate(1900px, 0)' }],
      { duration: duration, easing: 'linear' }
    );
    if (startPart) anim.currentTime = duration * startPart;
    anim.onfinish = function () { g.remove(); };
  }

  function spawnMeteor() {
    if (d.dataset.theme !== 'night' || document.hidden) return;
    var down = Math.random() < 0.5;
    var angle = down ? 20 + Math.random() * 20 : 140 + Math.random() * 20;
    var x0 = 200 + Math.random() * 1200, y0 = 40 + Math.random() * 250;
    var outer = el('g', { transform: 'translate(' + x0.toFixed(0) + ',' + y0.toFixed(0) + ') rotate(' + angle.toFixed(0) + ')' }, meteors);
    var inner = el('g', {}, outer);
    el('line', { x1: 0, y1: 0, x2: -140, y2: 0 }, inner);
    var anim = inner.animate(
      [
        { transform: 'translateX(0)', opacity: 0 },
        { opacity: 1, offset: 0.2 },
        { transform: 'translateX(420px)', opacity: 0 }
      ],
      { duration: 900 + Math.random() * 500, easing: 'ease-in' }
    );
    anim.onfinish = function () { outer.remove(); };
  }

  function every(minMs, maxMs, fn) {
    setTimeout(function () { fn(); every(minMs, maxMs, fn); }, minMs + Math.random() * (maxMs - minMs));
  }

  spawnCloud(0.15 + Math.random() * 0.3); // one cloud already on screen
  if (!reduceMotion) {
    every(25000, 50000, function () { if (!document.hidden) spawnCloud(0); });
    setTimeout(spawnMeteor, 2500); // a first one soon, so night visitors see it
    every(6000, 16000, spawnMeteor);
  }

  // Phones held upright: crop the scene to the two volcanoes so they stay big
  var landscape = document.querySelector('.landscape');
  var portrait = window.matchMedia('(orientation: portrait)');
  function fitLandscape() {
    landscape.setAttribute('viewBox', portrait.matches ? '600 150 900 450' : '0 0 1600 600');
  }
  fitLandscape();
  if (portrait.addEventListener) portrait.addEventListener('change', fitLandscape);

  // Toggles
  function save(key, value) { try { localStorage.setItem(key, value); } catch (e) {} }

  // Day, night, sunrise and sunset change by themselves with the sun over Mexico City.
  // The button flips day/night only until the next change; it is not saved.
  var last = window.sunState(window.now());
  function followSun() {
    if ('themeLocked' in d.dataset) return;
    var sun = window.sunState(window.now());
    if (sun.theme !== last.theme || sun.sky !== last.sky) {
      last = sun;
      d.dataset.theme = sun.theme;
      d.dataset.sky = sun.sky;
    }
  }

  // A small clock in the footer with the time in Mexico City.
  var clockEs = document.querySelector('.clock [lang="es"]');
  var clockEn = document.querySelector('.clock [lang="en"]');
  function updateClock() {
    var now = window.now(), tz = 'America/Mexico_City';
    var es = now.toLocaleTimeString('es-MX', { timeZone: tz, hour: 'numeric', minute: '2-digit', hourCycle: 'h23' });
    var en = now.toLocaleTimeString('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' }).toLowerCase();
    clockEs.textContent = 'En la Ciudad de México ' + (parseInt(es, 10) === 1 ? 'es la ' : 'son las ') + es + '.';
    clockEn.textContent = 'In Mexico City it is ' + en + '.';
  }

  // Run once now, then at the start of every minute, so the clock never shows the wrong minute.
  function tick() {
    followSun();
    updateClock();
    setTimeout(tick, 60000 - (window.now().getTime() % 60000) + 50);
  }
  tick();
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { followSun(); updateClock(); } });

  document.getElementById('theme-toggle').addEventListener('click', function () {
    d.dataset.theme = d.dataset.theme === 'night' ? 'day' : 'night';
    d.dataset.sky = ''; // a manual choice shows the plain day or night sky
  });

  document.getElementById('lang-toggle').addEventListener('click', function () {
    var next = d.dataset.lang === 'es' ? 'en' : 'es';
    d.dataset.lang = next;
    d.lang = next;
    save('lang', next);
  });
})();
