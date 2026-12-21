<script setup lang="ts">
// Placeholder cards with the same shape as ContentCard, shown while items load,
// so the page holds its layout instead of jumping when the content arrives.
withDefaults(defineProps<{ count?: number }>(), { count: 2 });
</script>

<template>
  <div v-for="n in count" :key="n" class="project is-skeleton" aria-hidden="true">
    <span class="sk sk-thumb"></span>
    <div class="project-info">
      <span class="sk sk-title"></span>
      <span class="sk sk-line"></span>
      <span class="sk sk-line short"></span>
      <span class="sk sk-meta"></span>
    </div>
  </div>
</template>
