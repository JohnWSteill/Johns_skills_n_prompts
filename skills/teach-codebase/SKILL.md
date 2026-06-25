---
name: teach-codebase
description: >-
  Turn a codebase plus a question into a deep, accurate, peer-voiced, self-contained HTML
  tutorial, built by a multi-agent recon -> outline -> critique -> draft -> review -> revise -> QA
  pipeline with adversarial verification at two points. TRIGGER when the user wants a real
  teaching artifact for a specific codebase: a deep-dive tutorial, an onboarding doc, or
  "explain how this subsystem/repo works" rendered as a shareable HTML file. SKIP for a quick
  verbal explanation (just answer), for research with no codebase (that is deep-research), for
  stress-testing a plan against docs (that is grill-with-docs), or for hand-editing an existing
  tutorial.
---

# teach-codebase

Produces one self-contained HTML tutorial that answers a specific question about a specific
codebase, at a quality bar set by two prior cold deep-dive runs. The
heavy lifting is a Workflow-tool pipeline bundled with this skill.

## Inputs

- **target**: a path to the codebase or subsystem to teach.
- **question**: what the tutorial should answer (for example "how does the agent scheduler
  decide tick order?"). The whole pipeline is biased toward this question, not a generic tour.

If the user invoked the skill without both, ask for them before launching.

## Run procedure

1. **Budget first.** This pipeline is token-heavy (estimated ~1M subagent tokens per tutorial,
   extrapolated from the two proven runs; not yet measured in this packaging). It runs the whole
   recon -> outline -> critique -> draft -> review -> revise -> QA chain in ONE Workflow call (up
   to ~16 agents), a deliberate exception to the chain-small-workflows rule (<=10-15 agents):
   the phases are tightly coupled and resume-from-journal bounds the blast radius of a late
   failure. Apply the Quota-aware discipline: prefer a fresh rate-limit window, and expect
   resume-from-journal to make a re-fire near-free if the quota wall hits mid-run (the
   deterministic run dir is what lets a journal resume re-run only the failed tail).
2. **Launch the pipeline** via the Workflow tool:
   `Workflow({ scriptPath: '~/.claude/skills/teach-codebase/teach_codebase.workflow.js', args: { target, question } })`
3. **On completion, report and stop.** Surface the returned `htmlPath`, the `ready` flag, any
   `blockers`, the QA `notes`, the recon `slices`, and the `runDir` (where the evidence, critique,
   and review working files live). Tell the user to open the HTML to review.
   Do NOT auto-open it in a browser, publish it, install it anywhere, or treat `ready=true` as
   permission to ship. The human reviews the artifact. This is the checkpoint.

## What the pipeline does (the proven chain)

Recon (read-only fan-out, each slice writes an evidence file with `path:line` citations) ->
Outline (encodes fact-corrections as named framing GUARDs) -> Outline critique (a pedagogy
antagonist + an evidence-bound accuracy skeptic) -> Draft (one writer, self-contained HTML,
cites evidence, invents no numbers) -> Review (parallel read-only: voice firewall + readability
advocate + accuracy checker) -> Revise (one reviser) -> QA.

## Where artifacts land

`~/teach-codebase-runs/<target-slug>/<question-slug>/` holds `tutorial.html`
plus the `evidence/`, `critique/`, and `review/` working files. Both path segments are
lowercased, hyphenated slugs with a short content-hash suffix (so distinct targets or questions
never collide), so the exact dir is reported back as `runDir` rather than guessed by eye. Nothing
is written into the studied codebase (recon is strictly read-only). Re-running the same target and
question lands in the same `runDir`, so a journal resume re-runs only the failed tail.

## v1 scope (deliberately fixed)

target + question are the only inputs; the section shape, the house CSS, the 3-5-slice recon
fan-out, and the auto-derived guards are all fixed. Parameterizing those, letting the user name
guards, and a second "practice protocol" output mode are later stories, not v1.
