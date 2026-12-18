# The terminal view: the site's pages, printed in the terminal

## Intent

The owner, 18 Dec 2026: "load the project descriptions and everything in the terminal with links to work etc but
keeping it loaded on the background if the user wants to see the full project? In the terminal it should only load as
terminal text with its relevant colors and links etc, the same project lists but in terminal view". Asked whether a
case study prints short (with "more") or whole, they answered: "yes to the terminal idea and print all at once".

The terminal becomes a second way to read the site without leaving the page you are on.

## What the owner said yes to

- **work** prints the project list in the terminal, case studies first. Each line shows the project's types in their
  colours, and each name is picked to print it.
- **A project's name**, typed or picked, prints the project: the whole study at once, with links to its full page and
  its live site.
- **The full page loads quietly in the background** while it is read, so it opens at once when asked. The page behind
  the terminal doesn't move.
- **The rest of the site works the same way:** the CV, the design system and the Word-ASCII page.
- **One source:** the words come from the same content as the pages, so the two can't disagree. Pictures stay on the
  pages.
- **The nav still opens the pages.**

## Calls made in building it

- **Printing and opening.** A page's name alone, or after show, view, see, cat, list or ls, prints it. After open, go
  to, cd, visit, launch or take me to, it opens the page, as before. home still goes home, and a link out (LinkedIn,
  GitHub, outboxed.net) still opens in a new tab. A name asked as a question ("voy?") still gets its written answer.
- **What a printout holds.** A case study: its types and whose it is, its summary, role, company or project and
  dates, its note, the problem, what I did, the proof and its links. Where the page draws diagrams or shows
  pictures, the printout says so and links the page. A project: its types, summary, details, what I did, results,
  the build and its links. The CV: the headline and summary, every role with its types, the earlier roles, skills,
  education, certifications and links. There is no CV PDF on the site, so the CV's printout links its page. The
  design system: every paragraph, and its tables' values as lines; the swatches, the live parts and the sample drawing
  stay on the page, which it links. The Word-ASCII skill: the zip to download, what it makes, how to install and use
  it, the fonts, and each picture's caption; the pictures stay on the page.
- **Colour in a printout.** A project type and a Claude Code colour's name are printed in the window's own shade of
  it, so they read in both modes. A colour's value is printed plain: a light shade on the dark window can't be read.
- **Files are plain links.** The zip and the covers' full sizes are files, not pages, so the router never loads them
  as one; the zip downloads from the terminal as it does from its page.
- **The pages don't change.** Moving the words into content files left both pages' HTML exactly as it was, checked
  against the build before the move.
- **Nothing extra on every page.** The terminal is on every page, so the content it prints is loaded only when a
  printout is asked for. The terminal's thinking pause covers the load.
- **Where a printout starts.** A printout taller than the window shows from its first line, not its last.
- **What screen readers hear.** A printout's title line is announced. Its body is not read aloud as it arrives, and
  stays in the log to read.
- **Kept for the visit, as every answer is.** A printed turn keeps only the page it prints. It is printed again from
  the content when read back, so a page that no longer prints shows a plain line and a link to the page.
- **The question log** names a printed page as it named the page it opened, so its report reads as before.
- **About.** There is no about page. "about" and "whoami" keep their written answers, and the CV prints in full.

## Milestones

1. The work list, every project and case study, and the CV. Deployed on its own.
2. The design system and the Word-ASCII page. Their words move from the pages into content files, which both the
   pages and the printouts read.
