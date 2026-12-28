<script setup lang="ts">
/*
 * The last view of the page: a mountain range at night where every stroke is a line of code.
 * The lines drift past like wind while the mountains stand still, because each line takes its
 * brightness from the place it is in. The sun travels over the range and lights the side it is on.
 * Drawn only while it is on screen, and it stands still for people who ask for less motion.
 */
import { onBeforeUnmount, onMounted, ref } from "vue";

const canvas = ref<HTMLCanvasElement | null>(null);
const ACCENT = "#F0FE71"; // --accent
const ROW = 7;
const THICK = 3;
const CELL = 4;
const WRITE_MS = 1900;
const DAY_MS = 46000; // one trip of the sun
const FPS = 30;

interface Dash { row: number; x: number; w: number; pick: number; tone: number; speed: number }
interface Streak { x: number; y: number; at: number }

let dashes: Dash[] = [];
/** Per place: how bright a line is there (0 = sky), and where it sits compared with its peak. */
let light = new Float32Array(0);
let side = new Float32Array(0);
let peakX = new Float32Array(0);
let cols = 0;
let rows = 0;
let lap = 0;
let width = 0;
let height = 0;
let span = 0;
let started = 0;
let still = false;
let visible = false;
let frame = 0;
let last = 0;
let pointer: { x: number; y: number } | null = null;
let streak: Streak | null = null;
let stop = () => {};

/** Same number for the same seed, so the mountains keep their shape between visits. */
const rnd = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};
const smooth = (x: number, seed: number) => {
  const i = Math.floor(x);
  const f = x - i;
  return rnd(i + seed) + (rnd(i + 1 + seed) - rnd(i + seed)) * f * f * (3 - 2 * f);
};

// Peaks as [x, height, half width], from 0 to 1. Far range first, near range last.
const RANGES: { peaks: [number, number, number][]; light: number }[] = [
  { light: 0.24, peaks: [[0.02, 0.46, 0.2], [0.24, 0.52, 0.2], [0.47, 0.5, 0.18], [0.72, 0.8, 0.25], [0.97, 0.58, 0.2]] },
  { light: 0.46, peaks: [[0.1, 0.54, 0.2], [0.36, 0.38, 0.17], [0.6, 0.47, 0.17], [0.88, 0.54, 0.19]] },
  { light: 0.74, peaks: [[-0.02, 0.32, 0.2], [0.24, 0.25, 0.17], [0.5, 0.17, 0.2], [0.76, 0.3, 0.17], [1.02, 0.34, 0.17]] },
];

// Narrow screens show the right part of the range, so the peaks stay steep.
const toRange = (x: number) => (x + (span - width) * 0.86) / span;
const toScreen = (x: number) => x * span - (span - width) * 0.86;

function build() {
  span = Math.max(width, 900);
  rows = Math.ceil(height / ROW);
  cols = Math.ceil(width / CELL) + 1;
  light = new Float32Array(rows * cols);
  side = new Float32Array(rows * cols);
  peakX = new Float32Array(rows * cols);

  for (let r = 0; r < rows; r++) {
    const up = 1 - (r * ROW) / height;
    for (let c = 0; c < cols; c++) {
      const mid = toRange(c * CELL);
      for (let k = RANGES.length - 1; k >= 0; k--) {
        let top = 0;
        let peak = RANGES[k].peaks[0];
        for (const p of RANGES[k].peaks) {
          const h = p[1] * (1 - (Math.abs(mid - p[0]) / p[2]) * 0.8);
          if (h > top) {
            top = h;
            peak = p;
          }
        }
        top += (smooth(mid * 34, k * 90) - 0.5) * 0.07;
        if (up > top) continue;
        // Ribs down the slope break up the edge between the lit side and the dark side.
        const depth = top - up;
        const rib = (smooth(mid * 46 + depth * 9, k * 70 + 7) - 0.5) * 0.09;
        const i = r * cols + c;
        // Snow near the top, and fog in the valley where it sinks into the page.
        light[i] = Math.max(0.001, RANGES[k].light * (depth < 0.11 ? 1.25 : 1) * Math.min(1, Math.max(0, up - 0.02) / 0.24));
        side[i] = mid + rib > peak[0] ? 1 : -1;
        peakX[i] = peak[0];
        break;
      }
    }
  }

  // Every row is a loop of lines, a bit wider than the screen, so they can drift round and come back.
  lap = width + 80;
  dashes = [];
  for (let r = 0; r < rows; r++) {
    const speed = 7 + rnd(r * 5 + 3) * 9;
    for (let x = 0, c = 0; x < lap - 6; c++) {
      const w = Math.min(lap - x - 4, 5 + rnd(r * 211 + c) ** 2 * 26);
      dashes.push({ row: r, x, w, speed, pick: rnd(r * 31 + c * 17), tone: 0.75 + rnd(r * 97 + c * 3) * 0.4 });
      x += w + 4;
    }
  }
}

function draw(now: number) {
  frame = 0;
  const ctx = canvas.value?.getContext("2d");
  if (!ctx || !width) return;
  if (!still && now - last < 1000 / FPS - 3) return next();
  last = now;

  const t = still || !started ? 0 : now - started;
  const written = still ? 2 : started ? t / WRITE_MS : 0;
  const trip = (t / DAY_MS + 0.42) % 1;
  // Up from behind the big peak, across the right half, and down again: never behind the headline.
  // On a phone the headline fills the width, so there it stays below it.
  const sunX = 0.6 + trip * 0.44;
  const sun = { x: toScreen(sunX), y: height * (0.68 - Math.sin(Math.PI * trip) * (width < 700 ? 0.31 : 0.44)), r: Math.min(56, height * 0.105) };

  if (!streak && !still && t > 5000 && Math.random() < 0.004) {
    streak = { x: width * (0.45 + Math.random() * 0.4), y: ROW * Math.floor(2 + Math.random() * 7), at: now };
  }

  // Keep the sky behind the headline empty, so nothing runs through the words.
  const textEnd = width < 700 ? width * 0.68 : width * 0.42;

  ctx.clearRect(0, 0, width, height);
  for (const d of dashes) {
    const y = d.row * ROW;
    const x = ((d.x + (d.speed * t) / 1000) % lap) - 40;
    const mid = x + d.w / 2;
    if (mid < 0 || mid > width) continue;
    const age = written - (mid / width) * 0.62 - d.pick * 0.3;
    if (age < 0) continue;

    const i = d.row * cols + Math.round(mid / CELL);
    let color = "";
    if (light[i]) {
      const near = pointer && Math.hypot(mid - pointer.x, y - pointer.y) < 130 * d.pick ** 1.6;
      // Now and then a line is edited and lights up for a moment.
      const edited = !still && rnd(d.pick * 971 + d.row + Math.floor(t / 1400 + d.pick * 9)) < 0.004;
      const facing = Math.min(1, Math.max(0, 0.5 + side[i] * (sunX - peakX[i]) * 5));
      const shade = Math.round(Math.min(0.92, light[i] * d.tone * (0.32 + 0.68 * facing)) * 40) / 40;
      color = near || edited || age < 0.08 ? ACCENT : shade ? `rgba(255,255,255,${shade})` : "";
    } else if ((mid - sun.x) ** 2 + (y - sun.y) ** 2 < sun.r ** 2) {
      color = ACCENT;
    } else if (d.pick < 0.05 && mid > textEnd) {
      // Stars: the odd short line in the sky, blinking slowly.
      color = `rgba(255,255,255,${(0.1 + 0.16 * (0.5 + 0.5 * Math.sin(t / 900 + d.pick * 900))).toFixed(2)})`;
    }
    if (!color) continue;
    ctx.fillStyle = color;
    // A new line is typed out: it grows from the left.
    ctx.fillRect(x, y, d.w * Math.min(1, age / 0.05), THICK);
  }

  // A shooting star, made of three lines on their way down the rows.
  if (streak) {
    const p = (now - streak.at) / 900;
    if (p > 1) streak = null;
    else
      for (let k = 0; k < 3; k++) {
        const row = Math.floor(streak.y / ROW + p * 9) - k;
        ctx.fillStyle = `rgba(240,254,113,${(Math.sin(Math.PI * p) * (1 - k * 0.3)).toFixed(2)})`;
        ctx.fillRect(streak.x + row * 26, row * ROW, 24 - k * 5, THICK);
      }
  }
  next();
}
const next = () => {
  if (!frame && visible && !still) frame = requestAnimationFrame(draw);
};
/** One picture now, also when nothing is moving. */
const once = () => {
  if (!frame) frame = requestAnimationFrame(draw);
};

onMounted(() => {
  const el = canvas.value!;
  still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const size = new ResizeObserver(() => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    width = el.clientWidth;
    height = el.clientHeight;
    el.width = width * dpr;
    el.height = height * dpr;
    el.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
    once();
  });
  size.observe(el);

  const seen = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (entry.intersectionRatio >= 0.3) started ||= performance.now();
      next();
    },
    { threshold: [0, 0.3] }
  );
  seen.observe(el);

  // The text lies on top of the canvas, so listen on the scene around both. Mouse only: a finger is scrolling.
  const scene = el.parentElement!;
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const box = el.getBoundingClientRect();
    pointer = { x: e.clientX - box.left, y: e.clientY - box.top };
    if (still) once();
  };
  const leave = () => {
    pointer = null;
    if (still) once();
  };
  scene.addEventListener("pointermove", move);
  scene.addEventListener("pointerleave", leave);

  stop = () => {
    visible = false;
    size.disconnect();
    seen.disconnect();
    scene.removeEventListener("pointermove", move);
    scene.removeEventListener("pointerleave", leave);
    cancelAnimationFrame(frame);
  };
});
onBeforeUnmount(() => stop());
</script>

<template>
  <canvas ref="canvas" class="site-footer__range" aria-hidden="true"></canvas>
</template>
