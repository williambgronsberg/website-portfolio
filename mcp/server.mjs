#!/usr/bin/env node
// MCP server for williambgronsberg.no: lets an AI assistant write article DRAFTS.
//
// Draft-only by design: it can list, read, create and edit draft articles, but it
// cannot publish, unpublish or delete. Review and publish drafts at /admin.
//
// It signs in as a dedicated bot admin (PORTFOLIO_MCP_EMAIL / PORTFOLIO_MCP_PASSWORD),
// so Firestore security rules still apply. Revoke access by deleting the bot's
// admins/<uid> document in Firestore.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  setDoc,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";

const SITE = "https://williambgronsberg.no";
const here = dirname(fileURLToPath(import.meta.url));

// ===== Firebase config: the same public web config the site uses =====
function readEnvFile(path) {
  const out = {};
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2];
  }
  return out;
}
const env = readEnvFile(join(here, "..", ".env.production"));
const app = initializeApp({
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
});
const auth = getAuth(app);
const db = getFirestore(app);

let signedIn = null;
function ensureSignedIn() {
  const email = process.env.PORTFOLIO_MCP_EMAIL;
  const password = process.env.PORTFOLIO_MCP_PASSWORD;
  if (!email || !password) {
    throw new Error("Missing PORTFOLIO_MCP_EMAIL / PORTFOLIO_MCP_PASSWORD in the MCP server's environment.");
  }
  signedIn ??= signInWithEmailAndPassword(auth, email, password).catch((err) => {
    signedIn = null;
    throw new Error(`Sign-in failed: ${err.code ?? err.message}`);
  });
  return signedIn;
}

// ===== Helpers (same conventions as src/types.ts) =====
function slugify(text) {
  return text
    .toLowerCase()
    .replace(/æ/g, "ae")
    .replace(/ø/g, "o")
    .replace(/å/g, "a")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const isVideo = (url) => /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url) || url.includes("/video/upload/");

/** Replaces the row with this label (keeping its position), adds it if missing, or removes it when value is empty. */
function setMetaRow(meta, label, value) {
  const index = meta.findIndex((m) => m.label === label);
  if (!value) return meta.filter((m) => m.label !== label);
  if (index === -1) return [...meta, { label, value }];
  return meta.map((m, i) => (i === index ? { ...m, value } : m));
}

/** Errors meant for the assistant (not-found, published, …), as opposed to unexpected failures. */
class UserError extends Error {}

function buildMeta(category, year) {
  const meta = [];
  if (category) meta.push({ label: "Category", value: category });
  if (year) meta.push({ label: "Year", value: String(year) });
  return meta;
}

function links(slug) {
  return {
    preview: `${SITE}/p/${slug}`,
    admin: `${SITE}/admin`,
    note: "Drafts are only visible when logged in at /admin. Publish from the admin panel.",
  };
}

const text = (value) => ({ content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value, null, 2) }] });
const fail = (message) => ({ isError: true, content: [{ type: "text", text: message }] });

async function run(fn) {
  try {
    await ensureSignedIn();
    return await fn();
  } catch (err) {
    return fail(err.message ?? String(err));
  }
}

// ===== Server =====
const server = new McpServer({ name: "wbg-portfolio", version: "1.0.0" });

const articleFields = {
  summary: z.string().max(400).describe("Short text shown on the article card (1–2 sentences)."),
  body: z
    .string()
    .describe(
      'The article text. Plain text, NOT HTML or full Markdown. Blank line = new paragraph, "## " = heading, "### " = subheading, "> " = quote.'
    ),
  key_points: z
    .array(z.string().max(200))
    .max(5)
    .describe("The short version shown at the top of the article: about 3 points, one plain sentence each, only facts from the body. Update it whenever the body changes."),
  category: z.string().max(60).describe('Shown on the card, e.g. "AI", "Internship", "Web design".'),
  year: z.union([z.string(), z.number()]).describe("Shown on the card, e.g. 2026."),
  caption: z.string().max(80).describe("Small caption under the title on the article page."),
  thumbnail_url: z
    .string()
    .describe("Card image or video: a site path like /assets/img/photo.jpg or a full https:// URL."),
  thumbnail_alt: z.string().describe("Alt text for the thumbnail."),
  hero_url: z.string().describe("Big image at the top of the article page (defaults to the thumbnail)."),
  featured: z.boolean().describe("Show on the home page once published (default true)."),
};

server.registerTool(
  "list_articles",
  {
    title: "List articles",
    description: "List the portfolio's articles with their slug, title and status (draft or published).",
    inputSchema: { status: z.enum(["draft", "published", "all"]).default("all").optional() },
    annotations: { readOnlyHint: true },
  },
  ({ status = "all" }) =>
    run(async () => {
      const snap = await getDocs(query(collection(db, "items"), where("kind", "==", "article")));
      const list = snap.docs
        .map((d) => ({ slug: d.id, title: d.data().title, status: d.data().status, order: d.data().order ?? 0 }))
        .filter((a) => status === "all" || a.status === status)
        .sort((a, b) => a.order - b.order);
      return text(list.length ? list : "No articles.");
    })
);

server.registerTool(
  "get_article",
  {
    title: "Get article",
    description: "Read one article (draft or published) by slug, including its full text.",
    inputSchema: { slug: z.string() },
    annotations: { readOnlyHint: true },
  },
  ({ slug }) =>
    run(async () => {
      const snap = await getDoc(doc(db, "items", slug));
      if (!snap.exists() || snap.data().kind !== "article") return fail(`No article with slug "${slug}".`);
      const { createdAt, updatedAt, ...data } = snap.data();
      return text({ slug, ...data, updatedAt: updatedAt?.toDate?.().toISOString(), ...links(slug) });
    })
);

server.registerTool(
  "create_article_draft",
  {
    title: "Create article draft",
    description:
      "Create a new article on williambgronsberg.no as a DRAFT. It is not visible to visitors until it is published from /admin.",
    inputSchema: {
      title: z.string().min(1).max(140),
      slug: z.string().optional().describe("URL name (/p/<slug>). Generated from the title if left out."),
      summary: articleFields.summary,
      body: articleFields.body,
      key_points: articleFields.key_points.optional(),
      category: articleFields.category.optional(),
      year: articleFields.year.optional(),
      caption: articleFields.caption.optional(),
      thumbnail_url: articleFields.thumbnail_url.optional(),
      thumbnail_alt: articleFields.thumbnail_alt.optional(),
      hero_url: articleFields.hero_url.optional(),
      featured: articleFields.featured.optional(),
    },
  },
  (args) =>
    run(async () => {
      const slug = slugify(args.slug || args.title);
      if (!slug) return fail("Could not make a slug from that title. Pass a slug.");
      const ref = doc(db, "items", slug);
      if ((await getDoc(ref)).exists()) return fail(`The slug "${slug}" is already used. Pick another slug.`);

      const articles = await getDocs(query(collection(db, "items"), where("kind", "==", "article")));
      const order = Math.max(0, ...articles.docs.map((d) => d.data().order ?? 0)) + 10;

      await setDoc(ref, {
        kind: "article",
        slug,
        title: args.title.trim(),
        summary: args.summary.trim(),
        body: args.body.trim(),
        keyPoints: args.key_points ?? [],
        meta: buildMeta(args.category, args.year ?? new Date().getFullYear()),
        thumb: args.thumbnail_url
          ? { type: isVideo(args.thumbnail_url) ? "video" : "image", url: args.thumbnail_url, alt: args.thumbnail_alt ?? args.title }
          : null,
        link: null,
        tags: [],
        hero: args.hero_url ?? "",
        caption: args.caption ?? "",
        lead: [],
        links: [],
        gallery: [],
        palette: [],
        sections: [],
        status: "draft",
        order,
        featured: args.featured ?? true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return text({ created: slug, status: "draft", ...links(slug) });
    })
);

server.registerTool(
  "update_article_draft",
  {
    title: "Update article draft",
    description:
      "Edit an existing DRAFT article. Only the fields you pass are changed. Published articles cannot be edited here (unpublish them in /admin first).",
    inputSchema: {
      slug: z.string(),
      title: z.string().min(1).max(140).optional(),
      summary: articleFields.summary.optional(),
      body: articleFields.body.optional(),
      key_points: articleFields.key_points.optional(),
      category: articleFields.category.optional(),
      year: articleFields.year.optional(),
      caption: articleFields.caption.optional(),
      thumbnail_url: articleFields.thumbnail_url.optional(),
      thumbnail_alt: articleFields.thumbnail_alt.optional(),
      hero_url: articleFields.hero_url.optional(),
      featured: articleFields.featured.optional(),
    },
  },
  ({ slug, ...args }) =>
    run(async () => {
      const ref = doc(db, "items", slug);
      // Read, check and write in one transaction, so an article published in /admin
      // between the check and the write is never modified by this tool.
      const changed = await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists() || snap.data().kind !== "article") throw new UserError(`No article with slug "${slug}".`);
        const current = snap.data();
        if (current.status !== "draft") {
          throw new UserError(`"${slug}" is published. This tool only edits drafts. Unpublish it in /admin first.`);
        }

        const fields = { updatedAt: serverTimestamp() };
        if (args.title !== undefined) fields.title = args.title.trim();
        if (args.summary !== undefined) fields.summary = args.summary.trim();
        if (args.body !== undefined) fields.body = args.body.trim();
        if (args.key_points !== undefined) fields.keyPoints = args.key_points;
        if (args.caption !== undefined) fields.caption = args.caption;
        if (args.hero_url !== undefined) fields.hero = args.hero_url;
        if (args.featured !== undefined) fields.featured = args.featured;
        if (args.category !== undefined || args.year !== undefined) {
          // Only touch the Category/Year rows; keep any other rows added in /admin.
          let meta = current.meta ?? [];
          if (args.category !== undefined) meta = setMetaRow(meta, "Category", args.category);
          if (args.year !== undefined) meta = setMetaRow(meta, "Year", String(args.year));
          fields.meta = meta;
        }
        if (args.thumbnail_url !== undefined) {
          fields.thumb = args.thumbnail_url
            ? {
                type: isVideo(args.thumbnail_url) ? "video" : "image",
                url: args.thumbnail_url,
                alt: args.thumbnail_alt ?? current.thumb?.alt ?? current.title,
              }
            : null;
        } else if (args.thumbnail_alt !== undefined && current.thumb) {
          fields.thumb = { ...current.thumb, alt: args.thumbnail_alt };
        }

        tx.update(ref, fields);
        return Object.keys(fields).filter((k) => k !== "updatedAt");
      });
      return text({ updated: slug, changed, status: "draft", ...links(slug) });
    })
);

// ===== Projects =====
// Same draft-only rules as articles: create and edit drafts, publish from /admin.

const linkRow = z.object({ label: z.string().min(1), url: z.string().min(1) });
const sectionRow = z.object({ heading: z.string().min(1), body: z.string() });

const projectFields = {
  summary: z.string().max(400).describe("Short text shown on the project card (1–2 sentences)."),
  type: z.string().max(60).describe('The card\'s "Type" row, e.g. "Web App", "Game", "Concept".'),
  tools: z.string().max(80).describe('The card\'s "Tools" row, e.g. "Vue / TypeScript / Firebase".'),
  year: z.union([z.string(), z.number()]).describe("Shown as a Year row, e.g. 2026."),
  caption: z.string().max(80).describe("Small caption under the title on the project page."),
  lead: z.array(z.string()).describe("Intro paragraphs at the top of the project page."),
  sections: z.array(sectionRow).describe("Page sections, each with a heading and plain-text body."),
  links: z.array(linkRow).describe('Buttons on the project page, e.g. [{label: "Live site", url: "https://…"}].'),
  link: z
    .string()
    .describe("Optional: an external URL the CARD opens instead of the /p/<slug> page. Usually leave out."),
  tags: z.array(z.string()).describe('Filter tags, e.g. ["web", "code"].'),
  thumbnail_url: articleFields.thumbnail_url,
  thumbnail_alt: articleFields.thumbnail_alt,
  hero_url: z.string().describe("Big image at the top of the project page."),
  featured: z.boolean().describe("Show on the home page once published (default true)."),
};

function projectMeta(meta, { type, tools, year }) {
  if (type !== undefined) meta = setMetaRow(meta, "Type", type);
  if (tools !== undefined) meta = setMetaRow(meta, "Tools", tools);
  if (year !== undefined) meta = setMetaRow(meta, "Year", String(year));
  return meta;
}

const thumbFrom = (url, alt) => (url ? { type: isVideo(url) ? "video" : "image", url, alt } : null);

server.registerTool(
  "list_projects",
  {
    title: "List projects",
    description: "List the portfolio's projects with their slug, title and status (draft or published).",
    inputSchema: { status: z.enum(["draft", "published", "all"]).default("all").optional() },
    annotations: { readOnlyHint: true },
  },
  ({ status = "all" }) =>
    run(async () => {
      const snap = await getDocs(query(collection(db, "items"), where("kind", "==", "project")));
      const list = snap.docs
        .map((d) => ({ slug: d.id, title: d.data().title, status: d.data().status, order: d.data().order ?? 0 }))
        .filter((p) => status === "all" || p.status === status)
        .sort((a, b) => a.order - b.order);
      return text(list.length ? list : "No projects.");
    })
);

server.registerTool(
  "get_project",
  {
    title: "Get project",
    description: "Read one project (draft or published) by slug, with all its page content.",
    inputSchema: { slug: z.string() },
    annotations: { readOnlyHint: true },
  },
  ({ slug }) =>
    run(async () => {
      const snap = await getDoc(doc(db, "items", slug));
      if (!snap.exists() || snap.data().kind !== "project") return fail(`No project with slug "${slug}".`);
      const { createdAt, updatedAt, ...data } = snap.data();
      return text({ slug, ...data, updatedAt: updatedAt?.toDate?.().toISOString(), ...links(slug) });
    })
);

server.registerTool(
  "create_project_draft",
  {
    title: "Create project draft",
    description:
      "Create a new project card and page on williambgronsberg.no as a DRAFT. It is not visible to visitors until it is published from /admin.",
    inputSchema: {
      title: z.string().min(1).max(140),
      slug: z.string().optional().describe("URL name (/p/<slug>). Generated from the title if left out."),
      summary: projectFields.summary,
      type: projectFields.type.optional(),
      tools: projectFields.tools.optional(),
      year: projectFields.year.optional(),
      caption: projectFields.caption.optional(),
      lead: projectFields.lead.optional(),
      sections: projectFields.sections.optional(),
      links: projectFields.links.optional(),
      link: projectFields.link.optional(),
      tags: projectFields.tags.optional(),
      thumbnail_url: projectFields.thumbnail_url.optional(),
      thumbnail_alt: projectFields.thumbnail_alt.optional(),
      hero_url: projectFields.hero_url.optional(),
      featured: projectFields.featured.optional(),
    },
  },
  (args) =>
    run(async () => {
      const slug = slugify(args.slug || args.title);
      if (!slug) return fail("Could not make a slug from that title. Pass a slug.");
      const ref = doc(db, "items", slug);
      if ((await getDoc(ref)).exists()) return fail(`The slug "${slug}" is already used. Pick another slug.`);

      const projects = await getDocs(query(collection(db, "items"), where("kind", "==", "project")));
      const order = Math.max(0, ...projects.docs.map((d) => d.data().order ?? 0)) + 10;

      await setDoc(ref, {
        kind: "project",
        slug,
        title: args.title.trim(),
        summary: args.summary.trim(),
        meta: projectMeta([], { type: args.type ?? "", tools: args.tools ?? "", year: args.year }),
        thumb: thumbFrom(args.thumbnail_url, args.thumbnail_alt ?? args.title),
        link: args.link || null,
        tags: args.tags ?? [],
        hero: args.hero_url ?? "",
        caption: args.caption ?? "",
        lead: args.lead ?? [],
        links: args.links ?? [],
        gallery: [],
        palette: [],
        sections: args.sections ?? [],
        body: "",
        status: "draft",
        order,
        featured: args.featured ?? true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return text({ created: slug, status: "draft", ...links(slug) });
    })
);

server.registerTool(
  "update_project_draft",
  {
    title: "Update project draft",
    description:
      "Edit an existing DRAFT project. Only the fields you pass are changed; lists (lead, sections, links, tags) are replaced whole. Published projects cannot be edited here.",
    inputSchema: {
      slug: z.string(),
      title: z.string().min(1).max(140).optional(),
      summary: projectFields.summary.optional(),
      type: projectFields.type.optional(),
      tools: projectFields.tools.optional(),
      year: projectFields.year.optional(),
      caption: projectFields.caption.optional(),
      lead: projectFields.lead.optional(),
      sections: projectFields.sections.optional(),
      links: projectFields.links.optional(),
      link: projectFields.link.optional(),
      tags: projectFields.tags.optional(),
      thumbnail_url: projectFields.thumbnail_url.optional(),
      thumbnail_alt: projectFields.thumbnail_alt.optional(),
      hero_url: projectFields.hero_url.optional(),
      featured: projectFields.featured.optional(),
    },
  },
  ({ slug, ...args }) =>
    run(async () => {
      const ref = doc(db, "items", slug);
      const changed = await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists() || snap.data().kind !== "project") throw new UserError(`No project with slug "${slug}".`);
        const current = snap.data();
        if (current.status !== "draft") {
          throw new UserError(`"${slug}" is published. This tool only edits drafts. Unpublish it in /admin first.`);
        }

        const fields = { updatedAt: serverTimestamp() };
        if (args.title !== undefined) fields.title = args.title.trim();
        if (args.summary !== undefined) fields.summary = args.summary.trim();
        if (args.caption !== undefined) fields.caption = args.caption;
        if (args.lead !== undefined) fields.lead = args.lead;
        if (args.sections !== undefined) fields.sections = args.sections;
        if (args.links !== undefined) fields.links = args.links;
        if (args.link !== undefined) fields.link = args.link || null;
        if (args.tags !== undefined) fields.tags = args.tags;
        if (args.hero_url !== undefined) fields.hero = args.hero_url;
        if (args.featured !== undefined) fields.featured = args.featured;
        if (args.type !== undefined || args.tools !== undefined || args.year !== undefined) {
          fields.meta = projectMeta(current.meta ?? [], args);
        }
        if (args.thumbnail_url !== undefined) {
          fields.thumb = thumbFrom(args.thumbnail_url, args.thumbnail_alt ?? current.thumb?.alt ?? current.title);
        } else if (args.thumbnail_alt !== undefined && current.thumb) {
          fields.thumb = { ...current.thumb, alt: args.thumbnail_alt };
        }

        tx.update(ref, fields);
        return Object.keys(fields).filter((k) => k !== "updatedAt");
      });
      return text({ updated: slug, changed, status: "draft", ...links(slug) });
    })
);

await server.connect(new StdioServerTransport());
