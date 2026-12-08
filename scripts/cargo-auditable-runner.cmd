@echo off
rem Cargo runner for `tauri build --runner` on Windows: builds through `cargo auditable`,
rem which embeds the exact dependency list into the binary (see docs/BUILDING.md).
cargo auditable %*
