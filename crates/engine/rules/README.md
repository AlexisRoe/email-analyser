# Bundled YARA-X rules

Rules in this folder are compiled into the engine at build time (planned: `include_str!` +
`yara_x::compile`). Bump `RULES_VERSION` in `src/lib.rs` whenever a rule is added or changed, so
stored reports are re-analysed.

- One rule per file, named after the rule (`html_credential_form.yar`).
- Each rule needs a benign and a malicious test sample in `testdata/`.
- Rules must not use modules that read files or the network.
