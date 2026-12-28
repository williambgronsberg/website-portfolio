<script setup lang="ts">
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import ContentCard from "@/components/ContentCard.vue";
import SkeletonCards from "@/components/SkeletonCards.vue";
import { byKind, useContent } from "@/composables/useContent";
import { usePageEffects } from "@/composables/usePageEffects";
import { useLocale } from "@/composables/useLocale";
import type { Kind } from "@/types";

const props = withDefaults(defineProps<{ kind?: Kind }>(), { kind: "project" });

const { t, list, word } = useLocale();
const key = computed(() => `archive.${props.kind}`);

const router = useRouter();
const { published, publishedLoaded, subscribePublished } = useContent();
subscribePublished();

const projects = computed(() => byKind(published.value, props.kind));
const tags = computed(() => [...new Set(projects.value.flatMap((p) => p.tags))].sort());
const filter = ref("all");
const visible = computed(() =>
  filter.value === "all" ? projects.value : projects.value.filter((p) => p.tags.includes(filter.value))
);

function close() {
  if (window.history.state?.back) router.back();
  else router.push("/");
}

const root = ref<HTMLElement | null>(null);
usePageEffects(root, visible);
</script>

<template>
  <div ref="root">
    <button class="close-btn" :aria-label="t('page.close')" @click="close"><span></span><span></span></button>

    <div class="wrapper">
      <header class="ap-hero">
        <h1>{{ list(`${key}.title`)[0] }}<br />{{ list(`${key}.title`)[1] }}</h1>
      </header>

      <main class="d-grid">
        <aside class="d-side">
          <h1>{{ t(`${key}.side`) }}</h1>
          <p class="d-caption">{{ t("page.archive") }}</p>
        </aside>

        <section class="d-content">
          <div class="ap-intro">
            <p v-for="(text, i) in list(`${key}.lead`)" :key="i" class="d-lead">{{ text }}</p>
          </div>

          <div v-if="tags.length" class="ap-filters">
            <button class="ap-filter" :class="{ active: filter === 'all' }" :aria-pressed="filter === 'all'" @click="filter = 'all'">{{ t("page.all") }}</button>
            <button
              v-for="tag in tags"
              :key="tag"
              class="ap-filter"
              :class="{ active: filter === tag }"
              :aria-pressed="filter === tag"
              @click="filter = tag"
            >
              {{ word(tag) }}
            </button>
          </div>

          <div class="projects" :aria-busy="!publishedLoaded">
            <SkeletonCards v-if="!publishedLoaded" :count="4" />
            <ContentCard v-for="item in visible" :key="item.id" :item="item" />
          </div>
          <p v-if="publishedLoaded && !visible.length" class="ap-empty">{{ t(`${key}.empty`) }}</p>
        </section>
      </main>
    </div>
  </div>
</template>
