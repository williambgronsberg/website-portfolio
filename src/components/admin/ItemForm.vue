<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import MediaPicker from "@/components/admin/MediaPicker.vue";
import { summarizerReady, toPoints, writeSummary } from "@/summarize";
import {
  KIND_LABELS,
  mediaTypeFromUrl,
  slugify,
  type ItemInput,
  type ItemStatus,
  type Kind,
  type MediaType,
} from "@/types";

const props = defineProps<{ initial: ItemInput; isNew: boolean; saving: boolean }>();
const emit = defineEmits<{ save: [item: ItemInput, status: ItemStatus]; cancel: [] }>();

// Work on a deep copy so Cancel leaves the original untouched.
const draft = reactive<ItemInput>(JSON.parse(JSON.stringify(props.initial)));

// Flat text versions of the list fields, easier to type into.
const thumbUrl = ref(draft.thumb?.url ?? "");
const thumbAlt = ref(draft.thumb?.alt ?? "");
const thumbType = ref<MediaType>(draft.thumb?.type ?? "image");
const leadText = ref(draft.lead.join("\n\n"));
const tagsText = ref(draft.tags.join(", "));
const paletteText = ref(draft.palette.join(", "));
const pointsText = ref(draft.keyPoints.join("\n"));
const nb = reactive({
  title: draft.nb?.title ?? "",
  summary: draft.nb?.summary ?? "",
  lead: (draft.nb?.lead ?? []).join("\n\n"),
  body: draft.nb?.body ?? "",
  points: (draft.nb?.keyPoints ?? []).join("\n"),
});
const linkText = ref(draft.link ?? "");
const error = ref("");

// Auto-fill the slug from the title until the slug is edited by hand.
const slugTouched = ref(!props.isNew);
watch(
  () => draft.title,
  (title) => {
    if (!slugTouched.value) draft.slug = slugify(title);
  }
);

watch(thumbUrl, (url) => {
  if (url) thumbType.value = mediaTypeFromUrl(url);
});

const kinds = Object.keys(KIND_LABELS) as Kind[];
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

const splitList = (text: string) =>
  text
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

const splitParagraphs = (text: string) =>
  text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

const paletteInvalid = computed(() => splitList(paletteText.value).filter((h) => !HEX.test(h)));

function build(): ItemInput | null {
  error.value = "";
  const slug = slugify(draft.slug);
  if (!draft.title.trim()) return fail("Add a title");
  if (!slug) return fail("Add a slug");
  if (paletteInvalid.value.length) return fail(`Not a hex color: ${paletteInvalid.value.join(", ")}`);

  return {
    ...draft,
    slug,
    title: draft.title.trim(),
    summary: draft.summary.trim(),
    body: draft.body.trim(),
    keyPoints: draft.kind === "article" ? toPoints(pointsText.value) : [],
    nb: Object.values(nb).some((x) => x.trim())
      ? { title: nb.title.trim(), summary: nb.summary.trim(), lead: splitParagraphs(nb.lead), body: nb.body.trim(), keyPoints: toPoints(nb.points) }
      : null,
    demo: draft.demo.trim(),
    setup: draft.setup.trim(),
    link: linkText.value.trim() || null,
    thumb: thumbUrl.value
      ? { url: thumbUrl.value, alt: thumbAlt.value.trim() || draft.title.trim(), type: thumbType.value }
      : null,
    lead: splitParagraphs(leadText.value),
    tags: splitList(tagsText.value).map((t) => t.toLowerCase()),
    palette: splitList(paletteText.value),
    meta: draft.meta.filter((m) => m.label.trim() || m.value.trim()),
    links: draft.links.filter((l) => l.url.trim()),
    gallery: draft.gallery.filter((g) => g.url.trim()),
    sections: draft.sections.filter((s) => s.heading.trim() || s.body.trim()),
  };
}

function fail(msg: string) {
  error.value = msg;
  return null;
}

// ===== Short version of an article =====
const writing = ref(false);
const summaryNote = ref("");
const summaryOffered = ref(false);
const summaryOld = computed(
  () => !!pointsText.value.trim() && pointsText.value === props.initial.keyPoints.join("\n") && draft.body.trim() !== props.initial.body.trim()
);

/** Fills the box and returns true when it worked. Never saves by itself. */
async function makeSummary(): Promise<boolean> {
  writing.value = true;
  summaryNote.value = "Writing…";
  try {
    const points = await writeSummary(`${leadText.value}\n\n${draft.body}`.replace(/^(#{2,3}|>) /gm, ""), (percent) => {
      summaryNote.value = percent < 100 ? `Getting the summarizer ready, only this first time: ${percent}%` : "Writing…";
    });
    pointsText.value = points.join("\n");
    summaryNote.value = "Read it through before you publish: AI can get facts wrong.";
    return true;
  } catch (err: any) {
    summaryNote.value = err?.message ?? "Could not write the summary";
    return false;
  } finally {
    writing.value = false;
  }
}

async function submit(status: ItemStatus) {
  const item = build();
  if (!item) return;
  // Publishing an article without a short version writes one first, and stops so it can be read.
  const missing = item.kind === "article" && !!item.body && !item.link && !item.keyPoints.length;
  if (status === "published" && missing && !summaryOffered.value && (await summarizerReady())) {
    summaryOffered.value = true;
    if (await makeSummary()) {
      document.getElementById("f-points")?.scrollIntoView({ block: "center" });
      document.getElementById("f-points")?.focus({ preventScroll: true });
      summaryNote.value = "Not published yet. Read the short version, then press Publish again.";
      return;
    }
  }
  emit("save", item, status);
}

function onThumbUploaded(type: MediaType) {
  thumbType.value = type;
}
</script>

<template>
  <form class="item-form" @submit.prevent="submit(draft.status)">
    <h3 style="font-size: 20px; margin-bottom: 22px">{{ isNew ? "New item" : `Edit ${initial.title}` }}</h3>

    <!-- ===== CARD ===== -->
    <div class="form-row">
      <div class="form-group">
        <label for="f-kind">Section</label>
        <select id="f-kind" v-model="draft.kind" class="input">
          <option v-for="k in kinds" :key="k" :value="k">{{ KIND_LABELS[k] }}</option>
        </select>
      </div>
      <div class="form-group">
        <label for="f-title">Title</label>
        <input id="f-title" v-model="draft.title" class="input" required />
      </div>
    </div>

    <div class="form-group">
      <label for="f-slug">Slug</label>
      <input id="f-slug" v-model="draft.slug" class="input" @input="slugTouched = true" />
      <span class="form-hint">Page address: /p/{{ slugify(draft.slug) || "…" }}</span>
    </div>

    <div class="form-group">
      <label for="f-summary">Card text</label>
      <textarea id="f-summary" v-model="draft.summary" class="input" rows="3"></textarea>
    </div>

    <div class="form-group">
      <span class="form-label">Thumbnail (image or video)</span>
      <MediaPicker v-model="thumbUrl" @uploaded="onThumbUploaded" />
      <input v-model="thumbAlt" class="input" placeholder="Alt text (describes the image)" />
    </div>

    <fieldset class="form-fieldset">
      <legend>Card details</legend>
      <div v-for="(row, i) in draft.meta" :key="i" class="repeat-row">
        <input v-model="row.label" class="input" placeholder="Label (Type, Tools, Year…)" />
        <input v-model="row.value" class="input" placeholder="Value" />
        <button type="button" class="btn btn-icon btn-danger" aria-label="Remove" @click="draft.meta.splice(i, 1)">×</button>
      </div>
      <button type="button" class="btn" @click="draft.meta.push({ label: '', value: '' })">+ Add detail</button>
    </fieldset>

    <div class="form-group">
      <label for="f-link">Link (optional)</label>
      <input id="f-link" v-model="linkText" class="input" placeholder="https://… or /project-side-edge/…" />
      <span class="form-hint">
        If set, the card opens this link instead of its own page. Leave empty to open the page on your site.
        (Images go in Thumbnail above, not here.)
      </span>
    </div>

    <div class="form-row">
      <div class="form-group">
        <label for="f-tags">Tags (filters on /projects)</label>
        <input id="f-tags" v-model="tagsText" class="input" placeholder="web, code, school" />
      </div>
      <div class="form-group">
        <span class="form-label">Visibility</span>
        <label class="form-check"><input v-model="draft.featured" type="checkbox" /> Show on the home page</label>
      </div>
    </div>

    <!-- ===== ARTICLE TEXT ===== -->
    <div class="form-group">
      <label for="f-body">{{ draft.kind === "article" ? "Article text" : "Main text (optional)" }}</label>
      <textarea
        id="f-body"
        v-model="draft.body"
        class="input"
        :rows="draft.kind === 'article' ? 18 : 6"
        placeholder="Write or paste the text here.

Leave a blank line between paragraphs.

## A heading

### A smaller heading

> A quote"
      ></textarea>
      <span class="form-hint">Blank line = new paragraph · "## " heading · "### " subheading · "> " quote</span>
    </div>

    <fieldset v-if="draft.kind === 'article'" class="form-fieldset">
      <legend>Short version</legend>
      <div class="form-group">
        <label for="f-points">One point per line, shown at the top of the article</label>
        <textarea id="f-points" v-model="pointsText" class="input" rows="5" aria-describedby="f-points-note"></textarea>
        <span id="f-points-note" class="form-hint" role="status">{{
          summaryNote || (summaryOld ? "The article has changed since this was written." : "Leave it empty and it is written when you publish, in Chrome.")
        }}</span>
      </div>
      <button type="button" class="btn" :disabled="writing" @click="makeSummary">
        {{ writing ? "Writing…" : pointsText.trim() ? "Write it again" : "Write it for me" }}
      </button>
    </fieldset>

    <!-- ===== AI SNACK ===== -->
    <fieldset v-if="draft.kind === 'snack'" class="form-fieldset">
      <legend>AI snack</legend>

      <div class="form-group">
        <label for="f-demo">Demo file (HTML)</label>
        <input id="f-demo" v-model.trim="draft.demo" class="input" placeholder="/snacks/morning-brief.html" />
        <span class="form-hint">
          Put the .html file in public/snacks/ and push, then enter its path here. It runs in a sandbox on the page.
          Only publish sample data, never a real brief.
        </span>
      </div>

      <div class="form-group">
        <label for="f-setup">Setup prompt (shown with a Copy button)</label>
        <textarea id="f-setup" v-model="draft.setup" class="input" rows="14"></textarea>
      </div>
    </fieldset>

    <!-- ===== NORWEGIAN ===== -->
    <fieldset class="form-fieldset">
      <legend>Norwegian version (optional)</legend>
      <span class="form-hint">Shown to people with a Norwegian browser. What you leave empty is shown in English.</span>
      <div class="form-group">
        <label for="f-nb-title">Title</label>
        <input id="f-nb-title" v-model="nb.title" class="input" lang="nb" />
      </div>
      <div class="form-group">
        <label for="f-nb-summary">Card text</label>
        <textarea id="f-nb-summary" v-model="nb.summary" class="input" rows="3" lang="nb"></textarea>
      </div>
      <div class="form-group">
        <label for="f-nb-lead">Intro (blank line between paragraphs)</label>
        <textarea id="f-nb-lead" v-model="nb.lead" class="input" rows="4" lang="nb"></textarea>
      </div>
      <div class="form-group">
        <label for="f-nb-body">{{ draft.kind === "article" ? "Article text" : "Main text" }}</label>
        <textarea id="f-nb-body" v-model="nb.body" class="input" :rows="draft.kind === 'article' ? 12 : 5" lang="nb"></textarea>
      </div>
      <div v-if="draft.kind === 'article'" class="form-group">
        <label for="f-nb-points">Short version, one point per line</label>
        <textarea id="f-nb-points" v-model="nb.points" class="input" rows="4" lang="nb"></textarea>
      </div>
    </fieldset>

    <!-- ===== DETAIL PAGE ===== -->
    <fieldset class="form-fieldset">
      <legend>Detail page</legend>

      <div class="form-group">
        <span class="form-label">Hero image (defaults to the thumbnail)</span>
        <MediaPicker v-model="draft.hero" />
      </div>

      <div class="form-group">
        <label for="f-caption">Caption under the title</label>
        <input id="f-caption" v-model="draft.caption" class="input" placeholder="Internship Report" />
      </div>

      <div class="form-group">
        <label for="f-lead">Intro (blank line between paragraphs)</label>
        <textarea id="f-lead" v-model="leadText" class="input" rows="5"></textarea>
      </div>

      <span class="form-label">Links</span>
      <div v-for="(link, i) in draft.links" :key="`l${i}`" class="repeat-row">
        <input v-model="link.label" class="input" placeholder="Label (Website, Full report)" />
        <input v-model="link.url" class="input" placeholder="https://…" />
        <button type="button" class="btn btn-icon btn-danger" aria-label="Remove" @click="draft.links.splice(i, 1)">×</button>
      </div>
      <button type="button" class="btn" @click="draft.links.push({ label: '', url: '' })">+ Add link</button>

      <span class="form-label">Gallery</span>
      <div v-for="(img, i) in draft.gallery" :key="`g${i}`" class="repeat-block">
        <MediaPicker v-model="img.url" />
        <div class="repeat-row">
          <input v-model="img.alt" class="input" placeholder="Alt text" />
          <select v-model="img.size" class="input">
            <option value="wide">Full width</option>
            <option value="split">Half width</option>
          </select>
          <button type="button" class="btn btn-icon btn-danger" aria-label="Remove" @click="draft.gallery.splice(i, 1)">×</button>
        </div>
      </div>
      <button type="button" class="btn" @click="draft.gallery.push({ url: '', alt: '', size: 'split' })">+ Add image</button>

      <div class="form-group" style="margin-top: 8px">
        <label for="f-palette">Color palette (hex, comma separated)</label>
        <input id="f-palette" v-model="paletteText" class="input" placeholder="#42413D, #000000, #F0FE71" />
        <span v-if="paletteInvalid.length" class="form-hint" style="color: var(--accent-error)">
          Not valid: {{ paletteInvalid.join(", ") }}
        </span>
      </div>

      <span class="form-label">Text sections</span>
      <div v-for="(section, i) in draft.sections" :key="`s${i}`" class="repeat-block">
        <div class="repeat-row single">
          <input v-model="section.heading" class="input" placeholder="Heading (Process, Outcome…)" />
          <button type="button" class="btn btn-icon btn-danger" aria-label="Remove" @click="draft.sections.splice(i, 1)">×</button>
        </div>
        <textarea v-model="section.body" class="input" rows="4" placeholder="Text"></textarea>
      </div>
      <button type="button" class="btn" @click="draft.sections.push({ heading: '', body: '' })">+ Add section</button>
    </fieldset>

    <p v-if="error" class="form-error">{{ error }}</p>

    <div class="form-actions">
      <button type="button" class="btn" :disabled="saving" @click="emit('cancel')">Cancel</button>
      <button type="button" class="btn" :disabled="saving || writing" @click="submit('draft')">Save as draft</button>
      <button type="button" class="btn btn-primary" :disabled="saving || writing" @click="submit('published')">
        {{ saving ? "Saving…" : "Publish" }}
      </button>
    </div>
  </form>
</template>
