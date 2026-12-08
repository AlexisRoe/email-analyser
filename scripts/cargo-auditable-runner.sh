#!/bin/sh
# Cargo runner for `tauri build --runner`: builds through `cargo auditable`, which embeds the
# exact dependency list into the binary (check it with `cargo audit bin`, see docs/BUILDING.md).
exec cargo auditable "$@"
