<script setup lang="ts">
import { nextTick, onMounted, ref } from "vue";

defineProps<{ points: string[] }>();

const open = ref(false);
const clipped = ref(true);
const list = ref<HTMLElement | null>(null);

// A summary that already fits needs no button.
onMounted(async () => {
  await nextTick();
  const el = list.value;
  if (el && el.scrollHeight <= el.clientHeight + 2) {
    clipped.value = false;
    open.value = true;
  }
});
</script>

<template>
  <section class="a-summary" aria-labelledby="a-summary-title">
    <h2 id="a-summary-title">The short version</h2>
    <ul id="a-summary-list" ref="list" :class="{ clipped: !open }">
      <li v-for="(point, i) in points" :key="i">{{ point }}</li>
    </ul>
    <div class="a-summary-foot">
      <button v-if="clipped" type="button" aria-controls="a-summary-list" :aria-expanded="open" @click="open = !open">
        {{ open ? "Show less" : "Show all" }}
      </button>
      <p>Summary written by AI, checked by William.</p>
    </div>
  </section>
</template>
