// The only module (with bindings.ts and mocks.ts) allowed to talk to Tauri. Components use
// these hooks; they never call `invoke` or import `@tauri-apps/api` themselves (Biome rule).
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import {
  type AppError,
  type AttachmentId,
  commands,
  type DeleteScope,
  type ExportFormat,
  events,
  type HexRequest,
  type Label,
  type MessageId,
  type Settings,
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
  settings: ["settings"] as const,
};

export function useAppInfo() {
  return useQuery({ queryKey: queryKeys.appInfo, queryFn: () => commands.appInfo() });
}

const LIST_LIMIT = 200;

/** Message list (indexed metadata only). */
export function useMessages() {
  return useQuery({
    queryKey: queryKeys.messages,
    queryFn: () => unwrap(commands.listMessages({ cursor: null, limit: LIST_LIMIT })),
  });
}

/** Refreshes the list and the report when the core finishes an analysis (`analysis-done`). */
export function useAnalysisDoneSync() {
  const queryClient = useQueryClient();
  useEffect(() => {
    const unlisten = events.analysisDone.listen((event) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.messages });
      void queryClient.invalidateQueries({ queryKey: queryKeys.message(event.payload.id) });
    });
    return () => {
      void unlisten.then((off) => off());
    };
  }, [queryClient]);
}

export function useImportMessages() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => unwrap(commands.importMessages()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.messages }),
  });
}

export function useReport(id: MessageId) {
  return useQuery({
    queryKey: queryKeys.message(id),
    queryFn: () => unwrap(commands.getReport(id)),
  });
}

export function useHeaders(id: MessageId) {
  return useQuery({
    queryKey: queryKeys.headers(id),
    queryFn: () => unwrap(commands.getHeaders(id)),
  });
}

export function useHex(request: HexRequest) {
  return useQuery({
    queryKey: queryKeys.hex(request),
    queryFn: () => unwrap(commands.getHex(request)),
  });
}

export function useSettings() {
  return useQuery({ queryKey: queryKeys.settings, queryFn: () => unwrap(commands.getSettings()) });
}

export function useSetSettings() {
  return useMutation({
    mutationFn: (settings: Settings) => unwrap(commands.setSettings(settings)),
  });
}

export function useReanalyse() {
  return useMutation({ mutationFn: (id: MessageId) => unwrap(commands.reanalyse(id)) });
}

export function useSetUserVerdict() {
  return useMutation({
    mutationFn: (v: { id: MessageId; verdict: UserVerdict | null }) =>
      unwrap(commands.setUserVerdict(v.id, v.verdict)),
  });
}

export function useSetNote() {
  return useMutation({
    mutationFn: (v: { id: MessageId; note: string }) => unwrap(commands.setNote(v.id, v.note)),
  });
}

export function useSetLabels() {
  return useMutation({
    mutationFn: (v: { id: MessageId; labels: Label[] }) =>
      unwrap(commands.setLabels(v.id, v.labels)),
  });
}

export function useDeleteMessages() {
  return useMutation({
    mutationFn: (scope: DeleteScope) => unwrap(commands.deleteMessages(scope)),
  });
}

export function useCheckUrl() {
  return useMutation({
    mutationFn: (v: { id: MessageId; linkIndex: number }) =>
      unwrap(commands.checkUrl(v.id, v.linkIndex)),
  });
}

export function useUploadAttachment() {
  return useMutation({
    mutationFn: (v: { id: MessageId; attachment: AttachmentId }) =>
      unwrap(commands.uploadAttachment(v.id, v.attachment)),
  });
}

export function useExportReport() {
  return useMutation({
    mutationFn: (v: { id: MessageId; format: ExportFormat }) =>
      unwrap(commands.exportReport(v.id, v.format)),
  });
}
