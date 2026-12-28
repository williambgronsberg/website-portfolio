/**
 * Writes the short version of an article with the summarizer that is built into desktop Chrome and Edge.
 * It runs on your own computer: no server, no API key, and the text never leaves the machine.
 * Only used in /admin. Visitors read the saved text, so it works in every browser for them.
 */
type Availability = "unavailable" | "downloadable" | "downloading" | "available";
interface SummarizerSession { summarize(text: string, o?: { context?: string }): Promise<string>; destroy(): void }
interface SummarizerApi {
  availability(o: object): Promise<Availability>;
  create(o: object): Promise<SummarizerSession>;
}

const api = () => (globalThis as unknown as { Summarizer?: SummarizerApi }).Summarizer;

const OPTIONS = {
  type: "key-points",
  format: "plain-text",
  length: "short", // three points
  expectedInputLanguages: ["en"],
  outputLanguage: "en",
  sharedContext: "An article on a web developer's personal portfolio. Use plain, short sentences and only facts from the text.",
};

/** Chrome's summarizer doesn't read Norwegian yet, and would guess. */
export function looksNorwegian(text: string): boolean {
  const words = text.toLowerCase().match(/[a-zæøå]+/g) ?? [];
  const hits = words.filter((w) => /^(og|ikke|jeg|som|det|på|av|til|er|å)$/.test(w)).length;
  return words.length > 0 && hits / words.length > 0.08;
}

/** True when the model is already on this computer, so a summary takes seconds and needs no download. */
export async function summarizerReady(): Promise<boolean> {
  try {
    return (await api()?.availability(OPTIONS)) === "available";
  } catch {
    return false;
  }
}

/** Splits text into points, one per line, without any bullet characters. */
export function toPoints(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.replace(/^\s*(?:[-*•–]|\d+[.)])\s+/, "").replace(/\*\*/g, "").trim())
    .filter(Boolean);
}

/** Call from a click: the first use downloads the model, which browsers only allow after a tap. */
export async function writeSummary(text: string, onProgress: (percent: number) => void): Promise<string[]> {
  const summarizer = api();
  if (!text.trim()) throw new Error("Write the article text first.");
  if (looksNorwegian(text)) throw new Error("The summarizer can't read Norwegian yet. Write the points yourself.");
  if (!summarizer || (await summarizer.availability(OPTIONS)) === "unavailable") {
    throw new Error("This browser can't write summaries. Open /admin in Chrome on your computer, or write the points yourself.");
  }
  const session = await summarizer.create({
    ...OPTIONS,
    monitor(m: EventTarget) {
      m.addEventListener("downloadprogress", (e) => onProgress(Math.round((e as ProgressEvent).loaded * 100)));
    },
  });
  try {
    const points = toPoints(await session.summarize(text));
    if (!points.length) throw new Error("The summary came back empty. Try again.");
    return points;
  } finally {
    session.destroy();
  }
}
