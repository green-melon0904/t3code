import type { EnvironmentThreadShell } from "./models.ts";

type Tagged = Pick<EnvironmentThreadShell, "tags">;

const MAX_TAG_LENGTH = 64;

/** Every tag in use, by name. */
export function knownThreadTags(threads: Iterable<Tagged>): ReadonlyArray<string> {
  const tags = new Set<string>();
  for (const thread of threads) for (const tag of thread.tags ?? []) tags.add(tag);
  return [...tags].sort((left, right) => left.localeCompare(right));
}

/** Tags in use on these threads, the most used first. */
export function threadTagsByUse(threads: Iterable<Tagged>): ReadonlyArray<string> {
  const uses = new Map<string, number>();
  for (const thread of threads)
    for (const tag of thread.tags ?? []) uses.set(tag, (uses.get(tag) ?? 0) + 1);
  return [...uses]
    .sort(([left, a], [right, b]) => b - a || left.localeCompare(right))
    .map(([tag]) => tag);
}

/** The rows a tag filter lists. `keep` holds rows that stay whatever their tags, such as the open one. */
export function filterThreadsByTag<T extends Tagged>(
  threads: ReadonlyArray<T>,
  tag: string | null,
  keep: (thread: T) => boolean,
): ReadonlyArray<T> {
  if (tag === null) return threads;
  return threads.filter((thread) => thread.tags?.includes(tag) === true || keep(thread));
}

/** A typed tag as a name: one trimmed line without the "#" it is searched with. */
const cleanTag = (text: string): string =>
  text
    .replace(/\p{Cc}/gu, " ")
    .trim()
    .replace(/^[#＃]+/, "")
    .trim()
    .slice(0, MAX_TAG_LENGTH)
    .trim();

/**
 * Tags as edited in one text field: `bug, needs review`. A tag that would not read back as itself,
 * such as one holding a comma, is put in double quotes.
 */
export const formatThreadTags = (tags: ReadonlyArray<string>): string =>
  tags
    .map((tag) =>
      cleanTag(tag) === tag && !/[,，、"]/.test(tag) ? tag : `"${tag.replaceAll('"', '""')}"`,
    )
    .join(", ");

/** Tags as a row shows them: "#bug #needs review". Null for a thread without tags. */
export const threadTagsLabel = (tags: ReadonlyArray<string> | undefined): string | null =>
  tags?.length ? tags.map((tag) => `#${tag}`).join(" ") : null;

// One tag and the separator before it: a quoted tag, or the text up to the next separator.
const TAG_PART = /[,，、\n](?:\s*"((?:[^"]|"")+)"\s*(?=[,，、\n]|$)|([^,，、\n]*))/g;

/**
 * Reads the text field back. Tags match by exact spelling, so one in `current` or `known` stays as
 * written. A new one that differs from a single known tag only in case takes that tag's spelling.
 */
export function parseThreadTags(
  text: string,
  {
    current,
    known,
  }: { readonly current: ReadonlyArray<string>; readonly known: ReadonlyArray<string> },
): ReadonlyArray<string> {
  const existing = new Set([...current, ...known]);
  const spellings = Map.groupBy(existing, (tag) => tag.toLowerCase());
  const tags = new Set<string>();
  for (const [, quoted, plain = ""] of `,${text}`.matchAll(TAG_PART)) {
    const written = quoted?.replaceAll('""', '"') ?? plain.trim();
    const tag = existing.has(written) ? written : cleanTag(written);
    if (!tag) continue;
    if (existing.has(tag)) {
      tags.add(tag);
      continue;
    }
    const key = tag.toLowerCase();
    if ([...tags].some((other) => other.toLowerCase() === key)) continue;
    const candidates = spellings.get(key) ?? [];
    tags.add(candidates.length === 1 ? candidates[0]! : tag);
  }
  return [...tags];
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

/** `tags` once `edits` have been made. */
export function applyThreadTagEdits(
  tags: ReadonlyArray<string>,
  edits: ReturnType<typeof threadTagEdits>,
): ReadonlyArray<string> {
  const edited = new Set(tags);
  for (const { tag, tagged } of edits) {
    if (tagged) edited.add(tag);
    else edited.delete(tag);
  }
  return [...edited];
}
