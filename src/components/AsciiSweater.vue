<script setup lang="ts">
/*
 * A knitted holiday sweater in ASCII art.
 * Seasonal: shows from 1 December to 6 January only.
 * Snowflakes (*) twinkle in the accent color; the initials are knitted in.
 */
const now = new Date();
const inSeason = now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 6);

const art = [
  "              .-\"\"\"\"\"\"-.",
  "        __.--'  \\    /  '--.__",
  "      .'    *    \\__/    *    '.",
  "    /  .-+------------------+-.  \\",
  "   /  /  |^^^^^^^^^^^^^^^^^^|  \\  \\",
  "  /  /   |<><><><><><><><><>|   \\  \\",
  " |  |    | *  .  *  .  *  . |    |  |",
  " |  |    |  .  W . B . G  . |    |  |",
  " |  |    | .  *  .  *  .  * |    |  |",
  " |  |    |><><><><><><><><><|    |  |",
  " |##|    |vvvvvvvvvvvvvvvvvv|    |##|",
  " '--'    |##################|    '--'",
  "         '------------------'",
];

type Token = { text: string; kind: "plain" | "flake" | "mark" };

// Split each line into plain text, snowflakes and the knitted initials.
let flakeIndex = 0;
const lines = art.map((line) =>
  line
    .split(/(\*|W \. B \. G)/)
    .filter(Boolean)
    .map((text): Token & { delay?: string } => {
      if (text === "*") return { text, kind: "flake", delay: `${(flakeIndex++ * 0.37) % 2.4}s` };
      if (text.startsWith("W")) return { text, kind: "mark" };
      return { text, kind: "plain" };
    }),
);
</script>

<template>
  <section v-if="inSeason" id="sweater" class="editorial-section sweater-section">
    <aside class="sticky-label">
      <h2>Holiday knit</h2>
      <p>A small seasonal detail, knitted in plain text. Happy holidays from Porsgrunn.</p>
    </aside>

    <div class="section-content reveal">
      <figure class="sweater" aria-label="ASCII art of a knitted holiday sweater with the initials W.B.G.">
        <pre aria-hidden="true"><template v-for="(line, i) in lines" :key="i"><template v-for="(t, j) in line" :key="j"><span v-if="t.kind === 'flake'" class="flake" :style="{ animationDelay: t.delay }">{{ t.text }}</span><span v-else-if="t.kind === 'mark'" class="mark">{{ t.text }}</span><template v-else>{{ t.text }}</template></template>{{ "\n" }}</template></pre>
        <figcaption class="caption">Knit · 100% monospace</figcaption>
      </figure>
    </div>
  </section>
</template>

<style scoped>
.sweater {
  margin: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  padding: clamp(28px, 6vw, 56px) 16px;
  border: 1px solid var(--separator, rgba(255, 255, 255, .1));
  border-radius: var(--radius, 8px);
  background:
    radial-gradient(ellipse at 50% 40%, rgba(240, 254, 113, .06), transparent 65%),
    var(--card, rgba(255, 255, 255, .025));
  overflow: hidden;
}

pre {
  margin: 0;
  font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
  /* 37 columns must fit a 320px phone with the 16px gutters */
  font-size: clamp(9px, 2.6vw, 15px);
  line-height: 1.25;
  color: var(--text-secondary, rgba(255, 255, 255, .6));
  white-space: pre;
  transition: transform var(--duration-slow, .35s) var(--curve-standard, ease);
}

.sweater:hover pre {
  transform: translateY(-3px) rotate(-.6deg);
}

.mark {
  color: var(--accent, #F0FE71);
  font-weight: 700;
}

.flake {
  color: var(--accent, #F0FE71);
  display: inline-block;
  animation: twinkle 2.4s ease-in-out infinite;
}

@keyframes twinkle {
  0%, 100% { opacity: 1; transform: scale(1); }
  50%      { opacity: .25; transform: scale(.7); }
}

.caption {
  color: var(--text-tertiary, rgba(255, 255, 255, .36));
  text-align: center;
}

@media (prefers-reduced-motion: reduce) {
  .flake { animation: none; }
  pre, .sweater:hover pre { transition: none; transform: none; }
}
</style>
