// SlapBOOBOO: a slap-the-secrets-out arcade game. 16:9 landscape (1280 x 720), mouse or touch.
// Needs js/data.js first (levels, people, story, secrets, gloves).
"use strict";
const W = 1280, H = 720;
const cv = document.getElementById("c"), ctx = cv.getContext("2d");
const LEVELS = SB_LEVELS, PEOPLE = SB_PEOPLE, STORY = SB_STORY, SECRETS = SB_SECRETS, GLOVES = SB_GLOVES;
const COL = {accent: "#ffb347", red: "#ff4d5a", text: "#fff6ea", dim: "#b6aac9", panel: "#221a33", good: "#7dff9a", skin: ["#f2c7a5", "#e0a882", "#c98b62", "#a8694a", "#7a4b33", "#ffd9bd"]};

// ---------- helpers
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = t => 1 - Math.pow(1 - t, 3);
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];

// ---------- save (localStorage)
const SAVE_KEY = "slapbooboo-save-v1";
let save = {stars: {}, best: {}, seen: {}, campaign_done: false, endless_best: 0, total: 0, found: {}, glove: 0, sound: true};
try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || "{}")); } catch (e) {}
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };
const starsFor = i => save.stars[i] || 0;
const unlocked = i => i === 0 || starsFor(i - 1) > 0;
const totalStars = () => Object.values(save.stars).reduce((a, b) => a + b, 0);
const foundCount = () => Object.keys(save.found).length;
const gloveOk = g => save.total >= g[2];
const glove = () => { const g = GLOVES[save.glove % GLOVES.length]; return gloveOk(g) ? g : GLOVES[0]; };

// ---------- sound: all generated in code (WebAudio)
let actx = null, noiseBuf = null;
function audio() {
  if (!save.sound) return null;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === "suspended") actx.resume();
    if (!noiseBuf) { noiseBuf = actx.createBuffer(1, actx.sampleRate * 0.5, actx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    return actx;
  } catch (e) { return null; }
}
function tone(f0, f1, len, vol, type = "sine", delay = 0) {
  const a = audio(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + delay;
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol * 0.5, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + len + 0.03);
}
function noise(len, vol, freq, q = 1, sweepTo = 0) {
  const a = audio(); if (!a) return;
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime;
  s.buffer = noiseBuf; f.type = "bandpass"; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(g).connect(a.destination); s.start(t); s.stop(t + len + 0.02);
}
const SFX = {
  whoosh: () => noise(0.22, 0.25, 500, 1.2, 2500),
  slap: c => { noise(0.12, 0.9, 2200, 0.8); noise(0.05, 0.6, 5000, 1); tone(300 * Math.pow(1.09, Math.min(c, 10)), 120, 0.12, 0.25, "triangle"); },
  secret: c => [0, 1, 2].forEach(i => tone(660 * Math.pow(1.26, i) * Math.pow(1.06, Math.min(c, 8)), 700 * Math.pow(1.26, i), 0.18, 0.18, "sine", 0.1 + i * 0.07)),
  whiff: () => noise(0.18, 0.15, 900, 2, 300),
  bonk: () => { tone(180, 90, 0.2, 0.4, "square"); noise(0.08, 0.3, 700, 2); },
  clonk: () => { tone(900, 700, 0.25, 0.25, "square"); tone(1350, 1100, 0.2, 0.15, "triangle"); },
  ouch: () => { tone(220, 110, 0.35, 0.35, "sawtooth"); noise(0.15, 0.5, 400, 1); },
  card: () => noise(0.25, 0.4, 300, 0.7, 120),
  poof: () => noise(0.3, 0.3, 1500, 0.6, 400),
  storm: () => { tone(200, 1600, 0.6, 0.25, "sawtooth"); tone(300, 2400, 0.6, 0.15, "square", 0.05); },
  click: () => tone(520, 700, 0.06, 0.15),
  win: () => [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, f, 0.5, 0.25, "triangle", i * 0.09)),
  lose: () => [392, 330, 262].forEach((f, i) => tone(f, f * 0.97, 0.45, 0.25, "sawtooth", i * 0.18)),
};
const vibrate = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

// ---------- layout: letterbox the 1280x720 arena into any window
let scale = 1, offX = 0, offY = 0, dpr = 1;
const viewSize = () => window.Landscape ? Landscape.size() : {w: innerWidth, h: innerHeight};
const canvasPoint = ev => { if (window.Landscape) return Landscape.point(ev, cv); const r = cv.getBoundingClientRect(); return {x: ev.clientX - r.left, y: ev.clientY - r.top}; };
function resize() {
  dpr = window.devicePixelRatio || 1; const {w, h} = viewSize();
  cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + "px"; cv.style.height = h + "px";
  scale = Math.min(w / W, h / H) * dpr; offX = (w * dpr - W * scale) / 2; offY = (h * dpr - H * scale) / 2;
}
addEventListener("resize", resize); resize();
const toGame = ev => { const q = canvasPoint(ev); return {x: (q.x * dpr - offX) / scale, y: (q.y * dpr - offY) / scale}; };

// ---------- drawing helpers
const FONT = '"Trebuchet MS", system-ui, sans-serif';
const circle = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, Math.max(r, 0.1), 0, Math.PI * 2); ctx.fill(); };
const rrect = (x, y, w, h, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
const line = (x1, y1, x2, y2, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
function text(s, x, y, size, c, align = "center", weight = 700, outline = 0) {
  ctx.font = `${weight} ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = "middle";
  if (outline) { ctx.lineJoin = "round"; ctx.strokeStyle = "rgba(20,10,30,0.9)"; ctx.lineWidth = outline; ctx.strokeText(s, x, y); }
  ctx.fillStyle = c; ctx.fillText(s, x, y);
}
function wrapLines(s, maxW, size, weight = 600) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  const lines = []; let cur = "";
  for (const w of s.split(" ")) { const t = cur ? cur + " " + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  lines.push(cur); return lines;
}
function wrapText(s, x, y, maxW, size, c, lh = 1.35, weight = 600) {
  const lines = wrapLines(s, maxW, size, weight);
  lines.forEach((l, i) => text(l, x, y + (i - (lines.length - 1) / 2) * size * lh, size, c, "center", weight));
}
function starShape(cx, cy, outer, inner) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? inner : outer; ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } ctx.closePath(); }
function starRow(cx, cy, n, size) { for (let i = 0; i < 3; i++) { starShape(cx + (i - 1) * size * 1.15, cy, size / 2, size * 0.22); if (i < n) { ctx.fillStyle = COL.accent; ctx.fill(); } else { ctx.strokeStyle = COL.dim; ctx.lineWidth = 2; ctx.stroke(); } } }
function panel(x, y, w, h) {
  ctx.save(); ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 30; ctx.shadowOffsetY = 8;
  rrect(x, y, w, h, 26, "rgba(34,26,51,0.97)"); ctx.restore();
  ctx.strokeStyle = "rgba(255,179,71,0.5)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x + 1, y + 1, w - 2, h - 2, 25); ctx.stroke();
}
// An open hand / glove, pointing along angle a.
function drawHand(x, y, a, size, color, open = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(size, size);
  ctx.fillStyle = color; ctx.strokeStyle = "rgba(60,25,20,0.55)"; ctx.lineWidth = 2.2 / size;
  for (let i = 0; i < 4; i++) { const fy = -15 + i * 10; ctx.beginPath(); ctx.roundRect(8, fy - 4.5, 24 + (i === 1 || i === 2 ? 5 : 0) * open, 9, 4.5); ctx.fill(); ctx.stroke(); }
  ctx.save(); ctx.rotate(-0.9 * open); ctx.beginPath(); ctx.roundRect(-2, 8, 22, 9, 4.5); ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.beginPath(); ctx.ellipse(0, 0, 17, 21, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// ---------- buttons (soft, rounded)
let buttons = [], hover = null, pointerDown = false, pressed = null;
function button(label, x, y, w, h, onClick, opts = {}) { buttons.push({label, x, y, w, h, onClick, ...opts}); }
const inside = (p, b) => p && p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h;
function drawButtons() {
  for (const b of buttons) {
    const hot = !b.disabled && inside(hover, b), down = hot && pointerDown && pressed === b.label + b.x + b.y;
    const r = Math.min(b.h / 2, 28), y = b.y + (down ? 2 : 0);
    ctx.save();
    ctx.shadowColor = hot ? "rgba(255,120,90,0.5)" : "rgba(0,0,0,0.45)"; ctx.shadowBlur = hot ? 24 : 14; ctx.shadowOffsetY = down ? 1 : hot ? 2 : 5;
    const g = ctx.createLinearGradient(0, y, 0, y + b.h);
    if (b.disabled) { g.addColorStop(0, "#2a2238"); g.addColorStop(1, "#211b2e"); ctx.shadowBlur = 0; }
    else if (b.primary) { g.addColorStop(0, hot ? "#ff7a6b" : "#ff6457"); g.addColorStop(1, hot ? "#e0443f" : "#c9383c"); }
    else { g.addColorStop(0, hot ? "#4a3a66" : "#3c2f55"); g.addColorStop(1, hot ? "#352a4c" : "#2b2240"); }
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(b.x, y, b.w, b.h, r); ctx.fill(); ctx.restore();
    ctx.strokeStyle = b.disabled ? "rgba(182,170,201,0.15)" : hot ? "rgba(255,220,180,0.9)" : "rgba(255,200,150,0.3)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(b.x + 0.75, y + 0.75, b.w - 1.5, b.h - 1.5, r); ctx.stroke();
    const fc = b.disabled ? "#6c6380" : b.color || "#fff2e0";
    if (b.sub !== undefined) {
      text(b.label, b.x + 44, y + b.h / 2, 30, fc, "center", 800);
      text(b.sub, b.x + 82, y + 34, 20, b.disabled ? "#6c6380" : "#f0e4ff", "left", 700);
      if (b.stars !== undefined) { ctx.save(); ctx.translate(b.x + 82 + 54 - 160, 0); starRow(160, y + b.h - 30, b.stars, 26); ctx.restore(); }
    } else text(b.label, b.x + b.w / 2, y + b.h / 2, b.size || 30, fc, "center", 700);
  }
  cv.style.cursor = buttons.some(b => !b.disabled && inside(hover, b)) ? "pointer" : (screen === Play && !Play.overlay() ? "crosshair" : "default");
}
const hitButton = p => buttons.find(b => !b.disabled && inside(p, b)) || null;

// ---------- backgrounds (pre-rendered per world)
const LANE_Y = [395, 492, 592], LANE_S = [0.8, 0.92, 1.05];
const laneY = l => { const i = clamp(Math.floor(l), 0, 1), f = clamp(l - i, 0, 1); return lerp(LANE_Y[i], LANE_Y[i + 1], f); };
const laneS = l => { const i = clamp(Math.floor(l), 0, 1), f = clamp(l - i, 0, 1); return lerp(LANE_S[i], LANE_S[i + 1], f); };
const bgCache = {};
function background(world) {
  if (bgCache[world]) return bgCache[world];
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"), r = rng(99 + world);
  const skies = [["#ff9a6b", "#ffcf8a"], ["#7fc8ff", "#d8f1ff"], ["#3b2f55", "#5d4a7a"], ["#2b2050", "#8d5a9e"]];
  let sk = g.createLinearGradient(0, 0, 0, 320); sk.addColorStop(0, skies[world][0]); sk.addColorStop(1, skies[world][1]); g.fillStyle = sk; g.fillRect(0, 0, W, 330);
  const R = (x, y, w, h, rad, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, rad); g.fill(); };
  if (world === 0) { // Main Street: brick buildings and shop signs
    g.fillStyle = "rgba(255,240,200,0.8)"; g.beginPath(); g.arc(1050, 110, 46, 0, 7); g.fill();
    let x = -20; const cols = ["#b5543f", "#8f4a5a", "#c97b46", "#6f5a8a", "#a8463c"];
    while (x < W) { const w = 150 + r() * 110, h = 140 + r() * 120, col = pick(r, cols); R(x, 320 - h, w, h + 10, 8, col);
      for (let wy = 320 - h + 20; wy < 280; wy += 42) for (let wx = x + 16; wx < x + w - 30; wx += 38) R(wx, wy, 22, 26, 5, r() < 0.4 ? "#ffe39a" : "rgba(40,20,40,0.45)");
      x += w + 6; }
    const signs = ["GOSSIP CAFE", "BARBER", "NEWS", "DONUTS"]; signs.forEach((s, i) => { R(80 + i * 310, 250, 170, 34, 12, "#2b2240"); g.fillStyle = "#ffcf8a"; g.font = `700 18px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, 165 + i * 310, 267); });
  } else if (world === 1) { // Park: hills, trees, lamps
    g.fillStyle = "#fff"; for (let i = 0; i < 5; i++) { const cx = 100 + i * 260 + r() * 60, cy = 60 + r() * 60; [0, 30, 60].forEach(d => { g.beginPath(); g.arc(cx + d, cy - (d === 30 ? 12 : 0), 26, 0, 7); g.fill(); }); }
    g.fillStyle = "#8fd17a"; g.beginPath(); g.ellipse(300, 340, 520, 120, 0, 0, 7); g.fill(); g.fillStyle = "#7cc56a"; g.beginPath(); g.ellipse(1000, 345, 560, 110, 0, 0, 7); g.fill();
    for (let i = 0; i < 9; i++) { const tx = 40 + i * 150 + r() * 40, th = 90 + r() * 60; R(tx - 7, 320 - th * 0.5, 14, th * 0.5 + 10, 5, "#7a5236"); g.fillStyle = pick(r, ["#4fae5a", "#3f9a4e", "#5cc066"]); g.beginPath(); g.arc(tx, 320 - th * 0.6, th * 0.38, 0, 7); g.fill(); }
  } else if (world === 2) { // Mall: storefronts indoors
    g.fillStyle = "#4a3d66"; g.fillRect(0, 0, W, 60); for (let x = 0; x < W; x += 160) { g.fillStyle = "rgba(255,240,200,0.25)"; g.beginPath(); g.arc(x + 80, 30, 14, 0, 7); g.fill(); }
    const shops = [["SHOES", "#ff6f91"], ["PRETZELS", "#ffc75f"], ["GADGETS", "#4fc3f7"], ["SOCKS 4 U", "#9be15d"], ["PERFUME", "#c39bff"]];
    shops.forEach(([n, c], i) => { const x = 10 + i * 256; R(x, 90, 240, 236, 16, "#2a2240"); R(x + 14, 150, 212, 170, 10, "rgba(160,220,255,0.18)"); R(x + 20, 104, 200, 36, 12, c); g.fillStyle = "#1d1530"; g.font = `800 20px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(n, x + 120, 123); });
  } else { // City Hall: columns, steps, banner
    g.fillStyle = "rgba(255,255,255,0.7)"; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(r() * W, r() * 200, r() * 1.8 + 0.4, 0, 7); g.fill(); }
    R(240, 70, 800, 30, 8, "#d9cfe8"); g.fillStyle = "#e6def0"; g.beginPath(); g.moveTo(220, 76); g.lineTo(640, 6); g.lineTo(1060, 76); g.closePath(); g.fill();
    for (let i = 0; i < 9; i++) R(270 + i * 92, 100, 36, 222, 6, "#cfc3e2");
    R(500, 140, 280, 90, 14, "#c9383c"); g.fillStyle = "#fff2e0"; g.font = `800 28px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("VOTE POMPADOUR", 640, 172); g.font = `600 18px ${FONT}`; g.fillText("Trust the hair", 640, 205);
  }
  // street / floor
  const floor = [["#a39b93", "#8c847d"], ["#c9b28a", "#b39c76"], ["#d8cce6", "#c2b5d4"], ["#9b8fb0", "#867a9c"]][world];
  sk = g.createLinearGradient(0, 320, 0, 640); sk.addColorStop(0, floor[0]); sk.addColorStop(1, floor[1]); g.fillStyle = sk; g.fillRect(0, 320, W, 400);
  g.strokeStyle = "rgba(0,0,0,0.07)"; g.lineWidth = 2;
  for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(0, LANE_Y[i] + 10); g.lineTo(W, LANE_Y[i] + 10); g.stroke(); }
  for (let x = 0; x < W; x += 90) { g.beginPath(); g.moveTo(x, 330); g.lineTo(x - 40, 640); g.stroke(); }
  // foreground hedge / counter where BOOBOO hides
  const hedge = ["#3f8a4a", "#3f8a4a", "#5a4878", "#4b3d6a"][world];
  g.fillStyle = hedge; g.fillRect(0, 655, W, 65); for (let x = 0; x < W + 40; x += 38) { g.beginPath(); g.arc(x, 660, 24, 0, 7); g.fill(); }
  return bgCache[world] = c;
}

// ---------- people
const SHIRTS = ["#4f8cff", "#ff8f4f", "#59c97b", "#c06bff", "#ffd24f", "#ff5f8f", "#3fc6c6", "#e8e8f0", "#8a6bd9"];
const PANTS = ["#2d3555", "#3b2f2a", "#4b4b60", "#5a3d6e", "#28406a"];
const HAIR = ["#2b1d14", "#6b3e1f", "#e0b04a", "#1b1b1b", "#b3471f", "#8d8d9a"];
const INNOCENT = {granny: 1}, NOT_REAL = {cutout: 1, guard: 1};
const counts = t => !(t in INNOCENT) && !(t in NOT_REAL); // slapping these exposes a secret

let G = null; // the game in progress

function makePerson(type, lane, dir, r, extra = {}) {
  const p = {type, lane, dir, t: 0, ph: r() * 10, state: "walk", st: 0, x: dir > 0 ? -70 : W + 70, hp: 1, wide: 0.9 + r() * 0.3,
    shirt: pick(r, SHIRTS), pants: pick(r, PANTS), skin: pick(r, COL.skin), hair: pick(r, HAIR), hairStyle: Math.floor(r() * 4),
    speed: 85, timer: 1 + r() * 1.5, cool: 0, react: -1, dash: 0, blink: 0, flip: 0, tLane: lane, ...extra};
  const sp = {walker: 85, jogger: 175, phone: 80, cutout: 70, dodger: 95, granny: 55, umbrella: 80, ducker: 100, helmet: 90, skater: 215, vip: 62, guard: 62, magician: 75, mayor: 120}[type];
  p.speed = sp * (0.9 + r() * 0.2);
  if (type === "vip" || type === "guard") p.speed = 62;
  if (type === "helmet") { p.hp = 2; p.helmet = true; }
  if (type === "granny") { p.shirt = "#9b6bd1"; p.hair = "#e6e6ee"; }
  if (type === "guard") { p.shirt = "#23232e"; p.pants = "#1a1a22"; p.wide = 1.3; }
  if (type === "vip") { p.shirt = "#f2c94c"; p.pants = "#f2c94c"; }
  if (type === "jogger") p.band = pick(r, ["#ff4d5a", "#fff27a", "#4fc3f7"]);
  if (type === "mayor") { p.hp = 6; p.lane = 0.5; p.x = 640; p.shirt = "#2f3a7a"; p.pants = "#2a2f55"; p.hair = "#ffd86b"; p.skin = "#f2c7a5"; p.wide = 1.35; p.timer = 3; }
  p.size = type === "mayor" ? 1.35 : type === "guard" ? 1.12 : 1;
  return p;
}
function geo(p) { // where the parts of a person are this frame
  const s = laneS(p.lane) * p.size, fy = laneY(p.lane);
  let lean = 0, drop = 0;
  if (p.duck) { drop = 0; lean = 1; }
  const hip = fy - 38 * s - drop, top = hip - 62 * s, hy = top - 21 * s;
  return {s, fy, hip, top, hx: p.x, hy, hr: 21 * s, lean};
}
function canHit(p) {
  if (p.state !== "walk" && p.state !== "stagger") return false;
  if (p.type === "ducker" && p.duck) return false;
  if (p.type === "magician" && p.blink > 0) return false;
  if (p.type === "mayor" && p.state === "stagger") return false;
  return true;
}
function hitTest(p, x, y) {
  const g = geo(p), hw = 27 * g.s * Math.max(p.wide, 0.9) + 8;
  const face = Math.hypot(x - g.hx, y - g.hy) < g.hr + 7;
  const body = x > p.x - hw && x < p.x + hw && y > g.hy - g.hr - 8 && y < g.fy - 6;
  return face ? 2 : body ? 1 : 0;
}

function updatePerson(p, dt) {
  p.t += dt; p.cool -= dt;
  if (p.state === "slapped") { p.st += dt; if (p.st > 0.75) { p.state = "flee"; p.dir = p.x < W / 2 ? -1 : 1; } return; }
  if (p.state === "flee") { p.x += p.dir * 380 * dt; return; }
  if (p.state === "flat") { p.st += dt; p.x += p.dir * p.speed * 0.3 * dt; return; }
  if (p.state === "stagger") { p.st += dt; if (p.st > 0.6) p.state = "walk"; return; }
  let mv = p.speed;
  if (p.react >= 0) { p.react -= dt; if (p.react < 0) { p.dash = 0.18; p.cool = p.type === "mayor" ? 2.2 : 1.6; } }
  if (p.dash > 0) { p.dash -= dt; mv = 560; }
  switch (p.type) {
    case "phone": p.timer -= dt; if (p.timer < 0) { p.stopped = !p.stopped; p.timer = p.stopped ? 1.0 + Math.random() * 0.6 : 1.4 + Math.random() * 1.2; } if (p.stopped && p.dash <= 0) mv = 0; break;
    case "umbrella": { const c = (p.t + p.ph) % 3.7; p.shield = c < 2.6; p.closing = c > 2.35 && c < 2.6; break; }
    case "ducker": { const c = (p.t + p.ph) % 1.9; p.duck = c > 1.15; p.warn = c > 0.95 && c <= 1.15; break; }
    case "skater": p.timer -= dt; if (p.timer < 0) { p.timer = 1.2 + Math.random() * 0.8; const opts = [0, 1, 2].filter(l => l !== Math.round(p.tLane)); p.tLane = opts[Math.floor(Math.random() * opts.length)]; }
      p.lane += clamp(p.tLane - p.lane, -1.6 * dt, 1.6 * dt); break;
    case "magician": p.timer -= dt; p.blink -= dt;
      if (p.timer < 0) { p.timer = 1.8 + Math.random() * 0.8; puff(p); p.x = clamp(p.x + (Math.random() < 0.5 ? -1 : 1) * (180 + Math.random() * 220), 80, W - 80); p.blink = 0.18; puff(p); SFX.poof(); }
      p.spark = p.timer < 0.45; break;
    case "mayor": {
      mv = p.dash > 0 ? 560 : p.speed + (6 - p.hp) * 28;
      p.timer -= dt;
      if (p.sign) { mv = 0; if (p.timer < 0) { p.sign = false; p.timer = 1.7 + Math.random() * 1.0 - (6 - p.hp) * 0.1; } }
      else if (p.timer < 0) { p.sign = true; p.timer = 1.2 + (6 - p.hp) * 0.1; }
      if (p.x < 200) p.dir = 1; if (p.x > W - 200) p.dir = -1;
      break;
    }
  }
  p.x += p.dir * mv * dt;
}
function puff(p) { const g = geo(p); for (let i = 0; i < 10; i++) G.fx.push({k: "dot", x: p.x, y: g.hip - 20, vx: (Math.random() - 0.5) * 260, vy: (Math.random() - 0.5) * 260, t: 0, life: 0.5, c: "#e8dcff", r: 9}); }

function drawPerson(p) {
  const g = geo(p), s = g.s, x = p.x, d = p.dir;
  ctx.save();
  // shadow
  ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.beginPath(); ctx.ellipse(x, g.fy, 30 * s * p.wide, 7 * s, 0, 0, 7); ctx.fill();
  if (p.state === "flat") { ctx.translate(x, g.fy); ctx.rotate(-d * Math.min(1.5, p.st * 6)); ctx.translate(-x, -g.fy); }
  if (p.state === "slapped") { const k = Math.min(p.st / 0.25, 1); ctx.translate(x, g.fy); ctx.rotate(Math.sin(p.st * 30) * 0.25 * (1 - p.st / 0.75) + p.spin * 0.4 * k); ctx.translate(-x, -g.fy); }
  if (p.state === "stagger") { ctx.translate(x, g.fy); ctx.rotate(Math.sin(p.st * 28) * 0.18); ctx.translate(-x, -g.fy); }
  if (p.type === "magician" && p.blink > 0) ctx.globalAlpha = 0.25;
  const moving = p.state === "flee" || (p.state === "walk" && !(p.type === "phone" && p.stopped) && !(p.type === "mayor" && p.sign) && p.type !== "cutout" && p.type !== "skater");
  const sw = moving ? Math.sin(p.t * (p.state === "flee" ? 22 : p.speed / 9)) : 0;
  // skateboard
  if (p.type === "skater") { rrect(x - 34 * s, g.fy - 10 * s, 68 * s, 8 * s, 4 * s, "#ff8f4f"); circle(x - 22 * s, g.fy - 1 * s, 5 * s, "#333"); circle(x + 22 * s, g.fy - 1 * s, 5 * s, "#333"); }
  if (p.type === "cutout") { line(x, g.fy, x, g.hip, "#8a6a45", 5 * s); rrect(x - 24 * s, g.fy - 6 * s, 48 * s, 8 * s, 3 * s, "#8a6a45"); }
  // limbo lean: rotate the upper body back around the hips
  const leanA = p.duck ? -d * 1.05 : p.warn ? -d * 0.15 : 0;
  // legs
  const lh = g.hip, legW = 10 * s;
  if (p.type !== "cutout") {
    const kneeOut = p.duck ? d * 16 * s : 0;
    for (const side of [-1, 1]) { const ph = side * sw; line(x + side * 8 * s, lh, x + side * 8 * s + ph * 13 * s + kneeOut, g.fy - (p.type === "skater" ? 10 * s : 3 * s), p.pants, legW); }
  }
  ctx.save(); ctx.translate(x, lh); ctx.rotate(leanA); ctx.translate(-x, -lh);
  const bw = 46 * s * p.wide, top = g.top;
  // arms (behind torso)
  const armC = p.type === "vip" ? p.shirt : p.shirt;
  if (p.state === "flee") { line(x - bw / 2 + 4 * s, top + 10 * s, x - bw / 2 - 10 * s, top - 30 * s, armC, 9 * s); line(x + bw / 2 - 4 * s, top + 10 * s, x + bw / 2 + 10 * s, top - 30 * s, armC, 9 * s); }
  else if (p.type !== "cutout") { line(x, top + 12 * s, x - sw * 16 * s, top + 52 * s, armC, 9 * s); }
  // torso
  if (p.type === "cutout") { ctx.fillStyle = "#c7a77a"; ctx.beginPath(); ctx.roundRect(x - bw / 2 - 4 * s, top - 50 * s, bw + 8 * s, 116 * s, 6 * s); ctx.fill(); }
  rrect(x - bw / 2, top, bw, lh - top + 6 * s, 15 * s, p.type === "cutout" ? "#b9b0a2" : p.shirt);
  if (p.type === "guard") { line(x, top + 4 * s, x, top + 40 * s, "#d33", 4 * s); }
  if (p.type === "vip") { circle(x - 8 * s, top + 18 * s, 3 * s, "#fff"); text("$", x + 6 * s, top + 30 * s, 22 * s, "#8a6a10"); }
  if (p.type === "mayor") { rrect(x - 7 * s, top, 14 * s, 18 * s, 3 * s, "#fff"); line(x, top + 4 * s, x, top + 34 * s, "#c9383c", 5 * s); }
  if (p.type === "magician") { ctx.fillStyle = "#3a1f5c"; ctx.beginPath(); ctx.moveTo(x - bw / 2 - 6 * s, lh + 4 * s); ctx.lineTo(x, top); ctx.lineTo(x + bw / 2 + 6 * s, lh + 4 * s); ctx.closePath(); ctx.fill(); }
  if (p.type === "granny") { rrect(x - bw / 2 - 2 * s, top + 26 * s, bw + 4 * s, 10 * s, 4 * s, "#7a4fae"); }
  // front arm with props
  if (p.state !== "flee" && p.type !== "cutout") {
    const hx = x + d * 14 * s + sw * 14 * s, hy2 = top + 50 * s;
    if (p.type === "phone") { line(x, top + 12 * s, x + d * 20 * s, top + 30 * s, p.shirt, 9 * s); rrect(x + d * 20 * s - 6 * s, top + 14 * s, 12 * s, 20 * s, 3 * s, "#222"); rrect(x + d * 20 * s - 4.5 * s, top + 16 * s, 9 * s, 14 * s, 2 * s, "#7fd6ff"); }
    else if (p.type === "umbrella") { const ux = x + d * 6 * s; line(x, top + 12 * s, ux, top + 6 * s, p.shirt, 9 * s); line(ux, top + 10 * s, ux, top - 70 * s, "#444", 3 * s);
      if (p.shield) { const open = p.closing ? 0.55 : 1; ctx.fillStyle = "#ff4d8f"; ctx.beginPath(); ctx.ellipse(ux, top - 66 * s, 62 * s * open, 34 * s, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = "#ffd1e3"; ctx.beginPath(); ctx.ellipse(ux, top - 66 * s, 20 * s * open, 34 * s, 0, Math.PI, 0); ctx.fill(); }
      else { ctx.fillStyle = "#ff4d8f"; ctx.beginPath(); ctx.ellipse(ux, top - 50 * s, 7 * s, 24 * s, 0, 0, 7); ctx.fill(); } }
    else if (p.type === "granny") { line(x, top + 12 * s, x + d * 22 * s, top + 54 * s, p.shirt, 9 * s); line(x + d * 22 * s, top + 54 * s, x + d * 24 * s, g.fy, "#7a5236", 4 * s); rrect(x - d * 30 * s - 10 * s, top + 34 * s, 20 * s, 18 * s, 5 * s, "#c9383c"); }
    else if (p.type === "magician") { line(x, top + 12 * s, x + d * 26 * s, top + 26 * s, "#3a1f5c", 9 * s); line(x + d * 26 * s, top + 26 * s, x + d * 46 * s, top + 8 * s, "#111", 4 * s); circle(x + d * 46 * s, top + 8 * s, 3 * s, "#fff");
      if (p.spark) for (let i = 0; i < 5; i++) { const a = p.t * 9 + i * 1.3; circle(x + d * 46 * s + Math.cos(a) * 14 * s, top + 8 * s + Math.sin(a) * 14 * s, 2.6 * s, "#fff27a"); } }
    else if (p.type === "mayor" && !p.sign) { line(x, top + 12 * s, x + d * 30 * s, top - 6 * s, p.shirt, 10 * s); circle(x + d * 33 * s, top - 10 * s, 6 * s, p.skin); }
    else line(x, top + 12 * s, hx, hy2, p.shirt, 9 * s);
  }
  // head
  const hx = x, hy = g.hy, hr = g.hr;
  const face = p.state === "flee" || p.state === "slapped" ? "#ff9c8a" : p.type === "cutout" ? "#d8c4a2" : p.skin;
  circle(hx, hy, hr, face);
  // hair
  ctx.fillStyle = p.hair;
  if (p.type === "granny") { circle(hx - d * 4 * s, hy - hr * 0.55, hr * 0.85, p.hair); circle(hx - d * 2 * s, hy - hr * 1.15, hr * 0.45, p.hair); }
  else if (p.type === "mayor") { ctx.beginPath(); ctx.ellipse(hx + d * 6 * s, hy - hr * 0.75, hr * 1.15, hr * 0.7, d * 0.2, Math.PI, 0); ctx.fill(); ctx.beginPath(); ctx.ellipse(hx + d * hr * 0.6, hy - hr * 0.95, hr * 0.65, hr * 0.55, 0, 0, 7); ctx.fill(); }
  else if (p.type === "magician") { rrect(hx - hr * 0.75, hy - hr * 2.3, hr * 1.5, hr * 1.6, 3 * s, "#111"); rrect(hx - hr * 1.1, hy - hr * 0.85, hr * 2.2, 6 * s, 3 * s, "#111"); line(hx - hr * 0.75, hy - hr * 1.0, hx + hr * 0.75, hy - hr * 1.0, "#c9383c", 4 * s); }
  else if (p.type !== "guard") {
    if (p.hairStyle === 0) { ctx.beginPath(); ctx.arc(hx, hy - 2 * s, hr, Math.PI * 1.05, Math.PI * 1.95); ctx.fill(); }
    else if (p.hairStyle === 1) { circle(hx - d * 5 * s, hy - hr * 0.6, hr * 0.8, p.hair); }
    else if (p.hairStyle === 2) { for (let i = -2; i <= 2; i++) circle(hx + i * 7 * s, hy - hr * 0.85, 7 * s, p.hair); }
    else { ctx.beginPath(); ctx.arc(hx, hy, hr + 1, Math.PI, Math.PI * 2); ctx.fill(); rrect(hx - d * hr - (d > 0 ? 0 : 0) - 4 * s, hy - 4 * s, 8 * s, hr * 1.1, 4 * s, p.hair); }
  }
  if (p.type === "jogger") line(hx - hr, hy - hr * 0.45, hx + hr, hy - hr * 0.45, p.band, 6 * s);
  if (p.type === "helmet" && p.helmet) { ctx.fillStyle = "#ffcc33"; ctx.beginPath(); ctx.arc(hx, hy - 3 * s, hr + 4 * s, Math.PI, 0); ctx.fill(); rrect(hx - hr - 7 * s, hy - 5 * s, 2 * hr + 14 * s, 6 * s, 3 * s, "#e0a800"); }
  // face
  const ex = hx + d * 7 * s;
  if (p.type === "guard") { rrect(ex - 13 * s, hy - 5 * s, 26 * s, 8 * s, 3 * s, "#111"); line(hx - 6 * s + d * 6 * s, hy + 10 * s, hx + 6 * s + d * 6 * s, hy + 10 * s, "#5a2a2a", 2.5 * s); ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(hx, hy - 3 * s, hr, Math.PI * 1.1, Math.PI * 1.9); ctx.fill(); }
  else if (p.state === "slapped" || p.state === "flee") {
    text("x", ex - 6 * s, hy - 3 * s, 14 * s, "#3a1a1a"); text("x", ex + 6 * s, hy - 3 * s, 14 * s, "#3a1a1a");
    circle(ex, hy + 10 * s, 5 * s, "#5a1f1f");
    ctx.save(); ctx.globalAlpha = 0.75; drawHand(hx - d * 6 * s, hy + 3 * s, -Math.PI / 2, 0.38 * s, "#e0344a"); ctx.restore();
  } else {
    const blinkNow = p.type !== "cutout" && Math.sin(p.t * 2.3 + p.ph) > 0.97;
    if (blinkNow) { line(ex - 8 * s, hy - 3 * s, ex - 3 * s, hy - 3 * s, "#222", 2 * s); line(ex + 3 * s, hy - 3 * s, ex + 8 * s, hy - 3 * s, "#222", 2 * s); }
    else { circle(ex - 5.5 * s, hy - 3 * s, 2.8 * s, "#222"); circle(ex + 5.5 * s, hy - 3 * s, 2.8 * s, "#222"); }
    if (p.type === "granny") { ctx.strokeStyle = "#555"; ctx.lineWidth = 1.5 * s; ctx.beginPath(); ctx.arc(ex - 5.5 * s, hy - 3 * s, 5 * s, 0, 7); ctx.moveTo(ex + 10.5 * s, hy - 3 * s); ctx.arc(ex + 5.5 * s, hy - 3 * s, 5 * s, 0, 7); ctx.stroke(); }
    if (p.type === "cutout") line(ex - 6 * s, hy + 8 * s, ex + 6 * s, hy + 8 * s, "#6a4a2a", 2.5 * s);
    else if (p.type === "dodger" || (p.type === "mayor" && p.dash > 0)) { circle(ex, hy + 9 * s, 4 * s, "#5a1f1f"); circle(hx - d * 12 * s, hy - 9 * s, 3 * s, "#7fd6ff"); }
    else { ctx.strokeStyle = "#5a2a2a"; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.arc(ex, hy + 5 * s, 6 * s, 0.2, Math.PI - 0.2); ctx.stroke(); }
  }
  ctx.restore(); // lean
  if (p.state === "slapped") for (let i = 0; i < 4; i++) { const a = p.st * 8 + i * Math.PI / 2; starShape(hx + Math.cos(a) * 26 * s, g.hy - g.hr - 8 * s + Math.sin(a) * 8 * s, 7 * s, 3 * s); ctx.fillStyle = "#fff27a"; ctx.fill(); }
  if (p.type === "mayor" && p.sign) { rrect(x - 78 * s, g.top - 70 * s, 156 * s, 84 * s, 10 * s, "#fff2e0"); line(x, g.top + 14 * s, x, g.fy - 6 * s, "#7a5236", 6 * s); text("NO", x, g.top - 46 * s, 26 * s, "#c9383c", "center", 800); text("COMMENT", x, g.top - 16 * s, 22 * s, "#c9383c", "center", 800); }
  if (p.type === "ducker" && p.duck) text("LIMBO!", x, g.top - 30 * s, 16 * s, "#fff", "center", 800, 3);
  ctx.restore();
}

// ---------- BOOBOO and his arm
const BOO = {x: 640, rest() { return {x: this.x + 64, y: 640}; }, shoulder() { return {x: this.x + 40, y: 690}; }};
function drawBooboo(big = false, t = time) {
  const x = BOO.x, y = 700;
  const angry = G ? 0.5 + Math.min(G.rage, 100) / 200 : 0.7;
  ctx.save();
  // body
  rrect(x - 58, y - 18, 116, 80, 30, "#f4f0ea"); // tank top
  line(x - 40, y - 16, x - 30, y + 10, "#d9534f", 6);
  // head
  const red = G && G.stun > 0 ? "#b0a0ff" : `rgb(${235},${Math.round(130 - angry * 60)},${Math.round(110 - angry * 50)})`;
  circle(x, y - 52, 46, red);
  circle(x - 4, y - 98, 10, "#2b1d14"); // tuft
  // brows and eyes
  line(x - 30, y - 74, x - 8, y - 64, "#2b1d14", 7); line(x + 30, y - 74, x + 8, y - 64, "#2b1d14", 7);
  circle(x - 17, y - 56, 7, "#fff"); circle(x + 17, y - 56, 7, "#fff");
  const lx = G && hover ? clamp((hover.x - x) / 200, -1, 1) * 3 : 0, ly = -2;
  circle(x - 17 + lx, y - 56 + ly, 3.5, "#222"); circle(x + 17 + lx, y - 56 + ly, 3.5, "#222");
  // mouth: gritted teeth
  rrect(x - 18, y - 34, 36, 14, 6, "#fff"); line(x - 6, y - 34, x - 6, y - 20, "#c8c8c8", 1.5); line(x + 6, y - 34, x + 6, y - 20, "#c8c8c8", 1.5);
  ctx.strokeStyle = "#6a1f1f"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(x - 18, y - 34, 36, 14, 6); ctx.stroke();
  // steam when angry
  if (angry > 0.75 || (G && G.storm > 0)) for (let i = 0; i < 2; i++) { const k = ((t * 1.6 + i * 0.5) % 1); ctx.globalAlpha = 1 - k; circle(x + (i ? 42 : -42) + (i ? 1 : -1) * k * 14, y - 80 - k * 40, 7 + k * 10, "#fff"); ctx.globalAlpha = 1; }
  if (G && G.stun > 0) for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; starShape(x + Math.cos(a) * 50, y - 104 + Math.sin(a) * 10, 9, 4); ctx.fillStyle = "#fff27a"; ctx.fill(); }
  ctx.restore();
}
function handPos() { // current hand position and angle
  const sh = BOO.shoulder(), rest = BOO.rest();
  if (!G || !G.slap) { const hp = G && hover && !G.stun ? {x: lerp(rest.x, hover.x, 0.06), y: lerp(rest.y, hover.y, 0.06) + Math.sin(time * 4) * 3} : rest; return {...hp, a: Math.atan2(hp.y - sh.y, hp.x - sh.x), open: 0.6}; }
  const S = G.slap; let k;
  if (S.phase === "wind") { const u = S.t / S.dur; k = u < 0.3 ? -0.15 * (u / 0.3) : -0.15 + 1.15 * ease((u - 0.3) / 0.7); }
  else k = 1 - ease(Math.min(S.t / 0.2, 1));
  const back = {x: rest.x - 20, y: rest.y + 20};
  const from = k < 0 ? rest : back, kk = k < 0 ? -k / 0.15 : k;
  const x = k < 0 ? lerp(rest.x, back.x, kk) : lerp(back.x, S.x, kk), y = k < 0 ? lerp(rest.y, back.y, kk) : lerp(back.y, S.y, kk);
  void from; return {x, y, a: Math.atan2(S.y - sh.y, S.x - sh.x), open: 1};
}
function drawArm() {
  const sh = BOO.shoulder(), h = handPos(), gc = glove()[1];
  ctx.save();
  // rubbery arm: a quadratic curve that thins as it stretches
  const len = Math.hypot(h.x - sh.x, h.y - sh.y), w = clamp(26 - len / 40, 10, 24);
  ctx.strokeStyle = "#e9a07c"; ctx.lineWidth = w; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(sh.x, sh.y);
  ctx.quadraticCurveTo((sh.x + h.x) / 2 + 30, (sh.y + h.y) / 2 + 40, h.x, h.y); ctx.stroke();
  if (G && G.slap && G.slap.phase === "wind") for (let i = 1; i <= 3; i++) line(h.x - Math.cos(h.a) * (24 + i * 16), h.y - Math.sin(h.a) * (24 + i * 16) + (i - 2) * 10, h.x - Math.cos(h.a) * (40 + i * 22), h.y - Math.sin(h.a) * (40 + i * 22) + (i - 2) * 14, "rgba(255,255,255,0.5)", 3);
  drawHand(h.x, h.y, h.a + Math.PI / 2 * 0, 1.25, gc, h.open);
  ctx.restore();
}

// ---------- secret bubbles
function secretFor(type) {
  const own = [], any = [];
  SECRETS.forEach((s, i) => { if (s[0] === type) own.push(i); else if (s[0] === "any") any.push(i); });
  const fresh = own.filter(i => !save.found[i]), freshAny = any.filter(i => !save.found[i]);
  const pool = fresh.length && Math.random() < 0.7 ? fresh : freshAny.length && Math.random() < 0.8 ? freshAny : own.length && Math.random() < 0.5 ? own : any;
  return pool[Math.floor(Math.random() * pool.length)];
}
function popSecret(p, forced) {
  const g = geo(p), i = forced !== undefined ? forced : secretFor(p.type), isNew = !save.found[i];
  if (isNew) { save.found[i] = 1; G.newSecrets++; }
  const lines = wrapLines(SECRETS[i][1], 250, 18);
  const w = 280, h = 46 + lines.length * 23;
  const bx = clamp(p.x - w / 2, 12, W - w - 12);
  let by = clamp(g.hy - g.hr - h - 30, 70, 600);
  for (const b of G.bubbles) if (b.t < 2.6 && Math.abs(b.x - bx) < w && Math.abs(b.y - by) < h) by = Math.max(70, b.y - h - 8);
  G.bubbles.push({x: bx, y: by, w, h, lines, t: 0, isNew, px: p.x, py: g.hy - g.hr});
}
function drawBubbles(dt) {
  for (const b of G.bubbles) {
    b.t += dt; const k = Math.min(b.t / 0.18, 1), fade = b.t > 3.2 ? 1 - (b.t - 3.2) / 0.5 : 1;
    if (fade <= 0) continue;
    ctx.save(); ctx.globalAlpha = fade; const y = b.y - b.t * 6;
    ctx.translate(b.x + b.w / 2, y + b.h); ctx.scale(0.6 + 0.4 * ease(k), 0.6 + 0.4 * ease(k)); ctx.translate(-(b.x + b.w / 2), -(y + b.h));
    // little thought puffs down to the head
    for (let i = 1; i <= 2; i++) circle(lerp(b.x + b.w / 2, b.px, i / 3), lerp(y + b.h, b.py, i / 3), 9 - i * 2.5, "#fff");
    ctx.shadowColor = "rgba(0,0,0,0.3)"; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
    rrect(b.x, y, b.w, b.h, 20, "#fff"); ctx.shadowColor = "transparent";
    text(b.isNew ? "NEW SECRET!" : "SECRET", b.x + 16, y + 20, 14, b.isNew ? "#e0344a" : "#9a7ab8", "left", 800);
    b.lines.forEach((l, i) => text(l, b.x + 16, y + 44 + i * 23, 18, "#2b1d3a", "left", 600));
    ctx.restore();
  }
  G.bubbles = G.bubbles.filter(b => b.t < 3.7);
}

// ---------- effects
function pop(x, y, s, c = "#fff", size = 30) { G.fx.push({k: "text", x, y, s, c, size, t: 0, life: 0.9}); }
function burst(x, y, c) { for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; G.fx.push({k: "line", x, y, a, t: 0, life: 0.25, c}); } }
function drawFx(dt) {
  for (const f of G.fx) {
    f.t += dt; const u = f.t / f.life; if (u >= 1) continue;
    if (f.k === "text") { ctx.save(); ctx.globalAlpha = 1 - Math.max(0, u - 0.6) / 0.4; const sc = u < 0.15 ? 0.5 + u / 0.15 * 0.7 : 1.2 - Math.min(u, 0.3) * 0.6; ctx.translate(f.x, f.y - u * 50); ctx.scale(sc, sc); text(f.s, 0, 0, f.size, f.c, "center", 900, 6); ctx.restore(); }
    else if (f.k === "line") { const r0 = 20 + u * 50, r1 = r0 + 26 * (1 - u); line(f.x + Math.cos(f.a) * r0, f.y + Math.sin(f.a) * r0, f.x + Math.cos(f.a) * r1, f.y + Math.sin(f.a) * r1, f.c, 5 * (1 - u) + 1); }
    else if (f.k === "dot") { f.x += f.vx * dt; f.y += f.vy * dt; ctx.globalAlpha = 1 - u; circle(f.x, f.y, f.r * (1 - u * 0.5), f.c); ctx.globalAlpha = 1; }
  }
  G.fx = G.fx.filter(f => f.t < f.life);
}

// ---------- game rules
function buildQueue(L, r) {
  const q = [];
  for (const [t, n] of Object.entries(L.mix)) for (let i = 0; i < n; i++) q.push(t);
  for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; }
  // never open a level with an innocent or a decoy
  const k = q.findIndex(t => counts(t)); if (k > 0) [q[0], q[k]] = [q[k], q[0]];
  return q;
}
const ENDLESS_POOL = [[0, "walker"], [0, "jogger"], [8, "phone"], [16, "cutout"], [22, "dodger"], [30, "granny"], [38, "umbrella"], [48, "ducker"], [58, "helmet"], [68, "skater"], [80, "magician"], [95, "vip"]];
function newGame(mode, li) {
  const L = mode === "level" ? LEVELS[li] : {name: "Rush Hour", world: 3, rate: 1.4, seed: Date.now() % 100000};
  const r = rng(L.seed);
  G = {mode, li, L, r, people: [], fx: [], bubbles: [], queue: mode === "level" ? buildQueue(L, r) : [], spawnT: 0.6, slapsLeft: L.slaps || 0, slapsUsed: 0, contacts: 0,
    hits: 0, score: 0, combo: 0, bestCombo: 0, rage: 0, storm: 0, stun: 0, slap: null, innocent: false, over: false, result: null, t: 0, timer: 45, newSecrets: 0,
    shake: 0, paused: false, boss: null, cards: [], endT: 0, slow: 1};
  if (mode === "level") {
    for (const t of L.intro || []) if (!save.seen[t]) G.cards.push(t);
    if (L.boss) { G.boss = makePerson("mayor", 0.5, 1, r); G.people.push(G.boss); }
  }
  BOO.x = 640;
}
function spawn() {
  const r = G.r; let type;
  if (G.mode === "level") {
    if (G.queue.length) type = G.queue.shift();
    else if (G.L.boss) { G.queue = buildQueue(G.L, r); type = G.queue.shift(); }
    else return;
  } else {
    const pool = ENDLESS_POOL.filter(e => e[0] <= G.t).map(e => e[1]);
    type = pool[Math.floor(Math.random() * pool.length)];
  }
  const lane = G.L.boss ? pick(r, [0, 2, 2, 1]) : Math.floor(r() * 3), dir = r() < 0.5 ? 1 : -1;
  if (type === "vip") {
    const v = makePerson("vip", lane, dir, r), s = LANE_S[lane];
    G.people.push(makePerson("guard", lane, dir, r, {x: v.x + dir * 64 * s}), v, makePerson("guard", lane, dir, r, {x: v.x - dir * 64 * s}));
  } else G.people.push(makePerson(type, lane, dir, r));
}
function canSlap() { return G && !G.over && !G.paused && !G.cards.length && !G.slap && G.stun <= 0 && (G.storm > 0 || G.slapsLeft > 0 || G.mode === "endless"); }
function startSlap(x, y) {
  if (!canSlap()) return false;
  y = Math.min(y, 650);
  const sh = BOO.shoulder(), dist = Math.hypot(x - sh.x, y - sh.y);
  const storm = G.storm > 0;
  if (!storm && G.mode === "level") G.slapsLeft--;
  G.slap = {x, y, t: 0, dur: storm ? 0.06 : 0.13 + dist / 2600, phase: "wind", storm};
  SFX.whoosh();
  // nervous people see it coming
  for (const p of G.people) if ((p.type === "dodger" || (p.type === "mayor" && p.hp <= 5)) && p.state === "walk" && p.cool <= 0 && p.react < 0 && p.dash <= 0) {
    const g = geo(p); if (Math.abs(x - p.x) < 170 && y > g.hy - 80 && y < g.fy + 20) p.react = p.type === "mayor" ? 0.05 : 0.08;
  }
  return true;
}
function strike() {
  const S = G.slap; let target = null, where = 0;
  const order = [...G.people].sort((a, b) => b.lane - a.lane || (b.type === "guard") - (a.type === "guard"));
  for (const p of order) { if (!canHit(p) && !(p.type === "umbrella" && p.state === "walk")) continue; const h = hitTest(p, S.x, S.y); if (h) { target = p; where = h; break; } }
  G.shake = 0.12;
  if (!S.storm) G.slapsUsed++;
  if (!target) { pop(S.x, S.y, "WHIFF", "#cfc3e2", 26); SFX.whiff(); G.combo = 0; if (G.mode === "endless") G.timer -= 2; return; }
  const p = target, g = geo(p);
  const fail = (msg, c) => { pop(S.x, S.y - 20, msg, c, 32); G.combo = 0; };
  if (p.type === "umbrella" && p.shield) { fail("BONK!", "#ff8fb8"); SFX.bonk(); burst(S.x, S.y, "#ff8fb8"); if (G.mode === "endless") G.timer -= 1.5; return; }
  if (p.type === "mayor" && p.sign) { fail("NO COMMENT!", "#ff8fb8"); SFX.bonk(); return; }
  if (p.type === "cutout") { p.state = "flat"; p.st = 0; fail("CARDBOARD!", "#e0c08a"); SFX.card(); if (G.mode === "endless") G.timer -= 2; return; }
  if (p.type === "granny") { G.stun = 1.2; G.innocent = true; G.score = Math.max(0, G.score - 250); fail("HOW DARE YOU!", "#d6b3ff"); pop(p.x, g.hy - 60, "-250", "#ff6b6b", 26); SFX.ouch(); vibrate(120); G.shake = 0.3; if (G.mode === "endless") G.timer -= 4; return; }
  if (p.type === "guard") { G.stun = 1.0; G.score = Math.max(0, G.score - 100); fail("OOF!", "#ff6b6b"); SFX.ouch(); vibrate(100); G.shake = 0.3; if (G.mode === "endless") G.timer -= 2; return; }
  if (!S.storm) G.contacts++;
  burst(S.x, S.y, "#fff27a"); vibrate(35);
  if (p.type === "helmet" && p.helmet) { p.helmet = false; p.hp = 1; G.combo++; G.score += 50; pop(S.x, S.y - 20, "CLONK!", "#ffcc33", 32); SFX.clonk(); G.fx.push({k: "dot", x: p.x, y: g.hy - 10, vx: p.dir * 200, vy: -300, t: 0, life: 0.8, c: "#ffcc33", r: 16}); return; }
  G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo);
  const mult = 1 + Math.floor((G.combo - 1) / 3) * 0.5, val = Math.round(((where === 2 ? 150 : 100) + (p.type === "vip" ? 200 : 0) + (p.type === "mayor" ? 250 : 0)) * mult);
  G.score += val;
  if (!S.storm) G.rage = Math.min(100, G.rage + 20 + Math.min(G.combo, 5) * 3);
  if (G.mode === "endless") G.timer = Math.min(60, G.timer + 1.6);
  SFX.slap(G.combo); SFX.secret(G.combo); G.shake = 0.22;
  pop(S.x, S.y - 30, where === 2 ? "FACE SLAP!" : "SLAP!", where === 2 ? "#ffd23f" : "#fff", where === 2 ? 40 : 34);
  pop(p.x, g.hy - g.hr - 10, "+" + val, "#7dff9a", 24);
  if (G.combo >= 3) pop(BOO.x, 560, `COMBO x${G.combo}`, "#ff8f4f", 30);
  if (p.type === "mayor") {
    p.hp--; p.state = "stagger"; p.st = 0; p.timer = 1.4; p.sign = false;
    const pool = SECRETS.map((s, i) => [s, i]).filter(([s]) => s[0] === "mayor").map(([, i]) => i);
    popSecret(p, p.hp === 0 ? pool[pool.length - 1] : pool[(5 - p.hp) % (pool.length - 1)]);
    if (p.hp <= 0) { p.state = "slapped"; p.st = 0; p.spin = p.dir; G.hits = G.L.goal; }
    return;
  }
  p.state = "slapped"; p.st = 0; p.spin = S.x < p.x ? 1 : -1; G.hits++; save.total++;
  popSecret(p);
}
function stormNow() { if (!G || G.over || G.paused || G.cards.length || G.rage < 100 || G.storm > 0) return; G.rage = 0; G.storm = 4; SFX.storm(); pop(640, 300, "SLAP STORM!", "#ff4d5a", 64); vibrate(80); }

function remainingTargets() {
  let n = G.queue.filter(counts).length;
  for (const p of G.people) if (p.state === "walk" && counts(p.type) && p.type !== "mayor") n++;
  return n;
}
function update(dt) {
  if (!G || G.paused || G.cards.length) return;
  if (G.over) { G.endT += dt; for (const p of G.people) updatePerson(p, dt); return; }
  G.t += dt;
  G.slow = G.storm > 0 ? 0.35 : 1;
  const wdt = dt * G.slow;
  if (G.storm > 0) G.storm -= dt;
  if (G.stun > 0) G.stun -= dt;
  if (G.shake > 0) G.shake -= dt;
  if (hover && G.stun <= 0) BOO.x += clamp(clamp(hover.x - 60, 90, W - 150) - BOO.x, -320 * dt, 320 * dt);
  // spawning
  G.spawnT -= wdt;
  if (G.spawnT <= 0) {
    spawn();
    G.spawnT = G.mode === "endless" ? Math.max(0.42, 1.5 - G.t * 0.012) * (0.75 + Math.random() * 0.5) : G.L.rate * (0.75 + G.r() * 0.5);
  }
  for (const p of G.people) updatePerson(p, wdt);
  G.people = G.people.filter(p => p.type === "mayor" || (p.x > -140 && p.x < W + 140));
  if (G.boss) { // keep the mayor on stage
    const b = G.boss; if (b.state === "walk") { if (b.x < 160) b.dir = 1; if (b.x > W - 160) b.dir = -1; b.x = clamp(b.x, 150, W - 150); }
  }
  // slap animation
  if (G.slap) { const S = G.slap; S.t += dt; if (S.phase === "wind" && S.t >= S.dur) { strike(); S.phase = "back"; S.t = 0; } else if (S.phase === "back" && S.t >= (S.storm ? 0.06 : 0.2)) G.slap = null; }
  // end of round
  if (G.mode === "endless") { G.timer -= dt; if (G.timer <= 0) { G.timer = 0; finish(true); } return; }
  const noSlapLeft = G.slapsLeft <= 0 && !G.slap && G.storm <= 0 && G.rage < 100;
  if (G.L.boss) {
    if (G.boss.hp <= 0 && !G.slap) { G.overT = (G.overT || 0) + dt; if (G.overT > 1.2) finish(true); }
    else if (noSlapLeft) finish(false);
    return;
  }
  const rem = remainingTargets();
  if (G.hits + rem < G.L.goal && !G.slap) finish(false);
  else if (noSlapLeft || (!G.queue.length && rem === 0 && !G.slap && G.storm <= 0)) finish(G.hits >= G.L.goal);
}
function finish(win) {
  if (G.over) return;
  G.over = true; G.slap = null; G.storm = 0;
  const r = {win, stars: 0, bonus: 0, acc: G.slapsUsed ? G.contacts / G.slapsUsed : 1, newBest: false};
  if (G.mode === "level") {
    if (win) {
      r.bonus = G.slapsLeft * 150; G.score += r.bonus;
      r.stars = 1 + (r.acc >= 0.75 ? 1 : 0) + (r.acc >= 0.9 && !G.innocent ? 1 : 0);
      save.stars[G.li] = Math.max(starsFor(G.li), r.stars);
      if (G.score > (save.best[G.li] || 0)) { save.best[G.li] = G.score; r.newBest = true; }
      if (G.L.boss) save.campaign_done = true;
    }
  } else if (G.score > save.endless_best) { save.endless_best = G.score; r.newBest = true; }
  persist(); G.result = r;
  (win ? SFX.win : SFX.lose)();
}

// ---------- screens
let screen = null, time = 0;
function go(s, ...a) { screen = s; buttons = []; s.enter && s.enter(...a); }
const menuPeople = [];
function backdrop(world = 0) { ctx.drawImage(background(world), 0, 0); ctx.fillStyle = "rgba(25,15,40,0.55)"; ctx.fillRect(0, 0, W, H); }
function title(x, y, size) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.04);
  ctx.font = `900 ${size}px ${FONT}`; const w1 = ctx.measureText("Slap").width, w2 = ctx.measureText("BOOBOO").width, x0 = -(w1 + w2) / 2;
  text("Slap", x0, 0, size, "#fff2e0", "left", 900, 12); text("BOOBOO", x0 + w1, 0, size, "#ff4d5a", "left", 900, 12);
  ctx.restore();
}

const Menu = {
  draw() {
    buttons = []; backdrop(0);
    title(380, 140, 92); text("slap the secrets out of Gossipton", 380, 214, 26, COL.dim, "center", 600);
    // BOOBOO slapping a spinning head on loop
    const save_ = G; G = null; BOO.x = 380;
    const cyc = time % 1.6, k = cyc < 0.25 ? ease(cyc / 0.25) : cyc < 0.5 ? 1 : 1 - ease((cyc - 0.5) / 0.4);
    const hx = 540, hy = 440; circle(hx + (cyc > 0.25 && cyc < 0.8 ? 10 : 0), hy, 40, "#f2c7a5");
    if (cyc > 0.25 && cyc < 0.9) { text("x", hx - 6, hy - 8, 22, "#3a1a1a"); text("x", hx + 18, hy - 8, 22, "#3a1a1a"); ctx.globalAlpha = 0.7; drawHand(hx - 6, hy + 6, -Math.PI / 2, 0.6, "#e0344a"); ctx.globalAlpha = 1; } else { circle(hx - 10, hy - 6, 4, "#222"); circle(hx + 14, hy - 6, 4, "#222"); }
    ctx.save(); ctx.translate(0, 0); BOO.x = 360; ctx.translate(0, -20); drawBooboo(true);
    const sh = {x: 400, y: 670}, hp = {x: lerp(430, hx - 40, k), y: lerp(620, hy + 10, k)};
    ctx.strokeStyle = "#e9a07c"; ctx.lineWidth = 20; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(sh.x, sh.y); ctx.quadraticCurveTo((sh.x + hp.x) / 2 + 20, (sh.y + hp.y) / 2 + 30, hp.x, hp.y); ctx.stroke();
    drawHand(hp.x, hp.y, Math.atan2(hp.y - sh.y, hp.x - sh.x), 1.3, glove()[1], 1); ctx.restore();
    if (cyc > 0.25 && cyc < 1.4) { ctx.globalAlpha = Math.min(1, (1.4 - cyc) * 2); rrect(560, 300, 250, 62, 18, "#fff"); text("Still sleeps with a", 685, 320, 17, "#2b1d3a"); text("nightlight. And a teddy.", 685, 342, 17, "#2b1d3a"); ctx.globalAlpha = 1; }
    G = save_;
    // buttons
    const bx = 800, bw = 400;
    button("Play", bx, 200, bw, 84, () => { const s = !save.seen.intro; go(s ? Story : LevelSelect, "intro"); }, {primary: true, size: 36});
    button(save.campaign_done ? "Rush Hour" : "Rush Hour (beat the Mayor)", bx, 300, bw, 70, () => { newGame("endless"); go(Play); }, {disabled: !save.campaign_done, size: save.campaign_done ? 30 : 22});
    button(`Secret File  ${foundCount()}/${SECRETS.length}`, bx, 386, bw, 70, () => go(Files), {size: 26});
    const gl = GLOVES[save.glove % GLOVES.length];
    button(gloveOk(gl) ? `Glove: ${gl[0]}` : `${gl[0]}: expose ${gl[2]}`, bx, 472, bw, 62, () => { save.glove = (save.glove + 1) % GLOVES.length; persist(); SFX.click(); }, {size: 22, color: gloveOk(gl) ? gl[1] : "#9a8fb0"});
    button(save.sound ? "Sound: on" : "Sound: off", bx, 550, 192, 58, () => { save.sound = !save.sound; persist(); SFX.click(); }, {size: 22});
    button("Fullscreen", bx + 208, 550, 192, 58, toggleFullscreen, {size: 22});
    if (window.GAMES_HUB_URL) button("All games", bx + 100, 626, 200, 56, () => { location.href = window.GAMES_HUB_URL; }, {size: 22});
    text(`Secrets exposed: ${save.total}${save.endless_best ? "    Rush Hour best: " + save.endless_best : ""}`, 380, 252, 20, COL.dim, "center", 600);
    drawButtons();
  },
};

const Story = {
  enter(kind, world) { this.kind = kind; this.lines = kind === "intro" ? STORY.intro : kind === "ending" ? STORY.ending : [STORY.worlds[world]]; this.i = 0; this.t = 0; this.world = world || 0; },
  next() { this.i++; this.t = 0; SFX.click(); if (this.i >= this.lines.length) { if (this.kind === "intro") { save.seen.intro = 1; persist(); go(LevelSelect); } else if (this.kind === "ending") { save.seen.ending = 1; persist(); go(Menu); } else { save.seen["w" + this.world] = 1; persist(); this.then(); } } },
  draw(dt) {
    this.t += dt; buttons = []; backdrop(this.kind === "ending" ? 3 : this.world);
    panel(190, 170, 900, 360);
    if (this.kind !== "world") title(640, 92, 56); else text(SB_WORLDS[this.world], 640, 100, 54, "#fff2e0", "center", 900, 10);
    const s = this.lines[this.i] || "", n = Math.floor(this.t * 60);
    wrapText(s.slice(0, n), 640, 320, 780, 30, "#fff2e0", 1.4);
    text(`${this.i + 1} / ${this.lines.length}`, 640, 500, 18, COL.dim);
    button(this.i + 1 < this.lines.length ? "Next" : "Let's slap", 520, 560, 240, 70, () => n < s.length ? (this.t = 99) : this.next(), {primary: true});
    button("Skip", 1100, 640, 150, 54, () => { this.i = this.lines.length - 1; this.next(); }, {size: 22});
    drawButtons();
  },
};

const LevelSelect = {
  draw() {
    buttons = []; backdrop(0);
    text("Campaign", 640, 56, 48, "#fff2e0", "center", 900, 8);
    text(`Stars ${totalStars()} / ${LEVELS.length * 3}`, 1160, 56, 22, COL.accent, "center", 700);
    button("Back", 30, 28, 130, 56, () => go(Menu), {size: 22});
    for (let w = 0; w < 4; w++) {
      const y = 116 + w * 146;
      text(SB_WORLDS[w], 140, y + 54, 26, "#fff2e0", "center", 800, 6);
      for (let j = 0; j < 3; j++) {
        const i = w * 3 + j, L = LEVELS[i], ok = unlocked(i);
        button(String(i + 1), 280 + j * 330, y, 310, 112, () => startLevel(i), {sub: ok ? L.name : "Locked", stars: ok ? starsFor(i) : undefined, disabled: !ok});
      }
    }
    if (save.campaign_done) button("Ending", 30, 640, 130, 52, () => go(Story, "ending"), {size: 20});
    drawButtons();
  },
};
function startLevel(i) {
  const w = LEVELS[i].world;
  if (!save.seen["w" + w]) { go(Story, "world", w); Story.then = () => { newGame("level", i); go(Play); }; return; }
  newGame("level", i); go(Play);
}

const Files = {
  enter() { this.page = 0; },
  draw() {
    buttons = []; backdrop(2);
    text("The Secret File", 640, 56, 46, "#fff2e0", "center", 900, 8);
    text(`${foundCount()} of ${SECRETS.length} exposed`, 640, 100, 22, COL.accent);
    button("Back", 30, 28, 130, 56, () => go(Menu), {size: 22});
    const per = 12, pages = Math.ceil(SECRETS.length / per);
    for (let k = 0; k < per; k++) {
      const i = this.page * per + k; if (i >= SECRETS.length) break;
      const col = k % 2, row = Math.floor(k / 2), x = 70 + col * 580, y = 132 + row * 84;
      const ok = save.found[i], who = SECRETS[i][0] === "any" ? "Anyone" : (PEOPLE[SECRETS[i][0]] || {name: SECRETS[i][0]}).name;
      rrect(x, y, 560, 74, 18, ok ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.12)");
      text(`#${i + 1}  ${who}`, x + 18, y + 18, 14, ok ? "#9a7ab8" : "#8a7fa0", "left", 800);
      if (ok) { const ls = wrapLines(SECRETS[i][1], 520, 17); ls.slice(0, 2).forEach((l, j) => text(l, x + 18, y + 40 + j * 20, 17, "#2b1d3a", "left", 600)); }
      else text("???  slap more people to find it", x + 18, y + 46, 17, "#8a7fa0", "left", 600);
    }
    button("Prev", 460, 644, 160, 56, () => { this.page = (this.page + pages - 1) % pages; }, {size: 22});
    text(`${this.page + 1} / ${pages}`, 640, 672, 20, COL.dim);
    button("Next", 660, 644, 160, 56, () => { this.page = (this.page + 1) % pages; }, {size: 22});
    drawButtons();
  },
};

const Play = {
  overlay() { return G && (G.over || G.paused || G.cards.length); },
  draw(dt) {
    update(dt);
    buttons = [];
    ctx.save();
    if (G.shake > 0) ctx.translate((Math.random() - 0.5) * 14 * G.shake / 0.2, (Math.random() - 0.5) * 14 * G.shake / 0.2);
    ctx.drawImage(background(G.L.world), 0, 0);
    // people back to front
    const order = [...G.people].sort((a, b) => a.lane - b.lane || (a.type === "guard") - (b.type === "guard"));
    for (const p of order) drawPerson(p);
    // the hedge sits in front of the people, BOOBOO in front of the hedge
    drawBooboo(); drawArm();
    // aim marker
    if (hover && !this.overlay() && hover.y < 660 && !hitButton(hover)) { ctx.strokeStyle = canSlap() ? "rgba(255,255,255,0.75)" : "rgba(255,255,255,0.25)"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(hover.x, hover.y, 16, 0, 7); ctx.stroke(); circle(hover.x, hover.y, 3, "rgba(255,255,255,0.8)"); }
    drawFx(dt * (G.slow || 1));
    drawBubbles(dt);
    ctx.restore();
    if (G.storm > 0) { ctx.fillStyle = `rgba(255,60,80,${0.1 + 0.05 * Math.sin(time * 20)})`; ctx.fillRect(0, 0, W, H); }
    this.hud();
    if (G.cards.length) this.card();
    else if (G.paused) this.pause();
    else if (G.over && G.endT > 0.6) this.result();
    drawButtons();
  },
  hud() {
    rrect(12, 10, W - 24, 58, 22, "rgba(34,26,51,0.82)");
    text(G.mode === "level" ? `${G.li + 1}. ${G.L.name}` : "RUSH HOUR", 36, 39, 22, "#fff2e0", "left", 800);
    if (G.mode === "level") {
      // slaps left as small hands
      const n = G.slapsLeft, x0 = 300, sp = Math.min(22, 380 / Math.max(n, 1));
      for (let i = 0; i < Math.min(n, 20); i++) drawHand(x0 + i * sp, 39, -Math.PI / 2, 0.42, glove()[1], 0.8);
      if (n === 0) text("no slaps left", x0, 39, 18, "#ff8f8f", "left", 700);
      if (G.L.boss) { text("MAYOR", 790, 39, 18, COL.dim, "right", 800); for (let i = 0; i < 6; i++) circle(812 + i * 22, 39, 8, i < G.boss.hp ? "#ff4d5a" : "rgba(255,255,255,0.15)"); }
      else text(`EXPOSED ${G.hits} / ${G.L.goal}`, 860, 39, 24, G.hits >= G.L.goal ? COL.good : "#fff2e0", "center", 800);
    } else {
      const lo = G.timer < 10;
      text(`TIME ${Math.ceil(G.timer)}`, 640, 39, 28, lo ? "#ff6b6b" : "#fff2e0", "center", 900);
      text(`best ${save.endless_best}`, 330, 39, 18, COL.dim, "left", 600);
    }
    text(`${G.score}`, 1080, 39, 28, COL.accent, "right", 900);
    button("II", 1110, 16, 140, 46, () => { G.paused = true; SFX.click(); }, {size: 22});
    // rage meter + storm button
    const full = G.rage >= 100, bx = 1150, by = 610, r = 52;
    circle(bx, by, r + 6, "rgba(34,26,51,0.85)");
    ctx.strokeStyle = full ? "#ff4d5a" : "#ff8f4f"; ctx.lineWidth = 9; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(bx, by, r - 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * G.rage / 100); ctx.stroke();
    if (G.storm > 0) text(G.storm.toFixed(1), bx, by, 26, "#fff", "center", 900);
    else { text("STORM", bx, by - 6, full ? 20 + Math.sin(time * 10) * 2 : 18, full ? "#fff" : "#9a8fb0", "center", 900); text(full ? "ready!" : "rage", bx, by + 16, 14, full ? "#ff8f8f" : "#8a7fa0", "center", 700); }
    this.stormBtn = {x: bx - r, y: by - r, w: 2 * r, h: 2 * r};
    if (full && G.storm <= 0) text("Space / right-click", bx, by - r - 18, 14, "#ffd0d0", "center", 700, 4);
    if (G.mode === "level" && G.slapsLeft <= 0 && full && G.storm <= 0) text("Out of slaps! Unleash the SLAP STORM!", 640, 110, 26, "#ff8f8f", "center", 900, 6);
    if (G.combo >= 2) text(`combo x${G.combo}`, BOO.x, 560, 22, "#ffcf8a", "center", 900, 5);
    if (G.mode === "level" && G.li === 0 && G.t < 7 && !G.cards.length) text("Click or tap to slap. Your arm takes a moment, so aim ahead of people!", 640, 110, 24, "#fff", "center", 800, 6);
  },
  card() {
    const t = G.cards[0], info = PEOPLE[t];
    panel(340, 110, 600, 500);
    text("New face!", 640, 160, 26, COL.accent, "center", 800);
    text(info.name, 640, 205, 40, "#fff2e0", "center", 900);
    // a sample of the person
    const fake = makePerson(t === "vip" ? "vip" : t, 2, 1, rng(5)); fake.x = 640; fake.t = time; fake.lane = 2;
    ctx.save(); ctx.translate(0, -140); if (t === "vip") { const gd = makePerson("guard", 2, 1, rng(6)); gd.x = 560; gd.t = time; drawPerson(gd); gd.x = 720; drawPerson(gd); }
    if (t === "umbrella") { fake.shield = (time % 2) < 1.3; } if (t === "ducker") fake.duck = (time % 2) > 1.2; if (t === "magician") fake.spark = true; if (t === "mayor") { fake.lane = 2; fake.hp = 6; fake.sign = (time % 3) > 2; }
    drawPerson(fake); ctx.restore();
    wrapText(info.tip, 640, 492, 520, 22, "#f0e4ff", 1.35);
    button("Got it", 540, 542, 200, 56, () => { save.seen[t] = 1; persist(); G.cards.shift(); SFX.click(); }, {primary: true, size: 24});
  },
  pause() {
    ctx.fillStyle = "rgba(15,8,25,0.6)"; ctx.fillRect(0, 0, W, H); panel(440, 160, 400, 420);
    text("Paused", 640, 215, 40, "#fff2e0", "center", 900);
    button("Resume", 490, 260, 300, 64, () => { G.paused = false; }, {primary: true});
    button("Retry", 490, 336, 300, 60, () => retry(), {size: 26});
    button(G.mode === "level" ? "Levels" : "Menu", 490, 408, 300, 60, () => go(G.mode === "level" ? LevelSelect : Menu), {size: 26});
    button(save.sound ? "Sound: on" : "Sound: off", 490, 480, 300, 60, () => { save.sound = !save.sound; persist(); }, {size: 24});
  },
  result() {
    const r = G.result; ctx.fillStyle = "rgba(15,8,25,0.55)"; ctx.fillRect(0, 0, W, H); panel(390, 90, 500, 560);
    const endless = G.mode === "endless";
    text(endless ? "Rush Hour over!" : r.win ? (G.L.boss ? "MAYOR EXPOSED!" : "EXPOSED!") : "They got away...", 640, 150, 44, r.win ? "#fff2e0" : "#ff8f8f", "center", 900, 8);
    if (!endless && r.win) { ctx.save(); ctx.translate(640, 225); ctx.scale(1, 1); starRow(0, 0, r.stars, 62); ctx.restore(); }
    text(`${G.score}`, 640, 300, 56, COL.accent, "center", 900);
    text(r.newBest ? "NEW BEST!" : `best ${endless ? save.endless_best : save.best[G.li] || 0}`, 640, 342, 20, r.newBest ? COL.good : COL.dim, "center", 800);
    const lines = endless ? [`Secrets exposed: ${G.hits}`, `Best combo: ${G.bestCombo}`, `New secrets for the file: ${G.newSecrets}`]
      : [`Exposed ${G.hits} of ${G.L.goal}` + (r.bonus ? `   +${r.bonus} unused slaps` : ""), `Accuracy ${Math.round(r.acc * 100)}%   Best combo ${G.bestCombo}`, G.innocent ? "A grandma got slapped (no third star)" : `New secrets: ${G.newSecrets}`];
    lines.forEach((l, i) => text(l, 640, 384 + i * 30, 20, "#f0e4ff", "center", 600));
    if (!endless && !r.win) text("Tip: aim ahead of moving people.", 640, 474, 18, COL.dim, "center", 600);
    const y = 506;
    if (!endless && r.win && G.L.boss && !save.seen.ending) button("See the ending", 450, y, 380, 64, () => go(Story, "ending"), {primary: true});
    else if (!endless && r.win && G.li + 1 < LEVELS.length) button("Next level", 450, y, 380, 64, () => startLevel(G.li + 1), {primary: true});
    else button("Play again", 450, y, 380, 64, () => retry(), {primary: true});
    button("Retry", 450, 578, 180, 54, () => retry(), {size: 22});
    button(endless ? "Menu" : "Levels", 650, 578, 180, 54, () => go(endless ? Menu : LevelSelect), {size: 22});
  },
};
function retry() { newGame(G.mode, G.li); G.cards = []; go(Play); }

// ---------- input
function toggleFullscreen() { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } catch (e) {} }
cv.addEventListener("contextmenu", e => e.preventDefault());
cv.addEventListener("pointerdown", e => {
  e.preventDefault(); audio();
  const p = toGame(e); hover = p; pointerDown = true;
  if (e.button === 2) { if (screen === Play) stormNow(); return; }
  const b = hitButton(p);
  if (b) { pressed = b.label + b.x + b.y; return; }
  pressed = null;
  if (screen === Play && !Play.overlay()) {
    const sb = Play.stormBtn; if (sb && inside(p, sb)) { stormNow(); return; }
    if (e.pointerType !== "mouse") BOO.x = clamp(p.x - 60, 90, W - 150) * 0.4 + BOO.x * 0.6; // touch has no hover: shuffle toward the tap
    startSlap(p.x, p.y);
  } else if (screen === Story) Story.t >= 99 ? null : null;
});
cv.addEventListener("pointermove", e => { hover = toGame(e); });
addEventListener("pointerup", e => {
  if (!pointerDown) return; pointerDown = false;
  const p = toGame(e), b = hitButton(p);
  if (b && pressed === b.label + b.x + b.y) { SFX.click(); b.onClick(); }
  pressed = null;
});
addEventListener("keydown", e => {
  if (e.key === "f" || e.key === "F") toggleFullscreen();
  if (screen !== Play || !G) { if (e.key === "Escape" && screen !== Menu) go(Menu); return; }
  if (e.key === " ") { e.preventDefault(); stormNow(); }
  if (e.key === "r" || e.key === "R") retry();
  if (e.key === "Escape" || e.key === "p" || e.key === "P") { if (!G.over && !G.cards.length) G.paused = !G.paused; }
  if (e.key === "Enter" && G.cards.length) { save.seen[G.cards[0]] = 1; persist(); G.cards.shift(); }
});
addEventListener("blur", () => { if (screen === Play && G && !G.over) G.paused = true; });

// ---------- main loop
let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05); last = now; time += dt;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = "#140c1f"; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.setTransform(scale, 0, 0, scale, offX, offY);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  screen.draw(dt);
  ctx.restore();
  requestAnimationFrame(frame);
}
go(Menu); requestAnimationFrame(frame);

// for automated testing
window.SB = {get G() { return G; }, newGame, updatePerson, canHit, hitTest, counts, LANE_S, startSlap, stormNow, geo, go, Play, Menu, LevelSelect, Files, Story, update, save, BOO, set hover(v) { hover = v; }};
