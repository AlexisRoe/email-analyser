# apps/desktop

Two zones in one folder: `src/` is the **untrusted** React UI, `src-tauri/` is the **trusted** broker.

## UI (`src/`)

- Stack: React 19 + React Compiler, Vite 8, TanStack Router + Query, Zustand (UI state only; data lives in the Query cache), Tailwind 4, Biome 2, Vitest + Testing Library, Playwright.
- `src/ipc/` is the only module that talks to Tauri. `bindings.ts` is generated (`just bindings`); `queries.ts` wraps the generated `commands.*` in Query hooks; `mocks.ts` supplies typed `mockCommands` fixtures for `just ui` and Playwright, so add a mock when you add a command.
- Email HTML is shown only in `src/sandbox/SafeEmailFrame.tsx`: `srcdoc` iframe without `allow-scripts` or same-origin, DOMPurify as a second layer over the engine's sanitising. The sandbox keeps 100 % test coverage.

## Core (`src-tauri/`)

- Commands live in `src/commands/` (one file per feature), registered in `specta_builder()` in `src/lib.rs`, which feeds both the app and `src/bin/export-bindings.rs`.
- Adding a command touches four places: `src/commands/`, `build.rs` `COMMANDS`, `capabilities/main.json`, and `../isolation/index.js`. Then `just bindings` and a mock in `src/ipc/mocks.ts`.
- Validate every IPC payload in Rust (`serde` `deny_unknown_fields`, newtypes, size limits); secrets stay in the core and never reach the UI.
- `tauri.conf.json` holds the CSP and the Isolation pattern; changes to it, `capabilities/` or `isolation/` are security-relevant (CODEOWNERS).

## File Naming
- React components: PascalCase filename (`UserCard.components.tsx`)
- All other files: kebab-case (`use-auth.hook.ts`, `date.utils.ts`)
- Route handlers: `route.routes.ts` inside `app/api/` directories
- Page files: `home.page.tsx`, layout files: `page.layout.tsx`
- Test files: co-located as `ComponentName.test.tsx`

## Testing

- Use Vitest + React Testing Library
- Test behavior, not implementation — query by role, text, or test ID
- Every component should have at least a smoke test (renders without crashing)
- Mock API calls with MSW (Mock Service Worker), not jest.mock

## Component Conventions
- Export components as named exports, NOT default exports
- Props interface named `ComponentNameProps` in the same file
- Place props interface immediately before the component function
- No React import needed (React 17+ JSX transform is configured)