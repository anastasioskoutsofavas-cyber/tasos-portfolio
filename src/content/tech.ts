/**
 * Technologies visitors ask about that aren't on the CV. Each becomes a written answer that hands the question to
 * Tasos (src/content/knowledge.ts), so the terminal neither claims nor denies them: it names what was asked and
 * offers to send the question. `words` are only that technology's own names, never an everyday word: no "go",
 * "less", "spring", "express", "sketch", "notion", "excel" or "maya" (Drupal is a project here, My Drupal), and a
 * test keeps them so (tests/unit/knowledge.test.ts). The CV's own skills, React to Stripe, have their own answers.
 */
export type Tech = { name: string; words: string[] };

export const UNLISTED: Tech[] = [
  // Front-end frameworks and libraries.
  { name: "Vue", words: ["vue", "vue js", "vuejs"] },
  { name: "Nuxt", words: ["nuxt", "nuxt js", "nuxtjs"] },
  { name: "Angular", words: ["angular", "angularjs", "angular js"] },
  { name: "Svelte", words: ["svelte", "sveltekit", "svelte kit"] },
  { name: "Gatsby", words: ["gatsby", "gatsby js", "gatsbyjs"] },
  { name: "jQuery", words: ["jquery"] },
  { name: "Redux", words: ["redux"] },
  { name: "Bootstrap", words: ["bootstrap"] },
  { name: "Sass", words: ["sass", "scss"] },
  { name: "Storybook", words: ["storybook", "story book"] },
  // Motion and 3D on the web.
  { name: "GSAP", words: ["gsap", "greensock"] },
  { name: "Lottie", words: ["lottie"] },
  { name: "Three.js", words: ["three js", "threejs"] },
  { name: "WebGL", words: ["webgl", "web gl", "shaders", "glsl"] },
  { name: "3D", words: ["3d", "3d modelling", "3d modeling", "cinema 4d", "c4d"] },
  // Design tools beside Figma.
  { name: "Sketch", words: ["sketch app", "sketchapp"] },
  { name: "Adobe XD", words: ["adobe xd"] },
  { name: "Photoshop", words: ["photoshop"] },
  { name: "Illustrator", words: ["illustrator", "adobe illustrator"] },
  { name: "InDesign", words: ["indesign"] },
  { name: "After Effects", words: ["after effects", "aftereffects"] },
  { name: "Framer", words: ["framer", "framer motion"] },
  { name: "ProtoPie", words: ["protopie"] },
  { name: "Zeplin", words: ["zeplin"] },
  { name: "Miro", words: ["miro"] },
  // Research.
  { name: "user research", words: ["user research", "ux research", "usability testing", "user testing", "user interviews", "usability"] },
  // Other site builders and CMSs.
  { name: "WordPress", words: ["wordpress", "word press"] },
  { name: "Shopify", words: ["shopify"] },
  { name: "Squarespace", words: ["squarespace"] },
  { name: "Wix", words: ["wix"] },
  { name: "Joomla", words: ["joomla"] },
  { name: "HubSpot", words: ["hubspot"] },
  { name: "Contentful", words: ["contentful"] },
  { name: "Strapi", words: ["strapi"] },
  // Languages and back ends.
  { name: "Node.js", words: ["node", "node js", "nodejs", "express js"] },
  { name: "Java", words: ["java"] },
  { name: "Kotlin", words: ["kotlin"] },
  { name: "Swift", words: ["swift", "swiftui", "swift ui"] },
  { name: "Ruby", words: ["ruby", "ruby on rails"] },
  { name: "Go", words: ["golang", "go lang"] },
  { name: "Rust", words: ["rust", "rustlang"] },
  { name: "Flutter", words: ["flutter"] },
  { name: "GraphQL", words: ["graphql", "graph ql", "apollo"] },
  { name: "SQL", words: ["sql", "sqlite"] },
  { name: "MySQL", words: ["mysql", "my sql"] },
  { name: "PostgreSQL", words: ["postgres", "postgresql"] },
  { name: "MongoDB", words: ["mongodb", "mongo db"] },
  { name: "Firebase", words: ["firebase"] },
  { name: "Supabase", words: ["supabase"] },
  // Tooling and the cloud.
  { name: "Jest", words: ["jest"] },
  { name: "Cypress", words: ["cypress"] },
  { name: "Webpack", words: ["webpack"] },
  { name: "Vite", words: ["vite", "vitejs"] },
  { name: "Docker", words: ["docker"] },
  { name: "Kubernetes", words: ["kubernetes", "k8s"] },
  { name: "AWS", words: ["aws", "amazon web services"] },
  { name: "Azure", words: ["azure"] },
  { name: "Google Cloud", words: ["google cloud", "gcp"] },
  { name: "Vercel", words: ["vercel"] },
  { name: "Netlify", words: ["netlify"] },
  // Planning tools beside Linear.
  { name: "Jira", words: ["jira"] },
  { name: "Trello", words: ["trello"] },
];

/** An answer's id for a technology: `unlisted-` and its name, lower case, hyphenated ("Three.js" is three-js). */
export const unlistedId = (t: Tech) =>
  `unlisted-${t.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}`;
