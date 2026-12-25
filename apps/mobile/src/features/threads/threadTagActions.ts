import { errorDisplayMessage } from "@t3tools/client-runtime/errors";
import { runAtomCommand } from "@t3tools/client-runtime/state/runtime";
import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/shell";
import {
  formatThreadTags,
  knownThreadTags,
  parseThreadTags,
  threadTagEdits,
} from "@t3tools/client-runtime/state/thread-tags";
import { AuthOrchestrationOperateScope } from "@t3tools/contracts/auth";
import * as Cause from "effect/Cause";
import { type M, msg } from "gt-react-native";

import * as Dialog from "../../components/ui/Dialog";
import { appAtomRegistry } from "../../state/atom-registry";
import { readEnvironmentScope } from "../../state/session";
import { environmentThreadShells, threadEnvironment } from "../../state/threads";

/** Asks for the thread's tags as one line of text, filled with the ones it has. */
export function editThreadTags(input: EnvironmentThreadShell, m: M) {
  const threads = appAtomRegistry.get(environmentThreadShells.threadShellsAtom);
  const {
    environmentId,
    id,
    tags: before = [],
  } = threads.find((row) => row.id === input.id && row.environmentId === input.environmentId) ??
  input;
  if (!readEnvironmentScope(environmentId, AuthOrchestrationOperateScope)) {
    Dialog.alert(m(msg("Could not update tags")), m(msg("This connection cannot change threads.")));
    return;
  }
  const known = knownThreadTags(threads);
  Dialog.prompt({
    title: m(msg("Edit tags")),
    message: [
      m(msg("Separate tags with commas. Search threads for #tag to find them.")),
      ...(known.length > 0
        ? [m(msg`In use: ${{ tags: formatThreadTags(known.slice(0, 12)) }}`)]
        : []),
    ].join("\n"),
    placeholder: m(msg({ context: "sample thread tags" })`bug, needs review`),
    initialValue: formatThreadTags(before),
    confirmText: m(msg("Save")),
    onConfirm: async (value) => {
      const results = await Promise.all(
        threadTagEdits(before, parseThreadTags(value, { current: before, known })).map((edit) =>
          runAtomCommand(
            appAtomRegistry,
            threadEnvironment.setTag,
            { environmentId, input: { threadId: id, ...edit } },
            { reportFailure: false },
          ),
        ),
      );
      const failure = results.find((result) => result._tag === "Failure");
      if (!failure) return;
      const error = Cause.squash(failure.cause);
      Dialog.alert(
        m(msg("Could not update tags")),
        (error instanceof Error ? errorDisplayMessage(error, m) : null) ??
          m(msg("Check the connection and try again.")),
      );
    },
  });
}
