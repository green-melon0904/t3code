import { expect, it } from "vite-plus/test";

import {
  applyThreadTagEdits,
  formatThreadTags,
  parseThreadTags,
  threadTagEdits,
} from "./threadTags.ts";

const edits = (current: ReadonlyArray<string>, text: string, known = current) =>
  threadTagEdits(current, parseThreadTags(text, { current, known }));

it.each([
  [["a,b", "a"]],
  [["#x", "＃y", "x"]],
  [["Bug", "bug"]],
  [['"quoted"', 'say "hi", ok', '"', "a、b"]],
])("saving %j unedited changes nothing", (tags) => {
  expect(edits(tags, formatThreadTags(tags))).toEqual([]);
  expect(edits(tags, `${formatThreadTags(tags)}, ui`)).toEqual([{ tag: "ui", tagged: true }]);
});

it("takes a known spelling only when there is one", () => {
  expect(edits([], "BUG", ["bug"])).toEqual([{ tag: "bug", tagged: true }]);
  expect(edits([], "BUG", ["Bug", "bug"])).toEqual([{ tag: "BUG", tagged: true }]);
  expect(edits(["Bug"], "Bug, ui", ["Bug", "bug"])).toEqual([{ tag: "ui", tagged: true }]);
});

it("removes a tag that an earlier, partly failed save added", () => {
  const [first] = edits([], "a, b");
  const saved = applyThreadTagEdits([], [first!]);
  expect(edits(saved, "b")).toEqual([
    { tag: "a", tagged: false },
    { tag: "b", tagged: true },
  ]);
});
