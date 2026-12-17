import cv from "./cv.json";
import { workList, type ProjectType } from "./work-list";

/**
 * Each role on the CV and the work it made, by the keys of the home page's list: so a role wears its projects' types
 * and colours, as the list does. Kept here, not in cv.json, which other CVs are drawn from.
 */
export const roleWork: Record<(typeof cv.experience)[number]["id"], string[]> = {
  voy: ["voy", "voy-webflow"],
  eucalyptus: ["eucalyptus"],
  samothraki: ["samothraki", "alexandroupolis", "booking-engine"],
  deriv: ["deriv"],
  xbto: ["xbto"],
  // "Built one design-system hub": One Design System.
  oneworld: ["one-design-system"],
  zebra: ["zebra"],
  trainline: ["trainline"],
  // Dermatica and Medexpress are HeliosX Group's brands.
  heliosx: ["dermatica", "medexpress"],
  builder: ["builder-ai", "builder-design-system"],
  // Playfields' own Process Hub, and the work it commissioned.
  playfields: ["process-hub", "hedge-fund-magazine", "material-cultures-of-energy", "blackstock", "alcatel-lucent"],
  outboxed: ["outboxed"],
};

/** A role's types, in the order its projects first give them: the first is its colour. */
export function roleTypes(id: string): ProjectType[] {
  const items = workList();
  const types = (roleWork[id as keyof typeof roleWork] ?? []).flatMap((key) => items.find((w) => w.key === key)?.types ?? []);
  return [...new Set(types)];
}
