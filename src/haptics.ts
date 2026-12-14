/**
 * Haptic feedback on taps, as widely as the web allows:
 *  - Android (Chrome, Edge, Samsung Internet, Opera…): the Vibration API.
 *  - iPhone/iPad (Safari and every iOS browser, iOS 18+): Safari has no Vibration API,
 *    but toggling an <input type="checkbox" switch> plays the system haptic, so we click
 *    a hidden one. iOS only plays it while it is handling the tap itself, so the first
 *    tick must run synchronously in the click handler (not in a setTimeout).
 *  - Desktop and older iOS: no vibration hardware or API, so it does nothing.
 */

export type HapticKind = "tap" | "success" | "error";

const PATTERNS: Record<HapticKind, number | number[]> = {
  // Under ~15ms many Android vibration motors don't spin up at all.
  tap: 18,
  success: [18, 70, 18],
  error: [30, 60, 30, 60, 30],
};
const IOS_TICKS: Record<HapticKind, number> = { tap: 1, success: 2, error: 3 };

const canVibrate = typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
const isTouch = typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;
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
  if (!isTouch) return;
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
  if (!isTouch || (!canVibrate && !isIOS)) return;
  let last = 0;
  document.addEventListener(
    "click",
    (e) => {
      const target = e.target as Element | null;
      if (!target || target.closest("[data-haptic]")) return; // our own hidden switch
      if (!target.closest(INTERACTIVE)) return;
      // A tap on a <label> also clicks its input: count it once.
      const now = performance.now();
      if (now - last < 60) return;
      last = now;
      haptic("tap");
    },
    { capture: true, passive: true },
  );
}
