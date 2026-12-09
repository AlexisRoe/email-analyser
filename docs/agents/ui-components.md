# UI components (shadcn/ui)

Concept: Tailwind CSS 4 + shadcn/ui (Radix primitives), touch-friendly for iPad.

> **Status:** not initialised yet (no `components.json`, `src/lib/utils.ts`, Radix deps). Init happens in its
> own PR: `components.json` (style `new-york`, Tailwind 4, aliases `@/components`, `@/lib`), `cn` helper,
> theme tokens in `src/styles.css`. Until then, follow the rules below for any new component.

## Adding a component

1. Run the CLI at an exact version from `apps/desktop`: `pnpm dlx shadcn@<x.y.z> add <component>`.
   Never `@latest`. The version must be ≥ 7 days old.
2. **Review the generated code** like a dependency: no network calls, no `dangerouslySetInnerHTML`, no inline scripts.
3. New npm deps the CLI adds (`@radix-ui/*`, `lucide-react`, …): pin exactly (`savePrefix: ""`), check `pnpm-lock.yaml`,
   justify in the PR under "Security and risks".
4. `just check`; commit the component with its first use.

## Rules

- `src/components/ui/<name>.tsx` (kebab-case, as generated) holds primitives. Edit them freely: we own the code.
  Keep shadcn's API (`variant`, `size`, `asChild`) so docs stay usable.
- App components compose primitives; they live in `features/<name>/` or, if shared, `components/` (PascalCase).
- Styling: Tailwind utility classes + `cn()`; variants via `class-variance-authority` in the primitive. No inline
  `style`, no CSS-in-JS, no arbitrary colours: use theme tokens (`bg-primary`, `text-muted-foreground`).
- Dark mode via CSS variables in `src/styles.css`; never hard-code light-only colours.
- Touch: interactive targets ≥ 44×44 px (`min-h-11 min-w-11`); no hover-only affordances.
- Accessibility: keep Radix ARIA props and focus handling; every icon-only button gets `aria-label`.
- Warnings and security notices use `Alert` (migrate `WarningBanner` at init); exact wording from the concept doc.
- Never render email content in a component; only `SafeEmailFrame` ([frontend.md](frontend.md#email-content)).
- Icons: one set only (`lucide-react`, shadcn default).

## Testing

- Query by role/label (`getByRole("button", { name: … })`), not by class or test ID.
- Don't snapshot-test shadcn primitives; test behaviour of the app components that use them.
