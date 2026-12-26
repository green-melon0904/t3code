import { describe, expect, it } from "vite-plus/test";

import { threadTagColorClassName } from "./threadTagColors";
import { buildThreadTagMenuItems, buildThreadTagSubmenu, threadTagMenuEdit } from "./threadTagMenu";

describe("thread tag menus", () => {
  it("offers exact tag names with checked state and explicit add/remove commands", () => {
    const known = ["bug", "Bug", "needs review", "tag:add:勉強, #1"];
    const items = buildThreadTagMenuItems(["bug", known[3]!], known);
    expect(items.map(({ label, checked }) => [label, checked])).toEqual([
      ["#bug", true],
      ["#Bug", false],
      ["#needs review", false],
      ["#tag:add:勉強, #1", true],
      ["Tag with AI", undefined],
      ["New tag…", undefined],
    ]);
    expect(items.slice(0, -2).map(({ id }) => threadTagMenuEdit(id))).toEqual([
      { tag: "bug", tagged: false },
      { tag: "Bug", tagged: true },
      { tag: "needs review", tagged: true },
      { tag: "tag:add:勉強, #1", tagged: false },
    ]);
    expect(items.slice(-2)).toEqual([
      { id: "suggest-tags", label: "Tag with AI", separatorBefore: true },
      { id: "edit-tags", label: "New tag…" },
    ]);
    expect(threadTagMenuEdit("edit-tags")).toBeNull();
    expect(threadTagMenuEdit("group:bug")).toBeNull();
    expect(buildThreadTagSubmenu(["bug"], known)).toMatchObject({
      id: "tags",
      label: "Tags",
      children: buildThreadTagMenuItems(["bug"], known),
    });
    expect(buildThreadTagSubmenu([], [])).toMatchObject({
      id: "tags",
      children: [{ id: "suggest-tags" }, { id: "edit-tags" }],
    });
    expect(buildThreadTagMenuItems([], [])[0]?.separatorBefore).toBe(false);
  });
});

describe("thread tag colors", () => {
  it("assigns a stable palette color to each exact name, including Unicode and long names", () => {
    expect(threadTagColorClassName("bug")).toBe(
      "bg-teal-100 text-teal-800 dark:bg-teal-400/15 dark:text-teal-300",
    );
    const tags = ["勉強", "📚", "a".repeat(64), "Bug", "bug", ..."abcdefgh"];
    const forward = new Map(tags.map((tag) => [tag, threadTagColorClassName(tag)]));
    for (const tag of tags.toReversed()) {
      const color = threadTagColorClassName(tag);
      expect(color).toBe(forward.get(tag));
      expect(color).toMatch(/^bg-\w+-100 text-\w+-800 dark:bg-\w+-400\/15 dark:text-\w+-300$/);
    }
    expect(new Set([..."abcdefgh"].map(threadTagColorClassName)).size).toBe(8);
  });
});
