<script setup lang="ts">
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import ContentCard from "@/components/ContentCard.vue";
import SkeletonCards from "@/components/SkeletonCards.vue";
import { byKind, useContent } from "@/composables/useContent";
import { usePageEffects } from "@/composables/usePageEffects";
import copyText from "@/copy.json";
import type { Kind } from "@/types";

const props = withDefaults(defineProps<{ kind?: Kind }>(), { kind: "project" });

const copy = computed(() => copyText.archive[props.kind]);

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
    <button class="close-btn" aria-label="Close page" @click="close"><span></span><span></span></button>

    <div class="wrapper">
      <header class="ap-hero">
        <h1>{{ copy.title[0] }}<br />{{ copy.title[1] }}</h1>
      </header>

      <main class="d-grid">
        <aside class="d-side">
          <h1>{{ copy.side }}</h1>
          <p class="d-caption">Portfolio / 2025–2026</p>
        </aside>

        <section class="d-content">
          <div class="ap-intro">
            <p v-for="(text, i) in copy.lead" :key="i" class="d-lead">{{ text }}</p>
          </div>

          <div v-if="tags.length" class="ap-filters">
            <button class="ap-filter" :class="{ active: filter === 'all' }" :aria-pressed="filter === 'all'" @click="filter = 'all'">All</button>
            <button
              v-for="tag in tags"
              :key="tag"
              class="ap-filter"
              :class="{ active: filter === tag }"
              :aria-pressed="filter === tag"
              @click="filter = tag"
            >
              {{ tag }}
            </button>
          </div>

          <div class="projects" :aria-busy="!publishedLoaded">
            <SkeletonCards v-if="!publishedLoaded" :count="4" />
            <ContentCard v-for="item in visible" :key="item.id" :item="item" />
          </div>
          <p v-if="publishedLoaded && !visible.length" class="ap-empty">{{ copy.empty }}</p>
        </section>
      </main>
    </div>
  </div>
</template>
