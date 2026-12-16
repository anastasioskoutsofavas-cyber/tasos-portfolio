// Turns the private master CV (evidence-sourced, in the jobhunter repo) into the
// public CV this site renders. It keeps only what a reader needs and never
// carries contact details or evidence ids, whatever the input holds.

const pick = (obj, keys) => Object.fromEntries(keys.filter((k) => obj[k] != null).map((k) => [k, obj[k]]));

/** @param {any} master the jobhunter master.json */
export function toPublicCv(master) {
  const contact = master.contact ?? {};
  return {
    name: master.name,
    headline: master.headline,
    location: contact.location,
    links: (contact.links ?? []).filter((l) => l.label === "LinkedIn").map((l) => pick(l, ["label", "url"])),
    summary: master.summary,
    experience: master.experience.map((r) => ({
      ...pick(r, ["id", "org", "title", "location", "start", "end"]),
      bullets: r.bullets.map((b) => b.text),
    })),
    earlier: master.earlier,
    earlierRoles: (master.earlierRoles ?? []).map((r) => pick(r, ["org", "title", "location", "start", "end"])),
    skills: master.skills.map((g) => pick(g, ["group", "items"])),
    education: master.education.map((e) => pick(e, ["qualification", "institution", "year"])),
    certifications: master.certifications.map((c) => pick(c, ["name", "issuer", "year"])),
  };
}
