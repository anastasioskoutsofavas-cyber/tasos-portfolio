/**
 * The 35 projects from the original portfolio, in its order.
 * live: the site is up and linked. archived: the site was unpublished; it shows its
 * screenshot and links to its re-hosted copy on outboxed.net once that is online.
 * Generated once from the Webflow export (scripts in the repo history); edit by hand from now on.
 */

export type Project = {
  slug: string;
  name: string;
  tags: string[];
  status: "live" | "archived";
  href?: string;
  /** Folder of the re-hosted copy: outboxed.net/work/<rehost>/ */
  rehost?: string;
  /** Shown in a different typeface, as on the original site. */
  font?: "trebuchet";
}

export const projects: Project[] = [
  {"slug": "eucalyptus-design-system", "name": "Eucalyptus Design System", "tags": ["Design System", "Webflow Development", "Shared Library", "Multi-Brand", "Components", "Variables", "UI/UX", "Interactions", "Accessibility", "Consulting", "Strategy", "Documentation"], "status": "live", "href": "https://lambent-alfajores-d0bafc.netlify.app"},
  {"slug": "samothraki", "name": "samothraki.com", "tags": ["Product design", "Astro, TypeScript & Tailwind", "PHP booking engine", "Stripe", "Accessibility", "Performance"], "status": "live", "href": "https://www.samothraki.com/en"},
  {"slug": "deriv", "name": "Deriv", "tags": ["Design & Webflow Development", "Design Systems", "UI/UX", "Interactions", "Accessibility", "Performance", "Management"], "status": "live", "href": "https://deriv.com"},
  {"slug": "xbto", "name": "XBTO", "tags": ["Full Stack & Component based Development", "Design Consulting", "Accessibility", "Performance", "AI Prompt Code"], "status": "live", "href": "https://www.xbto.com"},
  {"slug": "one-design-system", "name": "One Design System", "tags": ["Design Systems Design", "Product Design", "UI/UX", "Development", "Accessibility", "Performance", "Management", "Ownership", "Direction", "Vision"], "status": "live", "href": "https://loquacious-crepe-ce70d9.netlify.app"},
  {"slug": "zebra-design-system", "name": "Design System for Zebra Technologies", "tags": ["Design system evangelist", "design & development", "accessibility", "performance", "consulting and distribution"], "status": "live", "href": "https://zeta-ds.webflow.io/"},
  {"slug": "trainline-design-system", "name": "Design System for Trainline", "tags": ["Design system evangelist", "design & development", "accessibility", "performance"], "status": "archived", "rehost": "trainline-design-system"},
  {"slug": "builder-design-system", "name": "Design system for Builder.ai", "tags": ["User interface consulting & development"], "status": "live", "href": "https://builder-design-system.webflow.io/"},
  {"slug": "freetrade", "name": "Freetrade.io", "tags": ["User interface consulting & development", "CMS", "Integrations"], "status": "live", "href": "https://freetrade.io/"},
  {"slug": "builder-ai", "name": "Builder.ai", "tags": ["User interface consulting & development", "CMS", "accessibility", "SEO", "advanced interactions"], "status": "live", "href": "https://www.linkedin.com/company/builderai/"},
  {"slug": "noodio", "name": "Noodio.fm", "tags": ["User interface design", "user experience", "information architecture"], "status": "live", "href": "https://youtu.be/92KFnygV1cQ?si=uVdokJnZFPtpGeC0"},
  {"slug": "digitas-2021", "name": "The Digitas 2021 review", "tags": ["User interface development"], "status": "archived", "rehost": "digitas-2021"},
  {"slug": "outboxed", "name": "Outboxed", "tags": ["UI", "UX", "Systems", "Front/Back end", "Consulting", "Performance", "Accessibility"], "status": "live", "href": "https://outboxed.webflow.io"},
  {"slug": "dermatica", "name": "Dermatica", "tags": ["User interface development & consulting", "accessibility", "performance", "SEO", "advanced interactions"], "status": "live", "href": "https://www.dermatica.co.uk/"},
  {"slug": "medexpress", "name": "Medexpress", "tags": ["User interface development & consulting", "accessibility", "performance", "SEO"], "status": "live", "href": "https://www.medexpress.co.uk/"},
  {"slug": "hedge-fund-magazine", "name": "Hedge Fund Magazine", "tags": ["User interface design & development", "user experience"], "status": "live", "href": "https://outboxed.webflow.io/projects/hfm"},
  {"slug": "process-hub", "name": "Process Hub", "tags": ["User interface design"], "status": "live", "href": "https://www.playfields.co/case-studies/essence-process-hub/"},
  {"slug": "color-in-tech", "name": "Color In Tech", "tags": ["User interface consulting & development", "CMS"], "status": "archived", "rehost": "color-in-tech"},
  {"slug": "fundmap", "name": "Fundmap", "tags": ["User interface design"], "status": "archived"},
  {"slug": "material-cultures-of-energy", "name": "Material Cultures of Energy", "tags": ["User interface design & development"], "status": "live", "href": "http://www7.bbk.ac.uk/mce"},
  {"slug": "reluctant-internationalists", "name": "Reluctant Internationalists", "tags": ["User interface design"], "status": "archived"},
  {"slug": "one-dealer", "name": "One Dealer", "tags": ["User interface design & development", "user experience", "information architecture"], "status": "archived", "rehost": "one-dealer"},
  {"slug": "metron-lifts", "name": "Metron Lifts", "tags": ["User interface design & development", "user experience", "information architecture", "custom back end system"], "status": "archived", "rehost": "metron"},
  {"slug": "rist", "name": "Rist ecommerce", "tags": ["User interface design & development", "user experience", "information architecture"], "status": "archived", "rehost": "rist"},
  {"slug": "kaloe", "name": "Kaloe ecommerce", "tags": ["User interface design & development", "user experience", "information architecture"], "status": "archived", "rehost": "kaloe"},
  {"slug": "join-juice", "name": "Join Juice", "tags": ["User interface design & development", "user experience", "information architecture"], "status": "archived", "rehost": "join-juice"},
  {"slug": "magical-recipes-online", "name": "Magical Recipes Online", "tags": ["User interface design & development", "user experience", "information architecture", "branding"], "status": "live", "href": "https://outboxed.webflow.io/projects/magical-recipes-online"},
  {"slug": "euroglass", "name": "Euroglass", "tags": ["User interface design", "user experience", "information architecture", "branding"], "status": "live", "href": "http://www.euro-glass.com.gr", "font": "trebuchet"},
  {"slug": "nevris-furs", "name": "Nevris furs", "tags": ["User interface design", "user experience", "information architecture"], "status": "live", "href": "https://nevrisfurs.com/"},
  {"slug": "aegean-ionian-properties", "name": "Aegean Ionian Properties", "tags": ["User interface design", "user experience", "information architecture", "branding"], "status": "live", "href": "https://outboxed.webflow.io/projects/aegian-ionian-properties"},
  {"slug": "christakis-constructions", "name": "Christakis Constructions", "tags": ["User interface design", "user experience", "information architecture", "branding"], "status": "live", "href": "http://www.christakis-construction.gr/en"},
  {"slug": "canda", "name": "Canda.io", "tags": ["User interface consulting & development"], "status": "live", "href": "https://www.canda.io"},
  {"slug": "upscalespaces", "name": "Upscalespaces Interiors", "tags": ["User interface design & development", "user experience"], "status": "live", "href": "https://www.upscalespaces.com"},
  {"slug": "asymmethree", "name": "Asymmethree Architects", "tags": ["User interface design & development", "user experience", "information architecture"], "status": "archived", "rehost": "asymmethree"},
  {"slug": "proentasi", "name": "Proentasi", "tags": ["User interface design & development", "user experience", "information architecture"], "status": "archived", "rehost": "proentasi"},
];
