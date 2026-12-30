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
  var wisps = document.querySelector('.wisps');
  var meteors = document.querySelector('.meteors');
  var lightning = document.querySelector('.lightning');

  // A group that moves across the sky, with a blurred group inside to draw the cloud in
  function softGroup(parent, y, shape) {
    var g = el('g', {}, parent);
    return el('g', { transform: 'translate(0,' + y.toFixed(0) + ') ' + shape, filter: 'url(#soft)' }, g);
  }

  function removeAfter(anim, node) {
    anim.onfinish = function () { node.remove(); };
  }

  function makeCloud() {
    var size = 0.6 + Math.random() * 0.9;
    var y = 120 + Math.random() * 340;
    var inner = softGroup(clouds, y, 'scale(' + size.toFixed(2) + ')');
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
    return inner.parentNode;
  }

  // A high thin cloud (cirrus): a few long, faint brush strokes
  function makeWisp() {
    var y = 50 + Math.random() * 230, tilt = -4 - Math.random() * 8;
    var inner = softGroup(wisps, y, 'rotate(' + tilt.toFixed(0) + ')');
    for (var p = 0; p < 5; p++) {
      el('ellipse', {
        cx: (Math.random() * 180 - 90).toFixed(0),
        cy: (p * 9 - 18 + Math.random() * 6).toFixed(0),
        rx: (70 + Math.random() * 110).toFixed(0),
        ry: (2 + Math.random() * 3).toFixed(1),
        opacity: (0.5 + Math.random() * 0.4).toFixed(2)
      }, inner);
    }
    return inner.parentNode;
  }

  function spawnCloud(startPart, make) {
    var g = make();
    if (reduceMotion) { g.setAttribute('transform', 'translate(' + (200 + Math.random() * 1200).toFixed(0) + ',0)'); return; }
    var duration = 90000 + Math.random() * 60000;
    var anim = g.animate(
      [{ transform: 'translate(-300px, 0)' }, { transform: 'translate(1900px, 0)' }],
      { duration: duration, easing: 'linear' }
    );
    if (startPart) {
      anim.currentTime = duration * startPart;
      g.animate([{ opacity: 0 }, { opacity: 1 }], 2000); // it appears in the middle of the sky, so fade it in
    }
    removeAfter(anim, g);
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
    removeAfter(anim, outer);
  }

  function every(minMs, maxMs, fn) {
    setTimeout(function () { fn(); every(minMs, maxMs, fn); }, minMs + Math.random() * (maxMs - minMs));
  }

  // The two kinds of clouds. target: how many to show now. If we don't know the weather, 3 normal clouds.
  var layers = [
    { group: clouds, make: makeCloud, target: function () { return window.weather ? Math.round(window.weather.clouds / 100 * 12) : 3; } },
    { group: wisps, make: makeWisp, target: function () { return window.weather ? Math.round(window.weather.wisps / 100 * 6) : 0; } }
  ];

  // The clouds of a group that are not fading out
  function present(group) {
    return Array.prototype.filter.call(group.children, function (g) { return !g.leaving; });
  }

  function fadeOut(g) {
    g.leaving = true;
    removeAfter(g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 2000, fill: 'forwards' }), g);
  }

  // Match the clouds to the weather now: extra ones fade out, missing ones appear spread over the sky.
  function fillClouds() {
    layers.forEach(function (layer) {
      var target = layer.target(), shown = present(layer.group), missing = target - shown.length;
      shown.slice(target).forEach(fadeOut);
      for (var c = 0; c < missing; c++) spawnCloud(0.1 + 0.75 * (c + Math.random()) / missing, layer.make);
    });
  }

  // Lightning: a soft flash and a bolt that fades, from the clouds down to behind the volcanoes
  function spawnLightning() {
    if (d.dataset.weather !== 'storm' || document.hidden) return;
    var g = el('g', {}, lightning);
    el('rect', { width: 1600, height: 900 }, g);
    var bx = 500 + Math.random() * 900, by = 150, path = 'M' + bx.toFixed(0) + ',' + by;
    while (by < 700) {
      bx += Math.random() * 70 - 35;
      by += 25 + Math.random() * 35;
      path += ' L' + bx.toFixed(0) + ',' + by.toFixed(0);
    }
    el('path', { d: path }, g);
    removeAfter(g.animate([{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 0 }], { duration: 900, easing: 'ease-out' }), g);
  }

  if (!reduceMotion) {
    every(6000, 12000, function () {
      if (document.hidden) return;
      layers.forEach(function (layer) {
        if (present(layer.group).length < layer.target()) spawnCloud(0, layer.make);
      });
    });
    every(7000, 18000, spawnLightning);
    setTimeout(spawnMeteor, 2500); // a first one soon, so night visitors see it
    every(6000, 16000, spawnMeteor);
  }

  // Rain. Every drop is different and starts again in a new random place, so no pattern repeats.
  // depth goes from 0 (far away: short, thin, slow and faint) to 1 (close: long, fast and clearer).
  var rain = document.querySelector('.rain');
  var pen = rain.getContext('2d');
  var streak = document.createElement('canvas'); // picture of one drop: it fades in from its tail to its tip
  var rainDrops = [], rainFrame = 0, rainLast = 0;

  // How hard it rains. area: screen pixels for each drop (smaller = more drops); max: most drops at once;
  // fall: how fast the drops fall, and how long they look; wind: how much they lean; gust: how much the wind changes.
  var RAIN = {
    drizzle: { area: 2200, max: 550, fall: 0.65, wind: 0.09, gust: 0.05 },
    rain: { area: 1000, max: 1200, fall: 1, wind: 0.09, gust: 0.05 },
    downpour: { area: 520, max: 2200, fall: 1.25, wind: 0.09, gust: 0.05 },
    storm: { area: 650, max: 1800, fall: 1.15, wind: 0.2, gust: 0.09 }
  };

  function newDrop(drop, y) {
    var depth = Math.pow(Math.random(), 2.2); // most drops are far away
    drop.x = Math.random();                   // 0..1 across the area where drops can start
    drop.y = y;                               // pixels from the top
    drop.speed = (320 + 600 * depth) * (0.85 + Math.random() * 0.3); // pixels per second
    drop.length = (9 + 42 * depth) * (0.7 + Math.random() * 0.6);
    drop.width = 0.7 + 1.1 * depth;
    drop.alpha = (0.26 + 0.28 * depth) * (0.6 + Math.random() * 0.4);
    drop.lean = (Math.random() - 0.5) * 0.05; // each one falls at a slightly different angle
    drop.drift = 0;                           // how far the wind has moved it, in pixels
    return drop;
  }

  function drawRain(time) {
    var w = rain.clientWidth, h = rain.clientHeight, scale = Math.min(window.devicePixelRatio || 1, 2);
    var pw = Math.round(w * scale), ph = Math.round(h * scale);
    if (rain.width !== pw || rain.height !== ph) { rain.width = pw; rain.height = ph; }
    var dt = Math.min((time - rainLast) / 1000, 0.05); // seconds; small after a pause, so drops do not jump
    rainLast = time;

    // Slow waves of different lengths that never line up: the wind and the strength of the rain change softly
    var s = time / 1000, level = RAIN[window.weather.rain];
    var wind = level.wind + level.gust * (Math.sin(s * 0.31) + 0.6 * Math.sin(s * 0.83 + 2));
    var strength = 0.8 + 0.12 * Math.sin(s * 0.23 + 1) + 0.08 * Math.sin(s * 0.61);
    // More drops on bigger screens, up to a limit
    var count = Math.round(Math.min(w * h / level.area, level.max));
    while (rainDrops.length < count) rainDrops.push(newDrop({}, Math.random() * h));
    rainDrops.length = count;

    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, rain.width, rain.height);
    var margin = h * 0.5; // drops also start outside the sides, because the wind pushes them in
    for (var i = 0; i < count; i++) {
      var drop = rainDrops[i], lean = wind + drop.lean;
      var move = drop.speed * level.fall * dt, length = drop.length * level.fall;
      drop.y += move;
      drop.drift -= move * lean;
      if (drop.y - length > h) newDrop(drop, -Math.random() * 120);
      // When the rain gets weaker, the last drops of the list fade out
      var visible = Math.max(0, Math.min(1, (strength - i / count) * 8));
      if (!visible) continue;
      var x = drop.x * (w + 2 * margin) - margin + drop.drift;
      if (x < -length || x > w + length) continue; // still outside the screen: nothing to draw
      var angle = Math.atan(lean), cos = Math.cos(angle) * scale, sin = Math.sin(angle) * scale;
      pen.setTransform(cos, sin, -sin, cos, x * scale, drop.y * scale);
      pen.globalAlpha = drop.alpha * visible;
      pen.drawImage(streak, 0, -length, drop.width, length);
    }
    if (!reduceMotion) rainFrame = requestAnimationFrame(drawRain); // reduced motion: one still picture
  }

  // Start or stop the rain, and paint the drop with the color for day or night
  function updateRain() {
    cancelAnimationFrame(rainFrame);
    if (!/rain|storm/.test(d.dataset.weather)) return;
    streak.width = 4;
    streak.height = 64;
    var ink = streak.getContext('2d');
    ink.fillStyle = getComputedStyle(rain).color;
    ink.fillRect(0, 0, 4, 64);
    var fade = ink.createLinearGradient(0, 0, 0, 64);
    fade.addColorStop(0, 'rgba(0,0,0,0)');
    fade.addColorStop(0.8, 'rgba(0,0,0,1)');
    fade.addColorStop(1, 'rgba(0,0,0,0.3)');
    ink.globalCompositeOperation = 'destination-in'; // keep the color only where the fade is solid
    ink.fillStyle = fade;
    ink.fillRect(0, 0, 4, 64);
    rainFrame = requestAnimationFrame(drawRain);
  }
  if (reduceMotion) window.addEventListener('resize', updateRain);

  // Phones held upright: crop the scene to the two volcanoes so they stay big
  var landscape = document.querySelector('.landscape');
  var portrait = window.matchMedia('(orientation: portrait)');
  function fitLandscape() {
    landscape.setAttribute('viewBox', portrait.matches ? '600 150 900 450' : '0 0 1600 600');
  }
  fitLandscape();
  if (portrait.addEventListener) portrait.addEventListener('change', fitLandscape);

  // The sky is 1600 x 900 and fills the screen, so its sides or its top can be cut off.
  // Keep the sun and the moon (normally at 1430,150) inside the right edge and under the buttons.
  var skySvg = document.querySelector('.sky');
  var sunAndMoon = document.querySelector('.sun-and-moon');
  function placeSunAndMoon() {
    var box = skySvg.getBoundingClientRect(), scale = Math.max(box.width / 1600, box.height / 900);
    var right = 800 + box.width / 2 / scale, top = 450 - box.height / 2 / scale;
    var x = Math.min(1430, right - 65), y = Math.max(150, top + 60 / scale + 30);
    sunAndMoon.setAttribute('transform', 'translate(' + x.toFixed(0) + ',' + y.toFixed(0) + ')');
  }
  placeSunAndMoon();
  window.addEventListener('resize', placeSunAndMoon);

  // Day, night, sunrise and sunset change by themselves with the sun over Mexico City.
  function followSun() {
    if ('themeLocked' in d.dataset) return;
    var sun = window.sunState(window.now());
    var changed = d.dataset.theme !== sun.theme;
    d.dataset.theme = sun.theme;
    d.dataset.sky = sun.sky;
    if (changed) updateRain(); // the drops have another color at night
  }

  // The moon has its real shape, and it only shows while it is over the horizon in Mexico City.
  // ?moon=7 shows the moon 7 days after new moon (0 = new, 7 = half, 15 = full, 22 = half), always up.
  var moonLight = document.querySelector('.moon-light');
  var moonDays = /[?&]moon=(\d{1,2})\b/.exec(location.search);
  function followMoon() {
    var sky = window.skyState(window.now());
    var light = moonDays ? moonDays[1] / 29.53 * 2 * Math.PI : sky.light;
    var up = moonDays || sky.moon.alt > 0.115; // 0.115°: the moment the top of the moon touches the horizon
    d.dataset.moon = up ? 'up' : 'down';
    // The right edge of the moon, and back along the line between light and dark (half of an ellipse).
    // The edge is a bit bigger than the moon, which cuts it, so only the line in the middle looks soft.
    var bend = Math.cos(light);
    moonLight.setAttribute('d', 'M0,-34 A34,34 0 0 1 0,34 A' + Math.abs(30 * bend).toFixed(2) + ',34 0 0 ' + (bend > 0 ? 0 : 1) + ' 0,-34 Z');
    // Light on the right while the moon grows, on the left while it shrinks, always a bit down
    moonLight.setAttribute('transform', 'rotate(' + (Math.sin(light) >= 0 ? 20 : 160) + ')');
  }

  // A small clock next to the language button with the time and temperature in Mexico City.
  var clockEs = document.querySelector('.clock [lang="es"]');
  var clockEn = document.querySelector('.clock [lang="en"]');
  function updateClock() {
    var now = window.now(), tz = 'America/Mexico_City';
    var es = now.toLocaleTimeString('es-MX', { timeZone: tz, hour: 'numeric', minute: '2-digit', hourCycle: 'h23' });
    var en = now.toLocaleTimeString('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' }).toLowerCase();
    var temp = window.weather && typeof window.weather.temp === 'number' ? ' · ' + Math.round(window.weather.temp) + '°C' : '';
    clockEs.textContent = 'CDMX · ' + es + temp;
    clockEn.textContent = 'Mexico City · ' + en + temp;
    clockEs.parentNode.classList.add('ready');
  }

  // The real weather in Mexico City, from Open-Meteo (free, no key). Asked at most every 15 minutes.
  // If it fails, the page keeps the last weather for up to an hour, then goes back to the normal sky.
  var WEATHER_URL = 'https://api.open-meteo.com/v1/forecast?latitude=19.43&longitude=-99.13' +
    '&current=weather_code,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,temperature_2m';
  var QUARTER = 15 * 60000, lastAsk = 0;

  // Weather codes: https://open-meteo.com/en/docs (WMO codes)
  function weatherKind(code) {
    if (code <= 1) return 'clear';
    if (code === 2) return 'cloudy';
    if (code === 3) return 'overcast';
    if (code === 45 || code === 48) return 'fog';
    if (code >= 95) return 'storm';
    return 'rain'; // drizzle, rain and showers (and snow, which almost never falls in the city)
  }

  // How hard it rains, from the same codes (only used when it rains)
  function rainLevel(code) {
    if (code >= 95) return 'storm';
    if ([51, 53, 55, 56, 57, 61, 66, 80].indexOf(code) >= 0) return 'drizzle'; // drizzle and light rain
    if ([65, 67, 82].indexOf(code) >= 0) return 'downpour';                    // heavy rain
    return 'rain';
  }

  function showWeather() {
    d.dataset.weather = window.weather ? window.weather.kind : '';
    fillClouds();
    updateRain();
    updateClock();
  }

  function followWeather() {
    if ('weatherLocked' in d.dataset || document.hidden) return;
    var age = window.weather ? Date.now() - window.weather.at : Infinity;
    if (window.weather && age > window.WEATHER_MAX_AGE) { window.weather = null; showWeather(); }
    if (age < QUARTER || Date.now() - lastAsk < QUARTER) return;
    lastAsk = Date.now();
    fetch(WEATHER_URL).then(function (res) {
      if (!res.ok) throw new Error('weather: ' + res.status);
      return res.json();
    }).then(function (data) {
      var c = data.current, kind = weatherKind(c.weather_code);
      var thick = Math.max(c.cloud_cover_low, c.cloud_cover_mid);
      // The service says "overcast" also when the clouds are only high and thin, and the sun shines through them
      if (kind === 'overcast' && thick < 50) kind = 'thin';
      var gray = /overcast|fog|rain|storm/.test(kind);
      window.weather = {
        at: Date.now(),
        kind: kind,
        rain: rainLevel(c.weather_code),
        clouds: gray ? Math.max(c.cloud_cover, 70) : thick, // no rain without clouds
        wisps: gray ? 0 : c.cloud_cover_high,               // nobody can see them under a gray sky
        temp: c.temperature_2m
      };
      try { localStorage.setItem('weather', JSON.stringify(window.weather)); } catch (e) {}
      showWeather();
    }).catch(function () {}); // no weather, no problem: the sky still follows the sun
  }

  function update() {
    followSun();
    followMoon();
    updateClock();
    followWeather();
  }

  // Run once now, then at the start of every minute, so the clock never shows the wrong minute.
  function tick() {
    update();
    setTimeout(tick, 60000 - (window.now().getTime() % 60000) + 50);
  }
  fillClouds();
  updateRain();
  tick();
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    fillClouds(); // no new clouds came in while the page was hidden
    update();
  });

  // Language button
  document.getElementById('lang-toggle').addEventListener('click', function () {
    var next = d.dataset.lang === 'es' ? 'en' : 'es';
    d.dataset.lang = next;
    d.lang = next;
    try { localStorage.setItem('lang', next); } catch (e) {}
  });
})();
