/** All UI text (English only). Components take strings from here, never inline literals. */
export const strings = {
  app: { name: "Email Analyser" },
  badge: { local: "Analysis runs on this computer" },
  footer: {
    case: "Nothing in this email has been loaded from the internet. Links, domains and IP addresses are shown defanged.",
  },
  nav: {
    main: "Main",
    caseSections: "Case sections",
    allCases: "All cases",
    allCasesHint: "Overview and history of analysed emails",
    settings: "Settings",
    settingsHint: "Checks, lookups, privacy, appearance",
    caseMenu: "Case menu",
    goTo: "Go to",
  },
  tabs: {
    body: "Body",
    headers: "Headers",
    attachments: "Attachments",
    iocs: "IOCs",
    needsAttention: "Needs attention",
  },
  theme: {
    label: "Theme",
    light: "Light",
    dark: "Dark",
    system: "System",
  },
  inbox: {
    title: "All cases",
    open: "Open .eml files…",
    importFailed: "Import failed",
  },
  settings: { title: "Settings", integrations: "Integrations" },
  case: {
    body: "Body",
    headers: "Headers",
    attachments: "Attachments",
    iocs: "IOCs",
  },
} as const;
