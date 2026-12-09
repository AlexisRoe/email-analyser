# apps/desktop

Two zones: `src/` = **untrusted** React UI, `src-tauri/` = **trusted** broker ([its rules](src-tauri/AGENTS.md)).
General rules: [root AGENTS.md](../../AGENTS.md).

## UI (`src/`)

- Stack: React 19 + React Compiler, Vite 8, TanStack Router + Query, Zustand, Tailwind 4 + shadcn/ui, Zod, Biome 2.
- Backend only via hooks in `src/ipc/queries.ts`. Never `invoke` or import `@tauri-apps/api` elsewhere.
- New command → mock in `src/ipc/mocks.ts` so `just ui` and Playwright work.
- Email content renders **only** in `src/sandbox/SafeEmailFrame.tsx`. Never `dangerouslySetInnerHTML`; never add `allow-scripts`/`allow-same-origin` or loosen the CSP. Sandbox coverage stays 100 %.
- React Compiler memoises: no manual `useMemo`/`useCallback`/`memo`.
- Server data lives in the Query cache; Zustand for UI-only state.
- Zod validates user input (forms); IPC types come from `bindings.ts` and Rust re-validates.
- UI primitives: shadcn/ui in `src/components/ui/`, add with `just ui-add <name>` → [ui-components.md](../../docs/agents/ui-components.md).
- Views compose, hooks hold logic, components are controlled (no `ipc/`/store imports; Biome) → [frontend.md](../../docs/agents/frontend.md#views-components-hooks).

## Conventions

- Imports: `@/` = `src/`. Components: PascalCase `.tsx` (`InboxPage.tsx`); shadcn primitives keep CLI kebab-case (`components/ui/button.tsx`).
- Hooks/utilities: kebab-case (`use-message-filter.ts`, `format-date.ts`).
- Named exports only; props type `<Component>Props` just above the component.
- Tests next to the file: `Foo.test.tsx`.

## Guides

- Structure, routing, state, forms: [frontend.md](../../docs/agents/frontend.md)
- Tests: [testing.md](../../docs/agents/testing.md)
- New IPC command: [ipc-command.md](../../docs/agents/ipc-command.md)
