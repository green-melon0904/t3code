import { useAtomValue } from "@effect/atom-react";
import { thrownErrorMessage } from "@t3tools/client-runtime/errors";
import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/models";
import { squashAtomCommandFailure } from "@t3tools/client-runtime/state/runtime";
import {
  applyThreadTagEdits,
  formatThreadTags,
  knownThreadTags,
  parseThreadTags,
  threadTagEdits,
} from "@t3tools/client-runtime/state/thread-tags";
import * as Atom from "effect/reactivity/Atom";
import { T, useGT, useMessages } from "gt-react";
import { useState } from "react";
import { create } from "zustand";

import { randomUUID } from "../lib/utils";
import { environmentThreadShells, threadEnvironment } from "../state/threads";
import { useOrchestrationCommand } from "../state/use-orchestration-command";
import { DialogWindow } from "./DialogWindow";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "./ui/dialog";
import { Input } from "./ui/input";
import { toastManager } from "./ui/toast";

type Thread = Pick<EnvironmentThreadShell, "environmentId" | "id" | "tags">;

const useRequest = create<{ request: { thread: Thread; key: string } | null }>(() => ({
  request: null,
}));

export function openThreadTagsDialog(thread: Thread) {
  useRequest.setState({ request: { thread, key: randomUUID() } });
}

export function ThreadTagsDialogHost() {
  const request = useRequest((state) => state.request);
  if (!request) return null;
  const close = () => {
    if (useRequest.getState().request === request) useRequest.setState({ request: null });
  };
  return (
    <DialogWindow key={request.key} onWindowClosed={close}>
      <ThreadTagsDialog thread={request.thread} close={close} />
    </DialogWindow>
  );
}

const knownTagsAtom = Atom.make((get) =>
  knownThreadTags(get(environmentThreadShells.threadShellsAtom)),
);

function ThreadTagsDialog({ thread, close }: { thread: Thread; close: () => void }) {
  const gt = useGT();
  const m = useMessages();
  const setTag = useOrchestrationCommand(threadEnvironment.setTag, { reportFailure: false });
  const liveKnown = useAtomValue(knownTagsAtom);
  // Kept from the open, so a tag taken off its only thread stays on offer.
  const [known] = useState(liveKnown);
  // What the server has as far as this dialog knows: a save can fail for some tags only.
  const [saved, setSaved] = useState(thread.tags ?? []);
  const [text, setText] = useState(() => formatThreadTags(saved));
  const [busy, setBusy] = useState(false);
  const tags = parseThreadTags(text, { current: saved, known });

  const save = async () => {
    if (busy) return;
    setBusy(true);
    const edits = threadTagEdits(saved, tags);
    const results = await Promise.all(
      edits.map((edit) =>
        setTag({
          environmentId: thread.environmentId,
          input: { threadId: thread.id, ...edit },
        }),
      ),
    );
    const failure = results.find((result) => result._tag === "Failure");
    if (!failure) return close();
    setSaved(
      applyThreadTagEdits(
        saved,
        edits.filter((_, index) => results[index]?._tag === "Success"),
      ),
    );
    toastManager.add({
      type: "error",
      title: gt`Could not update tags`,
      description:
        thrownErrorMessage(squashAtomCommandFailure(failure), m) ??
        gt`Check the connection and try again.`,
    });
    setBusy(false);
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) close();
      }}
    >
      <DialogPopup className="sm:max-w-md">
        <form
          className="flex min-h-0 flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <DialogHeader>
            <DialogTitle>
              <T>Edit tags</T>
            </DialogTitle>
            <DialogDescription>
              <T>Separate tags with commas. Search threads for #tag to find them.</T>
            </DialogDescription>
          </DialogHeader>
          <DialogPanel>
            <Input
              aria-label={gt({ context: "noun, labels the user put on a thread" })`Tags`}
              autoFocus
              placeholder={gt({ context: "sample thread tags" })`bug, needs review`}
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
            {known.length > 0 ? (
              <div className="mt-3 flex max-h-48 flex-wrap gap-1.5 overflow-y-auto">
                {known.map((tag) => {
                  const on = tags.includes(tag);
                  return (
                    <Button
                      key={tag}
                      type="button"
                      size="xs"
                      variant={on ? "default" : "outline"}
                      aria-pressed={on}
                      disabled={busy}
                      onClick={() =>
                        setText(
                          formatThreadTags(
                            on ? tags.filter((other) => other !== tag) : [...tags, tag],
                          ),
                        )
                      }
                    >
                      <span className="max-w-48 truncate">#{tag}</span>
                    </Button>
                  );
                })}
              </div>
            ) : null}
          </DialogPanel>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={busy} onClick={close}>
              <T>Cancel</T>
            </Button>
            <Button type="submit" disabled={busy}>
              <T>Save</T>
            </Button>
          </DialogFooter>
        </form>
      </DialogPopup>
    </Dialog>
  );
}
