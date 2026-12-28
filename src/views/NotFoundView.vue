<script setup lang="ts">
import { useLocale } from "@/composables/useLocale";
import { useNoindex } from "@/composables/useNoindex";

const { t } = useLocale();

useNoindex();
</script>

<template>
  <div class="wrapper d-empty">
    <h1>{{ t("page.notFound") }}</h1>
    <RouterLink to="/">{{ t("page.back") }} ›</RouterLink>
  </div>
</template>
