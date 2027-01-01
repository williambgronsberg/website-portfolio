# website-portfolio

My portfolio at [williambgronsberg.no](https://williambgronsberg.no), with a built-in publish system.

**Cost:** 0 NOK/month
**Platform:** GitHub Pages + Firebase free tier (Spark), with Cloudinary's free tier optional
**Stack:** Vue 3 + Vite + TypeScript, set up the same way as `pc_loaner`

Log in at `/admin` to add, edit, reorder, hide or publish **projects**, **AI snacks**, **mockups** and **articles**. Changes show up on the site right away with no redeploy. Code changes deploy automatically when you push to `main`.

---

## How it works

| Part | What it does |
|---|---|
| `src/locales/` | All fixed text in English and Norwegian (vue-i18n). Visitors get the language of their browser, and can switch in the footer. `items.nb.ts` has the Norwegian texts of the built-in items; new ones are written under "Norwegian version" in `/admin` |
| `scripts/prerender.mjs` | Writes each page's text, link preview and structured data into its HTML, so search and AI crawlers can read it without JavaScript. New items get theirs on the next production release |
| `public/tjenester/`, `public/services/` | Services and prices, one page per language. Change prices in both |
| `public/help-box/` | The help box in the corner of every page. Its prices are in `facts.json`, and the build stops if they differ from the services pages |
| `help/` | Optional worker that lets an AI answer in the help box |
| `public/page-transition.*` | Animation between pages, shared by the app and the static pages (`src/pageTransition.ts` runs it inside the app) |
| `src/views/HomeView.vue` | Home page. Shows published items marked "Show on home page" |
| `src/views/AllProjectsView.vue` | `/projects`, every published project, with tag filters |
| `src/views/ItemView.vue` | `/p/<slug>`, the detail page (same layout as the Edge report) |
| `src/views/AdminView.vue` | `/admin`, the publish panel |
| `src/composables/useContent.ts` | Reads from and writes to Firestore |
| `firestore.rules` | Anyone can read published items. Only admins can see drafts or write |
| `/grenlandbygg/` | Client concept from the [grenlandbygg](https://github.com/williambgronsberg/grenlandbygg) repo. `release.yml` copies its `main` into the build, so changes there go live with the next production release |
| `public/` | Static files copied as-is (images, the old `project-side-edge` pages, CNAME) |

Without a Firebase config, the site still runs and shows the content from `src/seed/seed.ts`.

---

## Setup (once)

### 1. Create a Firebase project (free)
1. Go to the [Firebase Console](https://console.firebase.google.com) and click **Add project**.
2. Stay on the **Spark (free)** plan. Don't upgrade, and don't enable Storage, because it needs the paid plan.

### 2. Firestore
1. Go to **Firestore Database**, then **Create database**, and pick the region `europe-west1`.
2. Under **Rules**, paste in the contents of `firestore.rules` and click **Publish**.

### 3. Login
1. Go to **Authentication**, then **Get started**, and enable **Email/Password**.
2. Under **Users**, click **Add user** and enter your email and a strong password.
3. Copy the user's **User UID**.
4. In **Firestore**, create a collection `admins` with a document whose **ID is your UID**. It needs no fields (add a dummy field if the console insists).

Only users with a document in `admins` can publish. Anyone else who signs in is turned away.

### 4. Web config
1. Go to **Project settings**, then **Your apps**, then **Web**, and register an app. Don't tick Hosting.
2. Put the `VITE_FIREBASE_*` values in `.env.production`, which is committed and used by the GitHub Actions build, and in `.env` for local development (see `.env.example`). The web config isn't secret: it ships in the site's JavaScript anyway, and `firestore.rules` controls access.

The dev site (main, built by dev.yml) uses its own Firebase project, `test-8cfa9`, so testing on dev never touches prod data. dev.yml copies `.env.dev` to the gitignored `.env.production.local`, which Vite and `scripts/prerender.mjs` prefer over `.env.production`. Prod builds (release.yml, ci.yml) and the MCP server keep using `.env.production`.

### 5. Media (pick one)
- **Free, no extra account:** put images and videos in `public/assets/…`, push, then in the admin panel enter the path, for example `/assets/img/photo.jpg`. Any image URL works too.
- **Upload from the admin panel (free Cloudinary account, no card):**
  1. Create an account at [cloudinary.com](https://cloudinary.com).
  2. Go to **Settings → Upload → Add upload preset** and set **Signing mode: Unsigned**. Restrict it to images and videos and set a max file size.
  3. Add `VITE_CLOUDINARY_CLOUD_NAME` and `VITE_CLOUDINARY_UPLOAD_PRESET` to `.env` and `.env.production`.

  An unsigned preset lets anyone who finds it upload to your Cloudinary account. The free plan has hard limits, so the worst case is hitting the quota, not a bill.

### 6. GitHub Pages
1. Go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
2. Check that the custom domain is still `williambgronsberg.no`.
3. In Firebase, go to **Authentication → Settings → Authorized domains** and add `williambgronsberg.no`.

### 7. Import the existing content
Log in at `/admin` and click **Import existing content**. It adds the 11 cards from the old site.

After that, new items in `src/seed/seed.ts` are added by themselves as drafts the next time you open `/admin`. Items you have deleted don't come back.

---

## Development

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + build to dist/
npm run preview    # serve dist/ like GitHub Pages
```

## Firebase free tier limits

| Resource | Limit |
|---|---|
| Firestore reads | 50,000/day |
| Firestore writes | 20,000/day |
| Firestore storage | 1 GB |

A portfolio uses a tiny fraction of this. On the Spark plan, Firebase stops serving when a limit is hit. It never bills you.

---

## Google login

`/admin` has a **Continue with Google** button. Turn it on once in Firebase under **Authentication → Sign-in method → Add new provider → Google → Enable**. Only Google accounts that have an `admins/<uid>` document can get in.

## Short version of articles

Articles show a short version at the top (`keyPoints`). When you publish an article without one, `/admin` writes it with the summarizer built into desktop Chrome and waits for you to read it before you press **Publish** again. It runs on your own computer, so there is no API key. It reads English, not Norwegian. The first time, press **Write it for me**, because Chrome has to download the model.

## Help box

The box works without any setup: it gives the ready answers in `public/help-box/facts.json` and helps the visitor write you an email. To let an AI answer, deploy the worker in `help/`. It runs an open model on Cloudflare's free plan (10,000 neurons a day). When the free amount is used up, the box goes back to the ready answers, and nothing is billed as long as you stay on the Workers Free plan.

1. Create a free account at [cloudflare.com](https://dash.cloudflare.com/sign-up).
2. Deploy, and sign in when the browser opens:
   ```bash
   cd help && npx wrangler deploy
   ```
3. Put the address it prints in `API` at the top of `public/help-box/help-box.js`, and push.

After changing `facts.json`, deploy the worker again so the AI knows it too.

Don't use the free Gemini API for this: Google only allows its paid services in apps for visitors in the EEA, which includes Norway.

## MCP: write article and project drafts with Claude

`mcp/server.mjs` is an MCP server with eight tools: `list_articles`, `get_article`, `create_article_draft`, `update_article_draft`, and the same four for projects (`list_projects`, `get_project`, `create_project_draft`, `update_project_draft`). It is **draft-only**: it can't publish, unpublish or delete, and you publish drafts yourself in `/admin`.

It signs in as a separate bot admin account, so the Firestore rules still apply.

Setup (once):
1. In Firebase, go to **Authentication → Users → Add user** and create the bot, for example `mcp-bot@williambgronsberg.no` with a long random password.
2. Copy its **User UID**. In **Firestore**, create `admins/<that UID>`.
3. Install and register the server:
   ```bash
   cd mcp && npm install
   claude mcp add portfolio -s user \
     -e PORTFOLIO_MCP_EMAIL=mcp-bot@williambgronsberg.no \
     -e PORTFOLIO_MCP_PASSWORD='<the password>' \
     -- node "$(pwd)/server.mjs"
   ```
4. Ask Claude something like *"Write a draft article about …"* or *"Add my chess game as a project draft"*.

To revoke access, delete `admins/<bot UID>` in Firestore, or delete the bot user.
