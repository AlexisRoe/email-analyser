// The only module (with bindings.ts and mocks.ts) allowed to talk to Tauri. Components use
// these hooks; they never call `invoke` or import `@tauri-apps/api` themselves (Biome rule).
import { useMutation, useQuery } from "@tanstack/react-query";
import { type AppError, commands, type MessageId } from "./bindings";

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
};

export function useAppInfo() {
  return useQuery({ queryKey: queryKeys.appInfo, queryFn: () => commands.appInfo() });
}

export function useImportMessages() {
  return useMutation({ mutationFn: () => unwrap(commands.importMessages()) });
}

export function useReport(id: MessageId) {
  return useQuery({
    queryKey: queryKeys.message(id),
    queryFn: () => unwrap(commands.getReport(id)),
  });
}
