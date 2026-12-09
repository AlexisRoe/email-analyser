# UI components (shadcn/ui)

Tailwind CSS 4 + shadcn/ui (Radix primitives via `radix-ui`), touch-friendly for iPad.

## Setup

- `apps/desktop/components.json`: style `new-york`, base colour `neutral`, CSS variables, icons `lucide`,
  aliases `@/components`, `@/components/ui`, `@/lib`, `@/lib/utils`, `@/hooks`.
- `@/` = `apps/desktop/src/` (`tsconfig.json` `paths`, `vite.config.ts` + `vitest.config.ts` `resolve.alias`).
- `src/lib/utils.ts`: `cn()` (`clsx` + `tailwind-merge`).
- `src/styles.css`: theme tokens (light; dark via `.dark` on `<html>`, set by `hooks/use-theme.ts`), `tw-animate-css`.
  Extra tokens: `warning` (Alert `variant="warning"`), `risk`, `caution`, `verified`, `info` (+ `-soft`; verdict chips, legend, Headers cards).
- Installed primitives: `alert`, `badge`, `button`, `card`, `dialog`, `dropdown-menu`, `input`, `popover`,
  `scroll-area`, `select`, `separator`, `sheet`, `sonner`, `switch`, `table`, `tabs`, `textarea`, `toggle(-group)`, `tooltip`.
  Excluded from coverage (generated). `next-themes` is not used: `sonner` reads our `useTheme`; no inline `style`.
- Local edits to primitives: `button` default/`icon` sizes 44 px (`h-11`/`size-11`); `alert` gains `warning`.
- Not used: shadcn `sidebar` (writes a cookie, global keyboard shortcut, inline styles, 5 extra files).
  The shell is `components/TopBar.tsx` + `CaseTabs` + `CaseMenu` (a `Popover` panel, `CaseMenuPanel`; wired in `app/CaseMenuConnected.tsx`); all UI text in `lib/strings.ts`.
  Label colours are `label-*` tokens in `styles.css`.

## Adding a component

1. `just ui-add <component>…` (from anywhere). Uses the CLI version pinned in `justfile` (`shadcn := …`);
   bump it there only to a version ≥ 7 days old. Never `pnpm dlx shadcn@latest`.
   The recipe also runs `scripts/shadcn-fix-cn.mjs`: shadcn 4.x rewrites `cn` imports to the third-party
   `cn` npm package; the script points them back at `@/lib/utils` and removes that package.
2. **Review the generated code** like a dependency: no network calls, cookies, storage, global listeners,
   `dangerouslySetInnerHTML`, inline scripts or `style`.
3. New npm deps the CLI adds: pinned exactly (`savePrefix: ""`); check `pnpm-lock.yaml`; justify in the PR
   under "Security and risks".
4. `just check`; commit the component with its first use.

## Rules

- `src/components/ui/<name>.tsx` (kebab-case, as generated) holds primitives. Edit them freely: we own the code.
  Keep shadcn's API (`variant`, `size`, `asChild`) so docs stay usable.
- App components compose primitives; they live in `features/<name>/` or, if shared, `components/` (PascalCase).
  They are controlled: see [frontend.md](frontend.md#views-components-hooks).
- Styling: Tailwind utility classes + `cn()`; variants via `class-variance-authority` in the primitive. No inline
  `style`, no CSS-in-JS, no raw palette colours (`neutral-*`, `red-*`, …): use theme tokens
  (`bg-primary`, `text-muted-foreground`, `text-warning`). New semantic colour → token in `styles.css`.
  Only exception: virtualiser spacer heights (`features/case/HeaderTable.tsx`), numbers only, never email data.
- Long lists (> 200 rows): `@tanstack/react-virtual` with `"use no memo"` in the component (mutable instance).
- Dark mode via CSS variables in `src/styles.css`; never hard-code light-only colours.
- Touch: interactive targets ≥ 44×44 px (`min-h-11 min-w-11`, `Button` default/`icon` sizes); no hover-only affordances.
- Accessibility: keep Radix ARIA props and focus handling; every icon-only button gets `aria-label`;
  decorative icons get `aria-hidden="true"`.
- Warnings and security notices: `components/SecurityNotice.tsx` (`Alert variant="warning"`); exact wording
  from the concept doc, kept in `src/lib/notices.ts`. Errors: `Alert variant="destructive"`.
- Never render email content in a component; only `SafeEmailFrame` ([frontend.md](frontend.md#email-content)).
- Icons: one set only (`lucide-react`, shadcn default).

## Testing

- Query by role/label (`getByRole("button", { name: … })`), not by class or test ID.
- Don't snapshot-test shadcn primitives; test behaviour of the app components that use them.
