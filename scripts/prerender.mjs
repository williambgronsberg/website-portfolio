// Runs after `vite build`. Writes a real HTML file for every page so that:
//  1. GitHub Pages answers 200 instead of 404 for /projects, /articles, /p/<slug> …
//     (link-preview bots such as Microsoft Teams ignore pages that return 404), and
//  2. every project/article gets its own title, description and image in link previews.
//
// GitHub Pages serves dist/p/<slug>.html at /p/<slug> with no redirect.
// Items published after the last build still open fine (through 404.html); the
// scheduled workflow rebuilds regularly so they get their own preview too.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { loadEnv } from "vite";

const SITE = "https://williambgronsberg.no";
const DIST = "dist";
const DEFAULT_IMAGE = `${SITE}/assets/og-image.png`;

const template = readFileSync(join(DIST, "index.html"), "utf8");
// Same text as the Vue views, so crawlers that don't run JavaScript read what visitors see.
const copy = JSON.parse(readFileSync("src/locales/en.json", "utf8"));
const BASE = (process.env.BASE_PATH || "/").replace(/\/$/, "");
const env = loadEnv("production", process.cwd(), "VITE_");

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function absoluteUrl(url) {
  if (!url) return null;
  if (/^https?:\/\//.test(url)) return encodeURI(decodeURI(url));
  if (url.startsWith("/")) return SITE + encodeURI(decodeURI(url));
  return null;
}

/** Replaces the content="" of a meta tag (by property= or name=) in the template. */
function setMeta(html, key, value) {
  const re = new RegExp(`(<meta (?:property|name)="${key}" content=")[^"]*(")`);
  return html.replace(re, `$1${escapeHtml(value)}$2`);
}

function render({ path, title, description, image, imageIsDefault, noindex = false, body = "", schema = null }) {
  const url = SITE + path;
  let html = template;
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`);
  html = html.replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`);
  html = setMeta(html, "description", description);
  for (const key of ["og:title", "twitter:title"]) html = setMeta(html, key, title);
  for (const key of ["og:description", "twitter:description"]) html = setMeta(html, key, description);
  for (const key of ["og:image", "og:image:secure_url", "twitter:image"]) html = setMeta(html, key, image);
  html = setMeta(html, "og:url", url);
  html = setMeta(html, "og:image:alt", title);
  if (path.startsWith("/p/")) html = setMeta(html, "og:type", "article");
  // Private pages stay out of Google (and out of sitelinks under the main result).
  if (noindex) html = setMeta(html, "robots", "noindex, nofollow");
  // Type/width/height only describe the default 1200×630 PNG card.
  if (!imageIsDefault) html = html.replace(/\s*<meta property="og:image:(width|height|type)" content="[^"]*">/g, "");
  // Function replacements: item text may contain "$&" and similar patterns.
  if (schema) {
    const json = JSON.stringify({ "@context": "https://schema.org", ...schema }).replace(/</g, "\\u003c");
    html = html.replace("</head>", () => `<script type="application/ld+json">${json}</script>\n</head>`);
  }
  if (body) html = html.replace('<div id="app"></div>', () => `<div id="app"><div class="prerendered">${body}</div></div>`);
  return html;
}

// ===== Page text (replaced by Vue when it mounts) =====
const p = (text) => (text ? `<p>${escapeHtml(text)}</p>` : "");
const href = (url) => escapeHtml(url.startsWith("/") && !url.startsWith("//") ? BASE + url : url);
const a = (url, label) => (/^(https?:|mailto:|\/)/.test(url) ? `<a href="${href(url)}">${escapeHtml(label)}</a>` : escapeHtml(label));
const siteNav = `<nav>${[["/", "Home"], ["/projects", "Projects"], ["/articles", "Articles"], ["/services/", "Services and prices"], ["/tjenester/", "Tjenester og priser"]]
  .map(([url, label]) => a(url, label)).join(" · ")}</nav>`;
const metaRows = (item) => (item.meta ?? []).filter((m) => m.value).map((m) => p(`${m.label}: ${m.value}`)).join("");
const card = (item) => `<article><h3>${a(item.link || `/p/${item.slug}`, item.title)}</h3>${p(item.summary)}${metaRows(item)}</article>`;
const byKind = (kind) => items.filter((i) => i.kind === kind).sort((x, y) => (x.order ?? 0) - (y.order ?? 0));

function homeBody() {
  const sections = Object.entries(copy.home.sections).map(([kind, s]) =>
    `<section><h2>${escapeHtml(s.title)}</h2>${p(s.label)}${s.intro.map(p).join("")}${byKind(kind).filter((i) => i.featured).map(card).join("")}</section>`);
  return `${siteNav}<main><h1>${NAME}</h1>${p(copy.home.about)}${sections.join("")}</main>`;
}

function archiveBody(kind) {
  const c = copy.archive[kind];
  return `${siteNav}<main><h1>${escapeHtml(c.title.join(" "))}</h1>${c.lead.map(p).join("")}${byKind(kind).map(card).join("")}</main>`;
}

/** Same block rules as parseBody() in src/types.ts. */
function articleBody(text) {
  return (text ?? "").split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean).map((b) =>
    b.startsWith("### ") ? `<h3>${escapeHtml(b.slice(4).trim())}</h3>`
    : b.startsWith("## ") ? `<h2>${escapeHtml(b.slice(3).trim())}</h2>`
    : b.startsWith("> ") ? `<blockquote>${escapeHtml(b.replace(/^> ?/gm, "").trim())}</blockquote>`
    : p(b)).join("");
}

function itemBody(item) {
  const lead = (item.lead ?? []).filter(Boolean);
  const links = [...(item.link ? [{ url: item.link, label: "Open project" }] : []), ...(item.links ?? [])].filter((l) => l.url);
  return `${siteNav}<main><h1>${escapeHtml(item.title)}</h1>${p(item.caption)}${(lead.length ? lead : [item.summary]).map(p).join("")}`
    + metaRows(item)
    + links.map((l) => `<p>${a(l.url, l.label || l.url)}</p>`).join("")
    + (item.kind === "article" && item.keyPoints?.length ? `<h2>The short version</h2><ul>${item.keyPoints.map((k) => `<li>${escapeHtml(k)}</li>`).join("")}</ul>` : "")
    + articleBody(item.body)
    + (item.setup ? `<h2>The prompt</h2><pre>${escapeHtml(item.setup)}</pre>` : "")
    + (item.sections ?? []).map((s) => `<section><h2>${escapeHtml(s.heading)}</h2>${p(s.body)}</section>`).join("")
    + "</main>";
}

function itemSchema(item, description, image) {
  const url = `${SITE}/p/${item.slug}`;
  return {
    "@type": item.kind === "article" ? "Article" : "CreativeWork",
    "@id": `${url}#item`,
    url,
    [item.kind === "article" ? "headline" : "name"]: item.title,
    description,
    image,
    author: { "@type": "Person", "@id": `${SITE}/#person`, name: NAME, url: `${SITE}/` },
    ...(item.createdAt && { datePublished: item.createdAt }),
    ...(item.updatedAt && { dateModified: item.updatedAt }),
    ...(item.tags?.length && { keywords: item.tags.join(", ") }),
  };
}

function write(path, html) {
  const file = join(DIST, `${path.replace(/^\//, "")}.html`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
  return file;
}

// ===== Fixed pages =====
const NAME = "William Berge Grønsberg";
const pages = [
  { path: "/projects", title: `All projects · ${NAME}`, description: "Every project: web design, frontend, school and internship work." },
  { path: "/articles", title: `Articles · ${NAME}`, description: "Articles, reflections and documentation from school, internship and personal projects." },
  { path: "/login", title: `Admin · ${NAME}`, description: "Admin login.", noindex: true },
  { path: "/admin", title: `Admin · ${NAME}`, description: "Admin.", noindex: true },
];

// ===== One page per published item (from Firestore) =====
const fromValue = (v) =>
  v == null ? null
  : "stringValue" in v ? v.stringValue
  : "booleanValue" in v ? v.booleanValue
  : "integerValue" in v ? Number(v.integerValue)
  : "doubleValue" in v ? v.doubleValue
  : "timestampValue" in v ? v.timestampValue
  : "nullValue" in v ? null
  : "mapValue" in v ? Object.fromEntries(Object.entries(v.mapValue.fields ?? {}).map(([k, x]) => [k, fromValue(x)]))
  : "arrayValue" in v ? (v.arrayValue.values ?? []).map(fromValue)
  : null;

async function publishedItems() {
  const project = env.VITE_FIREBASE_PROJECT_ID;
  const key = env.VITE_FIREBASE_API_KEY;
  if (!project || !key) throw new Error("No Firebase config in .env.production");
  const res = await fetch(
    `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents:runQuery?key=${key}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: "items" }],
          where: { fieldFilter: { field: { fieldPath: "status" }, op: "EQUAL", value: { stringValue: "published" } } },
        },
      }),
    }
  );
  if (!res.ok) throw new Error(`Firestore ${res.status}: ${await res.text()}`);
  const rows = await res.json();
  return rows
    .filter((r) => r.document)
    .map((r) => ({
      slug: r.document.name.split("/").pop(),
      ...Object.fromEntries(Object.entries(r.document.fields).map(([k, v]) => [k, fromValue(v)])),
    }));
}

let items = [];
try {
  items = await publishedItems();
  for (const item of items) {
    // Items that link elsewhere never open /p/<slug>, but a page is harmless and keeps old links working.
    const thumb = item.thumb?.type === "image" ? item.thumb.url : null;
    const hero = item.hero && !/\.(mp4|webm|mov|m4v)(\?|$)/i.test(item.hero) ? item.hero : null;
    const image = absoluteUrl(hero) ?? absoluteUrl(thumb) ?? DEFAULT_IMAGE;
    const description = (item.summary || "").trim() || `${item.title} by ${NAME}.`;
    write(`/p/${item.slug}`, render({
      path: `/p/${item.slug}`,
      title: `${item.title} · ${NAME}`,
      description,
      image,
      imageIsDefault: image === DEFAULT_IMAGE,
      body: itemBody(item),
      schema: itemSchema(item, description, image),
    }));
  }
  console.log(`prerender: ${pages.length} pages + ${items.length} items`);
} catch (err) {
  // Never fail the deploy over this: those pages still open through 404.html.
  console.warn(`prerender: skipped items (${err.message})`);
}

// Written after the items are loaded, because these pages list them.
// dist/404.html was copied before this and stays empty, so unknown URLs don't show the home page text.
const bodies = { "/projects": () => archiveBody("project"), "/articles": () => archiveBody("article") };
for (const page of pages)
  write(page.path, render({ ...page, image: DEFAULT_IMAGE, imageIsDefault: true, body: bodies[page.path]?.() }));
writeFileSync(
  join(DIST, "index.html"),
  template.replace('<div id="app"></div>', () => `<div id="app"><div class="prerendered">${homeBody()}</div></div>`)
);

// ===== sitemap.xml =====
// Public pages only (no /login, /admin). Rebuilt on every deploy, like the pages above.
// Items are listed only when their card opens a site-relative page (legacy static pages such as /project-side-edge/).
// Left out:
//  - no link       → /p/<slug> pages are kept off the sitemap; they still open, they just aren't advertised
//  - external link → not on this site
const lastmod = (ts) => (ts ? `\n    <lastmod>${String(ts).slice(0, 10)}</lastmod>` : "");
const isSiteRelative = (url) => url.startsWith("/") && !url.startsWith("//");
const itemPath = (item) =>
  item.link && isSiteRelative(item.link) ? encodeURI(decodeURI(item.link.split(/[?#]/)[0])) : null;
const sitemapUrls = [
  { path: "/" },
  { path: "/projects" },
  { path: "/articles" },
  { path: "/tjenester/" },
  { path: "/services/" },
  ...items
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((item) => ({ path: itemPath(item), updated: item.updatedAt ?? item.createdAt }))
    .filter((entry) => entry.path),
].filter((entry, i, all) => all.findIndex((e) => e.path === entry.path) === i);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls
  .map(({ path, updated }) => `  <url>\n    <loc>${escapeHtml(SITE + path)}</loc>${lastmod(updated)}\n  </url>`)
  .join("\n")}
</urlset>
`;
writeFileSync(join(DIST, "sitemap.xml"), sitemap);
console.log(`prerender: sitemap.xml with ${sitemapUrls.length} urls`);
