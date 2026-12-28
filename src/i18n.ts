import { createI18n } from "vue-i18n";
import en from "@/locales/en.json";
import nb from "@/locales/nb.json";

export type Locale = "en" | "nb";
const KEY = "lang";

/** Your own choice first, then the first of your browser's languages that the site has. English for everyone else. */
function detect(): Locale {
  try {
    const chosen = localStorage.getItem(KEY);
    if (chosen === "en" || chosen === "nb") return chosen;
  } catch {
    // Storage can be blocked. Then the browser decides.
  }
  for (const lang of navigator.languages ?? [navigator.language]) {
    if (/^(nb|nn|no)\b/i.test(lang)) return "nb";
    if (/^en\b/i.test(lang)) return "en";
  }
  return "en";
}

export const i18n = createI18n({ legacy: false, locale: detect() as Locale, fallbackLocale: "en", messages: { en, nb } });

const showLang = () => (document.documentElement.lang = i18n.global.locale.value);
showLang();

export function setLocale(locale: Locale) {
  i18n.global.locale.value = locale;
  showLang();
  try {
    localStorage.setItem(KEY, locale);
  } catch {
    // Lasts until the page is closed, then.
  }
}
