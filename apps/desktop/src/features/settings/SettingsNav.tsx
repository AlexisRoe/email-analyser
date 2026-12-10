import { strings } from "@/lib/strings";

const t = strings.settings;

const SECTIONS = [
  ["appearance", t.appearance],
  ["integrations", t.integrations],
  ["privacy", t.privacy.title],
  ["erase", t.erase.title],
  ["header-groups", t.groups.title],
  ["demo", t.demoTitle],
  ["about", t.about.title],
] as const;

/** In-page links to the Settings sections. */
export function SettingsNav() {
  return (
    <nav aria-label={t.sections}>
      <ul className="flex flex-wrap gap-1">
        {SECTIONS.map(([id, label]) => (
          <li key={id}>
            <a
              href={`#${id}`}
              className="inline-flex min-h-11 items-center rounded-md px-3 text-sm hover:bg-accent"
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
