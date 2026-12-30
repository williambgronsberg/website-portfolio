import { ref } from "vue";
import type { HapticKind } from "./haptics";

/**
 * Haptics in the Logitech MX Master 4, through the HapticWeb plugin (https://haptics.jmw.nz).
 * The plugin runs on the visitor's own computer: local.jmw.nz points to 127.0.0.1.
 * Chrome asks before a site may contact it, so nothing connects until the visitor turns it on in the footer.
 */
const ADDRESS = "wss://local.jmw.nz:41443/ws";
const KEY = "mouse-haptics";
// The plugin's own numbers: sharp_collision, completed and angry_alert.
const WAVEFORMS: Record<HapticKind, number> = { tap: 0, success: 7, error: 13 };
// Long, because the visitor may have to answer Chrome's question first.
const PATIENCE = 30_000;
const RETRY = 10_000;

export const mouseHapticsOn = ref(false);

let socket: WebSocket | null = null;
let opening: Promise<boolean> | null = null;
let lastTry = 0;

function remember(on: boolean) {
  mouseHapticsOn.value = on;
  try {
    if (on) localStorage.setItem(KEY, "on");
    else localStorage.removeItem(KEY);
  } catch {
    // Private windows may refuse storage: it then only lasts for this visit.
  }
}

function connect(): Promise<boolean> {
  if (socket?.readyState === WebSocket.OPEN) return Promise.resolve(true);
  return (opening ??= new Promise<boolean>((resolve) => {
    lastTry = Date.now();
    const ws = new WebSocket(ADDRESS);
    const timer = setTimeout(() => ws.close(), PATIENCE);
    ws.onopen = () => {
      clearTimeout(timer);
      socket = ws;
      resolve(true);
    };
    // Also comes after an error, when there is no plugin or the visitor said no.
    ws.onclose = () => {
      clearTimeout(timer);
      if (socket === ws) socket = null;
      resolve(false);
    };
  })
    // Some browsers and extensions block local addresses outright.
    .catch(() => false)
    .finally(() => (opening = null)));
}

const play = (kind: HapticKind) => socket?.send(new Uint8Array([WAVEFORMS[kind]]));

export function mouseHaptic(kind: HapticKind) {
  if (!mouseHapticsOn.value) return;
  if (socket?.readyState === WebSocket.OPEN) return play(kind);
  // The first click of the visit, or the plugin was restarted.
  const asked = Date.now();
  if (opening || asked - lastTry < RETRY) return;
  void connect().then((ok) => {
    // A tick that comes long after the click only confuses.
    if (ok && Date.now() - asked < 300) play(kind);
  });
}

/** Returns false when it was turned on but the plugin could not be reached. */
export async function toggleMouseHaptics(): Promise<boolean> {
  if (mouseHapticsOn.value) {
    remember(false);
    socket?.close();
    return true;
  }
  const ok = await connect();
  if (ok) remember(true);
  return ok;
}

/** For visitors who turned it on before. The first click connects, so loading the page never asks anything. */
export function restoreMouseHaptics() {
  try {
    mouseHapticsOn.value = localStorage.getItem(KEY) === "on";
  } catch {
    // No storage, nothing to restore.
  }
}
