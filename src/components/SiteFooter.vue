<script setup lang="ts">
import FooterScene from "@/components/FooterScene.vue";
import copyText from "@/copy.json";
import { withBase } from "@/types";

const copy = copyText.footer;
const year = new Date().getFullYear();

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
        <a class="site-footer__cta" :href="`mailto:${copy.email}`">{{ copy.cta }}</a>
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
          <li><a :href="withBase('/tjenester/')">Services and prices</a></li>
          <li><a :href="`mailto:${copy.email}`">Email</a></li>
          <li><a :href="copy.github" target="_blank" rel="noopener">GitHub</a></li>
        </ul>
      </nav>
    </div>

    <div class="site-footer__base">
      <p>
        <span class="site-footer__light" aria-hidden="true"></span>© {{ year }} · Developed and designed by
        <RouterLink :to="{ name: 'item', params: { slug: 'nerdy-cmd' } }">W.B.G.</RouterLink>
      </p>
      <button type="button" @click="toTop">Back to top&nbsp;<span aria-hidden="true">↑</span></button>
    </div>
  </footer>
</template>
