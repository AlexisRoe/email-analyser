# Malicious samples

Rules for anything added here:

1. **Defanged:** URLs and domains rewritten (`hxxps://`, `example[.]com`), executable payloads
   replaced with inert stand-ins that still trigger the rule under test.
2. **Stored as `.eml.txt`** inside **password-protected archives** (`.zip`/`.7z`, tracked with
   git-lfs, see `.gitattributes`). The test harness extracts them into memory only, so OS
   indexers, previewers and virus scanners never open them on disk.
3. **No personal data:** strip real addresses, names and tracking tokens before committing.
4. Every sample needs a short entry in `INDEX.md` (source, what it exercises, which rule).

The archive password is not a secret (it only prevents accidental opening): `infected`.
