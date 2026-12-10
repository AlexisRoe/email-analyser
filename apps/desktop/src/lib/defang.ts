/** Defangs an indicator so it cannot be clicked or auto-linked: `https://a.b/x` -> `hxxps://a[.]b/x`. */
export function defang(value: string): string {
  return value
    .replace(/^htt(ps?):\/\//i, (_, s: string) => `hxx${s.toLowerCase()}://`)
    .replace(/^ftp(s?):\/\//i, (_, s: string) => `fxp${s.toLowerCase()}://`)
    .replaceAll(".", "[.]")
    .replaceAll("@", "[@]");
}

/** Inverse of `defang`, for tests and analyst tooling; the UI never renders its result. */
export function refang(value: string): string {
  return value
    .replace(/^hxx(ps?):\/\//i, (_, s: string) => `htt${s.toLowerCase()}://`)
    .replace(/^fxp(s?):\/\//i, (_, s: string) => `ftp${s.toLowerCase()}://`)
    .replaceAll("[.]", ".")
    .replaceAll("[@]", "@");
}

type IocLists = {
  links: readonly { href: string }[];
  domains: readonly { domain: string }[];
  ips: readonly { value: string }[];
  images: readonly { src: string }[];
};

/** One defanged indicator per line, no duplicates. Only ever call with data meant for the clipboard. */
export function defangedIocText(iocs: IocLists): string {
  const raw = [
    ...iocs.links.map((l) => l.href),
    ...iocs.domains.map((d) => d.domain),
    ...iocs.ips.map((i) => i.value),
    ...iocs.images.filter((i) => /^https?:/i.test(i.src)).map((i) => i.src),
  ];
  return [...new Set(raw.map(defang))].join("\n");
}
