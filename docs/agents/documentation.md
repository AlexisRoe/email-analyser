# Documentation

Document the intention and the contract, never the implementation or what the types already say.
Public Rust items get a doc comment; fallible functions a `# Errors` section (convention, not linted).

## Rust (`///`, `//!`)

```rust
// Bad: restates the signature
/// Takes bytes and limits and returns a Result of Report.

// Good: contract, failure modes, security assumption
/// Analyses one raw MIME message. Never performs I/O.
///
/// # Errors
/// Returns `EngineError::TooLarge` when the message exceeds `limits`, `EngineError::Empty`
/// for empty input. Input is assumed hostile.
pub fn analyse(bytes: &[u8], limits: &Limits) -> Result<Report, EngineError>
```

Module docs (`//!`) say what the module owns and which trust zone it is in.

## TypeScript (TSDoc)

```ts
// Bad: restates the types
/** Takes an id and returns a query. */

// Good: intention and contract
/**
 * Report for one message. Stays loading while the engine runs; errors are `CommandError`.
 */
export function useReport(id: MessageId) { … }
```

## Inline comments

Say *why*, not *what*:

```ts
// Bad
// add to set
// Good
// Keep in sync with build.rs COMMANDS: a command missing here is rejected before reaching the core.
```

## Where else

- Security-relevant decision → ADR (`docs/adr/0000-template.md`).
- New personal-data flow → `docs/privacy/data-flow.md`.
- User-visible change → `CHANGELOG.md` `[Unreleased]`.
