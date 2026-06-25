# Post-Writing Editing with Antagonistic Subagents

A pattern for cleaning up Claude-drafted prose before it ships.

## How much to care: prose risk by audience

Before reaching for the editing pass below, decide how much the draft is even worth. Prose
risk is not a vague low/medium/high; it is a function of who reads the writing. There is no
real "medium" - landing on "medium" means I have not decided who the reader is.

- **None** - AI writing read by AI (scratch, structured output, notes the model passes
  itself). I do not care how it reads, only that it works.
- **Low** - AI writing read by me. I care a little. Correctness > readability. Terse and
  right beats polished.
- **High** - AI writing read by anyone but me (teammates, reviewers, issue trackers, chat,
  code-review replies). I care A LOT. Bad AI writing here wastes a colleague's time, which is
  the thing I most want to avoid. This is the band the antagonistic pass below is for; a house
  voice-filter is the same firewall inside the skills suite.

Presumes there is real natural-language prose at stake; a code- or data-only output is low
regardless of reader. (First verbalized while cold-reading a teammate-facing ticket draft.)

## The problem

Claude prose has characteristic tells. Slop (filler clauses that sound good but carry no information). Tautology (restating the previous sentence in different words, or stating things the reader already knows). AI hallmarks (em dashes, rule-of-three rhythms, "not X but Y" antithesis, "full stop" emphasis tics, "A reasonable objection:" dialectic framing, telling-the-reader-how-to-feel signposts like "interestingly" or "a non-obvious result").

Self-editing in the same conversation that produced the draft is path-dependent. Claude tends to defend the choices it just made. A fresh, adversarial pass cuts deeper.

## The pattern

After the draft is written, spawn three editor subagents in parallel. Each owns exactly one critique category:

1. **Slop hunter.** Sentences and clauses whose deletion would not change anything the reader walks away knowing. Throat-clearing transitions, sales pitches for the model, "what this buys us" framings, restatements of section headers.
2. **Tautology and obvious-statement hunter.** Restatements, "in other words" rewordings, sentences that answer questions nobody asked, definitions of terms the audience already knows, "the biology says X" framings followed by X.
3. **AI-tell hunter.** Em dashes (every one). Novel non-ASCII characters (typographic arrows like ↔, fancy bullets, stray math glyphs dropped into prose). Tripartite lists used for rhythm rather than because there are actually three things. "Not X but Y" antithesis. "Full stop", "Importantly", "Crucially", "It is worth noting that". Rhetorical Q&A. Aphoristic closers. Movie-trailer grandeur (a sweeping declarative opener followed by staccato punch-line fragments). Colon-restatement (the clause after the colon just re-says the clause before). Posture-restatement (a line that announces a disposition instead of showing it, when the concrete example beside it already shows the trait). The antithesis has three disguises that all count: plain "not X but Y", the semicolon-joined positive-positive form ("the tooling is learnable; the judgment took a career"), and the bare comparative "X, not Y".

Each agent reads both (or all) documents and reports the worst offenders with exact quotes. They do not edit the files; they file reports.

## Why three separate agents

Combining the three concerns into one prompt produces a single weaker pass. Splitting them gives each agent permission to be ruthless about its category without worrying about the others. Convergence across agents (when two or three of them flag the same sentence) is a strong signal: cut without further thought.

## How to apply

1. Look for **convergent findings** first. Anything two or three agents flagged is a guaranteed cut.
2. Apply the easy wins next: every em dash, every "full stop", every "the first thing to understand is", every section-header restatement.
3. For longer slop passages, prefer compression over deletion when the underlying point matters.
4. Be willing to delete entire sections if an agent flags them as recap. The "Defensible Position" / "What This Buys Us" closers are almost always cuttable.
5. Resist re-adding flourishes during the cut pass. The temptation to write a clean transition is strong; the reader does not need it.

## When to use

After any non-trivial Claude draft intended for human readers: tutorials, design docs, gitlab issues, memos, slide notes. Skip for short status updates and code comments where the friction outweighs the gain.

## Optional second pass

After applying cuts, the same three agents can be re-run on the trimmed version. Yields are smaller but often catch newly-exposed redundancies that were hidden under the slop.

## Anti-pattern: self-edit only

Asking Claude to "tighten this up" in the same session that wrote it produces cosmetic changes. The defensive bias is real. The antagonistic subagent split exists to break it.
