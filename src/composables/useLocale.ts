import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { setLocale, type Locale } from "@/i18n";
import { itemsNb, wordsNb } from "@/locales/items.nb";
import { seedItems } from "@/seed/seed";
import { withBase, type Item } from "@/types";

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const word = (text: string) =>
  text
    .split(" / ")
    .map((w) => wordsNb[w] ?? w)
    .join(" / ");

/**
 * The item in the reader's language. Norwegian comes from the item itself when it is filled in under
 * "Norwegian version" in /admin. The built-in items have theirs in locales/items.nb.ts, which is only used
 * while the English text is unchanged, so an old translation never hides something you have rewritten.
 */
export function localizeItem(item: Item, locale: Locale): Item {
  if (locale !== "nb") return item;
  const own = item.nb;
  const seed = seedItems.find((s) => s.slug === item.slug);
  const built = itemsNb[item.slug];
  const card = seed && built && same([item.title, item.summary], [seed.title, seed.summary]) ? built : undefined;
  const text = seed && built && same([item.lead, item.body], [seed.lead, seed.body]) ? built : undefined;
  return {
    ...item,
    title: own?.title || card?.title || item.title,
    summary: own?.summary || card?.summary || item.summary,
    caption: card?.caption || word(item.caption),
    lead: own?.lead?.length ? own.lead : text?.lead ?? item.lead,
    body: own?.body || text?.body || item.body,
    keyPoints: own?.keyPoints?.length ? own.keyPoints : text?.keyPoints ?? item.keyPoints,
    links: item.links.map((l) => ({ ...l, label: word(l.label) })),
    meta: item.meta.map((m) => ({ label: word(m.label), value: word(m.value) })),
  };
}

export function useLocale() {
  const { t, tm, locale } = useI18n();
  const lang = computed(() => locale.value as Locale);
  return {
    t,
    /** A list of plain texts. */
    list: (key: string) => tm(key) as string[],
    lang,
    localize: (item: Item) => localizeItem(item, lang.value),
    word: (text: string) => (lang.value === "nb" ? word(text) : text),
    /** The services page exists once per language, so each can be found in its own language on Google. */
    services: computed(() => withBase(lang.value === "nb" ? "/tjenester/" : "/services/")),
    switchLocale: () => setLocale(lang.value === "nb" ? "en" : "nb"),
  };
}
