<script setup lang="ts">
import { computed, ref } from "vue";
import SiteNav from "@/components/SiteNav.vue";
import SiteFooter from "@/components/SiteFooter.vue";
import EditorialSection from "@/components/EditorialSection.vue";
import { byKind, useContent } from "@/composables/useContent";
import copyText from "@/copy.json";
import { withBase } from "@/types";
import { usePageEffects } from "@/composables/usePageEffects";

const { about, servicesLink, sections } = copyText.home;

const { published, publishedLoaded, subscribePublished } = useContent();
subscribePublished();

const featured = computed(() => published.value.filter((i) => i.featured));
const projects = computed(() => byKind(featured.value, "project"));
const snacks = computed(() => byKind(featured.value, "snack"));
const articles = computed(() => byKind(featured.value, "article"));

const root = ref<HTMLElement | null>(null);
usePageEffects(root, published);
</script>

<template>
  <div ref="root">
    <SiteNav />

    <div class="wrapper">
      <header class="hero">
        <div class="hero-title">
          <p class="caption">Portfolio · Web design · Development</p>

          <div class="breathe-animation">
            <h1>
              <!-- explicit space: Vue strips the newline between the spans -->
              <span>William B.</span>{{ " " }}<span>Groensberg</span>
            </h1>
          </div>
        </div>

        <div class="hero-info">
          <p class="caption">About</p>
          <p>{{ about }}</p>
          <p><a class="hero-link" :href="withBase('/tjenester/')">{{ servicesLink }} ›</a></p>
        </div>
      </header>

      <main>
        <EditorialSection
          id="projects"
          :title="sections.project.title"
          :label="sections.project.label"
          :intro="sections.project.intro"
          :items="projects"
          :loaded="publishedLoaded"
          :see-all="{ label: 'See all projects', to: '/projects' }"
        />

        <EditorialSection
          id="snacks"
          :title="sections.snack.title"
          :label="sections.snack.label"
          :intro="sections.snack.intro"
          :items="snacks"
          :loaded="publishedLoaded"
        />

        <EditorialSection
          id="articles"
          :title="sections.article.title"
          :label="sections.article.label"
          :intro="sections.article.intro"
          :items="articles"
          :loaded="publishedLoaded"
          :see-all="{ label: 'See all articles', to: '/articles' }"
        />

      </main>

      <SiteFooter />
    </div>
  </div>
</template>
