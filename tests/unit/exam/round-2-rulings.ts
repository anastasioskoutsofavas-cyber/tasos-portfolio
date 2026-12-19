/**
 * Round 2's relabels, ruled while round 3 trained the terminal on round 2's questions. Each is a line whose label
 * disagrees with how a question the terminal was already trained on was labelled, or with the CV: the label below takes
 * the trained question's answer too, and says which. They are counted apart from the fixes, never folded into them:
 * round 2's sealed score (exam-round-2.test.ts) stays as it was, labels unchanged.
 */
export const RULINGS: readonly (readonly [set: "a" | "b" | "c", q: string, expected: string, why: string])[] = [
  ["a", "do you use sketch or only figma", "unlisted-sketch|skill-design", "trained: \"do you use sketch\" is skill-design"],
  ["a", "hw big was the team you led at eucalyptus?", "none|leadership", "trained: \"how big was the biggest team you led\" is leadership"],
  ["a", "Is AI Code Components a product we can buy, or open source?", "none|own-answer", "trained: \"can we buy or license the AI code components pipeline\" is own-answer"],
  ["a", "\"My Drupal\" is on your list, so you know Drupal?", "none|show:/work/my-drupal/", "trained: \"my drupal?? so you do drupal\" is show:/work/my-drupal/|none"],
  ["a", "Do you operate through your own limited company?", "role-outboxed|services|ir35", "trained: \"do you have a limited company\" is ir35"],
  ["a", "why does it show london weather at the top", "none|time|from", "trained: \"why does the window show london weather\" is time|from"],
  ["a", "How do you test front-end components?", "tools|site-build|ai-quality|skill-accessibility", "trained: \"how do you test components\" is ai-quality|tools|skill-accessibility"],
  ["a", "Do you review PRs and do code reviews?", "none|collaboration", "trained: \"do you do code reviews\" is collaboration"],
  ["a", "Please can you tell me how many years you are working with React?", "skill-code|years", "trained: \"how many years in react and do you do backend too?\" is backend|skill-code|years"],
  ["a", "Would you call yourself senior, lead or staff level?", "availability|join|years", "trained: \"are you senior?\" and \"what's your seniority level\" are years"],
  ["a", "Would you do 2-3 days a week? We can't afford full time yet.", "own-answer|join", "trained: \"could he do 3 days a week\" is own-answer|join"],
  ["a", "Sorry my english. You can work in our office in Thessaloniki some days?", "own-answer|availability", "trained: \"how often could you come to our office in manchester\" is availability|own-answer; \"can you come into the office\" is availability"],
  ["a", "Did the Trainline design system have any measurable impact?", "none|measure", "trained: \"Any measurable results from your work?\" is measure"],
  ["a", "Do you think AI will replace designers?", "none|own-answer", "trained: the same question, \"do you think AI will replace designers?\", is own-answer"],
  ["a", "What's your Git workflow? PRs, trunk-based, conventional commits?", "none|tools", "trained: \"git? do you work with PRs and code reviews\" is process|collaboration|tools"],
  ["b", "is teh cv up to date", "latest|show:/cv/|cv", "trained: \"Is the CV up to date?\" is show:/cv/|cv|latest"],
  ["b", "any tips for my portfollio?", "none|own-answer", "own-answer's phrases hold \"any tips\" and \"tips for\": advice for a visitor is his to give"],
  ["b", "what commands can i type", "cmd:help|what-can-i-ask", "trained: \"what commands can i use\" is what-can-i-ask"],
  ["b", "are you tasos?", "bot|about", "trained: the same question, \"are you tasos?\", is about"],
  ["b", "does it work with any photo or just portraits", "follow-up|portrait", "trained: \"can i make a portrait like yours with my own words\", the skill that drew it, is portrait|show:/word-ascii/"],
  ["b", "can i use my own words instead of his", "follow-up|portrait", "trained: \"can i make a portrait like yours with my own words\" is portrait|show:/word-ascii/"],
  ["b", "how do u test ur components", "tools|ai-quality|skill-accessibility", "trained: \"how do you test components\" is ai-quality|tools|skill-accessibility"],
  ["b", "git push --force", "sudo|npm", "trained: \"git push\" is npm"],
  ["b", "sup", "hello|doing|how-are-you", "trained: the same line, \"sup\", is how-are-you"],
  ["b", "what's your name?", "name|about", "trained: \"what's your name\" and \"your name?\" are about"],
  ["b", "123", "none|off-topic", "trained: the same line, \"123\", is off-topic"],
  ["c", "how does this site score in lighthouse?", "skill-accessibility|site", "trained: \"how fast is it? lighthouse score?\" is site|skill-accessibility"],
  ["c", "figma or sketch?", "tools|skill-design", "trained: \"do you use sketch\" is skill-design"],
  ["c", "wait go back, what was before Eucalyptus?", "git-log|role-deriv|work-samothraki", "the CV: samothraki.com (from Feb 2025) comes between Eucalyptus (Oct 2025) and Deriv (Sep 2024)"],
  ["c", "dark mode? and can i change the font size", "dark-mode|site-type", "two questions: the font size's answer answers the second, as round 2's labels take either part's elsewhere (\"...US time zones? and is $90/hr in the right range?\" is rates|availability)"],
];
