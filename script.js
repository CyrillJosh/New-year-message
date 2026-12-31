"use strict";

/* ---------- Settings you can change ---------- */
const SETTINGS = {
  name: "Anj",
  from: "", // your name, if you want to sign the letter
};
// The message itself is in index.html.
/* --------------------------------------------- */

const $ = (id) => document.getElementById(id);
const wait = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));

// Animate an element and keep it where it ends up
function move(el, keyframes, seconds, easing = "ease-in-out") {
  return el.animate(keyframes, { duration: seconds * 1000, easing, fill: "forwards" }).finished;
}

async function countDown() {
  for (const number of [3, 2, 1]) {
    $("count").textContent = number;
    await move($("count"), [
      { opacity: 0, transform: "scale(1.5)" },
      { opacity: 1, transform: "scale(1)", offset: 0.25 },
      { opacity: 1, transform: "scale(.96)", offset: 0.7 },
      { opacity: 0, transform: "scale(.7)" },
    ], 1, "linear");
  }
  $("count").hidden = true;
}

async function showFireworks() {
  for (let i = 0; i < 5; i++) launch(i * 0.35);
  nextLaunch = 2;
  fireworks.every = 0.55;
  await wait(4.2);
  fireworks.every = 0;
  await wait(0.9); // let the sky clear a little
}

// The last firework opens as a peony, and the real flower grows out of its heart
async function bloomPeony() {
  const flower = $("peony");
  flower.style.visibility = "hidden";
  flower.hidden = false;
  const box = flower.getBoundingClientRect();
  const burst = launchFinale(box.left + box.width / 2, box.top + box.height / 2, box.width * 0.5);
  await Promise.race([burst, wait(3)]); // never get stuck if the phone drops frames
  await wait(0.7);
  flower.classList.add("blooming");
  flower.style.visibility = "";
  await wait(4.4);
}

// The peony settles on the tip of the flap and seals the envelope
async function sealEnvelope() {
  $("envelope").hidden = false;
  const seal = $("seal");
  seal.style.visibility = "hidden";

  const from = $("peony").getBoundingClientRect();
  const to = seal.getBoundingClientRect();
  const x = to.left + to.width / 2 - (from.left + from.width / 2);
  const y = to.top + to.height / 2 - (from.top + from.height / 2);
  const size = to.width / from.width;
  move($("envelope"), [{ opacity: 0 }, { opacity: 1 }], 1);
  await move($("peony"), [
    { transform: "none" },
    { transform: `translate(${x}px, ${y}px) scale(${size * 1.15})`, offset: 0.8 },
    { transform: `translate(${x}px, ${y}px) scale(${size})` },
  ], 1.9);
  seal.style.visibility = "";
  $("peony").hidden = true;
  await wait(1.8);
}

// The flap lifts, taking the peony with it, and the letter rises out
async function openEnvelope() {
  const flap = document.querySelector(".flap");
  // A flat fold rather than a 3D turn, which Safari draws lopsided
  await move(flap, [{ transform: "scaleY(1)" }, { transform: "scaleY(0)" }], 0.5, "ease-in");
  $("seal").style.visibility = "hidden"; // now on the far side of the flap
  await move(flap, [{ transform: "scaleY(0)" }, { transform: "scaleY(-1)" }], 0.6, "ease-out");
  flap.style.zIndex = 0; // now behind the letter
  await move(document.querySelector(".paper"), [
    { transform: "none" },
    { transform: "translateY(-62%)" },
  ], 0.9, "ease-out");
}

function showMessage() {
  const letter = document.querySelector(".letter");
  $("message").hidden = false;
  scrollTo(0, 0);
  $("message").classList.add("revealed");
  $("message").querySelector("h1").focus({ preventScroll: true });
  if (reducedMotion) {
    $("stage").hidden = true;
    return;
  }
  move($("envelope"), [
    { opacity: 1, transform: "none" },
    { opacity: 0, transform: "translateY(45vh)" },
  ], 0.9, "ease-in").then(() => ($("stage").hidden = true));
  move(letter, [
    { opacity: 0, transform: "translateY(-8vh) scale(.55)" },
    { opacity: 1, offset: 0.35 },
    { opacity: 1, transform: "none" },
  ], 1.1, "cubic-bezier(.2, .7, .2, 1)");
  fireworks.every = 1.8; // a quieter show behind the letter
}

// For anyone whose device asks for less motion: the same story as still pictures
async function playStill() {
  for (const number of [3, 2, 1]) {
    $("count").textContent = number;
    await wait(1);
  }
  $("count").hidden = true;
  $("peony").hidden = false;
  await wait(2.5);
  $("peony").hidden = true;
  $("envelope").hidden = false;
  await wait(2.5);
  showMessage();
}

async function play() {
  await countDown();
  await showFireworks();
  await bloomPeony();
  await sealEnvelope();
  await openEnvelope();
  showMessage();
}

/* ---------- Start ---------- */
document.querySelectorAll("[data-name]").forEach((el) => (el.textContent = SETTINGS.name));
document.title = `Happy New Year, ${SETTINGS.name}`;
if (SETTINGS.from) {
  $("from").textContent = SETTINGS.from;
  $("from").hidden = false;
}
document.querySelectorAll(".line").forEach((el, i) => el.style.setProperty("--i", i));
const peony = buildPeony();
$("peony").innerHTML = peony.layered;
for (const id of ["seal", "letter-peony"]) $(id).innerHTML = peony.whole;
$("message").hidden = true;

// Wait until the page is actually on screen, so nothing is missed in a background tab
const start = () => (reducedMotion ? playStill() : play());
if (document.hidden) {
  document.addEventListener("visibilitychange", start, { once: true });
} else {
  start();
}
