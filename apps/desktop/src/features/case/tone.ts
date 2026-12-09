import type { Tone } from "./headers-model";

/** Soft background per tone: cards and highlighted values. */
export const TONE_SOFT: Record<Tone, string> = {
  risk: "bg-risk-soft",
  caution: "bg-caution-soft",
  verified: "bg-verified-soft",
  info: "bg-info-soft",
  neutral: "bg-muted",
};

/** Readable text colour per tone (caution uses the darker warning token for contrast). */
export const TONE_TEXT: Record<Tone, string> = {
  risk: "text-risk",
  caution: "text-warning",
  verified: "text-verified",
  info: "text-info",
  neutral: "text-muted-foreground",
};

export const TONE_DOT: Record<Tone, string> = {
  risk: "bg-risk",
  caution: "bg-caution",
  verified: "bg-verified",
  info: "bg-info",
  neutral: "bg-muted-foreground",
};

const GROUP_DOT: Record<string, string> = {
  authentication: "bg-label-red",
  routing: "bg-label-purple",
  "reply & forward": "bg-label-blue",
  "newsletter & bulk": "bg-label-yellow",
  "security scanners": "bg-label-green",
  identity: "bg-label-orange",
};

/** Dot colour of a header group; unknown and user-made groups are grey. */
export function groupDot(group: string | null): string {
  return (group && GROUP_DOT[group.toLowerCase()]) || "bg-label-gray";
}
