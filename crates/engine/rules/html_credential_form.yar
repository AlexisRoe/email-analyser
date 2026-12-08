// Placeholder: HTML attachment containing a password form (see concept, import flow step 5).
// Not compiled yet; enabled once yara-x is added to the engine.
rule html_credential_form
{
    meta:
        description = "HTML document with a password input field"
        severity = "high"
    strings:
        $html = "<html" nocase
        $pw = /type\s*=\s*["']?password/ nocase
    condition:
        $html and $pw
}
