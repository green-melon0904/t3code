import type { ContextMenuItem } from "@t3tools/contracts/ipc";
import { mSource, msg } from "gt-react";

import type { MessageResolver } from "../i18n/messages";

export type ThreadTagMenuId = "tags" | "edit-tags" | `tag:add:${string}` | `tag:remove:${string}`;

export function buildThreadTagMenuItems(
  tags: ReadonlyArray<string>,
  knownTags: ReadonlyArray<string>,
  resolve: MessageResolver = mSource,
): ReadonlyArray<ContextMenuItem<ThreadTagMenuId>> {
  return [
    ...knownTags.map((tag) => {
      const checked = tags.includes(tag);
      return {
        id: checked ? (`tag:remove:${tag}` as const) : (`tag:add:${tag}` as const),
        label: `#${tag}`,
        checked,
      };
    }),
    {
      id: "edit-tags",
      label: resolve(msg("New tag…")),
      separatorBefore: knownTags.length > 0,
    },
  ];
}

export function buildThreadTagSubmenu(
  tags: ReadonlyArray<string>,
  knownTags: ReadonlyArray<string>,
  resolve: MessageResolver = mSource,
): ContextMenuItem<ThreadTagMenuId> {
  return knownTags.length === 0
    ? { id: "edit-tags", label: resolve(msg("Edit tags…")) }
    : {
        id: "tags",
        label: resolve(msg({ context: "noun, labels the user put on a thread" })`Tags`),
        children: buildThreadTagMenuItems(tags, knownTags, resolve),
      };
}

export function threadTagMenuEdit(action: string) {
  if (action.startsWith("tag:add:")) return { tag: action.slice("tag:add:".length), tagged: true };
  if (action.startsWith("tag:remove:"))
    return { tag: action.slice("tag:remove:".length), tagged: false };
  return null;
}
