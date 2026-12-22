import { nextTick } from "vue";
import { START_LOCATION, type RouteLocationNormalized, type Router } from "vue-router";

/*
 * Page transition inside the app. The look is in public/page-transition.css; full page loads to the
 * static pages are handled by public/page-transition.js.
 *
 * The browser takes a picture of the old page, Vue swaps the view, and the two are animated.
 * Between a card and its own page, the picture and the title travel from one to the other. They are paired by
 * `view-transition-name` and styled together through `view-transition-class: shared`.
 */
const NAMES = ["item-media", "item-title"] as const;

const slugOf = (route: RouteLocationNormalized) => (route.name === "item" ? String(route.params.slug) : null);
const onScreen = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.height > 20 && r.bottom > 0 && r.top < innerHeight;
};

/** The picture and title of an item on the page shown now: on its own page, or on its card. */
function sharedParts(slug: string, detail: boolean): (HTMLElement | null)[] {
  if (detail) return [document.querySelector(".d-hero"), document.querySelector(".d-side h1")];
  const cards = [...document.querySelectorAll<HTMLElement>(`.project[data-slug="${CSS.escape(slug)}"]`)];
  const card = cards.find(onScreen);
  return card ? [card.querySelector(".thumb"), card.querySelector("h3")] : [];
}

function nameParts(parts: (HTMLElement | null)[]) {
  const named: HTMLElement[] = [];
  parts.forEach((el, i) => {
    if (!el || !onScreen(el)) return;
    el.style.setProperty("view-transition-name", NAMES[i]);
    el.style.setProperty("view-transition-class", "shared");
    named.push(el);
  });
  return named;
}

function clearParts(named: HTMLElement[]) {
  for (const el of named) {
    el.style.removeProperty("view-transition-name");
    el.style.removeProperty("view-transition-class");
  }
}

/** Give the project picture a moment to load, so it has a size to grow into. */
async function heroReady() {
  const img = document.querySelector<HTMLImageElement>(".d-hero img");
  if (!img || img.complete) return;
  await Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 400))]);
}

export function installPageTransition(router: Router) {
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

    const root = document.documentElement;
    const slug = slugOf(to) ? (slugOf(from) ? null : slugOf(to)) : slugOf(from);
    let named = slug ? nameParts(sharedParts(slug, !!slugOf(from))) : [];
    const hadParts = named.length > 0;

    return new Promise<void>((proceed) => {
      const transition = document.startViewTransition(async () => {
        await new Promise<void>((done) => {
          finishSwap?.();
          finishSwap = done;
          proceed();
        });
        clearParts(named);
        named = [];
        if (slug && hadParts) {
          if (slugOf(to)) await heroReady();
          named = nameParts(sharedParts(slug, !!slugOf(to)));
        }
        root.toggleAttribute("data-shared", named.length > 0);
      });
      const end = () => clearParts(named);
      // A quick second click skips the running animation. That is fine, not an error.
      transition.ready.catch(() => {});
      transition.finished.then(end, end);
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
}
