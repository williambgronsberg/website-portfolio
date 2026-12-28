<script setup lang="ts">
import { computed, ref } from "vue";
import SiteNav from "@/components/SiteNav.vue";
import SiteFooter from "@/components/SiteFooter.vue";
import EditorialSection from "@/components/EditorialSection.vue";
import { byKind, useContent } from "@/composables/useContent";
import { useLocale } from "@/composables/useLocale";
import { usePageEffects } from "@/composables/usePageEffects";

const { t, list, services } = useLocale();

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
          <p class="caption">{{ t("home.kicker") }}</p>

          <div class="breathe-animation">
            <h1>
              <!-- explicit space: Vue strips the newline between the spans -->
              <span>William B.</span>{{ " " }}<span>Groensberg</span>
            </h1>
          </div>
        </div>

        <div class="hero-info">
          <p class="caption">{{ t("home.aboutTitle") }}</p>
          <p>{{ t("home.about") }}</p>
          <p><a class="hero-link" :href="services">{{ t("home.servicesLink") }} ›</a></p>
        </div>
      </header>

      <main>
        <EditorialSection
          id="projects"
          :title="t('home.sections.project.title')"
          :label="t('home.sections.project.label')"
          :intro="list('home.sections.project.intro')"
          :items="projects"
          :loaded="publishedLoaded"
          :see-all="{ label: t('home.sections.project.all'), to: '/projects' }"
        />

        <EditorialSection
          id="snacks"
          :title="t('home.sections.snack.title')"
          :label="t('home.sections.snack.label')"
          :intro="list('home.sections.snack.intro')"
          :items="snacks"
          :loaded="publishedLoaded"
        />

        <EditorialSection
          id="articles"
          :title="t('home.sections.article.title')"
          :label="t('home.sections.article.label')"
          :intro="list('home.sections.article.intro')"
          :items="articles"
          :loaded="publishedLoaded"
          :see-all="{ label: t('home.sections.article.all'), to: '/articles' }"
        />

      </main>

      <SiteFooter />
    </div>
  </div>
</template>
