<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { withBase } from "@/types";

const open = ref(false);

// Escape closes the menu, like every other overlay people know.
function onKey(e: KeyboardEvent) {
  if (e.key === "Escape" && open.value) {
    open.value = false;
    document.getElementById("menu-icon")?.focus();
  }
}
onMounted(() => document.addEventListener("keydown", onKey));
onBeforeUnmount(() => document.removeEventListener("keydown", onKey));
</script>

<template>
  <input
    id="menu-icon"
    v-model="open"
    class="menu-icon"
    type="checkbox"
    name="menu-icon"
    :aria-label="open ? 'Close menu' : 'Open menu'"
    aria-controls="site-menu"
    :aria-expanded="open"
  />
  <label for="menu-icon" class="nav-btn" aria-hidden="true">
    <span></span>
    <span></span>
  </label>

  <nav id="site-menu" class="nav" :inert="!open">
    <ul>
      <li><a href="#articles" @click="open = false">Articles</a></li>
      <li><a href="#projects" @click="open = false">Projects</a></li>
      <li><a href="#snacks" @click="open = false">AI snacks</a></li>
      <li><a :href="withBase('/project-side-edge/service/')" @click="open = false">Hire me</a></li>
    </ul>
  </nav>
</template>
