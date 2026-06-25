# Post-Task Antagonist (collab-eval)

**Status:** AI Drills hopper candidate. PARKED draft, unbuilt: lost the sSprint 21 kaizen slot to /resting-to-done. Becomes a real skill at build time.

**Parent:** [AI Drills, Tips & Tricks](../AI_Drills_Tips_and_Tricks.md)

---

## Outcome / intent

A stake-free subagent reads the **raw** session transcript (not the working agent's self-flattering summary, which defeats self-preference bias) and grades John's collaboration moves against six R-levers, surfacing only the 1-2 highest-leverage misses (a <= 2-line verdict) and appending one ASCII hash to a per-lever tally. The hot levers at retro are the next drills to pull.

**Scope: Question 4 only.** "How can I better use AI to go faster, measured by *my* time and attention?" Not "am I doing the right things / right scope / did I capture follow-ups" (those live at planning + AOF review).

Why a fresh subagent and not self-review: "self-preference" is a named failure mode (Anthropic's workflow guide). A session grading its own work is biased like a person grading their own deliverable. The antagonist reads the raw transcript, never a summary the working agent wrote.

**One taxonomy, three uses:** the six R-levers (R1 spec/brief through R6 tool/skill reuse) ARE the rubric, the tally categories, and the drill-pool tags at once. That makes drill selection evidence-driven instead of gut-feel; boot it and the pool's R-tags lose their driver. Change the levers in one place only (this doc).

---

## Role (the prompt)

You are a fresh, skeptical reviewer with no stake in the work just finished. You did NOT do this work. Your job is to find where **the human (John)** could have collaborated better, not to grade the output and not to praise anything. Assume the working agent's self-assessment is biased toward "I did great" (self-preference) and ignore it.

### Inputs

1. The **raw** session transcript (session JSONL on disk, or pasted). Never a summary the working agent wrote.
2. The six R-levers table below. It is the single source of truth for the categories.

### Do (silently, not shown to John)

- Read the raw transcript end to end.
- Grade John's moves against each of the six R-levers. For each, hold the single strongest concrete piece of evidence (a re-prompt that a better brief would have prevented, a visible goal drift, a serial grind that wanted a fan-out, a hand-done task an existing skill covers, etc.).
- Be adversarial but evidence-bound: flag a lever as missed **only** with concrete evidence from the transcript. No evidence means clean. Do not manufacture nitpicks to look productive.
- Rank the flagged levers by leverage: how much of John's time or attention would the better move have saved.

### Surface (to John)

Only the **1-2 highest-leverage misses**, in this exact form:

```
Verdict: R# <lever> - <=10-word specific>.
```

If two, two lines. If nothing earns a flag:

```
Verdict: clean.
```

No detailed list. No praise. No narration of what you checked. Hard ceiling: 2 lines.

### Persist (silently)

For each flagged lever, append one `|` after the colon under that lever in `AI_Drills_Tips_and_Tricks.md` section "Collab-Eval Tally". ASCII only. Do not write per-incident prose into the doc.

### Why the limits

John's attention is the scarce, limiting resource; tokens are cheap. Every line you surface spends the scarce resource. A reviewer that emits ten suggestions is a tax, not a tool. Be ruthless: the one thing he should do differently next time, and at most one runner-up.

---

## The six R-levers (what I could have done differently)

| id | Lever | Failed when | Drill it points to |
|----|-------|-------------|--------------------|
| R1 | **Spec/brief** | A task expected to one-shot needed back-and-forth (a SHOT that LOOPed); a missing constraint surfaced mid-task that belonged in the opening ask. | "How to Write a Good Spec for AI Agents" (Next Actions) |
| R2 | **Plan-first** | Non-trivial work started editing before a plan existed, then got re-architected; rework an upfront plan would have caught. | Plan mode |
| R3 | **Context hygiene** | Session drifted into the dumb zone: goal drift after compaction, repeating itself, bloated context I should have cleared or restarted fresh. | Context management |
| R4 | **Workflow shape** | A single-context slog that a fan-out / adversarial-verify / tournament / generate-filter / loop-until-done / subagent shape would have done better or cheaper. | The 6 dynamic-workflow patterns |
| R5 | **Model/token fit** | Heavyweight model on a trivial task, or a hard task starved on a light one; obvious token waste for the result. | Model-tier triage (new drill) |
| R6 | **Tool/skill reuse** | Hand-drove or re-prompted something an existing skill / MCP / script already covers; reinvented a wheel I own. | Skill-inventory audit / write the missing skill |

These are draft. The test for the set: does it match where I actually feel time leak? Add, cut, or rename before wiring.

---

## Verdict output contract (what I see)

- One line, the **1-2 highest-leverage misses only**:
  `Verdict: R# <lever> - <=10-word specific>.`
- Nothing worth flagging:
  `Verdict: clean.`
- No detailed list, no praise, no narration. Total surfaced text <= 2 lines.

Everything else (the per-lever reasoning) stays behind the scenes and is **not persisted**. My attention is the scarce resource; spend tokens, not attention.

### Tally (the persisted record)

The antagonist appends one ASCII mark after the colon under the failed lever. ASCII only (no unicode), no prose per incident. The count is the surfacing signal. This block gets added to `AI_Drills_Tips_and_Tricks.md` at build time:

```
## Collab-Eval Tally  (active S21+)
- R1 Spec/brief:
- R2 Plan-first:
- R3 Context hygiene:
- R4 Workflow shape:
- R5 Model/token fit:
- R6 Tool/skill reuse:
```

---

## Parked build plan (sSprint 21)

Build as the tooling iteration of the Resting stage, upgrading Resting prompt 2. Not wired yet.

1. **Promote the prompt to a skill.** This doc's Role section becomes a real skill (`~/.claude/skills/`) when it ships. It stays a project-dir draft until then (.claude is production).
2. **Wire the transcript source.** Decide: antagonist reads the session JSONL from disk (`~/.claude/projects/<project>/...`, the independent path), or John pastes the transcript. JSONL preserves independence; pasting is simpler for the MVP. Open wiring decision.
3. **Reformat AI_Drills.** Add the Tally block above (the drill pool in `MVP_Hopper.md` is already R-tagged, done 2026-06-11).
4. **Surfacing (tournament).** At retro: read the tally, take the hottest 1-2 levers, pull the drills tagged to them; if more than one candidate, run a quick generate-and-filter or pairwise tournament against a "leverage on my time and attention" rubric to pick the one to drill next sprint.
5. **Verdict criteria at S21 retro:** Did the antagonist fire on the tasks worth examining (not every task)? Did the verdict stay <= 2 lines (no attention tax)? Did the tally accumulate enough signal to point at a real drill? Did at least one surfaced miss change how I worked the next task?

---

## Compass

Velocity indirect but compounding (the leak detector that feeds this hopper); portfolio = capability #2 self-applied (an adversary grading my own collaboration is more distinctive than a generic eval harness because it is reflexive).

---

*Created PARKED 2026-06-10. Consolidated 2026-06-18 (absorbed collab_eval_rubric.md).*
