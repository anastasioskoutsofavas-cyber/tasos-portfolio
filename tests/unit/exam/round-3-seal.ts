/**
 * Round 3's fresh held-out questions, sealed before any of round 3's training was committed. Three writers who had
 * not seen the answers' phrases, nor round 2's questions, wrote them from round 2's briefs: a recruiter's questions
 * (a), a visitor's (b), and lines in other languages, greetings, follow-ups and long questions in several parts (c),
 * scored apart. They stay unread until the terminal's training is frozen; then they're labelled from the catalogue of
 * written answers by labellers who haven't seen the terminal's phrases, the labels are sealed, and the questions run
 * once. Reported then, as decided here: each set's share right, and the same share for the lines that aren't already
 * among the questions the terminal was trained on (compared as normalise() writes them), so repeats can't flatter it.
 */
export const FRESH = {
  a: { lines: 318, sha256: "0dd675e80c8e4d7249e034f08eadda0f9fe7e84e1485b653fad3ec2eddc80281" },
  b: { lines: 298, sha256: "40b77b4922cb962a603ebc23fa1bc2e6fa674b854a3fe78d9528170a2b68b4cd" },
  c: { lines: 303, sha256: "f257f02633b1a7cb50b8c8a402c19539367e74dac3438ef9d55f762e57d09778" },
} as const;
