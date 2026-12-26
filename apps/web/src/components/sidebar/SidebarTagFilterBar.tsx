import { useGT } from "gt-react";
import { XIcon } from "lucide-react";

import { cn } from "~/lib/utils";
import { textDirection } from "~/textDirection";
import { threadTagColorClassName } from "../threadTagColors";
import { InlineButton } from "../ui/button";

export function SidebarTagFilterBar(props: {
  tags: ReadonlyArray<string>;
  selected: string | null;
  onSelect: (tag: string | null) => void;
}) {
  const gt = useGT();
  return (
    <div
      role="group"
      aria-label={gt`Filter by tag`}
      // Two rows of chips; the rest scroll.
      className="mt-1 flex max-h-12 flex-wrap gap-1 overflow-y-auto px-2 py-0.5"
    >
      {props.tags.map((tag) => {
        const selected = tag === props.selected;
        return (
          <InlineButton
            key={tag}
            aria-pressed={selected}
            onClick={() => props.onSelect(selected ? null : tag)}
            className="min-w-0 max-w-full"
          >
            <span
              className={cn(
                "flex min-w-0 items-center gap-0.5 rounded px-1.5 text-xs leading-5 font-medium",
                threadTagColorClassName(tag),
                selected && "ring-1 ring-inset ring-current",
              )}
            >
              <span className="truncate" dir={textDirection(tag)}>
                #{tag}
              </span>
              {selected ? <XIcon aria-hidden className="size-3 shrink-0" /> : null}
            </span>
          </InlineButton>
        );
      })}
    </div>
  );
}
