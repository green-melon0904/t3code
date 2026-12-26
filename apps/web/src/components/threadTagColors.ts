const THREAD_TAG_COLORS = [
  "bg-red-100 text-red-800 dark:bg-red-400/15 dark:text-red-300",
  "bg-orange-100 text-orange-800 dark:bg-orange-400/15 dark:text-orange-300",
  "bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300",
  "bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300",
  "bg-teal-100 text-teal-800 dark:bg-teal-400/15 dark:text-teal-300",
  "bg-blue-100 text-blue-800 dark:bg-blue-400/15 dark:text-blue-300",
  "bg-violet-100 text-violet-800 dark:bg-violet-400/15 dark:text-violet-300",
  "bg-pink-100 text-pink-800 dark:bg-pink-400/15 dark:text-pink-300",
] as const;

export function threadTagColorClassName(tag: string): string {
  let hash = 0;
  for (let index = 0; index < tag.length; index++) {
    hash = (Math.imul(hash, 31) + tag.charCodeAt(index)) >>> 0;
  }
  return THREAD_TAG_COLORS[hash % THREAD_TAG_COLORS.length]!;
}
