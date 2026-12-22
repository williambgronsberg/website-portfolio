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

/** Give the project picture a moment to load. Until it has, ItemView shows the card's picture in its place. */
async function heroReady() {
  const img = document.querySelector<HTMLImageElement>(".d-hero img");
  if (!img || img.complete) return;
  await Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 150))]);
}

/** Without a view transition (older browser, or the browser skipped it): open the window by hand, minus the travelling parts. */
function openWindow(card: DOMRect) {
  const app = document.getElementById("app");
  if (!app?.animate) return;
  const page = app.getBoundingClientRect();
  const inset = (r: { top: number; right: number; bottom: number; left: number }, round: number) =>
    `inset(${r.top - page.top}px ${page.right - r.right}px ${page.bottom - r.bottom}px ${r.left - page.left}px round ${round}px)`;
  const screen = { top: 0, left: 0, right: page.right, bottom: innerHeight };
  const timing = { duration: 520, easing: "cubic-bezier(.32, .72, 0, 1)" };
  app.animate({ clipPath: [inset(card, 8), inset(screen, 0)], opacity: [0.2, 1, 1] }, timing);

  const rim = document.createElement("div");
  rim.className = "card-rim card-rim-drawn";
  document.body.append(rim);
  const box = (r: { top: number; right: number; bottom: number; left: number }) => ({
    top: `${r.top}px`,
    left: `${r.left}px`,
    width: `${r.right - r.left}px`,
    height: `${r.bottom - r.top}px`,
  });
  const drawn = rim.animate([{ ...box(card), opacity: 1 }, { ...box(screen), opacity: 0 }], timing);
  drawn.onfinish = drawn.oncancel = () => rim.remove();
}

// Swiping back in Safari already animates the page, so don't animate it twice.
// Listens from import time: it has to run before the router's own popstate listener.
let nativeSwipe = false;
window.addEventListener("popstate", (e) => (nativeSwipe = e.hasUAVisualTransition === true));

export function installPageTransition(router: Router) {
  let finishSwap: (() => void) | undefined;
  let openByHand: (() => void) | undefined;
  // The newest transition owns the names. An older one that ends late must not remove them:
  // that made a card open without its picture right after another one had closed.
  let current = 0;
  let named: HTMLElement[] = [];

  // iOS only shows :active (the card's press) when something listens for touches.
  document.addEventListener("touchstart", () => {}, { passive: true });

  router.beforeResolve((to, from) => {
    const skip = nativeSwipe;
    nativeSwipe = false;
    openByHand = undefined;
    if (from === START_LOCATION || to.path === from.path) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Also for a swipe, so the last transition's styles don't replay entrances on the page swiped to.
    const root = document.documentElement;
    window.setNavDirection?.(router.resolve(from.fullPath).href, router.resolve(to.fullPath).href);
    root.removeAttribute("data-shared");
    if (skip) return;

    const id = ++current;
    clearParts(named);
    named = [];

    // Remember where the tapped card is, in case the browser can't or won't run the transition.
    const openSlug = slugOf(from) ? null : slugOf(to);
    const cardRect =
      openSlug &&
      [...document.querySelectorAll(`.project[data-slug="${CSS.escape(openSlug)}"]`)].find(onScreen)?.getBoundingClientRect();
    if (!document.startViewTransition) {
      if (cardRect) openByHand = () => openWindow(cardRect);
      return;
    }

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

    named = slug ? nameShared(!!slugOf(from)) : [];
    const hadParts = named.length > 0;

    return new Promise<void>((proceed) => {
      const transition = document.startViewTransition(async () => {
        await new Promise<void>((done) => {
          finishSwap?.();
          finishSwap = done;
          proceed();
        });
        rim.remove();
        if (id !== current) return;
        clearParts(named);
        named = [];
        if (slug && hadParts) {
          if (slugOf(to)) await heroReady();
          named = nameShared(!!slugOf(to));
        }
        root.toggleAttribute("data-shared", named.length > 0);
      });
      const end = () => {
        rim.remove();
        if (id !== current) return;
        clearParts(named);
        named = [];
      };
      transition.ready.catch(() => {
        // Skipped because of a quick second tap: fine, that one animates. Skipped by the browser: do it by hand.
        if (id !== current || !cardRect) return;
        const open = () => openWindow(cardRect);
        if (router.currentRoute.value.path === to.path) open();
        else openByHand = open; // skipped before the new page was in place
      });
      transition.finished.then(end, end);
    });
  });

  function endSwap() {
    const done = finishSwap;
    finishSwap = undefined;
    // Wait for the new view and its scroll position before the browser takes the second picture.
    if (done) nextTick(() => setTimeout(done));

    const byHand = openByHand;
    openByHand = undefined;
    if (byHand) nextTick(() => setTimeout(byHand));
  }
  router.afterEach(endSwap);
  router.onError(endSwap);
}
