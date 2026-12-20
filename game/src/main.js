// Skyring Courier — an original chase-view flight game on a 2D canvas.
// Fly a little courier plane over a chain of islands, thread the glowing
// delivery rings in order, and beat the clock. Keyboard (arrows/WASD,
// Shift boost, Space brake) and mouse steering both work. No libraries,
// no network, no assets: terrain, plane, HUD and sound are all drawn or
// synthesised here. ?shot=start|play|end stages a scene for screenshots.
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let W = 0, H = 0, DPR = 1;
function resize() {
  DPR = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  canvas.width = W * DPR; canvas.height = H * DPR;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
addEventListener('resize', resize); resize();

// Deterministic island chain so every run (and screenshot) is the same world.
function hash(n) { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
function terrainH(x) { // height of the ground at world x, in metres
  return 40 + 55 * Math.sin(x * 0.004) + 30 * Math.sin(x * 0.011 + 2) + 14 * Math.sin(x * 0.03);
}
const COURSE = 9000; // metres to the finish runway
const rings = [];
for (let i = 0; i < 18; i++) {
  const x = 600 + i * 460;
  rings.push({ x, y: 150 + hash(i + 3) * 170, r: 34, hit: false });
}

const plane = { x: 0, y: 210, vx: 62, vy: 0, pitch: 0, roll: 0 };
let mode = shot === 'play' ? 'play' : shot === 'end' ? 'end' : 'title';
let score = 0, timeLeft = 75, elapsed = 0, nextRing = 0, message = '', msgT = 0;
let boost = 0, finished = false;
if (shot === 'play') { plane.x = 1500; plane.y = 240; score = 320; nextRing = 2; rings[0].hit = rings[1].hit = true; timeLeft = 58; }
if (shot === 'end') { plane.x = COURSE - 300; score = 1740; nextRing = 18; rings.forEach(r => r.hit = true); finished = true; }

const keys = {};
let mouse = null;
addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; if (e.key === ' ') e.preventDefault(); start(); });
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener('pointermove', e => { mouse = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerdown', () => start());

let audio = null;
function beep(freq, dur = 0.12, type = 'sine', gain = 0.05) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
  } catch { /* sound is optional */ }
}
function start() {
  if (mode === 'title' || mode === 'end') {
    if (shot) return;
    plane.x = 0; plane.y = 210; plane.vx = 62; plane.vy = 0;
    score = 0; timeLeft = 75; elapsed = 0; nextRing = 0; finished = false;
    rings.forEach(r => r.hit = false);
    mode = 'play'; status.textContent = 'Flying. Thread the glowing rings.';
    beep(660, 0.15, 'triangle');
  }
}

function step(dt) {
  if (mode !== 'play') return;
  elapsed += dt; timeLeft -= dt;
  let ax = 0, ay = 0;
  if (keys['arrowup'] || keys['w']) ay += 1;
  if (keys['arrowdown'] || keys['s']) ay -= 1;
  if (keys['arrowright'] || keys['d']) ax += 1;
  if (keys['arrowleft'] || keys['a']) ax -= 1;
  if (mouse && !ax && !ay) { // steer toward the pointer
    ay = Math.max(-1, Math.min(1, (H * 0.45 - mouse.y) / 160));
    ax = Math.max(-1, Math.min(1, (mouse.x - W * 0.5) / 320));
  }
  boost = (keys['shift']) ? 1 : keys[' '] ? -1 : 0;
  const targetSpeed = 62 + ax * 16 + boost * 34;
  plane.vx += (targetSpeed - plane.vx) * Math.min(1, dt * 1.6);
  plane.vy += (ay * 46 - plane.vy) * Math.min(1, dt * 2.4);
  plane.pitch += ((-ay * 0.32) - plane.pitch) * Math.min(1, dt * 4);
  plane.roll += ((ax * 0.45) - plane.roll) * Math.min(1, dt * 4);
  plane.x += plane.vx * dt;
  plane.y = Math.max(18, Math.min(430, plane.y + plane.vy * dt));

  const ground = terrainH(plane.x);
  if (plane.y < ground + 6) { // scrape the hills: bounce up, lose time
    plane.y = ground + 6; plane.vy = Math.abs(plane.vy) * 0.5 + 12;
    timeLeft -= dt * 4; message = 'Too low!'; msgT = 1;
  }
  const ring = rings[nextRing];
  if (ring && Math.abs(plane.x - ring.x) < 14) {
    if (Math.abs(plane.y - ring.y) < ring.r) {
      ring.hit = true; nextRing++;
      const centre = 1 - Math.abs(plane.y - ring.y) / ring.r;
      const pts = 100 + Math.round(centre * 50);
      score += pts; timeLeft += 3; message = `Ring! +${pts}  +3s`; msgT = 1.4;
      beep(880 + centre * 440, 0.18, 'triangle', 0.07);
      status.textContent = `Ring ${nextRing} of ${rings.length}. Score ${score}.`;
    } else if (plane.x > ring.x + 10) {
      nextRing++; message = 'Missed ring'; msgT = 1.2; beep(220, 0.2, 'sawtooth', 0.03);
    }
  }
  if (plane.x >= COURSE) {
    finished = true; mode = 'end';
    score += Math.max(0, Math.round(timeLeft)) * 10;
    status.textContent = `Landed. Final score ${score}.`;
    beep(784, 0.3, 'triangle', 0.08);
  } else if (timeLeft <= 0) {
    mode = 'end'; status.textContent = `Out of time. Score ${score}.`;
    beep(196, 0.4, 'sawtooth', 0.05);
  }
  if (msgT > 0) msgT -= dt;
}

// Project a world point to screen: camera trails the plane, chase view.
function project(wx, wy) {
  const scale = Math.min(W, H) / 520;
  return {
    x: W * 0.38 + (wx - plane.x) * scale,
    y: H * 0.62 - (wy - plane.y) * scale,
    s: scale,
  };
}
function drawSky() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#5fa8dd'); g.addColorStop(0.55, '#a8d3ee'); g.addColorStop(1, '#e8f3e2');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // sun and drifting clouds (parallax)
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath(); ctx.arc(W * 0.82, H * 0.16, 34, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 14; i++) {
    const cx = ((hash(i) * 2400 - plane.x * 0.25) % (W + 300) + W + 300) % (W + 300) - 150;
    const cy = 30 + hash(i + 40) * H * 0.3, s = 0.7 + hash(i + 9);
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52 * s, 16 * s, 0, 0, 7);
    ctx.ellipse(cx + 30 * s, cy + 5 * s, 36 * s, 12 * s, 0, 0, 7);
    ctx.fill();
  }
}
function drawTerrain() {
  // distant ridge
  ctx.fillStyle = '#7fae7a';
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let sx = 0; sx <= W; sx += 16) {
    const wx = plane.x + (sx - W * 0.38) / (Math.min(W, H) / 520);
    const p = project(wx, terrainH(wx * 0.6 + 4000) + 90);
    ctx.lineTo(sx, p.y);
  }
  ctx.lineTo(W, H); ctx.fill();
  // near islands with a lit top edge, then water below
  ctx.fillStyle = '#4e8f57';
  ctx.beginPath(); ctx.moveTo(0, H);
  const pts = [];
  for (let sx = 0; sx <= W; sx += 8) {
    const wx = plane.x + (sx - W * 0.38) / (Math.min(W, H) / 520);
    const p = project(wx, terrainH(wx));
    pts.push([sx, p.y]); ctx.lineTo(sx, p.y);
  }
  ctx.lineTo(W, H); ctx.fill();
  ctx.strokeStyle = '#b7e39a'; ctx.lineWidth = 3;
  ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
  // trees
  ctx.fillStyle = '#2f6b3c';
  for (let i = 0; i < 60; i++) {
    const wx = Math.floor(plane.x / 90) * 90 + i * 90 + hash(i) * 40;
    const p = project(wx, terrainH(wx));
    if (p.x < -20 || p.x > W + 20) continue;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 16 * p.s); ctx.lineTo(p.x - 6 * p.s, p.y); ctx.lineTo(p.x + 6 * p.s, p.y);
    ctx.fill();
  }
  // finish runway
  const rp = project(COURSE, terrainH(COURSE));
  if (rp.x > -300 && rp.x < W + 300) {
    ctx.fillStyle = '#3c4148';
    ctx.fillRect(rp.x, rp.y - 4, 260 * rp.s, 8);
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 6; i++) ctx.fillRect(rp.x + 14 + i * 42 * rp.s, rp.y - 1, 22 * rp.s, 2);
    ctx.fillStyle = '#222'; ctx.font = `bold ${Math.max(13, 16 * rp.s)}px system-ui`;
    ctx.fillText('FINISH', rp.x + 8, rp.y - 14);
  }
}
function drawRings() {
  rings.forEach((ring, i) => {
    const p = project(ring.x, ring.y);
    if (p.x < -90 || p.x > W + 90) return;
    const active = i === nextRing && mode === 'play';
    ctx.lineWidth = active ? 7 : 4;
    ctx.strokeStyle = ring.hit ? 'rgba(120,220,140,0.5)' : active ? '#ffd23f' : 'rgba(255,255,255,0.65)';
    if (active) { ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = 18; }
    ctx.beginPath(); ctx.arc(p.x, p.y, ring.r * p.s, 0, 7); ctx.stroke();
    ctx.shadowBlur = 0;
    if (active) { // guide arrow from the plane
      ctx.strokeStyle = 'rgba(255,210,63,0.55)'; ctx.lineWidth = 2;
      ctx.setLineDash([6, 8]);
      ctx.beginPath(); ctx.moveTo(W * 0.38, H * 0.62); ctx.lineTo(p.x, p.y); ctx.stroke();
      ctx.setLineDash([]);
    }
  });
}
function drawPlane() {
  const x = W * 0.38, y = H * 0.62, s = Math.min(W, H) / 520;
  ctx.save(); ctx.translate(x, y); ctx.rotate(plane.pitch); ctx.scale(1, 1 - Math.abs(plane.roll) * 0.25);
  // tail
  ctx.fillStyle = '#d64545';
  ctx.beginPath(); ctx.moveTo(-34 * s, 0); ctx.lineTo(-50 * s, -20 * s); ctx.lineTo(-40 * s, 2 * s); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-34 * s, 2 * s); ctx.lineTo(-48 * s, 14 * s); ctx.lineTo(-38 * s, 4 * s); ctx.fill();
  // fuselage
  const g = ctx.createLinearGradient(0, -12 * s, 0, 12 * s);
  g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#cfd8e3');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(0, 0, 46 * s, 11 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#d64545'; ctx.fillRect(-46 * s, -2.5 * s, 92 * s, 5 * s);
  // wing (banked) and canopy
  ctx.fillStyle = '#e8b13c';
  ctx.beginPath();
  ctx.moveTo(-4 * s, 4 * s); ctx.lineTo(-22 * s, (30 + plane.roll * 26) * s);
  ctx.lineTo(-8 * s, 32 * s); ctx.lineTo(10 * s, 5 * s); ctx.fill();
  ctx.fillStyle = '#7fc4e8';
  ctx.beginPath(); ctx.ellipse(12 * s, -8 * s, 13 * s, 6 * s, -0.15, 0, 7); ctx.fill();
  // propeller blur
  ctx.strokeStyle = 'rgba(40,40,40,0.45)'; ctx.lineWidth = 3 * s;
  ctx.beginPath(); ctx.ellipse(48 * s, 0, 3 * s, 22 * s, 0, 0, 7); ctx.stroke();
  ctx.restore();
  if (boost > 0 && mode === 'play') { // speed lines
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const ly = y - 60 + hash(i + Math.floor(elapsed * 8)) * 120;
      ctx.beginPath(); ctx.moveTo(x - 70 - hash(i) * 90, ly); ctx.lineTo(x - 40, ly); ctx.stroke();
    }
  }
}
function gauge(x, y, r, frac, label, value) {
  ctx.fillStyle = 'rgba(16,24,32,0.72)';
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, r - 3, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * Math.max(0, Math.min(1, frac)))); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.font = `bold ${r * 0.52}px system-ui`; ctx.fillText(value, x, y + r * 0.18);
  ctx.font = `${r * 0.3}px system-ui`; ctx.fillStyle = '#cfe3f2'; ctx.fillText(label, x, y + r * 0.62);
  ctx.textAlign = 'left';
}
function drawHUD() {
  const heading = ((90 + plane.roll * 40) % 360 + 360) % 360;
  gauge(64, H - 64, 46, plane.y / 430, 'ALT m', String(Math.round(plane.y)));
  gauge(168, H - 64, 46, plane.vx / 130, 'km/h', String(Math.round(plane.vx * 3.6)));
  gauge(W - 64, H - 64, 46, heading / 360, 'HDG', String(Math.round(heading)).padStart(3, '0') + '°');
  ctx.fillStyle = 'rgba(16,24,32,0.72)';
  ctx.beginPath(); ctx.roundRect(W / 2 - 190, 14, 380, 54, 12); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.font = 'bold 24px system-ui';
  ctx.fillText(`Score ${score}   Rings ${Math.min(nextRing, rings.length)}/${rings.length}   ${Math.max(0, Math.ceil(timeLeft))}s`, W / 2, 49);
  ctx.textAlign = 'left';
  // progress bar to the runway
  ctx.fillStyle = 'rgba(16,24,32,0.5)'; ctx.fillRect(W / 2 - 190, 76, 380, 8);
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(W / 2 - 190, 76, 380 * Math.min(1, plane.x / COURSE), 8);
  if (msgT > 0 && message) {
    ctx.fillStyle = '#fff'; ctx.font = 'bold 30px system-ui'; ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 6;
    ctx.fillText(message, W / 2, H * 0.3); ctx.shadowBlur = 0; ctx.textAlign = 'left';
  }
}
function drawTitle() {
  ctx.fillStyle = 'rgba(10,20,30,0.45)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
  ctx.font = `bold ${Math.min(72, W / 11)}px system-ui`;
  ctx.fillText('SKYRING COURIER', W / 2, H * 0.34);
  ctx.font = '22px system-ui';
  ctx.fillText('Thread 18 glowing delivery rings over the islands, then land.', W / 2, H * 0.34 + 44);
  ctx.fillText('Arrows / WASD or mouse to steer · Shift boost · Space brake', W / 2, H * 0.34 + 80);
  ctx.font = 'bold 26px system-ui'; ctx.fillStyle = '#ffd23f';
  ctx.fillText('Press any key or click to take off', W / 2, H * 0.34 + 132);
  ctx.textAlign = 'left';
}
function drawEnd() {
  ctx.fillStyle = 'rgba(10,20,30,0.5)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
  ctx.font = `bold ${Math.min(64, W / 12)}px system-ui`;
  ctx.fillText(finished ? 'DELIVERY COMPLETE!' : 'OUT OF TIME', W / 2, H * 0.36);
  ctx.font = '28px system-ui';
  ctx.fillText(`Final score ${score} · Rings ${rings.filter(r => r.hit).length}/${rings.length}`, W / 2, H * 0.36 + 52);
  ctx.font = 'bold 24px system-ui'; ctx.fillStyle = '#ffd23f';
  ctx.fillText('Press any key or click to fly again', W / 2, H * 0.36 + 104);
  ctx.textAlign = 'left';
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  step(dt);
  drawSky(); drawTerrain(); drawRings(); drawPlane();
  if (mode === 'play') drawHUD();
  if (mode === 'title') { drawHUD(); drawTitle(); }
  if (mode === 'end') { drawHUD(); drawEnd(); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Revision: courier route of 18 rings over the island chain, HUD gauges lit.
