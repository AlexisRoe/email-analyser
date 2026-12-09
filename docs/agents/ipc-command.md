# Adding or changing an IPC command

A command is **denied** until every step is done. Use `set_vt_key` (`commands/settings.rs`) as the reference.
Paths relative to `apps/desktop/`.

## Checklist

1. **Command**: `src-tauri/src/commands/<feature>.rs`, `#[tauri::command] #[specta::specta]`, returns
   `Result<T, AppError>` (`src-tauri/src/error.rs`). New module → `pub mod` in `commands/mod.rs`.
2. **Collect**: add it to `collect_commands![…]` in `src-tauri/src/commands/mod.rs` (feeds `specta_builder()` in `lib.rs`).
3. **Permission**: add the snake_case name to `COMMANDS` in `src-tauri/build.rs`.
4. **Grant**: add `allow-<kebab-name>` to `src-tauri/capabilities/main.json`.
5. **Isolation**: add the snake_case name to `ALLOWED_COMMANDS` in `isolation/index.js`.
6. **Bindings**: `just bindings`; commit `src/ipc/bindings.ts`.
7. **Hook**: typed `useQuery`/`useMutation` in `src/ipc/queries.ts` using `unwrap()`; query key in `queryKeys`.
8. **Mock**: fixture in `installMocks()` in `src/ipc/mocks.ts`.
9. **Tests**: Rust unit test for validation (valid, empty, oversized, malformed); UI test via the mock.
10. `just check` and `just test`.

Removing a command: undo all of the above in every place.

## Input validation (Rust side)

- Payloads are hostile even though the UI is ours (a compromised webview can send anything).
- Prefer newtypes with a validating constructor over bare `String`/`Vec`.
- Structs: `#[serde(deny_unknown_fields)]`; explicit max lengths/counts; allowlist character sets.
- The isolation hook caps payloads at 64 KiB (`MAX_PAYLOAD_BYTES`); stay well below or stream via events.
- Reject, don't repair: return `AppError::InvalidInput`.

## Output

- Never return raw message bytes, raw HTML, file paths, stack traces or secrets.
- Secrets are write-only (store, return at most a hint like the last 4 chars).
- Long-running work: return quickly, report progress via events (`src-tauri/src/events.rs`).

## PR

Under "Security and risks": new input path, what is validated, what is returned, capability granted.
`build.rs`, `capabilities/`, `isolation/` are CODEOWNERS paths.
