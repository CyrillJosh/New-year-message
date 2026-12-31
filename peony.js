"use strict";

/* Draws a peony in blues as an SVG: broad rounded outer petals, a cupped heart, a tuft of stamens. */

// Repeatable random numbers, so the drawing is the same every time
function seeded(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

// Open petals, outermost first: length, how many, half-width in radians, colours from base to tip
const OPEN_PETALS = [
  { length: 102, petals: 6, spread: 0.72, colors: ["#1C4FB8", "#5C9DF0", "#B4D9FF"] },
  { length: 90, petals: 6, spread: 0.7, colors: ["#1A4AB0", "#69A8F4", "#CFE7FF"] },
  { length: 76, petals: 5, spread: 0.8, colors: ["#17439F", "#5698EE", "#D9ECFF"] },
];
// Cupped petals curling around the heart: outer radius, how many, colours from heart to rim
const CUPPED_PETALS = [
  { radius: 60, petals: 5, colors: ["#1D50B8", "#4A8DE8", "#C6E2FF"] },
  { radius: 47, petals: 5, colors: ["#163F9C", "#3B7DDE", "#BBDCFF"] },
  { radius: 35, petals: 4, colors: ["#0F2F7E", "#2C68CC", "#ADD5FF"] },
];

const polar = (r, a) => `${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`;

// A wide, softly waved petal with a shallow notch in its edge
function openPetal(length, spread, rnd) {
  const phase = rnd() * 6;
  const notch = (rnd() - 0.5) * 0.7;
  const points = [];
  for (let i = 0; i <= 48; i++) {
    const t = (i / 48) * 2 - 1; // -1 to 1 across the petal
    const rounded = Math.pow(1 - Math.pow(Math.abs(t), 2.6), 0.5);
    const wave = 1 + 0.022 * Math.sin(t * 6 + phase) + 0.008 * Math.sin(t * 15 + phase);
    const dip = 1 - 0.07 * Math.exp(-Math.pow((t - notch) / 0.12, 2));
    points.push(polar(length * rounded * wave * dip, t * spread));
  }
  return `M0 0L${points.join("L")}Z`;
}

// A crescent that hugs the heart
function cuppedPetal(radius, rnd) {
  const spread = 1.0;
  const phase = rnd() * 6;
  const outer = [];
  const inner = [];
  for (let i = 0; i <= 36; i++) {
    const t = (i / 36) * 2 - 1;
    const body = Math.pow(1 - Math.pow(Math.abs(t), 2.4), 0.6);
    const middle = radius * 0.72;
    outer.push(polar(middle + radius * 0.3 * body * (1 + 0.05 * Math.sin(t * 7 + phase)), t * spread));
    inner.push(polar(middle - radius * 0.2 * body * (1 + 0.16 * Math.sin(t * 8 + phase)), t * spread));
  }
  return `M${outer.join("L")}L${inner.reverse().join("L")}Z`;
}

function buildPeony() {
  const rnd = seeded(77);
  let defs = "";
  const layers = []; // back to front
  const petal = (angle, art) => `<g transform="rotate(${angle.toFixed(1)})">${art}</g>`;
  const gradient = (id, r, stops, colors) =>
    `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${r}">${stops
      .map((offset, i) => `<stop offset="${offset}" stop-color="${colors[i]}"/>`)
      .join("")}</radialGradient>`;

  // Leaves peeking out from behind
  let leaves = "";
  for (const angle of [112, 140, 236]) {
    leaves += petal(angle, `<path d="M0 0C-32 -50 -26 -90 0 -110C26 -90 32 -50 0 0Z" fill="#123E8C"/>
      <path d="M0 0V-104" stroke="#4C8CE0" fill="none"/>`);
  }
  layers.push(leaves);

  OPEN_PETALS.forEach((layer, n) => {
    defs += gradient(`open${n}`, layer.length, [0.3, 0.68, 1], layer.colors);
    let ring = "";
    const offset = 20 + n * 34;
    for (let i = 0; i < layer.petals; i++) {
      const angle = offset + (i * 360) / layer.petals + (rnd() - 0.5) * 16;
      const length = layer.length * (0.93 + rnd() * 0.1);
      const d = openPetal(length, layer.spread, rnd);
      const veins = [-0.62, -0.4, -0.2, 0, 0.2, 0.4, 0.62]
        .map((v) => `M${polar(length * 0.4, v * layer.spread * 0.8)}L${polar(length * (0.88 - Math.abs(v) * 0.15), v * layer.spread)}`)
        .join("");
      // The larger dark copy underneath reads as a soft shadow
      ring += petal(angle, `<path d="${d}" fill="#06153F" opacity=".22" transform="scale(1.04)"/>
        <path d="${d}" fill="url(#open${n})" stroke="#EAF5FF" stroke-opacity=".6" stroke-width=".6"/>
        <path d="${veins}" fill="none" stroke="#F2F9FF" stroke-opacity=".2" stroke-width=".7"/>`);
    }
    layers.push(ring);
  });

  // The hollow of the cup
  defs += gradient("hollow", 50, [0, 0.6, 1], ["#0A2262", "#143C96", "#2A64C8"]);
  const hollow = `<circle r="48" fill="url(#hollow)"/>`;

  CUPPED_PETALS.forEach((layer, n) => {
    defs += gradient(`cup${n}`, layer.radius * 1.02, [0.45, 0.76, 1], layer.colors);
    let ring = n === 0 ? hollow : "";
    for (let i = 0; i < layer.petals; i++) {
      const angle = n * 41 + (i * 360) / layer.petals + (rnd() - 0.5) * 18;
      const d = cuppedPetal(layer.radius * (0.95 + rnd() * 0.1), rnd);
      ring += petal(angle, `<path d="${d}" fill="#06153F" opacity=".25" transform="scale(1.05)"/>
        <path d="${d}" fill="url(#cup${n})" stroke="#EAF5FF" stroke-opacity=".6" stroke-width=".6"/>`);
    }
    layers.push(ring);
  });

  // Stamens
  let stamens = "";
  for (let i = 0; i < 46; i++) {
    const a = i * 2.4; // golden angle, so they spread evenly
    const r = 2.5 * Math.sqrt(i);
    const [x, y] = polar(r, a).split(" ");
    stamens += `<path d="M0 0L${x} ${y}" stroke="#7CC7FF" stroke-width=".5"/><circle cx="${x}" cy="${y}" r="1.35" fill="${i % 3 ? "#EEF6FF" : "#A9D4FF"}"/>`;
  }
  layers.push(`<circle r="21" fill="#0D2B74"/>${stamens}`);

  // Shared colours sit in their own SVG so every copy of the flower can use them
  document.body.insertAdjacentHTML(
    "beforeend",
    `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${defs}</defs></svg>`
  );
  const svg = (art, attributes = "") => `<svg class="peony" viewBox="-112 -112 224 224" ${attributes}>${art}</svg>`;
  return {
    whole: svg(layers.join("")),
    // One picture per layer, so a phone only has to grow a few images as it blooms
    layered: layers.map((art, i) => svg(art, `style="--layer:${layers.length - 1 - i}"`)).join(""),
  };
}
