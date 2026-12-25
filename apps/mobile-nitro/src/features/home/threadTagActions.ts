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
import { msg } from "gt-i18n";

import { m } from "../../i18n/messages.ts";
import { appAtomRegistry } from "../../state/registry.ts";
import { readEnvironmentScope } from "../../state/server.ts";
import { environmentThreadShells, threadEnvironment } from "../../state/threads.ts";
import { alert, impactHaptic, prompt } from "../../ui/uikit.ts";

/** Asks for the thread's tags as one line of text, filled with the ones it has. */
export async function editThreadTags(input: EnvironmentThreadShell) {
  const threads = appAtomRegistry.get(environmentThreadShells.threadShellsAtom);
  const {
    environmentId,
    id,
    tags: before = [],
  } = threads.find((row) => row.id === input.id && row.environmentId === input.environmentId) ??
  input;
  if (!readEnvironmentScope(environmentId, AuthOrchestrationOperateScope)) {
    alert(m(msg("Could not update tags")), m(msg("This connection cannot change threads.")));
    return;
  }
  const known = knownThreadTags(threads);
  const entered = await prompt({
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
  });
  if (entered === undefined) return;
  const edits = threadTagEdits(before, parseThreadTags(entered, { current: before, known }));
  if (edits.length === 0) return;
  impactHaptic();
  const results = await Promise.all(
    edits.map((edit) =>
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
  alert(
    m(msg("Could not update tags")),
    (error instanceof Error ? errorDisplayMessage(error, m) : null) ??
      m(msg("Check the connection and try again.")),
  );
}
