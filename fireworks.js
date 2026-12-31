"use strict";

/* The night sky: stars and fireworks. The city is in skyline.js. */

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const random = (min, max) => min + Math.random() * (max - min);

let width, height;
const [starsCtx, fireCtx, cityCtx] = ["stars", "fireworks", "skyline"].map((id) =>
  document.getElementById(id).getContext("2d")
);

function resize() {
  const box = starsCtx.canvas.getBoundingClientRect();
  if (box.width === width && box.height === height) return;
  width = box.width;
  height = box.height;
  const scale = Math.min(devicePixelRatio || 1, 2);
  for (const ctx of [starsCtx, fireCtx, cityCtx]) {
    ctx.canvas.width = Math.round(width * scale);
    ctx.canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }
  drawStars();
  drawSkyline();
}

function drawStars() {
  const rnd = seeded(2027);
  const count = Math.min(260, (width * height) / 4500);
  for (let i = 0; i < count; i++) {
    starsCtx.globalAlpha = 0.2 + rnd() * 0.7;
    starsCtx.fillStyle = rnd() < 0.3 ? "#7CC7FF" : "#EEF6FF";
    starsCtx.beginPath();
    starsCtx.arc(rnd() * width, rnd() * height * 0.8, 0.4 + rnd() * 0.9, 0, 7);
    starsCtx.fill();
  }
}

/* ---------- Fireworks ---------- */
const GRAVITY = 26;
const pick = (list) => list[Math.floor(Math.random() * list.length)];

const fireworks = {
  every: 0, // average seconds between launches; 0 = none
};
let rockets = [];
let sparks = [];
let blooms = []; // the soft petal glow inside each burst
let side = 0;
let nextLaunch = 0;
let lastFrame = 0;

function launch(delay = 0) {
  side = 1 - side; // alternate left and right so the flowers have room
  rockets.push({
    delay,
    x: width * (side ? random(0.18, 0.44) : random(0.56, 0.82)),
    y: height * 0.88,
    targetY: height * random(0.12, 0.48),
    speed: height * random(0.7, 0.95),
    size: random(0.75, 1.15),
  });
}

// Rings of petals in each burst, outermost first: size, petals, share of the sparks, colours
const BURST_RINGS = [
  { size: 1, petals: 6, share: 0.36, colors: ["#2F6BFF", "#38A3FF"] },
  { size: 0.74, petals: 6, share: 0.28, colors: ["#38A3FF", "#7CC7FF"] },
  { size: 0.48, petals: 5, share: 0.2, colors: ["#7CC7FF", "#D6ECFF"] },
  { size: 0.18, petals: 0, share: 0.16, colors: ["#D6ECFF", "#EEF6FF"] }, // the heart
];

// Round petal tips with a sharp dip between neighbours
const petalEdge = (angle, petals) => 0.66 + 0.34 * Math.pow(Math.abs(Math.sin((angle * petals) / 2)), 0.6);

// Every spark flies straight out, so the peony keeps its shape as it opens
function explode(rocket) {
  const finale = rocket.finale;
  const reach = finale ? finale.radius : Math.min(230, Math.max(125, width * 0.17)) * rocket.size;
  const total = (width < 700 ? 170 : 240) * (finale ? 1.7 : 1);
  const room = (width < 700 ? 1000 : 1900) - sparks.length; // keeps phones smooth
  const keep = finale ? 1 : Math.min(1, room / total);
  const turn = random(0, Math.PI * 2);
  const tilt = finale ? 1 : random(0.82, 1);
  const gravity = finale ? 0 : GRAVITY;

  blooms.push({ x: rocket.x, y: rocket.y, r: 0, vr: reach * 1.7, vy: 0, turn, tilt, gravity, age: 0, life: finale ? 3 : 2.3 });

  BURST_RINGS.forEach((ring, n) => {
    const count = Math.round(total * ring.share);
    for (let i = 0; i < count; i++) {
      if (Math.random() > keep) continue;
      const a = (i / count) * Math.PI * 2;
      let r = ring.size;
      if (ring.petals) {
        r *= petalEdge(a, ring.petals) * random(0.98, 1.02);
      } else {
        r *= Math.sqrt(Math.random());
      }
      const angle = a + turn + n * 0.55;
      const speed = reach * r * 1.7; // drag brings it to rest at reach * r
      sparks.push({
        x: rocket.x, y: rocket.y,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed * tilt,
        life: finale ? random(2.6, 3.4) : random(2, 2.6), age: 0, gravity,
        color: pick(ring.colors),
      });
    }
  });
  if (finale) finale.opened();
}

// One last peony firework, sent to an exact spot. Resolves at the moment it bursts.
function launchFinale(x, y, radius) {
  return new Promise((opened) => {
    rockets = [{ delay: 0, x, y: height * 0.88, targetY: y, speed: height * 0.7, size: 1, finale: { radius, opened } }];
  });
}

// Fill the petals behind the sparks, moving exactly as the sparks do
function drawBloom(b) {
  const fade = 1 - b.age / b.life;
  fireCtx.save();
  fireCtx.translate(b.x, b.y);
  fireCtx.scale(1, b.tilt);
  BURST_RINGS.forEach((ring, n) => {
    if (!ring.petals) return;
    const size = Math.max(1, b.r * ring.size);
    const glow = fireCtx.createRadialGradient(0, 0, size * 0.25, 0, 0, size);
    glow.addColorStop(0, "rgb(20 60 170 / 0)");
    glow.addColorStop(1, ring.colors[1]);
    fireCtx.fillStyle = glow;
    fireCtx.globalAlpha = 0.42 * Math.pow(fade, 0.8);
    fireCtx.beginPath();
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * Math.PI * 2;
      const r = size * petalEdge(a, ring.petals);
      const angle = a + b.turn + n * 0.55;
      fireCtx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
    }
    fireCtx.fill();
  });
  fireCtx.restore();
}

function streak(x1, y1, x2, y2) {
  fireCtx.beginPath();
  fireCtx.moveTo(x1, y1);
  fireCtx.lineTo(x2, y2);
  fireCtx.stroke();
}

function frame(now) {
  requestAnimationFrame(frame); // browsers pause this while the tab is hidden
  const dt = Math.min((now - lastFrame) / 1000, 0.1);
  lastFrame = now;

  if (fireworks.every && (nextLaunch -= dt) <= 0) {
    launch();
    nextLaunch = fireworks.every * random(0.6, 1.4);
  }

  fireCtx.clearRect(0, 0, width, height);
  fireCtx.globalCompositeOperation = "lighter";
  fireCtx.lineCap = "round";
  fireCtx.strokeStyle = "#D6ECFF";
  fireCtx.lineWidth = 1.6;
  fireCtx.globalAlpha = 0.7;
  rockets = rockets.filter((r) => {
    if ((r.delay -= dt) > 0) return true;
    r.y -= r.speed * dt;
    if (r.y <= r.targetY) {
      r.y = r.targetY; // a slow phone can overshoot
      explode(r);
      return false;
    }
    streak(r.x, r.y, r.x, r.y + 16);
    return true;
  });

  const drag = Math.exp(-1.7 * dt);
  sparks = sparks.filter((s) => (s.age += dt) < s.life);
  blooms = blooms.filter((b) => (b.age += dt) < b.life);
  for (const b of blooms) {
    b.vr *= drag;
    b.r += b.vr * dt;
    b.vy = (b.vy + b.gravity * dt) * drag;
    b.y += b.vy * dt;
    drawBloom(b);
  }

  for (const s of sparks) {
    s.vy += s.gravity * dt;
    s.vx *= drag;
    s.vy *= drag;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    const left = 1 - s.age / s.life;
    fireCtx.globalAlpha = Math.min(1, left * 2.2) * (left < 0.4 ? random(0.4, 1) : 1);
    fireCtx.strokeStyle = s.color;
    fireCtx.lineWidth = 1.5 + left * 1.6;
    // Short tails keep the petals crisp
    streak(s.x, s.y, s.x - s.vx * 0.03, s.y - s.vy * 0.03);
  }
  fireCtx.globalAlpha = 1;
}

resize();
addEventListener("resize", resize);
if (!reducedMotion) {
  requestAnimationFrame((now) => {
    lastFrame = now;
    frame(now);
  });
}
