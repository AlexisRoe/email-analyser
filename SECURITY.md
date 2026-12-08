# Security policy

## Reporting a vulnerability

Please **do not open a public issue**. Report privately through
[GitHub Security Advisories](https://github.com/AlexisRoe/email-analyser/security/advisories/new).
You should get an answer within 7 days. Please include steps to reproduce and, if possible, a
defanged sample (see `testdata/malicious/README.md`).

## Scope

In scope: anything that lets a crafted email, attachment or link

- execute code or script in the app (including inside the sanitised email view),
- read or write files, reach the network or the keychain from the UI or the engine,
- crash or hang the app beyond the documented limits,
- leak personal data to VirusTotal, a SIEM, logs or other apps,

plus weaknesses in the build scripts, release process or supply-chain controls.

Out of scope: issues that require a modified build, a compromised OS account, or the user's own
VirusTotal/SIEM configuration choices made after the warnings shown in the app.

## Supported versions

Only the latest release tag is supported. Users build from source; update by checking out the
newest verified tag (`docs/BUILDING.md`).

## How security is built in

See `docs/security/threat-model.md` (STRIDE) and the ADRs in `docs/adr/`.
