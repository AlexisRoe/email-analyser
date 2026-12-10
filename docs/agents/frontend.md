# Frontend guide (`apps/desktop/src`)

The UI is an **untrusted zone**: assume it may be compromised. It renders; it decides nothing security-relevant.

## Layout

| Path                 | Contents                                                              |
| -------------------- | --------------------------------------------------------------------- |
| `app/`               | `App.tsx`, `Layout.tsx`, `router.tsx` (TanStack Router route tree)    |
| `features/<name>/`   | one folder per feature: page, feature components, hooks, tests        |
| `components/`        | shared app components (PascalCase), controlled                        |
| `components/ui/`     | shadcn/ui primitives ([ui-components.md](ui-components.md))           |
| `hooks/`             | shared hooks (`use-*.ts`) used by more than one feature or `app/`     |
| `lib/`               | shared helpers (`utils.ts` with `cn`, `notices.ts`)                   |
| `ipc/`               | `bindings.ts` (generated), `queries.ts` (hooks), `mocks.ts`           |
| `sandbox/`           | `SafeEmailFrame.tsx`, the only place email HTML renders               |

A feature imports from `components/`, `hooks/`, `lib/`, `ipc/`; never from another feature. Shared code moves up.
Imports outside the own folder use the `@/` alias (`@/components/ui/button`); same folder uses `./`.

## Views, components, hooks

| Layer      | Where                                                  | Does                                                                 |
| ---------- | ------------------------------------------------------ | -------------------------------------------------------------------- |
| View       | `features/<name>/<Name>Page.tsx`, `app/Layout.tsx`     | calls hooks, composes components, passes props. No logic, little markup |
| Hook       | `features/<name>/use-*.ts`, shared: `hooks/use-*.ts`   | all logic: IPC queries/mutations, derived state, stores, side-effect handlers |
| Component  | `features/<name>/<Name>.tsx`, shared: `components/`    | presentational, **controlled**: data + callbacks via props; own state only for UI (open, hover, draft input) |

- Views and components never import `ipc/` or `use-*-store` (Biome `noRestrictedImports`, tests exempt).
- A hook returns a small, UI-shaped object (`{ importFiles, isImporting, importError }`), not raw query objects.
- Tests: hooks with `renderHook` + `queryWrapper()` (`src/test-utils.tsx`) + `mockCommands`;
  components by role/label with plain props; views via e2e.

```tsx
// features/inbox/use-inbox.ts
export function useInbox() {
  const importMessages = useImportMessages();
  return {
    importFiles: () => importMessages.mutate(),
    isImporting: importMessages.isPending,
    importError: importMessages.error?.message ?? null,
  };
}

// features/inbox/InboxPage.tsx
export function InboxPage() {
  const { importFiles, isImporting, importError } = useInbox();
  return (
    <section>
      <PageHeader title="Inbox">
        <ImportButton onImport={importFiles} pending={isImporting} />
      </PageHeader>
      <ImportError message={importError} />
    </section>
  );
}
```

## Data

- Server data: TanStack Query hooks from `ipc/queries.ts`. No `invoke`, no `fetch`, no HTTP layer.
- Query keys only from `queryKeys`; invalidate after mutations via `queryClient.invalidateQueries`.
- Errors arrive as `CommandError` with a typed `AppError`; switch on `appError.kind`.
- UI-only state (selection, panel open, filters): Zustand store per feature (`features/<name>/use-<name>-store.ts`). Never copy query data into Zustand.

## Routing

- Routes in `app/router.tsx`; route params validated (`validateSearch` with Zod) before use.
- Pages: `features/<name>/<Name>Page.tsx`.

## Forms

- React Hook Form + Zod resolver (`zodResolver` from `@hookform/resolvers/zod`). Use `useWatch`, not `watch()` (React Compiler).
- Secret inputs: `features/settings/SecretField.tsx` (masked, no autofill, cleared after submit, value never in state or toasts).
- Zod schema next to the form; validate user input only. Rust re-validates every payload.

## React

- React Compiler: no `useMemo`/`useCallback`/`memo`. Keep components pure; no side effects in render.
- `useEffect` only to sync with something outside React; not for derived state or data fetching.
- No `dangerouslySetInnerHTML`, `eval`, `new Function`, dynamic `import()` of user data, or clickable links to email URLs (the capability grants no opener; opening links needs a core command and an ADR).

## Email content

Only through `<SafeEmailFrame>`: `srcdoc`, empty `sandbox`, inner CSP, DOMPurify over already-sanitised HTML.
Never change it to make a feature work; the fix belongs in the engine's sanitiser. Strings from emails
(subject, sender, filenames) are plain text: render as JSX text, never as HTML or URLs.
