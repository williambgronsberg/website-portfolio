/**
 * Haptic feedback on taps, as widely as the web allows:
 *  - Android (Chrome, Edge, Samsung Internet, Opera…): the Vibration API.
 *  - iPhone/iPad (Safari and every iOS browser, iOS 18+): Safari has no Vibration API,
 *    but toggling an <input type="checkbox" switch> plays the system haptic, so we click
 *    a hidden one. iOS only plays it while it is handling the tap itself, so the first
 *    tick must run synchronously in the click handler (not in a setTimeout).
 *  - Desktop: the MX Master 4 mouse, if the visitor turns it on in the footer (see mouseHaptics.ts).
 *  - Older iOS: no vibration API, so it does nothing.
 */
import { mouseHaptic, restoreMouseHaptics } from "./mouseHaptics";

export type HapticKind = "tap" | "success" | "error";

const PATTERNS: Record<HapticKind, number | number[]> = {
  // Under ~15ms many Android vibration motors don't spin up at all.
  tap: 18,
  success: [18, 70, 18],
  error: [30, 60, 30, 60, 30],
};
const IOS_TICKS: Record<HapticKind, number> = { tap: 1, success: 2, error: 3 };

const canVibrate = typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
export const isTouch = typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;
const isIOS =
  typeof navigator !== "undefined" &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

function iosTick() {
  const label = document.createElement("label");
  label.ariaHidden = "true";
  label.style.display = "none";
  label.dataset.haptic = "";
  const input = document.createElement("input");
  input.type = "checkbox";
  input.setAttribute("switch", "");
  label.appendChild(input);
  document.head.appendChild(label);
  label.click();
  label.remove();
}

export function haptic(kind: HapticKind = "tap") {
  if (!isTouch) return mouseHaptic(kind);
  try {
    if (canVibrate) {
      navigator.vibrate(PATTERNS[kind]);
    } else if (isIOS) {
      iosTick(); // synchronous: still inside the user's tap
      for (let i = 1; i < IOS_TICKS[kind]; i++) setTimeout(iosTick, i * 90);
    }
  } catch {
    // Haptics are a nice-to-have; never let them break a tap.
  }
}

const INTERACTIVE =
  'a[href], button:not(:disabled), label, summary, [role="button"], input[type="checkbox"], input[type="radio"], select';

/** One light tap for every link, button and toggle on the site. */
export function installTapHaptics() {
  if (!isTouch) {
    restoreMouseHaptics();
    installTickOnClick();
  } else if (canVibrate) {
    installTickOnClick();
    installScrollTicks();
  } else if (isIOS) installIOSTapSwitches();
}

/*
 * Ratchet ticks while scrolling (Android only: iOS plays web haptics only on a tap).
 * The longer you keep scrolling without pausing, the tighter it gets: the ticks come
 * closer together (200px → 50px apart) and stronger (12ms → 26ms). A short pause resets it.
 * Chrome ignores vibrate() until the visitor has tapped the page once.
 */
const SCROLL = { maxTension: 3000, stepFrom: 200, stepTo: 50, msFrom: 12, msTo: 26, minGap: 40, resetAfter: 220 };

function installScrollTicks() {
  let lastY = window.scrollY;
  let sinceTick = 0;
  let tension = 0;
  let lastTick = 0;
  let idle: number | undefined;

  window.addEventListener(
    "scroll",
    () => {
      const y = window.scrollY;
      const moved = Math.abs(y - lastY);
      lastY = y;
      if (!moved) return;
      // A jump (anchor link, scroll restore) isn't a drag: reset instead of ticking.
      if (moved > window.innerHeight) {
        tension = 0;
        sinceTick = 0;
        return;
      }

      tension += moved;
      sinceTick += moved;
      clearTimeout(idle);
      idle = window.setTimeout(() => {
        tension = 0;
        sinceTick = 0;
      }, SCROLL.resetAfter);

      const t = Math.min(tension / SCROLL.maxTension, 1);
      if (sinceTick < SCROLL.stepFrom - (SCROLL.stepFrom - SCROLL.stepTo) * t) return;
      sinceTick = 0;

      const now = performance.now();
      if (now - lastTick < SCROLL.minGap) return;
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
      lastTick = now;
      try {
        navigator.vibrate(Math.round(SCROLL.msFrom + (SCROLL.msTo - SCROLL.msFrom) * t));
      } catch {
        // never let haptics break scrolling
      }
    },
    { passive: true },
  );
}

function installTickOnClick() {
  let last = 0;
  document.addEventListener(
    "click",
    (e) => {
      const target = e.target as Element | null;
      if (!target || target.closest("[data-haptic]")) return; // our own hidden switch
      if (!target.closest(INTERACTIVE)) return;
      // Enter and Space also click, but then the hand is not on the mouse.
      if (!isTouch && e.detail === 0) return;
      // A tap on a <label> also clicks its input: count it once.
      const now = performance.now();
      if (now - last < 60) return;
      last = now;
      haptic("tap");
    },
    { capture: true, passive: true },
  );
}

/*
 * iOS 26.5+ only plays the switch haptic when a real finger taps the switch's <label>;
 * clicking it from script (label.click()) no longer ticks. So every link and button gets
 * an invisible <label> with a switch laid over it (as its last child, so :active/:hover
 * still apply to the real element). The finger taps the label → the switch toggles and
 * iOS plays the tick → we pass the tap on to the real link/button with host.click().
 */
const IOS_HOSTS = 'a[href], button, summary, [role="button"], label.nav-btn';

function attachTapSwitch(host: HTMLElement) {
  // Vue can wipe extra children when it re-renders a link's text, so check for the label itself.
  if (host.querySelector(":scope > .haptic-tap") || host.closest("[data-haptic], [contenteditable]")) return;
  if (getComputedStyle(host).position === "static") host.style.position = "relative";

  const label = document.createElement("label");
  label.className = "haptic-tap";
  label.setAttribute("data-haptic", "");
  label.setAttribute("aria-hidden", "true");
  const input = document.createElement("input");
  input.type = "checkbox";
  input.setAttribute("switch", "");
  input.tabIndex = -1;
  label.appendChild(input);

  // The label's own click: keep it away from the host's handlers (e.g. RouterLink),
  // let the browser toggle the switch, and replay the tap on the real element.
  label.addEventListener("click", (e) => {
    if (e.target !== label) return;
    e.stopPropagation();
    if (host instanceof HTMLButtonElement && host.disabled) return;
    host.click();
  });
  // The click the label sends to the switch must not reach the host either.
  input.addEventListener("click", (e) => e.stopPropagation());

  host.appendChild(label);
}

function installIOSTapSwitches() {
  const scan = (root: ParentNode) => {
    root.querySelectorAll<HTMLElement>(IOS_HOSTS).forEach(attachTapSwitch);
  };
  scan(document);
  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      scan(document);
    });
  }).observe(document.body, { childList: true, subtree: true });
}
