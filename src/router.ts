import { nextTick } from "vue";
import { createRouter, createWebHistory, START_LOCATION } from "vue-router";
import { useAuth } from "@/composables/useAuth";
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
    if (saved) return saved;
    if (to.hash) return { el: to.hash, behavior: "smooth" };
    return { top: 0 };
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

// ===== Page transition (public/page-transition.css) =====
// The browser takes a picture of the old page, Vue swaps the view, and the two are animated.
// Links to static pages are full page loads; public/page-transition.js handles those.
let finishSwap: (() => void) | undefined;
let nativeSwipe = false;

// Swiping back in Safari already animates the page, so don't animate it twice.
window.addEventListener("popstate", (e) => (nativeSwipe = e.hasUAVisualTransition === true), { capture: true });

router.beforeResolve((to, from) => {
  const skip = nativeSwipe;
  nativeSwipe = false;
  if (skip || from === START_LOCATION || to.path === from.path || !document.startViewTransition) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  window.setNavDirection?.(router.resolve(from.fullPath).href, router.resolve(to.fullPath).href);
  return new Promise<void>((proceed) => {
    const transition = document.startViewTransition(
      () =>
        new Promise<void>((done) => {
          finishSwap?.();
          finishSwap = done;
          proceed();
        })
    );
    // A quick second click skips the running animation. That is fine, not an error.
    transition.ready.catch(() => {});
    transition.finished.catch(() => {});
  });
});

function endSwap() {
  const done = finishSwap;
  finishSwap = undefined;
  // Wait for the new view and its scroll position before the browser takes the second picture.
  if (done) nextTick(() => setTimeout(done));
}
router.afterEach(endSwap);
router.onError(endSwap);
