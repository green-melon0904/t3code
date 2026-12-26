/** How many existing tags the model is offered. */
const MAX_KNOWN_TAGS = 50;
const MAX_SUGGESTED_TAGS = 2;
const MAX_TAG_LENGTH = 64;

/** The tags in use, most used first. */
export function mostUsedThreadTags(
  threads: Iterable<{ readonly tags?: ReadonlyArray<string> | undefined }>,
): ReadonlyArray<string> {
  const uses = new Map<string, number>();
  for (const thread of threads)
    for (const tag of thread.tags ?? []) uses.set(tag, (uses.get(tag) ?? 0) + 1);
  return [...uses]
    .sort(([left, a], [right, b]) => b - a || left.localeCompare(right))
    .slice(0, MAX_KNOWN_TAGS)
    .map(([tag]) => tag);
}

const spellingKey = (tag: string) => tag.normalize("NFKC").toLowerCase();

/**
 * The tags to add from a model's answer. Models ignore limits, so this enforces them: at most two,
 * at most one of them new, and another spelling of an existing tag becomes that tag.
 */
export function pickSuggestedTags(
  suggested: ReadonlyArray<string>,
  known: ReadonlyArray<string>,
): ReadonlyArray<string> {
  const existing = new Map(known.map((tag) => [spellingKey(tag), tag]));
  const picked = new Map<string, string>();
  let added = false;
  for (const raw of suggested) {
    const tag = raw
      .replace(/\p{Cc}/gu, " ")
      .trim()
      .replace(/^[#＃]+/, "")
      .trim()
      .slice(0, MAX_TAG_LENGTH)
      .trim();
    const key = spellingKey(tag);
    if (!tag || picked.has(key)) continue;
    const match = existing.get(key);
    if (match === undefined && added) continue;
    added ||= match === undefined;
    picked.set(key, match ?? tag);
    if (picked.size === MAX_SUGGESTED_TAGS) break;
  }
  return [...picked.values()];
}
