import { onBeforeUnmount, toValue, watchEffect, type MaybeRefOrGetter } from "vue";

/**
 * Sets <meta name="robots" content="noindex"> while `active` is true, and restores the
 * page's own value afterwards. Used on "Not found" screens: GitHub Pages serves those
 * with status 200 for some URLs (e.g. /projects.html), which Google reports as soft 404s.
 */
export function useNoindex(active: MaybeRefOrGetter<boolean> = true) {
  let meta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "robots";
    document.head.appendChild(meta);
  }
  const tag = meta;
  const original = tag.content || "index, follow";

  watchEffect(() => {
    tag.content = toValue(active) ? "noindex" : original;
  });
  onBeforeUnmount(() => {
    tag.content = original;
  });
}
