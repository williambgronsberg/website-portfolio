<script setup lang="ts">
/*
 * The last view of the page: a mountain range at night where every stroke is a line of code.
 * Lines are written in yellow from left to right the first time it scrolls into view,
 * then settle into grey. The ones near the pointer light up again.
 */
import { onBeforeUnmount, onMounted, ref } from "vue";

const canvas = ref<HTMLCanvasElement | null>(null);
const ACCENT = "#F0FE71"; // --accent
const ROW = 7;
const THICK = 3;
const WRITE_MS = 1900;

interface Dash { x: number; y: number; w: number; shade: number; sun: boolean; born: number; pick: number }

let dashes: Dash[] = [];
let width = 0;
let height = 0;
let started = 0;
let done = false;
let frame = 0;
let pointer: { x: number; y: number } | null = null;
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
  { light: 0.2, peaks: [[0.02, 0.5, 0.2], [0.24, 0.6, 0.2], [0.47, 0.54, 0.18], [0.72, 0.84, 0.25], [0.97, 0.62, 0.2]] },
  { light: 0.44, peaks: [[0.1, 0.62, 0.2], [0.36, 0.4, 0.17], [0.6, 0.5, 0.17], [0.88, 0.58, 0.19]] },
  { light: 0.72, peaks: [[-0.02, 0.34, 0.2], [0.24, 0.27, 0.17], [0.5, 0.17, 0.2], [0.76, 0.32, 0.17], [1.02, 0.36, 0.17]] },
];

function build() {
  dashes = [];
  const rows = Math.floor(height / ROW);
  // Narrow screens show the right part of the range, so the peaks stay steep and the sun stays in.
  const span = Math.max(width, 900);
  const toRange = (x: number) => (x + (span - width) * 0.86) / span;
  const sun = { x: 0.83, y: height * 0.3, r: Math.min(58, height * 0.1) };

  for (let r = 0; r < rows; r++) {
    const y = r * ROW;
    const up = 1 - y / height;
    let x = -rnd(r) * 20;
    for (let c = 0; x < width; c++) {
      const w = 5 + rnd(r * 211 + c) ** 2 * 26;
      const mid = toRange(x + w / 2);
      let shade = 0;
      let isSun = false;
      for (let k = RANGES.length - 1; k >= 0 && !shade; k--) {
        let top = 0;
        let peak = RANGES[k].peaks[0];
        for (const p of RANGES[k].peaks) {
          const h = p[1] * (1 - Math.abs(mid - p[0]) / p[2] * 0.8);
          if (h > top) {
            top = h;
            peak = p;
          }
        }
        top += (smooth(mid * 34, k * 90) - 0.5) * 0.07;
        if (up > top) continue;
        // The side facing the sun is lit; ribs down the slope break up the edge between light and dark.
        const depth = top - up;
        const rib = (smooth(mid * 46 + depth * 9, k * 70 + 7) - 0.5) * 0.09;
        const lit = mid + rib > peak[0];
        const snow = depth < 0.11 ? 1.25 : 1;
        shade = RANGES[k].light * (lit ? 1 : 0.34) * snow * (0.75 + rnd(r * 97 + c * 3) * 0.4);
        // Sink into the page at the bottom, like fog in the valley.
        shade *= Math.min(1, Math.max(0, up - 0.02) / 0.24);
      }
      if (!shade) {
        const dx = (mid - sun.x) * span;
        isSun = dx * dx + (y - sun.y) ** 2 < sun.r ** 2;
      }
      if (shade > 0.02 || isSun) {
        dashes.push({ x, y, w, sun: isSun, shade: Math.round(Math.min(0.9, shade) * 20) / 20, born: (x / width) * 0.62 + rnd(r * 13 + c * 7) * 0.3, pick: rnd(r * 31 + c * 17) });
      }
      x += w + 4;
    }
  }
}

function draw(now: number) {
  frame = 0;
  const el = canvas.value;
  const ctx = el?.getContext("2d");
  if (!el || !ctx) return;
  const t = done ? 2 : started ? (now - started) / WRITE_MS : 0;
  ctx.clearRect(0, 0, width, height);
  for (const d of dashes) {
    const age = t - d.born;
    if (age < 0) continue;
    // Thins out from the pointer, so it reads as sparks and not as a second sun.
    const near = pointer && Math.hypot(d.x + d.w / 2 - pointer.x, d.y - pointer.y) < 130 * d.pick ** 1.6;
    const fresh = age < 0.08;
    ctx.fillStyle = d.sun || near || fresh ? ACCENT : `rgba(255,255,255,${d.shade})`;
    // A new line is typed out: it grows from the left.
    ctx.fillRect(d.x, d.y, d.w * Math.min(1, age / 0.05), THICK);
  }
  if (started && t < 1.05) redraw();
  else if (started) done = true;
}
const redraw = () => {
  if (!frame) frame = requestAnimationFrame(draw);
};

onMounted(() => {
  const el = canvas.value!;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const size = new ResizeObserver(() => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    width = el.clientWidth;
    height = el.clientHeight;
    el.width = width * dpr;
    el.height = height * dpr;
    el.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
    redraw();
  });
  size.observe(el);

  const seen = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      if (still) done = true;
      started = performance.now();
      redraw();
    },
    { threshold: 0.3 }
  );
  seen.observe(el);

  // The text lies on top of the canvas, so listen on the scene around both. Mouse only: a finger is scrolling.
  const scene = el.parentElement!;
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const box = el.getBoundingClientRect();
    pointer = { x: e.clientX - box.left, y: e.clientY - box.top };
    redraw();
  };
  const leave = () => {
    pointer = null;
    redraw();
  };
  scene.addEventListener("pointermove", move);
  scene.addEventListener("pointerleave", leave);

  stop = () => {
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
