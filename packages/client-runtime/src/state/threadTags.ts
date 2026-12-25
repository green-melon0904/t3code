import type { EnvironmentThreadShell } from "./models.ts";

type Tagged = Pick<EnvironmentThreadShell, "tags">;

const MAX_TAG_LENGTH = 64;

/** Every tag in use, by name. */
export function knownThreadTags(threads: Iterable<Tagged>): ReadonlyArray<string> {
  const tags = new Set<string>();
  for (const thread of threads) for (const tag of thread.tags ?? []) tags.add(tag);
  return [...tags].sort((left, right) => left.localeCompare(right));
}

/** Tags as edited in one text field: "bug, needs review". */
export const formatThreadTags = (tags: ReadonlyArray<string>): string => tags.join(", ");

/** Tags as a row shows them: "#bug #needs review". Null for a thread without tags. */
export const threadTagsLabel = (tags: ReadonlyArray<string> | undefined): string | null =>
  tags?.length ? tags.map((tag) => `#${tag}`).join(" ") : null;

/**
 * Reads the text field back. A tag that differs from a known one only in case takes the known
 * spelling, because tags match by exact spelling.
 */
export function parseThreadTags(text: string, known: ReadonlyArray<string>): ReadonlyArray<string> {
  const spellings = new Map(known.map((tag) => [tag.toLowerCase(), tag]));
  const tags = new Map<string, string>();
  for (const part of text.split(/[,，、\n]/)) {
    const tag = part
      .replace(/\p{Cc}/gu, " ")
      .trim()
      .replace(/^[#＃]+/, "")
      .trim()
      .slice(0, MAX_TAG_LENGTH)
      .trim();
    const key = tag.toLowerCase();
    if (tag && !tags.has(key)) tags.set(key, spellings.get(key) ?? tag);
  }
  return [...tags.values()];
}

/** The commands that turn `before` into `after`, leaving tags added elsewhere meanwhile alone. */
export function threadTagEdits(
  before: ReadonlyArray<string>,
  after: ReadonlyArray<string>,
): ReadonlyArray<{ readonly tag: string; readonly tagged: boolean }> {
  return [
    ...before.filter((tag) => !after.includes(tag)).map((tag) => ({ tag, tagged: false })),
    ...after.filter((tag) => !before.includes(tag)).map((tag) => ({ tag, tagged: true })),
  ];
}
