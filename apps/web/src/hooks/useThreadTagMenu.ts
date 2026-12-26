import { thrownErrorMessage } from "@t3tools/client-runtime/errors";
import { scopeThreadRef } from "@t3tools/client-runtime/environment";
import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/models";
import { settlePromise, squashAtomCommandFailure } from "@t3tools/client-runtime/state/runtime";
import { knownThreadTags } from "@t3tools/client-runtime/state/thread-tags";
import { AuthOrchestrationOperateScope } from "@t3tools/contracts/auth";
import type { ContextMenuSource } from "@t3tools/contracts/ipc";
import { msg, useMessages } from "gt-react";

import { openThreadTagsDialog } from "../components/ThreadTagsDialog";
import { buildThreadTagMenuItems, threadTagMenuEdit } from "../components/threadTagMenu";
import { toastManager } from "../components/ui/toast";
import { readLocalApi } from "../localApi";
import { readThreadShell, readThreadShells } from "../state/entities";
import { readEnvironmentScope } from "../state/session";
import { threadEnvironment } from "../state/threads";
import { useOrchestrationCommand } from "../state/use-orchestration-command";

type TaggedThread = Pick<EnvironmentThreadShell, "environmentId" | "id" | "tags">;

export function readKnownThreadTags() {
  return knownThreadTags(readThreadShells());
}

export function useThreadTagMenu() {
  const m = useMessages();
  const setTag = useOrchestrationCommand(threadEnvironment.setTag, { reportFailure: false });

  const run = async (thread: TaggedThread, action: string) => {
    const edit = threadTagMenuEdit(action);
    if (action !== "edit-tags" && edit === null) return false;
    if (!readEnvironmentScope(thread.environmentId, AuthOrchestrationOperateScope)) return true;
    if (action === "edit-tags") {
      openThreadTagsDialog(
        readThreadShell(scopeThreadRef(thread.environmentId, thread.id)) ?? thread,
      );
      return true;
    }
    if (edit !== null) {
      const result = await setTag({
        environmentId: thread.environmentId,
        input: { threadId: thread.id, ...edit },
      });
      if (result._tag === "Failure") {
        toastManager.add({
          type: "error",
          title: m(msg("Could not update tags")),
          description:
            thrownErrorMessage(squashAtomCommandFailure(result), m) ??
            m(msg("Check the connection and try again.")),
        });
      }
    }
    return true;
  };

  const open = async (
    thread: TaggedThread,
    position: { x: number; y: number },
    source: ContextMenuSource,
  ) => {
    if (!readEnvironmentScope(thread.environmentId, AuthOrchestrationOperateScope)) return;
    const known = readKnownThreadTags();
    if (known.length === 0) {
      await run(thread, "edit-tags");
      return;
    }
    const api = readLocalApi();
    if (!api) return;
    const clicked = await settlePromise(() =>
      api.contextMenu.show(buildThreadTagMenuItems(thread.tags ?? [], known, m), position, source),
    );
    if (clicked._tag === "Success" && clicked.value !== null) await run(thread, clicked.value);
  };

  return { open, run };
}
