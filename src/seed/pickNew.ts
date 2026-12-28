import type { ItemInput } from "@/types";

/**
 * Which built-in items the admin page should add by itself.
 * `known` is every slug it has handled before, so something you deleted never comes back.
 * The first time there is no such list yet: then only drafts count as new, because the old
 * published cards may be missing on purpose.
 */
export function pickNew(seed: ItemInput[], have: Set<string>, known: string[] | null): ItemInput[] {
  return seed.filter((s) => !have.has(s.slug) && (known ? !known.includes(s.slug) : s.status === "draft"));
}
