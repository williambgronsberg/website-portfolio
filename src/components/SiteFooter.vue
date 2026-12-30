<script setup lang="ts">
import { inject, nextTick, ref } from "vue";
import FooterScene from "@/components/FooterScene.vue";
import { useLocale } from "@/composables/useLocale";
import { haptic, isTouch } from "@/haptics";
import { mouseHapticsOn, toggleMouseHaptics } from "@/mouseHaptics";
import type { ToastType } from "@/types";

const EMAIL = "william.berge.gronsberg27@gmail.com";
const GITHUB = "https://github.com/williambgronsberg";

const { t, list, lang, services, switchLocale } = useLocale();
const year = new Date().getFullYear();
const showToast = inject<(msg: string, type?: ToastType) => void>("showToast")!;

// A plain mailto: link does nothing on a computer without a mail app, so the button shows
// the address with ways to write that always work.
const writing = ref(false);
const first = ref<HTMLElement | null>(null);
const gmail = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(EMAIL)}`;

async function write() {
  writing.value = true;
  await nextTick();
  first.value?.focus({ preventScroll: true });
}

async function copyEmail() {
  try {
    await navigator.clipboard.writeText(EMAIL);
    showToast(t("footer.copied"), "success");
  } catch {
    showToast(EMAIL);
  }
}

const connecting = ref(false);
async function toggleHaptics() {
  if (connecting.value) return;
  connecting.value = true;
  const ok = await toggleMouseHaptics();
  connecting.value = false;
  if (!ok) showToast(t("footer.hapticsMissing"), "error");
  else if (mouseHapticsOn.value) haptic("success");
}

function toTop() {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: still ? "instant" : "smooth" });
}
</script>

<template>
  <footer class="site-footer">
    <div class="site-footer__scene">
      <FooterScene />
      <div class="site-footer__view">
        <h2>{{ list("footer.title")[0] }}<br />{{ list("footer.title")[1] }}</h2>
        <button v-if="!writing" type="button" class="site-footer__cta" @click="write">{{ t("footer.cta") }}</button>
        <div v-else class="site-footer__write">
          <p>{{ EMAIL }}</p>
          <div>
            <button ref="first" type="button" class="site-footer__cta" @click="copyEmail">{{ t("footer.copy") }}</button>
            <a :href="gmail" target="_blank" rel="noopener">Gmail</a>
            <a :href="`mailto:${EMAIL}`">{{ t("footer.mailApp") }}</a>
          </div>
        </div>
      </div>
    </div>

    <div class="site-footer__links">
      <p class="site-footer__about">{{ t("footer.about") }}</p>
      <nav aria-labelledby="footer-explore">
        <h3 id="footer-explore">{{ t("footer.explore") }}</h3>
        <ul>
          <li><RouterLink :to="{ name: 'projects' }">{{ t("footer.projects") }}</RouterLink></li>
          <li><RouterLink :to="{ name: 'articles' }">{{ t("footer.articles") }}</RouterLink></li>
          <li><a href="#snacks">{{ t("footer.snacks") }}</a></li>
        </ul>
      </nav>
      <nav aria-labelledby="footer-contact">
        <h3 id="footer-contact">{{ t("footer.work") }}</h3>
        <ul>
          <li><a :href="services">{{ t("footer.services") }}</a></li>
          <li><button type="button" @click="write">{{ t("footer.email") }}</button></li>
          <li><a :href="GITHUB" target="_blank" rel="noopener">GitHub</a></li>
        </ul>
      </nav>
    </div>

    <div class="site-footer__base">
      <p>
        <span class="site-footer__light" aria-hidden="true"></span>© {{ year }} · {{ t("footer.by") }}
        <RouterLink :to="{ name: 'item', params: { slug: 'nerdy-cmd' } }">W.B.G.</RouterLink>
      </p>
      <div>
        <button v-if="!isTouch" type="button" :title="t('footer.hapticsHint')" @click="toggleHaptics">
          {{ t(connecting ? "footer.hapticsWait" : mouseHapticsOn ? "footer.hapticsOn" : "footer.haptics") }}
        </button>
        <button type="button" :lang="lang === 'nb' ? 'en' : 'nb'" @click="switchLocale">{{ t("footer.other") }}</button>
        <button type="button" @click="toTop">{{ t("footer.top") }}&nbsp;<span aria-hidden="true">↑</span></button>
      </div>
    </div>
  </footer>
</template>
