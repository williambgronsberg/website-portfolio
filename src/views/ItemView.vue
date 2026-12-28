<script setup lang="ts">
import { computed, inject, ref, watch } from "vue";
import { useRouter } from "vue-router";
import ArticleSummary from "@/components/ArticleSummary.vue";
import { useContent } from "@/composables/useContent";
import { useLocale } from "@/composables/useLocale";
import { useAuth } from "@/composables/useAuth";
import { useNoindex } from "@/composables/useNoindex";
import { isExternal, mediaTypeFromUrl, parseBody, withBase, type Item, type ToastType } from "@/types";

const props = defineProps<{ slug: string }>();

const router = useRouter();
const { t, lang, localize } = useLocale();
const showToast = inject<(msg: string, type?: ToastType) => void>("showToast")!;
const { getItem, published } = useContent();
const { whenReady } = useAuth();

// Coming from a card, the item is already loaded: show it at once, then refresh it below.
const known = (slug: string) => published.value.find((i) => i.slug === slug) ?? null;
const found = ref<Item | null>(known(props.slug));
const item = computed(() => found.value && localize(found.value));
const loading = ref(!found.value);
const loadFailed = ref(false);

// noindex only when the item really doesn't exist, never when loading failed
// (e.g. a crawler's Firestore request timing out), so real pages are never dropped.
useNoindex(() => !loading.value && !item.value && !loadFailed.value);

async function load(slug: string) {
  found.value = known(slug);
  loading.value = !item.value;
  loadFailed.value = false;
  await whenReady(); // so an admin can preview drafts
  try {
    found.value = await getItem(slug);
  } catch (err) {
    console.error(err);
    loadFailed.value = !item.value;
  }
  loading.value = false;
}

watch(() => props.slug, load, { immediate: true });
watch(
  () => !loading.value && item.value?.title,
  (title) => title && (document.title = `${title} · William Berge Grønsberg`),
  { immediate: true }
);

// The detail page falls back to the card's content, so every item has a decent page.
// An AI snack's live demo is its hero, so it only gets an image when one is set on purpose.
const heroUrl = computed(() =>
  withBase(item.value?.hero || (item.value?.demo ? "" : item.value?.thumb?.url) || "")
);
// Until the project picture has loaded, the card's picture stands in for it, so there is never an empty box.
const heroLoaded = ref(false);
watch(heroUrl, () => (heroLoaded.value = false));
const heroStandIn = computed(() => {
  const thumb = item.value?.thumb;
  if (heroLoaded.value || !thumb?.url || thumb.type === "video") return undefined;
  return { background: `var(--surface) url("${withBase(thumb.url).replace(/["\\\n]/g, encodeURIComponent)}") center / cover` };
});
const heroIsVideo = computed(() => !!heroUrl.value && mediaTypeFromUrl(heroUrl.value) === "video");
const lead = computed(() => {
  const l = item.value?.lead.filter(Boolean) ?? [];
  return l.length ? l : item.value?.summary ? [item.value.summary] : [];
});
const body = computed(() => parseBody(item.value?.body ?? ""));
// The demo runs in its own sandbox and can't see the choice made here, so it is told.
const demoUrl = computed(() => {
  const url = withBase(item.value?.demo ?? "");
  return url && !isExternal(url) ? `${url}?lang=${lang.value}` : url;
});
const demoFrame = ref<HTMLIFrameElement | null>(null);

function focusDemo() {
  // So the arrow keys move the demo once it has been tapped.
  demoFrame.value?.focus();
}

async function copyText(text: string, message: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  showToast(message);
}

const leadColumns = computed(() => {
  const half = Math.ceil(lead.value.length / 2);
  return [lead.value.slice(0, half), lead.value.slice(half)].filter((c) => c.length);
});

function close() {
  if (window.history.state?.back) router.back();
  else router.push("/");
}

function copyHex(hex: string) {
  return copyText(hex, t("page.copied", { what: hex }));
}
</script>

<template>
  <button class="close-btn" :aria-label="t('page.close')" @click="close"><span></span><span></span></button>

  <div v-if="loading" class="wrapper d-empty"><p class="d-caption">{{ t("page.loading") }}</p></div>

  <div v-else-if="!item" class="wrapper d-empty">
    <h1>{{ t("page.notFound") }}</h1>
    <RouterLink to="/">{{ t("page.back") }} ›</RouterLink>
  </div>

  <div v-else class="wrapper">
    <div v-if="heroUrl" class="d-hero">
      <video v-if="heroIsVideo" :src="heroUrl" autoplay loop muted playsinline></video>
      <img v-else :src="heroUrl" :style="heroStandIn" @load="heroLoaded = true" :alt="item.thumb?.alt || item.title" />
    </div>

    <main class="d-grid">
      <aside class="d-side">
        <h1>{{ item.title }}</h1>
        <p v-if="item.caption" class="d-caption">{{ item.caption }}</p>
        <span v-if="item.status === 'draft'" class="d-draft-badge">{{ t("page.draft") }}</span>
      </aside>

      <section class="d-content">
        <div v-if="leadColumns.length" class="d-top">
          <div v-for="(column, c) in leadColumns" :key="c">
            <p v-for="(text, i) in column" :key="i" class="d-lead">{{ text }}</p>
          </div>
        </div>

        <div v-if="item.meta.length" class="d-meta">
          <div v-for="(row, i) in item.meta" :key="i">
            <p class="d-caption">{{ row.label }}</p>
            <p>{{ row.value.split(" / ").join("\n") }}</p>
          </div>
        </div>

        <ArticleSummary v-if="item.kind === 'article' && item.keyPoints.length" :key="item.slug" :points="item.keyPoints" />

        <div v-if="item.links.length || item.link" class="d-links">
          <a
            v-if="item.link"
            :href="withBase(item.link)"
            class="d-link"
            :target="isExternal(item.link) ? '_blank' : undefined"
            rel="noopener"
          >
            <span class="d-caption">{{ t("page.open") }}</span><span>›</span>
          </a>
          <a
            v-for="(link, i) in item.links"
            :key="i"
            :href="withBase(link.url)"
            class="d-link"
            :target="isExternal(link.url) ? '_blank' : undefined"
            rel="noopener"
          >
            <span class="d-caption">{{ link.label }}</span><span>›</span>
          </a>
        </div>

        <section v-if="demoUrl" class="d-demo" :aria-label="t('page.tryLabel')">
          <div class="d-demo-head">
            <p class="d-caption">{{ t(item.kind === "article" ? "page.tryArticle" : "page.trySnack") }}</p>
            <a v-if="item.kind !== 'article'" :href="demoUrl" target="_blank" rel="noopener" class="d-caption d-demo-open">{{ t("page.fullScreen") }} ›</a>
          </div>
          <div class="d-demo-frame" :class="{ tall: item.kind === 'article' }" @pointerdown="focusDemo">
            <!-- No allow-same-origin: the file runs its own scripts but can't touch this site. -->
            <iframe
              ref="demoFrame"
              :src="demoUrl"
              :title="`${item.title} demo`"
              sandbox="allow-scripts"
              loading="lazy"
              referrerpolicy="no-referrer"
            ></iframe>
          </div>
        </section>

        <article v-if="body.length" class="d-article">
          <template v-for="(block, i) in body" :key="i">
            <h2 v-if="block.type === 'h2'">{{ block.text }}</h2>
            <h3 v-else-if="block.type === 'h3'">{{ block.text }}</h3>
            <blockquote v-else-if="block.type === 'quote'">{{ block.text }}</blockquote>
            <p v-else>{{ block.text }}</p>
          </template>
        </article>

        <section v-if="item.setup" class="d-setup">
          <div class="d-setup-head">
            <h2>{{ t("page.prompt") }}</h2>
            <button type="button" class="d-copy" @click="copyText(item.setup, t('page.promptCopied'))">{{ t("page.copyPrompt") }}</button>
          </div>
          <pre><code>{{ item.setup }}</code></pre>
        </section>

        <div v-if="item.gallery.length || item.palette.length" class="d-gallery">
          <div v-for="(img, i) in item.gallery" :key="i" class="d-img" :class="img.size">
            <video v-if="mediaTypeFromUrl(img.url) === 'video'" :src="withBase(img.url)" autoplay loop muted playsinline></video>
            <img v-else :src="withBase(img.url)" :alt="img.alt" loading="lazy" />
          </div>
          <div v-if="item.palette.length" class="d-img split">
            <div class="d-color-card" :aria-label="t('page.palette')">
              <button
                v-for="hex in item.palette"
                :key="hex"
                class="d-color-stripe"
                :style="{ background: hex }"
                :data-hex="hex"
                :aria-label="t('page.copy', { what: hex })"
                @click="copyHex(hex)"
              ></button>
            </div>
          </div>
        </div>

        <section v-for="(section, i) in item.sections" :key="i" class="d-section">
          <h2>{{ section.heading }}</h2>
          <p>{{ section.body }}</p>
        </section>
      </section>
    </main>
  </div>
</template>
