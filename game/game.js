/* NUSANTARA VOYAGER — original space exploration game.
   Plain Canvas 2D + WebAudio. No external files, no network requests.
   Controls: WASD / Arrows fly, mouse-click locks a target, E surveys,
   Shift boosts, P pauses, H help, M mute, R restarts. */
(function () {
  'use strict';
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var W = 1280, H = 720;
  var WORLD = { w: 4200, h: 3200 };

  // ---------- helpers ----------
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function dist(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }
  function fmtTime(s) { var m = Math.floor(s / 60), ss = Math.floor(s % 60); return (m < 10 ? '0' : '') + m + ':' + (ss < 10 ? '0' : '') + ss; }
  function $(id) { return document.getElementById(id); }
  function rand(a, b) { return a + Math.random() * (b - a); }

  // ---------- world ----------
  var SUN = { x: 2100, y: 1600, r: 150, name: 'Surya Nusantara' };
  var PLANETS = [
    { id: 'jawa',    name: 'Jawa Prime',    x: 750,  y: 650,  r: 95,  color: '#e07840', color2: '#8a3d16', res: 'rempah', resName: 'Rempah', amount: 12, desc: 'Dataran rempah vulkanik — aroma cengkih tercium dari orbit.' },
    { id: 'borneo',  name: 'Borneo-9',      x: 3050, y: 850,  r: 115, color: '#4ecb71', color2: '#14532a', res: 'kristal', resName: 'Kristal', amount: 10, desc: 'Hutan kristal raksasa memantulkan cahaya bintang.' },
    { id: 'sumatra', name: 'Sumatra Drift', x: 1400, y: 2350, r: 85,  color: '#5ab8ff', color2: '#123a6b', res: 'helium', resName: 'Helium-3', amount: 14, desc: 'Danau es metana — cadangan Helium-3 terbesar di sistem.' },
    { id: 'papua',   name: 'Papua Deep',    x: 3450, y: 2450, r: 105, color: '#b678e8', color2: '#4a1d6b', res: 'bijih', resName: 'Bijih Langka', amount: 8, desc: 'Ngarai dalam penuh bijih langka yang belum terpetakan.' }
  ];
  var STATION = { x: 2100, y: 320, r: 55, name: 'Stasiun Merdeka' };
  var ASTEROIDS = [];
  var CANISTERS = [];
  var STARS = [];
  var NEBULAE = [
    { x: 900, y: 1800, r: 700, c: 'rgba(90,60,180,0.20)' },
    { x: 3200, y: 1800, r: 800, c: 'rgba(20,120,140,0.16)' },
    { x: 2100, y: 700, r: 600, c: 'rgba(200,80,60,0.12)' }
  ];
  function seedWorld() {
    ASTEROIDS = [];
    var tries = 0;
    while (ASTEROIDS.length < 26 && tries < 600) {
      tries++;
      var x = rand(150, WORLD.w - 150), y = rand(150, WORLD.h - 150);
      if (dist(x, y, SUN.x, SUN.y) < SUN.r + 220) continue;
      var bad = false;
      for (var i = 0; i < PLANETS.length; i++) if (dist(x, y, PLANETS[i].x, PLANETS[i].y) < PLANETS[i].r + 180) { bad = true; break; }
      if (bad || dist(x, y, STATION.x, STATION.y) < 220) continue;
      ASTEROIDS.push({ x: x, y: y, r: rand(14, 34), rot: rand(0, 6.28), vr: rand(-0.4, 0.4), vx: rand(-12, 12), vy: rand(-12, 12), pts: makeRock() });
    }
    CANISTERS = [
      { x: 1500, y: 1100, taken: false }, { x: 2600, y: 1700, taken: false },
      { x: 1100, y: 1700, taken: false }, { x: 2900, y: 2100, taken: false },
      { x: 2100, y: 900, taken: false }, { x: 1800, y: 2700, taken: false }
    ];
    STARS = [];
    for (var s = 0; s < 300; s++) STARS.push({ x: rand(0, WORLD.w), y: rand(0, WORLD.h), r: rand(0.6, 2.2), p: rand(0.3, 1), tw: rand(0, 6.28) });
  }
  function makeRock() {
    var pts = [], n = 9;
    for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2; var rr = rand(0.7, 1.15); pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
    return pts;
  }

  // ---------- state ----------
  var ship, keys, state, target, particles, cam, survey, elapsed, won, startTime;
  var muted = false, audioCtx = null, thrustOsc = null, thrustGain = null;
  function resetGame() {
    seedWorld();
    for (var i = 0; i < PLANETS.length; i++) { PLANETS[i].surveyed = false; PLANETS[i].surveyProg = 0; }
    ship = { x: 2100, y: 600, vx: 0, vy: 0, angle: -Math.PI / 2, fuel: 100, hull: 100,
             res: { rempah: 0, kristal: 0, helium: 0, bijih: 0 }, surveyed: 0 };
    keys = {}; state = 'start'; target = null; particles = [];
    cam = { x: ship.x - W / 2, y: ship.y - H / 2 };
    survey = { planet: null, prog: 0 };
    elapsed = 0; won = false; startTime = 0;
    $('log-list').innerHTML = '';
    addLog('Garuda-1 memasuki sistem Nusantara. Survei 4 planet, lalu pulang.');
    addLog('Isi bahan bakar di Stasiun Merdeka (utara). Jauhi bintang & asteroid.');
    updateHUD();
  }

  // ---------- log / toast ----------
  function addLog(text) {
    var ul = $('log-list'); if (!ul) return;
    var li = document.createElement('li');
    var t = document.createElement('span'); t.className = 't'; t.textContent = fmtTime(elapsed);
    li.appendChild(t); li.appendChild(document.createTextNode(text));
    ul.insertBefore(li, ul.firstChild);
    while (ul.children.length > 6) ul.removeChild(ul.lastChild);
  }
  var toastTimer = null;
  function toast(text, ms) {
    var el = $('toast'); el.textContent = text; el.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.add('hidden'); }, ms || 2600);
  }

  // ---------- audio (WebAudio only, no files) ----------
  function ensureAudio() {
    if (audioCtx) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
      thrustOsc = audioCtx.createOscillator(); thrustOsc.type = 'sawtooth'; thrustOsc.frequency.value = 55;
      thrustGain = audioCtx.createGain(); thrustGain.gain.value = 0;
      thrustOsc.connect(thrustGain); thrustGain.connect(audioCtx.destination); thrustOsc.start();
    } catch (e) { audioCtx = null; }
  }
  function beep(freq, dur, type, vol, slide) {
    if (!audioCtx || muted) return;
    try {
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, audioCtx.currentTime + dur);
      g.gain.setValueAtTime(vol || 0.12, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + dur);
    } catch (e) {}
  }
  function sfxPickup() { beep(660, 0.12, 'sine', 0.14); setTimeout(function () { beep(880, 0.16, 'sine', 0.14); }, 90); setTimeout(function () { beep(1320, 0.22, 'sine', 0.10); }, 180); }
  function sfxSurvey() { beep(440, 0.15, 'triangle', 0.14, 880); }
  function sfxHit() { beep(140, 0.2, 'square', 0.16, 60); }
  function sfxAlarm() { beep(520, 0.18, 'square', 0.08, 380); }

  // ---------- particles ----------
  function spawnParticles(x, y, n, color, speed) {
    for (var i = 0; i < n; i++) {
      var a = rand(0, Math.PI * 2), s = rand(20, speed || 120);
      particles.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.4, 0.9), max: 0.9, color: color, r: rand(1.5, 3.5) });
    }
  }

  // ---------- update ----------
  var hitCooldown = 0, lowFuelWarned = false;
  function update(dt) {
    if (state !== 'playing') return;
    elapsed += dt;
    if (hitCooldown > 0) hitCooldown -= dt;
    var thrusting = false, boost = keys['shift'];
    var ax = 0, ay = 0;
    if (keys['w'] || keys['arrowup']) ay -= 1;
    if (keys['s'] || keys['arrowdown']) ay += 1;
    if (keys['a'] || keys['arrowleft']) ax -= 1;
    if (keys['d'] || keys['arrowright']) ax += 1;
    if (ax !== 0 || ay !== 0) {
      var len = Math.sqrt(ax * ax + ay * ay); ax /= len; ay /= len;
      if (ship.fuel > 0) {
        var power = boost ? 420 : 260;
        ship.vx += ax * power * dt; ship.vy += ay * power * dt;
        ship.angle = Math.atan2(ay, ax);
        ship.fuel = Math.max(0, ship.fuel - (boost ? 3.4 : 1.5) * dt);
        thrusting = true;
        // thruster particles
        var bx = ship.x - Math.cos(ship.angle) * 16, by = ship.y - Math.sin(ship.angle) * 16;
        particles.push({ x: bx, y: by, vx: -Math.cos(ship.angle) * 90 + rand(-20, 20), vy: -Math.sin(ship.angle) * 90 + rand(-20, 20), life: 0.35, max: 0.35, color: boost ? '#7fd4ff' : '#ffb020', r: rand(2, 4) });
        if (Math.random() < dt * 6) beep(50 + Math.random() * 20, 0.08, 'sawtooth', 0.02);
      }
    }
    if (thrustGain) thrustGain.gain.value = (!muted && thrusting) ? 0.035 : 0;
    // drag + move
    ship.vx *= (1 - 0.12 * dt); ship.vy *= (1 - 0.12 * dt);
    ship.x += ship.vx * dt; ship.y += ship.vy * dt;
    ship.x = clamp(ship.x, 40, WORLD.w - 40); ship.y = clamp(ship.y, 40, WORLD.h - 40);
    if (ship.x <= 40 || ship.x >= WORLD.w - 40) ship.vx *= -0.4;
    if (ship.y <= 40 || ship.y >= WORLD.h - 40) ship.vy *= -0.4;

    var speed = Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
    // fuel warning / game over
    if (ship.fuel <= 20 && !lowFuelWarned) { lowFuelWarned = true; toast('⚠ BAHAN BAKAR MENIPIS — cari Stasiun Merdeka / tabung bahan bakar!', 3500); sfxAlarm(); addLog('Peringatan: bahan bakar di bawah 20%.'); }
    if (ship.fuel > 25) lowFuelWarned = false;
    if (ship.fuel <= 0) { gameOver('Bahan bakar habis di tengah kehampaan. Garuda-1 melayang tanpa daya.'); return; }

    // station: refuel + repair
    var dStation = dist(ship.x, ship.y, STATION.x, STATION.y);
    if (dStation < STATION.r + 70) {
      var before = ship.fuel;
      ship.fuel = Math.min(100, ship.fuel + 28 * dt);
      ship.hull = Math.min(100, ship.hull + 6 * dt);
      if (before < 99.5 && ship.fuel >= 99.5) { addLog('Tangki penuh di Stasiun Merdeka. Lambung diperbaiki.'); toast('⛽ BAHAN BAKAR PENUH — lambung diperbaiki'); sfxPickup(); }
    }
    // fuel canisters
    for (var c = 0; c < CANISTERS.length; c++) {
      if (!CANISTERS[c].taken && dist(ship.x, ship.y, CANISTERS[c].x, CANISTERS[c].y) < 38) {
        CANISTERS[c].taken = true; ship.fuel = Math.min(100, ship.fuel + 25);
        addLog('Tabung bahan bakar ditemukan: +25 bahan bakar.'); toast('⛽ +25 BAHAN BAKAR'); sfxPickup();
        spawnParticles(CANISTERS[c].x, CANISTERS[c].y, 14, '#ffe066', 100);
      }
    }
    // sun heat
    var dSun = dist(ship.x, ship.y, SUN.x, SUN.y);
    if (dSun < SUN.r + 60) {
      ship.hull -= 14 * dt; spawnParticles(ship.x, ship.y, 2, '#ff7a3c', 60);
      if (Math.random() < dt * 2) { toast('🔥 TERLALU DEKAT BINTANG! Menjauh!'); sfxAlarm(); }
      if (ship.hull <= 0) { gameOver('Garuda-1 terbakar panas bintang Surya Nusantara.'); return; }
    }
    // planets: survey + soft collision
    survey.planet = null;
    for (var p = 0; p < PLANETS.length; p++) {
      var pl = PLANETS[p];
      var d = dist(ship.x, ship.y, pl.x, pl.y);
      if (d < pl.r + 12) { // bounced off surface
        var nx = (ship.x - pl.x) / d, ny = (ship.y - pl.y) / d;
        ship.x = pl.x + nx * (pl.r + 12); ship.y = pl.y + ny * (pl.r + 12);
        var vn = ship.vx * nx + ship.vy * ny;
        if (vn < 0) { ship.vx -= 1.6 * vn * nx; ship.vy -= 1.6 * vn * ny; if (speed > 150 && hitCooldown <= 0) { damage(10, 'Mendarat terlalu keras di ' + pl.name + '.'); } }
      } else if (d < pl.r + 85 && !pl.surveyed) {
        survey.planet = pl;
        var rate = (keys['e'] ? 0.55 : 0.22) * (speed < 130 ? 1 : 0.45);
        survey.prog += rate * dt;
        if (survey.prog >= 1) {
          pl.surveyed = true; ship.surveyed++;
          ship.res[pl.res] += pl.amount;
          addLog('✓ ' + pl.name + ' disurvei: +' + pl.amount + ' ' + pl.resName + '. ' + pl.desc);
          toast('✓ ' + pl.name.toUpperCase() + ' DISURVEI — +' + pl.amount + ' ' + pl.resName.toUpperCase());
          sfxSurvey(); spawnParticles(pl.x, pl.y, 26, pl.color, 160);
          survey.prog = 0; survey.planet = null;
          if (ship.surveyed >= 4) { winGame(); return; }
        }
      }
    }
    if (!survey.planet) survey.prog = Math.max(0, survey.prog - 0.3 * dt);
    // asteroids
    for (var a = 0; a < ASTEROIDS.length; a++) {
      var as = ASTEROIDS[a];
      as.x += as.vx * dt; as.y += as.vy * dt; as.rot += as.vr * dt;
      if (as.x < 30 || as.x > WORLD.w - 30) as.vx *= -1;
      if (as.y < 30 || as.y > WORLD.h - 30) as.vy *= -1;
      var da = dist(ship.x, ship.y, as.x, as.y);
      if (da < as.r + 15) {
        var nx2 = (ship.x - as.x) / (da || 1), ny2 = (ship.y - as.y) / (da || 1);
        ship.x = as.x + nx2 * (as.r + 16); ship.y = as.y + ny2 * (as.r + 16);
        ship.vx = nx2 * 140 + as.vx; ship.vy = ny2 * 140 + as.vy;
        if (hitCooldown <= 0) { damage(Math.round(6 + speed / 22), 'Tabrakan asteroid! Lambung rusak.'); }
      }
    }
    // particles
    for (var i = particles.length - 1; i >= 0; i--) {
      var pt = particles[i]; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }
    // camera
    cam.x = clamp(ship.x - W / 2, 0, WORLD.w - W);
    cam.y = clamp(ship.y - H / 2, 0, WORLD.h - H);
    updateHUD();
  }
  function damage(amount, msg) {
    if (hitCooldown > 0) return;
    hitCooldown = 0.7; ship.hull -= amount; sfxHit();
    spawnParticles(ship.x, ship.y, 16, '#ff6b6b', 140);
    addLog(msg + ' (-' + amount + ' lambung)');
    if (ship.hull <= 0) { ship.hull = 0; gameOver('Lambung Garuda-1 hancur. Kapal tidak bisa diselamatkan.'); }
  }
  function gameOver(reason) {
    state = 'over'; if (thrustGain) thrustGain.gain.value = 0;
    $('over-reason').textContent = reason;
    $('over-stats').textContent = 'Planet disurvei: ' + ship.surveyed + ' / 4\nWaktu: ' + fmtTime(elapsed) + '  •  Kargo: ' + totalCargo() + ' unit';
    $('screen-over').classList.remove('hidden'); $('hud').classList.add('hidden');
    beep(220, 0.5, 'sawtooth', 0.12, 55);
  }
  function winGame() {
    if (won) return; won = true; state = 'win'; if (thrustGain) thrustGain.gain.value = 0;
    $('win-stats').textContent = 'Waktu misi: ' + fmtTime(elapsed) + '\nKargo: ' + totalCargo() + ' unit  •  Lambung tersisa: ' + Math.round(ship.hull) + '%\nBahan bakar tersisa: ' + Math.round(ship.fuel) + '%';
    $('screen-win').classList.remove('hidden');
    sfxPickup(); setTimeout(sfxPickup, 300);
    addLog('★ MISI SELESAI — semua planet Nusantara disurvei!');
  }
  function totalCargo() { return ship.res.rempah + ship.res.kristal + ship.res.helium + ship.res.bijih; }

  // ---------- HUD ----------
  function updateHUD() {
    $('fuel-bar').style.width = ship.fuel + '%'; $('fuel-num').textContent = Math.round(ship.fuel);
    $('hull-bar').style.width = Math.max(0, ship.hull) + '%'; $('hull-num').textContent = Math.round(Math.max(0, ship.hull));
    $('hull-bar').classList.toggle('low', ship.hull < 30);
    var speed = Math.round(Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy));
    $('stat-speed').textContent = speed;
    var deg = ((ship.angle * 180 / Math.PI) + 360) % 360;
    $('stat-heading').textContent = ('000' + Math.round(deg)).slice(-3) + '°';
    $('stat-time').textContent = fmtTime(elapsed);
    $('res-rempah').textContent = ship.res.rempah; $('res-kristal').textContent = ship.res.kristal;
    $('res-helium').textContent = ship.res.helium; $('res-bijih').textContent = ship.res.bijih;
    $('survey-num').textContent = ship.surveyed + ' / 4';
    if (target) {
      $('target-name').textContent = target.name;
      $('target-dist').textContent = '• ' + Math.round(dist(ship.x, ship.y, target.x, target.y)) + ' unit';
    } else { $('target-name').textContent = '—'; $('target-dist').textContent = ''; }
    var sp = $('survey-progress');
    if (survey.planet) {
      sp.classList.remove('hidden');
      $('survey-label').textContent = 'MENSURVEI ' + survey.planet.name.toUpperCase() + '… (tahan E lebih cepat)';
      $('survey-bar').style.width = Math.round(survey.prog * 100) + '%';
    } else sp.classList.add('hidden');
    drawMinimap();
  }
  function drawMinimap() {
    var mm = $('minimap').getContext('2d');
    mm.clearRect(0, 0, 200, 140); mm.fillStyle = '#050a18'; mm.fillRect(0, 0, 200, 140);
    var sx = 200 / WORLD.w, sy = 140 / WORLD.h;
    mm.fillStyle = '#ffb020'; mm.beginPath(); mm.arc(SUN.x * sx, SUN.y * sy, 6, 0, 7); mm.fill();
    mm.fillStyle = '#7ec8ff'; mm.fillRect(STATION.x * sx - 2, STATION.y * sy - 2, 4, 4);
    for (var i = 0; i < PLANETS.length; i++) {
      var pl = PLANETS[i];
      mm.fillStyle = pl.surveyed ? '#2ee6a8' : pl.color;
      mm.beginPath(); mm.arc(pl.x * sx, pl.y * sy, 5, 0, 7); mm.fill();
    }
    mm.fillStyle = '#fff'; mm.beginPath(); mm.arc(ship.x * sx, ship.y * sy, 3, 0, 7); mm.fill();
    mm.strokeStyle = 'rgba(255,255,255,0.6)'; mm.beginPath(); mm.arc(ship.x * sx, ship.y * sy, 6, 0, 7); mm.stroke();
    if (target) { mm.strokeStyle = '#ffe066'; mm.beginPath(); mm.moveTo(ship.x * sx, ship.y * sy); mm.lineTo(target.x * sx, target.y * sy); mm.stroke(); }
  }

  // ---------- drawing ----------
  function draw() {
    ctx.fillStyle = '#04060f'; ctx.fillRect(0, 0, W, H);
    var t = performance.now() / 1000;
    // nebulae (world space)
    for (var n = 0; n < NEBULAE.length; n++) {
      var nb = NEBULAE[n];
      var gx = nb.x - cam.x, gy = nb.y - cam.y;
      var g = ctx.createRadialGradient(gx, gy, 10, gx, gy, nb.r);
      g.addColorStop(0, nb.c); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(gx, gy, nb.r, 0, 7); ctx.fill();
    }
    // stars with parallax
    for (var s = 0; s < STARS.length; s++) {
      var st = STARS[s];
      var sx = (st.x - cam.x * st.p) % (W + 40); if (sx < 0) sx += W + 40;
      var sy = (st.y - cam.y * st.p) % (H + 40); if (sy < 0) sy += H + 40;
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 1.5 + st.tw);
      ctx.fillStyle = '#dfe8ff'; ctx.beginPath(); ctx.arc(sx, sy, st.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.save(); ctx.translate(-cam.x, -cam.y);
    drawSun(t); drawStation(t);
    for (var p = 0; p < PLANETS.length; p++) drawPlanet(PLANETS[p], t);
    drawAsteroids(); drawCanisters(t);
    if (target) drawTargetLine();
    drawShip(t); drawParticles();
    ctx.restore();
    // off-screen target arrow
    if (target && state === 'playing') {
      var tx = target.x - cam.x, ty = target.y - cam.y;
      if (tx < 40 || tx > W - 40 || ty < 40 || ty > H - 40) {
        var cx = clamp(tx, 60, W - 60), cy = clamp(ty, 60, H - 60);
        var ang = Math.atan2(ty - H / 2, tx - W / 2);
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
        ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -9); ctx.lineTo(-8, 9); ctx.closePath(); ctx.fill(); ctx.restore();
        ctx.fillStyle = '#ffe066'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(target.name, cx, cy + 26);
      }
    }
  }
  function drawSun(t) {
    var g = ctx.createRadialGradient(SUN.x, SUN.y, 20, SUN.x, SUN.y, SUN.r + 110);
    g.addColorStop(0, 'rgba(255,210,90,0.95)'); g.addColorStop(0.45, 'rgba(255,140,40,0.55)'); g.addColorStop(1, 'rgba(255,120,30,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(SUN.x, SUN.y, SUN.r + 110, 0, 7); ctx.fill();
    var g2 = ctx.createRadialGradient(SUN.x - 30, SUN.y - 30, 10, SUN.x, SUN.y, SUN.r);
    g2.addColorStop(0, '#fff3b0'); g2.addColorStop(0.6, '#ffb020'); g2.addColorStop(1, '#e85d04');
    ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(SUN.x, SUN.y, SUN.r, 0, 7); ctx.fill();
    ctx.fillStyle = '#1a1200'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('SURYA NUSANTARA — PANAS!', SUN.x, SUN.y + SUN.r + 22);
  }
  function drawStation(t) {
    ctx.save(); ctx.translate(STATION.x, STATION.y);
    ctx.strokeStyle = 'rgba(126,200,255,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, STATION.r, 0, 7); ctx.stroke();
    ctx.rotate(t * 0.3);
    ctx.fillStyle = '#9db8d8'; ctx.fillRect(-STATION.r, -6, STATION.r * 2, 12);
    ctx.fillStyle = '#ffb020'; ctx.beginPath(); ctx.arc(-STATION.r, 0, 8, 0, 7); ctx.arc(STATION.r, 0, 8, 0, 7); ctx.fill();
    ctx.rotate(-t * 0.3);
    ctx.fillStyle = '#dfe8ff'; ctx.beginPath(); ctx.arc(0, 0, 20, 0, 7); ctx.fill();
    ctx.fillStyle = '#123a6b'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('M', 0, 4);
    ctx.restore();
    ctx.fillStyle = '#7ec8ff'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('STASIUN MERDEKA — ISI BAHAN BAKAR', STATION.x, STATION.y + STATION.r + 20);
  }
  function drawPlanet(pl, t) {
    // orbit ring (survey zone)
    ctx.strokeStyle = pl.surveyed ? 'rgba(46,230,168,0.55)' : 'rgba(255,255,255,0.30)';
    ctx.setLineDash([8, 8]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(pl.x, pl.y, pl.r + 85, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    // rings for Sumatra Drift
    if (pl.id === 'sumatra') {
      ctx.strokeStyle = 'rgba(180,220,255,0.6)'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.ellipse(pl.x, pl.y, pl.r + 34, (pl.r + 34) * 0.28, -0.35, 0, 7); ctx.stroke();
    }
    var g = ctx.createRadialGradient(pl.x - pl.r * 0.35, pl.y - pl.r * 0.4, pl.r * 0.1, pl.x, pl.y, pl.r);
    g.addColorStop(0, pl.color); g.addColorStop(1, pl.color2);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(pl.x, pl.y, pl.r, 0, 7); ctx.fill();
    // surface details
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    if (pl.id === 'jawa') { ctx.beginPath(); ctx.arc(pl.x - 30, pl.y + 10, 16, 0, 7); ctx.arc(pl.x + 25, pl.y - 25, 11, 0, 7); ctx.arc(pl.x + 10, pl.y + 35, 13, 0, 7); ctx.fill(); }
    if (pl.id === 'borneo') { ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.arc(pl.x - 20, pl.y - 30, 22, 0, 7); ctx.arc(pl.x + 35, pl.y + 20, 16, 0, 7); ctx.fill(); }
    if (pl.id === 'sumatra') { ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(pl.x - pl.r + 8, pl.y - 10); ctx.lineTo(pl.x + pl.r - 8, pl.y - 22); ctx.moveTo(pl.x - pl.r + 8, pl.y + 18); ctx.lineTo(pl.x + pl.r - 8, pl.y + 6); ctx.stroke(); }
    if (pl.id === 'papua') { ctx.fillStyle = 'rgba(255,220,120,0.35)'; ctx.beginPath(); ctx.arc(pl.x + 20, pl.y - 15, 18, 0, 7); ctx.arc(pl.x - 35, pl.y + 25, 12, 0, 7); ctx.fill(); }
    // atmosphere
    ctx.strokeStyle = pl.color; ctx.globalAlpha = 0.5; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(pl.x, pl.y, pl.r + 3, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
    // label
    ctx.fillStyle = '#fff'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(pl.name + (pl.surveyed ? ' ✓' : ''), pl.x, pl.y - pl.r - 96);
    ctx.fillStyle = '#a9c2e8'; ctx.font = '12px sans-serif';
    ctx.fillText(pl.resName + ' • masuk cincin putus-putus untuk survei', pl.x, pl.y - pl.r - 78);
    if (pl.surveyed) { ctx.fillStyle = '#2ee6a8'; ctx.font = 'bold 12px sans-serif'; ctx.fillText('DISURVEI ✓', pl.x, pl.y + pl.r + 22); }
  }
  function drawAsteroids() {
    for (var i = 0; i < ASTEROIDS.length; i++) {
      var a = ASTEROIDS[i];
      ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(a.rot);
      ctx.fillStyle = '#8a7f72'; ctx.strokeStyle = '#5d5348'; ctx.lineWidth = 2;
      ctx.beginPath();
      for (var j = 0; j < a.pts.length; j++) { var px = a.pts[j][0] * a.r, py = a.pts[j][1] * a.r; if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
      ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
  }
  function drawCanisters(t) {
    for (var i = 0; i < CANISTERS.length; i++) {
      var c = CANISTERS[i]; if (c.taken) continue;
      var bob = Math.sin(t * 2 + i) * 4;
      ctx.fillStyle = '#ffe066'; ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(c.x, c.y + bob, 12, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1a1200'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('F', c.x, c.y + bob + 4);
    }
  }
  function drawTargetLine() {
    ctx.strokeStyle = 'rgba(255,224,102,0.7)'; ctx.setLineDash([6, 6]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(ship.x, ship.y); ctx.lineTo(target.x, target.y); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#ffe066'; ctx.beginPath(); ctx.arc(target.x, target.y, target.r + 14, 0, 7); ctx.stroke();
  }
  function drawShip(t) {
    ctx.save(); ctx.translate(ship.x, ship.y); ctx.rotate(ship.angle);
    var thrusting = keys && (keys['w'] || keys['arrowup'] || keys['s'] || keys['arrowdown'] || keys['a'] || keys['arrowleft'] || keys['d'] || keys['arrowright']);
    if (thrusting && ship.fuel > 0) {
      var fl = 16 + Math.random() * 12;
      ctx.fillStyle = '#ff9a3c'; ctx.beginPath(); ctx.moveTo(-12, -6); ctx.lineTo(-12 - fl, 0); ctx.lineTo(-12, 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.moveTo(-12, -3); ctx.lineTo(-12 - fl * 0.6, 0); ctx.lineTo(-12, 3); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#e8eefc'; ctx.strokeStyle = '#5a7ea8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-12, -12); ctx.lineTo(-7, 0); ctx.lineTo(-12, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4da3ff'; ctx.beginPath(); ctx.arc(6, 0, 5, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffb020'; ctx.fillRect(-12, -14, 5, 4); ctx.fillRect(-12, 10, 5, 4);
    ctx.restore();
  }
  function drawParticles() {
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i]; ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // ---------- input ----------
  document.addEventListener('keydown', function (e) {
    var k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(k) >= 0) e.preventDefault();
    keys[k] = true;
    if (k === 'p' || k === 'escape') { if (state === 'playing') pauseGame(); else if (state === 'paused') resumeGame(); }
    if (k === 'h') { if (state === 'playing') pauseGame(); }
    if (k === 'm') { muted = !muted; toast(muted ? '🔇 Suara mati' : '🔊 Suara hidup'); }
    if (k === 'r') { if (state !== 'start') startGame(); }
    if (k === 'enter' && state === 'start') startGame();
  });
  document.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });
  canvas.addEventListener('click', function (e) {
    if (state !== 'playing') return;
    ensureAudio();
    var rect = canvas.getBoundingClientRect();
    var wx = (e.clientX - rect.left) * (W / rect.width) + cam.x;
    var wy = (e.clientY - rect.top) * (H / rect.height) + cam.y;
    var best = null, bestD = 280;
    var bodies = PLANETS.concat([STATION, { x: SUN.x, y: SUN.y, r: SUN.r, name: SUN.name }]);
    for (var i = 0; i < bodies.length; i++) { var d = dist(wx, wy, bodies[i].x, bodies[i].y); if (d < bestD) { bestD = d; best = bodies[i]; } }
    if (best) { target = best; addLog('Target dikunci: ' + best.name + '.'); beep(700, 0.08, 'sine', 0.1); }
    else { target = null; }
  });
  function show(id) { $(id).classList.remove('hidden'); }
  function hide(id) { $(id).classList.add('hidden'); }
  function startGame() {
    ensureAudio(); if (audioCtx && audioCtx.resume) audioCtx.resume();
    resetGame(); state = 'playing';
    hide('screen-start'); hide('screen-pause'); hide('screen-over'); hide('screen-win');
    $('hud').classList.remove('hidden');
    addLog('Misi dimulai. Terbang ke cincin orbit planet pertama.');
    toast('🚀 MISI DIMULAI — survei 4 planet!');
  }
  function pauseGame() { if (state !== 'playing') return; state = 'paused'; show('screen-pause'); }
  function resumeGame() { if (state !== 'paused') return; state = 'playing'; hide('screen-pause'); }
  $('btn-start').addEventListener('click', startGame);
  $('btn-resume').addEventListener('click', resumeGame);
  $('btn-restart2').addEventListener('click', startGame);
  $('btn-retry').addEventListener('click', startGame);
  $('btn-again').addEventListener('click', startGame);
  $('btn-continue').addEventListener('click', function () { hide('screen-win'); state = 'playing'; won = true; });

  // ---------- loop ----------
  var last = performance.now();
  function loop(now) {
    var dt = Math.min(0.033, (now - last) / 1000); last = now;
    if (state === 'playing') update(dt);
    // keep a lively backdrop behind the start screen
    if (state === 'start') { cam.x = clamp(2100 - W / 2 + Math.sin(now / 9000) * 120, 0, WORLD.w - W); cam.y = clamp(1600 - H / 2 + Math.cos(now / 11000) * 80, 0, WORLD.h - H); }
    draw();
    requestAnimationFrame(loop);
  }

  // ---------- demo / screenshot hooks (real game state, via URL) ----------
  // ?start=1  auto-starts. ?near=jawa|borneo|sumatra|papua|station  places the ship there.
  // ?surveyed=N  pre-marks the first N planets as surveyed (for screenshots).
  function applyDemoParams() {
    var q = new URLSearchParams(window.location.search);
    if (!q.has('start') && !q.has('near') && !q.has('surveyed')) return;
    startGame();
    if (q.has('surveyed')) {
      var n = clamp(parseInt(q.get('surveyed'), 10) || 0, 0, 4);
      for (var i = 0; i < n; i++) {
        var pl = PLANETS[i]; pl.surveyed = true; ship.surveyed++;
        ship.res[pl.res] += pl.amount; addLog('✓ ' + pl.name + ' disurvei: +' + pl.amount + ' ' + pl.resName + '.');
      }
      updateHUD();
    }
    if (q.has('near')) {
      var id = q.get('near');
      var dest = null;
      for (var j = 0; j < PLANETS.length; j++) if (PLANETS[j].id === id) dest = PLANETS[j];
      if (id === 'station') dest = STATION;
      if (dest) {
        ship.x = dest.x - dest.r - 60; ship.y = dest.y + 40; ship.vx = 20; ship.vy = 0; ship.angle = 0;
        target = dest; cam.x = clamp(ship.x - W / 2, 0, WORLD.w - W); cam.y = clamp(ship.y - H / 2, 0, WORLD.h - H);
        if (dest.surveyed === false && dest.res) survey.planet = dest;
        updateHUD();
      }
    }
  }

  resetGame();
  applyDemoParams();
  requestAnimationFrame(loop);
})();
