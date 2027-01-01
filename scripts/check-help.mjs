// Stops the build if the help box and the services pages disagree on a price, a name or what is included.
import { readFileSync } from "node:fs";

const clean = (s) => s.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/[\u2060\u200b]/g, "").replace(/(&nbsp;|\s)+/g, " ").toLowerCase();
const facts = JSON.parse(readFileSync("public/help-box/facts.json", "utf8"));
const pages = { en: "public/services/index.html", nb: "public/tjenester/index.html" };
let wrong = 0;
for (const [lang, file] of Object.entries(pages)) {
  const cards = readFileSync(file, "utf8").match(/<article class="service">[\s\S]*?<\/article>/g).map(clean);
  for (const s of facts.services.map((x) => x[lang])) {
    const card = cards.find((c) => c.trim().startsWith(clean(s.name)));
    for (const text of [s.name, s.price, s.note, s.about, ...s.includes]) {
      if (card?.includes(clean(text))) continue;
      console.error(`help box: "${text}" (${s.name}) is not on ${file}`);
      wrong++;
    }
  }
}
if (wrong) process.exit(1);
console.log("help box: same prices as the services pages");
