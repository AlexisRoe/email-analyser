# Frontend guide (`apps/desktop/src`)

The UI is an **untrusted zone**: assume it may be compromised. It renders; it decides nothing security-relevant.

## Layout

| Path                 | Contents                                                              |
| -------------------- | --------------------------------------------------------------------- |
| `app/`               | `App.tsx`, `Layout.tsx`, `router.tsx` (TanStack Router route tree)    |
| `features/<name>/`   | one folder per feature: page, feature components, hooks, tests        |
| `components/ui/`     | shadcn/ui primitives + small shared app components ([ui-components.md](ui-components.md)) |
| `lib/`               | shared helpers (`utils.ts` with `cn`, created by shadcn init)         |
| `ipc/`               | `bindings.ts` (generated), `queries.ts` (hooks), `mocks.ts`           |
| `sandbox/`           | `SafeEmailFrame.tsx`, the only place email HTML renders               |

A feature imports from `components/`, `lib/`, `ipc/`; never from another feature. Shared code moves up.

## Data

- Server data: TanStack Query hooks from `ipc/queries.ts`. No `invoke`, no `fetch`, no HTTP layer.
- Query keys only from `queryKeys`; invalidate after mutations via `queryClient.invalidateQueries`.
- Errors arrive as `CommandError` with a typed `AppError`; switch on `appError.kind`.
- UI-only state (selection, panel open, filters): Zustand store per feature (`features/<name>/use-<name>-store.ts`). Never copy query data into Zustand.

## Routing

- Routes in `app/router.tsx`; route params validated (`validateSearch` with Zod) before use.
- Pages: `features/<name>/<Name>Page.tsx`.

## Forms

- React Hook Form + Zod resolver (not installed yet; add with exact pins when the first form needs it).
- Zod schema next to the form; validate user input only. Rust re-validates every payload.

## React

- React Compiler: no `useMemo`/`useCallback`/`memo`. Keep components pure; no side effects in render.
- `useEffect` only to sync with something outside React; not for derived state or data fetching.
- No `dangerouslySetInnerHTML`, `eval`, `new Function`, dynamic `import()` of user data, or clickable links to email URLs (the capability grants no opener; opening links needs a core command and an ADR).

## Email content

Only through `<SafeEmailFrame>`: `srcdoc`, empty `sandbox`, inner CSP, DOMPurify over already-sanitised HTML.
Never change it to make a feature work; the fix belongs in the engine's sanitiser. Strings from emails
(subject, sender, filenames) are plain text: render as JSX text, never as HTML or URLs.
