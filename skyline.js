"use strict";

/* Manhattan at night from across the East River, in blues. */

// Landmark outlines as [height, half-width] steps, both as a share of the building's height
const EMPIRE_STATE = [[0, .17], [.12, .17], [.12, .135], [.28, .135], [.28, .1], [.68, .1], [.68, .08], [.75, .08], [.75, .06], [.8, .06], [.8, .036], [.86, .028], [.87, .008], [1, .002]];
const CHRYSLER = [[0, .15], [.18, .15], [.18, .115], [.34, .115], [.34, .085], [.68, .085], [.73, .08], [.78, .064], [.82, .044], [.86, .024], [.9, .009], [1, .001]];
const ONE_WTC = [[0, .1], [.08, .1], [.76, .062], [.78, .062], [.78, .02], [.795, .02], [.795, .005], [1, .001]];

function halfWidthAt(profile, level) {
  for (let i = 1; i < profile.length; i++) {
    const [h1, w1] = profile[i - 1];
    const [h2, w2] = profile[i];
    if (level <= h2 && h2 > h1) return w1 + ((w2 - w1) * (level - h1)) / (h2 - h1);
  }
  return 0;
}

function drawSkyline() {
  const ctx = cityCtx;
  const rnd = seeded(1931);
  const shore = height * 0.915; // where the city meets the river
  const tall = height * 0.3;
  const narrow = width < 700;
  ctx.clearRect(0, 0, width, height);

  const windows = (left, right, top, bottom, chance, strength) => {
    ctx.fillStyle = "#9CC9FF";
    for (let y = top; y < bottom - 3; y += 6) {
      for (let x = left; x < right - 1.5; x += 5) {
        if (rnd() < chance) {
          ctx.globalAlpha = strength * (0.35 + rnd() * 0.65);
          ctx.fillRect(x, y, 2, 3);
        }
      }
    }
    ctx.globalAlpha = 1;
  };

  // City glow behind the towers
  const glow = ctx.createLinearGradient(0, shore - tall * 1.1, 0, shore);
  glow.addColorStop(0, "rgb(56 120 230 / 0)");
  glow.addColorStop(1, "rgb(56 120 230 / .38)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, shore - tall * 1.1, width, tall * 1.1);

  // A row of flat-topped blocks, with setbacks, masts and rooftop water towers
  const row = (color, low, high, chance, strength) => {
    let x = -8;
    while (x < width) {
      const w = tall * (0.07 + rnd() * 0.12);
      const h = tall * (low + Math.pow(rnd(), 1.6) * (high - low));
      const top = shore - h;
      ctx.fillStyle = color;
      ctx.fillRect(x, top, w + 1, h);
      const roof = rnd();
      if (roof < 0.3) {
        ctx.fillRect(x + w * 0.2, top - h * 0.09, w * 0.6, h * 0.09 + 1);
      } else if (roof < 0.42) {
        ctx.fillRect(x + w / 2 - 0.75, top - h * 0.2, 1.5, h * 0.2);
      } else if (roof < 0.62) {
        const s = Math.max(5, tall * 0.028);
        const tx = x + w * 0.35;
        ctx.fillRect(tx, top - s * 1.5, s, s);
        ctx.fillRect(tx + 1, top - s * 0.6, 1, s * 0.6);
        ctx.fillRect(tx + s - 2, top - s * 0.6, 1, s * 0.6);
        ctx.beginPath();
        ctx.moveTo(tx - 1, top - s * 1.5);
        ctx.lineTo(tx + s / 2, top - s * 2.1);
        ctx.lineTo(tx + s + 1, top - s * 1.5);
        ctx.fill();
      }
      windows(x + 3, x + w - 2, top + 5, shore, chance, strength);
      x += w + (rnd() < 0.2 ? 3 : 0);
    }
  };

  const landmark = (profile, centre, size) => {
    const x = width * centre;
    const h = tall * size;
    ctx.beginPath();
    profile.forEach(([level, half]) => ctx.lineTo(x - half * h, shore - level * h));
    [...profile].reverse().forEach(([level, half]) => ctx.lineTo(x + half * h, shore - level * h));
    const face = ctx.createLinearGradient(0, shore - h, 0, shore);
    face.addColorStop(0, "#2C5DB4");
    face.addColorStop(1, "#0C2150");
    ctx.fillStyle = face;
    ctx.fill();
    return { x, h, y: (level) => shore - level * h };
  };
  const landmarkWindows = (b, profile, from, to, chance) => {
    for (let level = from; level < to; level += 6 / b.h) {
      const half = halfWidthAt(profile, level) * b.h - 2;
      windows(b.x - half, b.x + half, b.y(level), b.y(level) + 4, chance, 1);
    }
  };

  row("#0D2453", 0.25, 0.62, 0.2, 0.45);

  // One World Trade Center, with its long triangular facets
  const wtc = landmark(ONE_WTC, narrow ? 0.17 : 0.2, 1);
  landmarkWindows(wtc, ONE_WTC, 0.02, 0.74, 0.3);
  ctx.fillStyle = "rgb(156 201 255 / .2)";
  ctx.beginPath();
  ctx.moveTo(wtc.x - 0.1 * wtc.h, wtc.y(0.08));
  ctx.lineTo(wtc.x + 0.1 * wtc.h, wtc.y(0.08));
  ctx.lineTo(wtc.x, wtc.y(0.77));
  ctx.fill();

  // Empire State Building, crown lit for the night
  const empire = landmark(EMPIRE_STATE, narrow ? 0.52 : 0.53, 0.94);
  landmarkWindows(empire, EMPIRE_STATE, 0.02, 0.66, 0.42);
  const crown = ctx.createLinearGradient(0, empire.y(0.87), 0, empire.y(0.66));
  crown.addColorStop(0, "#EEF6FF");
  crown.addColorStop(1, "rgb(56 163 255 / .35)");
  ctx.fillStyle = crown;
  for (const [low, high, half] of [[0.68, 0.75, 0.08], [0.75, 0.8, 0.06], [0.8, 0.86, 0.03]]) {
    ctx.fillRect(empire.x - half * empire.h, empire.y(high), half * 2 * empire.h, (high - low) * empire.h);
  }

  // Chrysler Building, with its stacked lit arches
  const chrysler = landmark(CHRYSLER, narrow ? 0.84 : 0.72, 0.8);
  landmarkWindows(chrysler, CHRYSLER, 0.02, 0.66, 0.38);
  ctx.strokeStyle = "#D6ECFF";
  ctx.lineWidth = Math.max(1, chrysler.h * 0.007);
  for (const [level, r] of [[0.68, 0.07], [0.725, 0.058], [0.765, 0.044], [0.8, 0.03]]) {
    ctx.beginPath();
    ctx.ellipse(chrysler.x, chrysler.y(level), r * chrysler.h, r * 1.15 * chrysler.h, 0, Math.PI, 0);
    ctx.stroke();
  }

  // Beacons on the spires
  for (const b of [wtc, empire, chrysler]) {
    ctx.fillStyle = "#EEF6FF";
    ctx.shadowColor = "#7CC7FF";
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(b.x, b.y(1), 1.7, 0, 7);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  row("#06112E", 0.1, 0.34, 0.3, 0.9);

  // The river: the city upside down, broken into ripples
  const canvas = ctx.canvas;
  const scale = canvas.width / width;
  const city = document.createElement("canvas");
  city.width = canvas.width;
  city.height = canvas.height;
  city.getContext("2d").drawImage(canvas, 0, 0);
  ctx.fillStyle = "#07163A";
  ctx.fillRect(0, shore, width, height - shore);
  const depth = height - shore;
  for (let y = 0; y < depth; y += 2) {
    const source = shore - 2 - (y / depth) * tall * 0.95; // squashed so the towers fit
    const sway = Math.sin(y * 0.9) * (1 + y * 0.06);
    ctx.globalAlpha = 0.6 * (1 - (y / depth) * 0.6);
    ctx.drawImage(city, 0, source * scale, canvas.width, 2 * scale, sway, shore + y, width, 2);
  }
  ctx.globalAlpha = 1;

  drawBridge(ctx, shore + depth * 0.25, tall);
}

// The Brooklyn Bridge: two stone towers with twin arches, and a string of lights on the cables
function drawBridge(ctx, water, tall) {
  const left = width * 0.16;
  const right = width * 0.84;
  const span = right - left;
  const h = Math.min(span * 0.26, tall * 0.52);
  const deck = water - h * 0.36;
  const top = water - h;
  const w = h * 0.3;
  const stone = "#02050F";

  // Main cable: down from one tower, up to the next, and off both edges
  const cable = (x) => {
    if (x < left || x > right) {
      const out = (x < left ? left - x : x - right) / (span * 0.42);
      return top + (deck - top) * Math.min(1, out);
    }
    const t = ((x - left) / span) * 2 - 1;
    return deck - h * 0.06 - (deck - h * 0.06 - top) * t * t;
  };

  ctx.strokeStyle = "rgb(124 199 255 / .3)";
  ctx.lineWidth = 0.7;
  const gap = Math.max(7, span / 70);
  for (let x = left % gap; x < width; x += gap) {
    ctx.beginPath();
    ctx.moveTo(x, cable(x));
    ctx.lineTo(x, deck);
    ctx.stroke();
  }
  ctx.strokeStyle = "#4F86D6";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let x = 0; x <= width; x += 3) ctx.lineTo(x, cable(x));
  ctx.stroke();

  ctx.fillStyle = stone;
  ctx.fillRect(0, deck, width, Math.max(3, h * 0.06));

  for (const x of [left, right]) {
    const arch = w * 0.27;
    ctx.fillStyle = stone;
    ctx.strokeStyle = "rgb(124 199 255 / .45)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.rect(x - w / 2, top, w, water - top);
    for (const side of [-1, 1]) {
      // Pointed arch openings above the deck, cut out so the city shows through
      const cx = x + side * w * 0.21;
      const spring = top + h * 0.3;
      ctx.moveTo(cx - arch / 2, deck);
      ctx.lineTo(cx - arch / 2, spring);
      ctx.quadraticCurveTo(cx - arch / 2, spring - arch * 0.7, cx, spring - arch * 1.1);
      ctx.quadraticCurveTo(cx + arch / 2, spring - arch * 0.7, cx + arch / 2, spring);
      ctx.lineTo(cx + arch / 2, deck);
      ctx.closePath();
    }
    ctx.fill("evenodd");
    ctx.stroke();
    ctx.fillStyle = stone;
    ctx.fillRect(x - w * 0.56, top - h * 0.05, w * 1.12, h * 0.06);
    ctx.fillRect(x - w * 0.58, water - h * 0.12, w * 1.16, h * 0.12);
  }

  ctx.fillStyle = "#EEF6FF";
  ctx.shadowColor = "#7CC7FF";
  ctx.shadowBlur = 7;
  for (let x = left % gap; x < width; x += gap * 2) {
    ctx.beginPath();
    ctx.arc(x, cable(x), 1.25, 0, 7);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
}
