# Record of processing activities (template, Art. 30 GDPR)

For users who analyse mail on behalf of an organisation. Fill in and keep with your records.

| Field | Entry |
| --- | --- |
| Controller (name, contact) | |
| Data protection officer (if any) | |
| Purpose of processing | Security analysis of suspicious emails (phishing, malware) |
| Categories of data subjects | Senders and recipients of analysed emails; persons named in them |
| Categories of personal data | Email addresses, names, message content, IP addresses in headers |
| Recipients | VirusTotal / Google (only if enabled: hashes, domains, user-selected URLs/files); own SIEM (if enabled) |
| Third-country transfers | USA (VirusTotal / Google), only if enabled; safeguards: |
| Retention periods | As configured under Settings → Privacy (defaults: raw 30 d, reports 180 d) |
| Technical and organisational measures | Local processing; SQLCipher encryption with key in OS keychain; auto-lock; retention sweep; integrations off by default; pseudonymisation for SIEM |
