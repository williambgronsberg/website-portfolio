<script setup lang="ts">
import { useNoindex } from "@/composables/useNoindex";

useNoindex();
</script>

<template>
  <div class="wrapper d-empty">
    <h1>Not found</h1>
    <RouterLink to="/">Back to portfolio ›</RouterLink>
  </div>
</template>
