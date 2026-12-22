import { createRouter, createWebHistory } from "vue-router";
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
