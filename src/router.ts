import { nextTick } from "vue";
import { createRouter, createWebHistory, START_LOCATION } from "vue-router";
import { useAuth } from "@/composables/useAuth";
import { installPageTransition } from "@/pageTransition";
import HomeView from "@/views/HomeView.vue";

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: "/", name: "home", component: HomeView },
    { path: "/projects", name: "projects", component: () => import("@/views/AllProjectsView.vue") },
    {
      path: "/articles",
      name: "articles",
      component: () => import("@/views/AllProjectsView.vue"),
      props: { kind: "article" },
    },
    { path: "/p/:slug", name: "item", component: () => import("@/views/ItemView.vue"), props: true },
    { path: "/login", name: "login", component: () => import("@/views/LoginView.vue") },
    {
      path: "/admin",
      name: "admin",
      component: () => import("@/views/AdminView.vue"),
      meta: { requiresAdmin: true },
    },
    { path: "/:pathMatch(.*)*", name: "not-found", component: () => import("@/views/NotFoundView.vue") },
  ],
  scrollBehavior(to, _from, saved) {
    // "instant": the page must be in place before the page transition takes its picture.
    if (saved) return { ...saved, behavior: "instant" };
    if (to.hash) return { el: to.hash, behavior: "smooth" };
    return { top: 0, behavior: "instant" };
  },
});

// GitHub Pages also serves every prerendered page at its file name (/projects.html,
// /p/<slug>.html, /index.html), and Google tries trailing-slash variants (/projects/).
// Send those to the real route instead of showing "Not found" (a soft 404).
export function canonicalPath(path: string): string {
  let p = path;
  if (p.endsWith("/index.html")) p = p.slice(0, -"index.html".length);
  else if (p.endsWith(".html")) p = p.slice(0, -".html".length);
  if (p.length > 1) p = p.replace(/\/+$/, "");
  return p || "/";
}

router.beforeEach((to) => {
  const path = canonicalPath(to.path);
  return path === to.path ? true : { path, query: to.query, hash: to.hash, replace: true };
});

router.beforeEach(async (to) => {
  if (!to.meta.requiresAdmin) return true;
  const { whenReady, isAdmin } = useAuth();
  await whenReady();
  return isAdmin.value ? true : { name: "login", query: { redirect: to.fullPath } };
});

installPageTransition(router);

// ===== Title and focus after a page change =====
// Same titles as scripts/prerender.mjs. ItemView sets its own once the item is loaded.
const NAME = "William Berge Grønsberg";
const titles: Record<string, string> = {
  home: `${NAME} · Web designer in Porsgrunn and Skien`,
  projects: `All projects · ${NAME}`,
  articles: `Articles · ${NAME}`,
  login: `Admin · ${NAME}`,
  admin: `Admin · ${NAME}`,
  "not-found": `Not found · ${NAME}`,
};

let byKeyboard = false;
window.addEventListener("keydown", () => (byKeyboard = true), { capture: true });
window.addEventListener("pointerdown", () => (byKeyboard = false), { capture: true });

router.afterEach((to, from, failure) => {
  if (failure || from === START_LOCATION || to.path === from.path) return;
  const title = titles[String(to.name)];
  if (title) document.title = title;

  // Keyboard and screen reader users continue where they are: on the new page's heading, or back on the card.
  void nextTick(() => {
    const card =
      from.name === "item" &&
      document.querySelector<HTMLElement>(`.project[data-slug="${CSS.escape(String(from.params.slug))}"]`);
    const target = card || document.querySelector<HTMLElement>("#app h1");
    if (!target) return;
    if (!card) target.tabIndex = -1;
    // The focus ring is for the keyboard only, never after a tap or a click.
    target.focus({ preventScroll: true, focusVisible: byKeyboard } as FocusOptions);
  });
});

// The project page is its own file: fetch it early, so the first card opens without a wait.
window.addEventListener("load", () => setTimeout(() => void import("@/views/ItemView.vue"), 1500), { once: true });
