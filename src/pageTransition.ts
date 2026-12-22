import { nextTick } from "vue";
import { START_LOCATION, type RouteLocationNormalized, type Router } from "vue-router";

/*
 * Page transition inside the app. The look is in public/page-transition.css; full page loads to the
 * static pages are handled by public/page-transition.js.
 *
 * The browser takes a picture of the old page, Vue swaps the view, and the two are animated.
 * Between a card and its own page, the card opens into the page: the picture and the title travel from one to
 * the other, and an empty "rim" box grows from the card to the whole screen. They are paired by
 * `view-transition-name` and styled together through `view-transition-class: shared`.
 */
const NAMES = ["item-media", "item-title", "item-rim"] as const;

const slugOf = (route: RouteLocationNormalized) => (route.name === "item" ? String(route.params.slug) : null);
const onScreen = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.height > 20 && r.bottom > 0 && r.top < innerHeight;
};

/** The picture and title of an item on the page shown now: on its own page, or on its card. */
function sharedParts(slug: string, detail: boolean): (HTMLElement | null)[] {
  const hero = document.querySelector<HTMLImageElement>(".d-hero img");
  // A picture that is still loading would arrive half drawn, so it stays out of the animation.
  const heroDrawn = !hero || (hero.complete && hero.naturalWidth > 0);
  if (detail) return [heroDrawn ? document.querySelector(".d-hero") : null, document.querySelector(".d-side h1")];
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

/** Where the card sits on screen, for the window that opens from it and closes into it. */
function measureCard(card: Element, rim: HTMLElement) {
  const r = card.getBoundingClientRect();
  const { clientWidth: width, clientHeight: height } = document.documentElement;
  const px = (n: number) => `${Math.max(0, n)}px`;
  const vars = {
    top: px(r.top),
    right: px(width - r.right),
    bottom: px(height - r.bottom),
    left: px(r.left),
    x: `${r.left + r.width / 2}px`,
    y: `${r.top + r.height / 2}px`,
  };
  for (const [key, value] of Object.entries(vars)) document.documentElement.style.setProperty(`--card-${key}`, value);
  Object.assign(rim.style, { inset: "", top: `${r.top}px`, left: `${r.left}px`, width: `${r.width}px`, height: `${r.height}px` });
}

/** The rim at the size of the whole screen, as on the project page. */
const fillScreen = (rim: HTMLElement) => Object.assign(rim.style, { width: "", height: "", inset: "0" });

/** Give the project picture a moment to load, so it has a size to grow into. */
async function heroReady() {
  const img = document.querySelector<HTMLImageElement>(".d-hero img");
  if (!img || img.complete) return;
  await Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 400))]);
}

// Swiping back in Safari already animates the page, so don't animate it twice.
// Listens from import time: it has to run before the router's own popstate listener.
let nativeSwipe = false;
window.addEventListener("popstate", (e) => (nativeSwipe = e.hasUAVisualTransition === true));

export function installPageTransition(router: Router) {
  let finishSwap: (() => void) | undefined;

  // iOS only shows :active (the card's press) when something listens for touches.
  document.addEventListener("touchstart", () => {}, { passive: true });

  router.beforeResolve((to, from) => {
    const skip = nativeSwipe;
    nativeSwipe = false;
    if (from === START_LOCATION || to.path === from.path || !document.startViewTransition) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Also for a swipe, so the last transition's styles don't replay entrances on the page swiped to.
    const root = document.documentElement;
    window.setNavDirection?.(router.resolve(from.fullPath).href, router.resolve(to.fullPath).href);
    root.removeAttribute("data-shared");
    if (skip) return;

    const slug = slugOf(to) ? (slugOf(from) ? null : slugOf(to)) : slugOf(from);
    const rim = document.createElement("div");
    rim.className = "card-rim";
    rim.setAttribute("aria-hidden", "true");

    /** Names the picture, the title and the rim on the page shown now. */
    function nameShared(detail: boolean) {
      const parts = sharedParts(slug!, detail);
      if (!parts.some((el) => el && onScreen(el))) return [];
      const card = detail ? null : (parts[0] ?? parts[1])!.closest(".project")!;
      if (card) measureCard(card, rim);
      else fillScreen(rim);
      document.body.append(rim);
      return nameParts([...parts, rim]);
    }

    let named = slug ? nameShared(!!slugOf(from)) : [];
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
        rim.remove();
        if (slug && hadParts) {
          if (slugOf(to)) await heroReady();
          named = nameShared(!!slugOf(to));
        }
        root.toggleAttribute("data-shared", named.length > 0);
      });
      const end = () => {
        clearParts(named);
        rim.remove();
      };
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
