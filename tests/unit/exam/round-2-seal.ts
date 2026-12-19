/**
 * Round 2's fresh held-out questions, sealed before any of round 2's training was committed. Three writers who had
 * not seen the answers' phrases wrote them: a recruiter's questions (a), a visitor's (b), and lines in other
 * languages, greetings, follow-ups and long questions in several parts (c), scored apart. They stay unread until the
 * terminal's training is frozen, then they're labelled and run once, and committed beside this file with a test
 * that they hash to these values.
 */
export const FRESH = {
  a: { lines: 275, sha256: "5e382cf14a599c4b8eb2aea31d9c45f93e71c50b8f420cbfebe0197c4142d80e" },
  b: { lines: 325, sha256: "2b863e335f31dc7e6a8ae1657ec96ae711016be485413a937fa436aa71548550" },
  c: { lines: 240, sha256: "2d27f4e7762cc5ebf02343c52d41f64a45c6b5a54e551be853909ef2ff0165d0" },
} as const;
