import { describe, expect, it } from "vitest";
import { LEFT_OUT, THINKING, ZOLOTAS, thinkingWord } from "@/content/thinking";
import { tokens } from "@/tokens/tokens";

// Xenophon Zolotas's two addresses to the IMF and World Bank in English made of Greek words, as the Bank of Greece
// keeps them (RelatedDocuments, "Zolotas 1957.pdf" and "Zolotas 1959.pdf"); two of the scan's typos put right.
const SPEECH_1957 = `Kyrie, I eulogize the archons of the Panethnic Numismatic Thesaurus and the Oecumenical Trapeza for the
orthodoxy of their axioms methods and policies, although there is an episode of cacophony of the Trapeza with Hellas.
With enthusiasm we dialogue and synagonize at the synods of our didymous Organizations in which polymorphous economic
ideas and dogmas are analyzed and synthetized. Our critical problems such as the numismatic plethora generate some
agony and melancholy. This phenomenon is characteristic of our epoch. But, to my thesis, we have the dynamism to
program therapeutic practices as a prophylaxis from chaos and catastrophe. In parallel a panethnic unhypocritical
economic synergy and harmonization in a democratic climate is basic. I apologize for my eccentric monologue. I
emphasize my eucharistia to you Kyrie, to the eugenic and generous American Ethnos and to the organizers and
protagonists of this Amphictyony and the gastronomic symposia.`;

const SPEECH_1959 = `Kyrie, It is Zeus' anathema on our epoch for the dynamism of our economies and the heresy of our
economic methods and policies that we should agonize between the Scylla of numismatic plethora and the Charybdis of
economic anaemia. It is not my idiosyncracy to be ironic or sarcastic but my diagnosis would be that politicians are
rather cryptoplethorists. Although they emphatically stigmatize numismatic plethora, they energize it through their
tactics and practices. Our policies should be based more on economic and less on political criteria. Our gnomon has to
be a metron between economic, strategic and philanthropic scopes. Political magic has always been antieconomic. In an
epoch characterized by monopolies, oligopolies, monopsonies, monopolistic antagonism and polymorphous inelasticities,
our policies have to be more orthological. But this should not be metamorphosed into plethorophobia which is endemic
among academic economists. Numismatic symmetry should not antagonize economic acme. A greater harmonization between
the practices of the economic and numismatic archons is basic. Parallel to this, we have to synchronize and harmonize
more and more our economic and numismatic policies panethnically. These scopes are more practicable now, when the
prognostics of the political and economic barometer are halcyonic. The history of our didymous organizations in this
sphere has been didactic and their gnostic practices will always be a tonic to the poly-onymous and idiomorphous
ethnical economies. The genesis of the programmed organization will dynamize these policies. Therefore, I sympathize,
although not without criticism on one or two themes, with the apostles and the hierarchy of our organizations in
their zeal to program orthodox economic and numismatic policies. I apologize for having tyrannized you with my
hellenic phraseology. In my epilogue, I emphasize my eulogy to the philoxenous autochthons of this cosmopolitan
metropolis and my encomium to you, Kyrie, and the stenographers.`;

// The words he called auxiliary: articles, prepositions, pronouns, conjunctions and the like, not Greek.
const AUXILIARY = new Set(
  `a an the i we you they it my our their this these that which there is are be been has have having would should
  will to of for in on at by with from into between among through without although but and or not as such some more
  less rather always now when therefore one two`.split(/\s+/),
);

const greekWords = (text: string) =>
  new Set(text.match(/[A-Za-z]+(?:-[A-Za-z]+)?/g)!.map((w) => w.toLowerCase()).filter((w) => !AUXILIARY.has(w)));

describe("the window's thinking words", () => {
  it("are Greek-rooted verbs in -ing, UK spelling, the owner's three among them, none repeated", () => {
    expect(THINKING.length).toBeGreaterThanOrEqual(140);
    expect(new Set(THINKING).size).toBe(THINKING.length);
    for (const w of ["Metamorphosing", "Plethorising", "Atomising"]) expect(THINKING).toContain(w);
    for (const w of THINKING) {
      expect(w).toMatch(/^[A-Z][a-z]+ing$/);
      expect(w, "UK spelling").not.toMatch(/iz(ing)$/);
    }
  });

  it("make a thinking word of every Greek word in Zolotas's two speeches, but the few left out, each with its reason", () => {
    const words = new Set([...greekWords(SPEECH_1957), ...greekWords(SPEECH_1959)]);
    expect(words.size).toBe(147);
    for (const word of words) {
      if (word in LEFT_OUT) continue;
      expect(ZOLOTAS, `"${word}" from the speeches`).toHaveProperty([word]);
      expect(THINKING).toContain(ZOLOTAS[word as keyof typeof ZOLOTAS]);
    }
    // Nothing in the map that he didn't say, and nothing left out that he did.
    for (const word of Object.keys(ZOLOTAS)) expect(words, `"${word}" is in a speech`).toContain(word);
    for (const word of Object.keys(LEFT_OUT)) expect(words, `"${word}" is in a speech`).toContain(word);
    expect(Object.keys(LEFT_OUT).sort()).toEqual(["american", "eugenic", "generate", "generous", "greater", "kyrie", "stigmatize"]);
  });

  it("never show the same word twice in a visit: every word once, at random, before any comes round again", () => {
    let shown: string[] = [];
    const seen: string[] = [];
    for (let i = 0; i < THINKING.length; i++) {
      const next = thinkingWord(shown);
      seen.push(next.word);
      shown = next.shown;
    }
    expect(new Set(seen).size).toBe(THINKING.length);
    const again = thinkingWord(shown);
    expect(again.word, "a new round doesn't start with the word just shown").not.toBe(seen.at(-1));
    expect(again.shown).toEqual([again.word]);
    // Two visits see the words in different orders.
    const order = () => Array.from({ length: 12 }, function (this: { shown: string[] }) {
      const next = thinkingWord(this.shown);
      this.shown = next.shown;
      return next.word;
    }, { shown: [] as string[] });
    expect(order()).not.toEqual(order());
  });

  it("spin through glyphs the site's font can draw, growing into a star and back", () => {
    expect(tokens.claude.spinner.frames).toEqual(["·", "+", "*", "✶", "*", "+"]);
    expect(tokens.claude.spinner.interval).toBe(120);
  });
});
