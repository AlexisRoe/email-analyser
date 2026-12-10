// The only module (with bindings.ts and mocks.ts) allowed to talk to Tauri. Components use
// these hooks; they never call `invoke` or import `@tauri-apps/api` themselves (Biome rule).
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import {
  type AccountId,
  type AppError,
  type AttachmentId,
  commands,
  type DeleteScope,
  type ExportFormat,
  events,
  type HexRequest,
  type Label,
  type MessageId,
  type NoteId,
  type Provider,
  type Settings,
  type SiemSettings,
  type UserVerdict,
} from "./bindings";

/** Error thrown by the hooks when a command returns a typed `AppError`. */
export class CommandError extends Error {
  constructor(readonly appError: AppError) {
    super(
      appError.kind === "not_implemented" ? `Not implemented: ${appError.detail}` : appError.kind,
    );
  }
}

async function unwrap<T>(
  result: Promise<{ status: "ok"; data: T } | { status: "error"; error: AppError }>,
): Promise<T> {
  const r = await result;
  if (r.status === "error") throw new CommandError(r.error);
  return r.data;
}

export const queryKeys = {
  appInfo: ["app-info"] as const,
  messages: ["messages"] as const,
  message: (id: MessageId) => ["message", id] as const,
  headers: (id: MessageId) => ["headers", id] as const,
  hex: (request: HexRequest) => ["hex", request] as const,
  safeBody: (id: MessageId) => ["safe-body", id] as const,
  rawEml: (id: MessageId) => ["raw-eml", id] as const,
  settings: ["settings"] as const,
  integrations: ["integrations"] as const,
  accounts: ["accounts"] as const,
};

export function useAppInfo() {
  return useQuery({ queryKey: queryKeys.appInfo, queryFn: () => commands.appInfo() });
}

const MESSAGE_PAGE = 100;

export function useMessages() {
  return useQuery({
    queryKey: queryKeys.messages,
    queryFn: () => unwrap(commands.listMessages({ cursor: null, limit: MESSAGE_PAGE })),
  });
}

/** Refreshes the list and the report when the core finishes an analysis (`analysis-done`). */
export function useAnalysisDoneSync() {
  const queryClient = useQueryClient();
  useEffect(() => {
    const unlisten = events.analysisDone.listen((event) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.messages });
      void queryClient.invalidateQueries({ queryKey: queryKeys.message(event.payload.id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.safeBody(event.payload.id) });
    });
    // Outside Tauri's event system there is nothing to listen to.
    unlisten.catch(() => undefined);
    return () => {
      unlisten.then((off) => off()).catch(() => undefined);
    };
  }, [queryClient]);
}

export function useImportMessages() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => unwrap(commands.importMessages()),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.messages }),
  });
}

export function useReport(id: MessageId, enabled = true) {
  return useQuery({
    queryKey: queryKeys.message(id),
    queryFn: () => unwrap(commands.getReport(id)),
    enabled,
  });
}

export function useHeaders(id: MessageId) {
  return useQuery({
    queryKey: queryKeys.headers(id),
    queryFn: () => unwrap(commands.getHeaders(id)),
  });
}

/** Sanitised body HTML from the engine; render only through `SafeEmailFrame`. */
export function useSafeBody(id: MessageId) {
  return useQuery({
    queryKey: queryKeys.safeBody(id),
    queryFn: () => unwrap(commands.getSafeBody(id)),
  });
}

/** Raw message bytes for the source view; fetched only while `enabled`. */
export function useRawEml(id: MessageId, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.rawEml(id),
    queryFn: () => fetchRawEml(id),
    enabled,
  });
}

/** One preformatted hex window; the previous page stays visible while the next one loads. */
export function useHex(request: HexRequest, enabled = true) {
  return useQuery({
    queryKey: queryKeys.hex(request),
    queryFn: () => unwrap(commands.getHex(request)),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: Number.POSITIVE_INFINITY,
  });
}

/** Rows per hex page: one `get_hex` call each. */
export const HEX_PAGE_ROWS = 256;

export function useSettings() {
  return useQuery({ queryKey: queryKeys.settings, queryFn: () => unwrap(commands.getSettings()) });
}

export function useSetSettings() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (settings: Settings) => unwrap(commands.setSettings(settings)),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.settings }),
  });
}

/** Integration settings with secret hints (never the secrets). */
export function useIntegrations() {
  return useQuery({
    queryKey: queryKeys.integrations,
    queryFn: () => unwrap(commands.getIntegrations()),
  });
}

/** Mutation that refreshes the integrations afterwards. */
function useIntegrationMutation<V, T>(run: (v: V) => Promise<T>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.integrations }),
  });
}

/** Write-only: the key goes to the core's keychain; only its last four characters come back. */
export function useSetVtKey() {
  return useIntegrationMutation((key: string) => unwrap(commands.setVtKey(key)));
}

export function useClearVtKey() {
  return useIntegrationMutation(() => unwrap(commands.clearVtKey()));
}

export function useSetOauthClientId() {
  return useIntegrationMutation((v: { provider: Provider; clientId: string }) =>
    unwrap(commands.setOauthClientId(v.provider, v.clientId)),
  );
}

export function useSetSiemSettings() {
  return useIntegrationMutation((siem: SiemSettings) => unwrap(commands.setSiemSettings(siem)));
}

/** Write-only, like the VirusTotal key. */
export function useSetSiemToken() {
  return useIntegrationMutation((token: string) => unwrap(commands.setSiemToken(token)));
}

export function useTestSiem() {
  return useMutation({ mutationFn: () => unwrap(commands.testSiem()) });
}

/** Exact JSON of the next SIEM event; plain text, rendered as text only. */
export function usePreviewSiemEvent() {
  return useMutation({ mutationFn: () => unwrap(commands.previewSiemEvent()) });
}

export function useAccounts() {
  return useQuery({ queryKey: queryKeys.accounts, queryFn: () => unwrap(commands.listAccounts()) });
}

export function useConnectAccount() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (provider: Provider) => unwrap(commands.connectAccount(provider)),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.accounts }),
  });
}

export function useDisconnectAccount() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: AccountId) => unwrap(commands.disconnectAccount(id)),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.accounts }),
  });
}

/** Core asks where to save the ZIP; `false` when the user cancelled. */
export function useExportMyData() {
  return useMutation({ mutationFn: () => unwrap(commands.exportMyData()) });
}

export function useReanalyse() {
  return useMutation({ mutationFn: (id: MessageId) => unwrap(commands.reanalyse(id)) });
}

/** Refreshes one message's report and the list after a change. */
function useRefreshMessage() {
  const client = useQueryClient();
  return (id: MessageId) =>
    Promise.all([
      client.invalidateQueries({ queryKey: queryKeys.message(id) }),
      client.invalidateQueries({ queryKey: queryKeys.messages }),
    ]);
}

export function useSetUserVerdict() {
  const refresh = useRefreshMessage();
  return useMutation({
    mutationFn: (v: { id: MessageId; verdict: UserVerdict | null }) =>
      unwrap(commands.setUserVerdict(v.id, v.verdict)),
    onSuccess: (_, v) => refresh(v.id),
  });
}

export function useAddNote() {
  const refresh = useRefreshMessage();
  return useMutation({
    mutationFn: (v: { id: MessageId; text: string }) => unwrap(commands.addNote(v.id, v.text)),
    onSuccess: (_, v) => refresh(v.id),
  });
}

export function useDeleteNote() {
  const refresh = useRefreshMessage();
  return useMutation({
    mutationFn: (v: { id: MessageId; note: NoteId }) => unwrap(commands.deleteNote(v.id, v.note)),
    onSuccess: (_, v) => refresh(v.id),
  });
}

export function useSetLabels() {
  const refresh = useRefreshMessage();
  return useMutation({
    mutationFn: (v: { id: MessageId; labels: Label[] }) =>
      unwrap(commands.setLabels(v.id, v.labels)),
    onSuccess: (_, v) => refresh(v.id),
  });
}

export function useDeleteMessages() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (scope: DeleteScope) => unwrap(commands.deleteMessages(scope)),
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.messages }),
        client.invalidateQueries({ queryKey: queryKeys.accounts }),
      ]),
  });
}

/** Explicit URL lookup; the stored report then carries the cached result. */
export function useCheckUrl() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: MessageId; linkIndex: number }) =>
      unwrap(commands.checkUrl(v.id, v.linkIndex)),
    onSuccess: (_, v) => client.invalidateQueries({ queryKey: queryKeys.message(v.id) }),
  });
}

export function useUploadAttachment() {
  return useMutation({
    mutationFn: (v: { id: MessageId; attachment: AttachmentId }) =>
      unwrap(commands.uploadAttachment(v.id, v.attachment)),
  });
}

/** Core asks where to save, writes a password-protected zip; `false` when the user cancelled. */
export function useSaveAttachmentZip() {
  return useMutation({
    mutationFn: (v: { id: MessageId; attachment: AttachmentId }) =>
      unwrap(commands.saveAttachmentZip(v.id, v.attachment)),
  });
}

export function useExportReport() {
  return useMutation({
    mutationFn: (v: { id: MessageId; format: ExportFormat }) =>
      unwrap(commands.exportReport(v.id, v.format)),
  });
}

const HEX_ROWS_PER_CALL = HEX_PAGE_ROWS;

/** Reads the raw message through the hex window command; the UI never gets a file path. */
export async function fetchRawEml(id: MessageId): Promise<Uint8Array> {
  const out: number[] = [];
  let total = Number.POSITIVE_INFINITY;
  for (let row = 0; out.length < total; row += HEX_ROWS_PER_CALL) {
    const win = await unwrap(
      commands.getHex({
        id,
        source: { target: "raw_eml" },
        first_row: row,
        rows: HEX_ROWS_PER_CALL,
      }),
    );
    total = win.total_size;
    if (win.rows.length === 0) break;
    for (const r of win.rows) {
      for (const pair of r.hex.split(" ")) if (pair !== "") out.push(Number.parseInt(pair, 16));
    }
  }
  return Uint8Array.from(out.slice(0, total === Number.POSITIVE_INFINITY ? 0 : total));
}
