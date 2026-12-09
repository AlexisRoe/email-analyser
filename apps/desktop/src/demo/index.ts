import { legitCase } from "./legit";
import { newsletterCase } from "./newsletter";
import { phishingCase, SAMPLE_EML } from "./phishing";
import type { DemoCase } from "./types";

export type { DemoCase };
export { legitCase, newsletterCase, phishingCase, SAMPLE_EML };

/** Cases loaded when demo mode starts. */
export const DEMO_CASES: readonly DemoCase[] = [phishingCase, legitCase, newsletterCase];
