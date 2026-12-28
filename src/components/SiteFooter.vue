<script setup lang="ts">
import { inject, nextTick, ref } from "vue";
import FooterScene from "@/components/FooterScene.vue";
import copyText from "@/copy.json";
import { withBase, type ToastType } from "@/types";

const copy = copyText.footer;
const year = new Date().getFullYear();
const showToast = inject<(msg: string, type?: ToastType) => void>("showToast")!;

// A plain mailto: link does nothing on a computer without a mail app, so the button shows
// the address with ways to write that always work.
const writing = ref(false);
const first = ref<HTMLElement | null>(null);
const gmail = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(copy.email)}`;

async function write() {
  writing.value = true;
  await nextTick();
  first.value?.focus({ preventScroll: true });
}

async function copyEmail() {
  try {
    await navigator.clipboard.writeText(copy.email);
    showToast("Email copied", "success");
  } catch {
    showToast(copy.email);
  }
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
        <h2>{{ copy.title[0] }}<br />{{ copy.title[1] }}</h2>
        <button v-if="!writing" type="button" class="site-footer__cta" @click="write">{{ copy.cta }}</button>
        <div v-else class="site-footer__write">
          <p>{{ copy.email }}</p>
          <div>
            <button ref="first" type="button" class="site-footer__cta" @click="copyEmail">Copy email</button>
            <a :href="gmail" target="_blank" rel="noopener">Gmail</a>
            <a :href="`mailto:${copy.email}`">Mail app</a>
          </div>
        </div>
      </div>
    </div>

    <div class="site-footer__links">
      <p class="site-footer__about">{{ copy.about }}</p>
      <nav aria-labelledby="footer-explore">
        <h3 id="footer-explore">Explore</h3>
        <ul>
          <li><RouterLink :to="{ name: 'projects' }">All projects</RouterLink></li>
          <li><RouterLink :to="{ name: 'articles' }">All articles</RouterLink></li>
          <li><a href="#snacks">AI snacks</a></li>
        </ul>
      </nav>
      <nav aria-labelledby="footer-contact">
        <h3 id="footer-contact">Work with me</h3>
        <ul>
          <li><a :href="withBase('/tjenester/')">Services</a></li>
          <li><button type="button" @click="write">Email</button></li>
          <li><a :href="copy.github" target="_blank" rel="noopener">GitHub</a></li>
        </ul>
      </nav>
    </div>

    <div class="site-footer__base">
      <p>
        <span class="site-footer__light" aria-hidden="true"></span>© {{ year }} · Designed by
        <RouterLink :to="{ name: 'item', params: { slug: 'nerdy-cmd' } }">W.B.G.</RouterLink>
      </p>
      <button type="button" @click="toTop">Back to top&nbsp;<span aria-hidden="true">↑</span></button>
    </div>
  </footer>
</template>
