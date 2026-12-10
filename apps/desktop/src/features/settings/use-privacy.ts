import { useState } from "react";
import type { DeleteScope } from "@/ipc/bindings";
import {
  useAccounts,
  useDeleteMessages,
  useExportMyData,
  useMessages,
  useSetSettings,
  useSettings,
} from "@/ipc/queries";
import { runAction } from "@/lib/run-action";
import type { EraseRequest, HeaderGroup, MessageOption, RetentionValues } from "@/lib/settings";
import { strings } from "@/lib/strings";

const t = strings.settings;

/** Retention classes, auto-lock and "Export my data". */
export function usePrivacy() {
  const settings = useSettings();
  const setSettings = useSetSettings();
  const exportData = useExportMyData();
  const current = settings.data;
  return {
    values: current ? { ...current.retention, auto_lock_minutes: current.auto_lock_minutes } : null,
    loadFailed: settings.isError,
    save: (v: RetentionValues) => {
      if (!current) return Promise.resolve(false);
      const { auto_lock_minutes, ...retention } = v;
      return runAction(
        () => setSettings.mutateAsync({ ...current, retention, auto_lock_minutes }),
        t.saved,
        t.saveFailed,
      );
    },
    exportData: () =>
      runAction(
        () => exportData.mutateAsync(),
        (saved) => (saved ? t.privacy.exported : t.privacy.exportCancelled),
        t.saveFailed,
      ),
    exporting: exportData.isPending,
  };
}

function toDeleteScope(r: EraseRequest): DeleteScope {
  switch (r.scope) {
    case "messages":
      return { scope: "messages", ids: [r.id] };
    case "sender":
      return { scope: "sender", address: r.address };
    case "account":
      return { scope: "account", id: r.id };
    case "all":
      return { scope: "all" };
  }
}

const NO_SUBJECT = strings.inbox.noSubject;

/** Erase one message, one sender, one account or everything, after a confirmation. */
export function useErase() {
  const messages = useMessages();
  const accounts = useAccounts();
  const del = useDeleteMessages();
  const [pending, setPending] = useState<EraseRequest | null>(null);
  const options: MessageOption[] = (messages.data ?? []).map((m) => ({
    id: m.id,
    subject: m.subject || NO_SUBJECT,
  }));
  return {
    messages: options,
    accounts: (accounts.data ?? []).map((a) => ({ id: a.id, address: a.address })),
    pending,
    request: setPending,
    cancel: () => setPending(null),
    confirm: async () => {
      if (!pending) return;
      const scope = toDeleteScope(pending);
      setPending(null);
      await runAction(() => del.mutateAsync(scope), t.erase.done, t.saveFailed);
    },
  };
}

/** Tracked header groups (Headers tab). */
export function useHeaderGroups() {
  const settings = useSettings();
  const setSettings = useSetSettings();
  const current = settings.data;
  return {
    groups: current?.header_groups ?? null,
    save: (header_groups: HeaderGroup[]) => {
      if (!current) return Promise.resolve(false);
      return runAction(
        () => setSettings.mutateAsync({ ...current, header_groups }),
        t.saved,
        t.saveFailed,
      );
    },
  };
}
