# Testing guide

| Layer            | Tool                                    | Where                                         | Run                        |
| ---------------- | --------------------------------------- | --------------------------------------------- | -------------------------- |
| Rust unit        | nextest                                 | `#[cfg(test)] mod tests` in the file          | `just test-rust`           |
| Engine snapshots | insta over `testdata/benign/`           | `crates/engine/tests/snapshot.rs`             | `just engine-test`         |
| Engine fuzzing   | cargo-fuzz (nightly)                    | `crates/engine/fuzz/`                         | `just fuzz`                |
| UI unit          | Vitest + Testing Library (jsdom)        | next to the file: `Foo.test.tsx`              | `just test-ui`             |
| UI e2e           | Playwright, browser with mocked IPC     | `apps/desktop/e2e/`                           | `just e2e`                 |

## Rules

- Test behaviour, not implementation. Query by role, label, text; test IDs last.
- IPC in UI tests: fixtures from `src/ipc/mocks.ts` / `mockCommands` in `bindings.ts`. No MSW, no HTTP mocks.
- Every bug fix starts with a failing test.
- Security behaviour gets explicit tests: oversized, malformed, wrongly typed, unknown fields rejected.
- Test data: only `testdata/benign/` or synthetic inputs built in the test. Never real emails.
- `src/sandbox/` stays at 100 % coverage; engine target 90 %.
- Coverage thresholds (`justfile`, `apps/desktop/vitest.config.ts`): raise when tests are added, **never lower**.
  How: [dev-setup.md#coverage-thresholds](../dev-setup.md#coverage-thresholds).
- Snapshots: review every diff in `cargo insta review`; never accept blindly.
