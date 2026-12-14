<script setup lang="ts">
import { onMounted, ref } from "vue";

// The site sets no tracking or advertising cookies, only strictly necessary storage
// (this choice, and Firebase keeping admins signed in), so this is a notice, not a
// consent prompt. If analytics are added later, it needs Accept/Reject buttons and
// the analytics must wait for Accept.
const KEY = "cookie-notice";

const visible = ref(false);

onMounted(() => {
  try {
    visible.value = localStorage.getItem(KEY) !== "seen";
  } catch {
    // Storage blocked (private mode, strict settings): show it, it just won't be remembered.
    visible.value = true;
  }
});

function dismiss() {
  visible.value = false;
  try {
    localStorage.setItem(KEY, "seen");
  } catch {
    /* not remembered, see above */
  }
}
</script>

<template>
  <Transition name="cookie">
    <section v-if="visible" class="cookie-banner" role="region" aria-label="Cookie notice">
      <p class="cookie-label">Cookies</p>
      <p class="cookie-text">
        No tracking or advertising cookies here. The site only stores what it needs to work, like remembering
        that you've seen this notice.
      </p>
      <button type="button" class="cookie-btn" @click="dismiss">Got it</button>
    </section>
  </Transition>
</template>

<style scoped>
.cookie-banner {
  position: fixed;
  left: 24px;
  bottom: 24px;
  z-index: 900;
  width: min(380px, calc(100vw - 48px));
  display: grid;
  gap: 10px;
  padding: 20px 22px;
  background: rgba(21, 21, 21, .92);
  border: 1px solid rgba(255, 255, 255, .1);
  border-radius: 14px;
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow: 0 18px 50px rgba(0, 0, 0, .45);
  color: #f5f5f5;
}

.cookie-label {
  font-family: monospace;
  font-size: 11px;
  letter-spacing: .18em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, .36);
}

.cookie-text {
  font-size: 14px;
  line-height: 1.5;
  color: rgba(255, 255, 255, .72);
}

.cookie-btn {
  justify-self: start;
  margin-top: 4px;
  padding: 9px 18px;
  font: inherit;
  font-size: 13px;
  color: #0c0c0c;
  background: #f0fe71;
  border: 0;
  border-radius: 999px;
  cursor: pointer;
  transition: transform .15s ease, background .15s ease;
}

.cookie-btn:hover {
  background: #f5ff9e;
}

.cookie-btn:active {
  transform: scale(.97);
}

.cookie-btn:focus-visible {
  outline: 2px solid #f0fe71;
  outline-offset: 3px;
}

.cookie-enter-active,
.cookie-leave-active {
  transition: opacity .3s ease, transform .3s ease;
}

.cookie-enter-from,
.cookie-leave-to {
  opacity: 0;
  transform: translateY(12px);
}

@media (max-width: 560px) {
  .cookie-banner {
    left: 12px;
    right: 12px;
    bottom: 12px;
    width: auto;
  }
}

@media (prefers-reduced-motion: reduce) {
  .cookie-enter-active,
  .cookie-leave-active {
    transition: none;
  }
}
</style>
