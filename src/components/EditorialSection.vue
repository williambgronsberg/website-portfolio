<script setup lang="ts">
import { withBase, type Item } from "@/types";
import ContentCard from "@/components/ContentCard.vue";
import SkeletonCards from "@/components/SkeletonCards.vue";

defineProps<{
  id: string;
  title: string;
  label: string;
  intro: [string, string];
  items: Item[];
  loaded: boolean;
  seeAll?: { label: string; href?: string; to?: string };
}>();
</script>

<template>
  <section :id="id" class="editorial-section">
    <aside class="sticky-label">
      <h2>{{ title }}</h2>
      <p>{{ label }}</p>
    </aside>

    <div class="section-content reveal">
      <div class="intro-grid">
        <p>{{ intro[0] }}</p>
        <p>{{ intro[1] }}</p>
      </div>

      <div class="projects" :aria-busy="!loaded">
        <SkeletonCards v-if="!loaded" />
        <ContentCard v-for="item in items" :key="item.id" :item="item" />
      </div>

      <div v-if="seeAll" class="see-all-wrap" data-aos="fade-up">
        <RouterLink v-if="seeAll.to" :to="seeAll.to" class="see-all-btn">
          <span>{{ seeAll.label }}</span>
          <span>›</span>
        </RouterLink>
        <a v-else :href="withBase(seeAll.href ?? '')" class="see-all-btn">
          <span>{{ seeAll.label }}</span>
          <span>›</span>
        </a>
      </div>
    </div>
  </section>
</template>
