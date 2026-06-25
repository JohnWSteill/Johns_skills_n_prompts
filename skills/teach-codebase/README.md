# teach-codebase

A `/teach-codebase` skill that turns `(codebase + question)` into a deep, accurate, peer-voiced,
self-contained HTML teaching tutorial via a multi-agent pipeline.

## Files (self-contained production skill)

- `SKILL.md`: trigger/skip + the run procedure (launches the workflow, ends on a human checkpoint).
- `teach_codebase.workflow.js`: the Workflow-tool pipeline (the proven 7-step chain).
- `assets/house.css`: the tutorial stylesheet, inlined into each output so the HTML stays self-contained.

Build and adversarial-stress-test history lives alongside this repo's snapshot:
`ai_drills/teach_codebase_build_2026-06-17.md`.

## The pipeline

1. **Recon**: read-only fan-out; the survey proposes 3-5 question-keyed slices, each recon agent
   writes an evidence digest with `path:line` citations (evidence to files, not return blobs).
2. **Outline**: main loop drafts the teaching arc and encodes fact-corrections as named framing GUARDs.
3. **Critique**: a pedagogy antagonist + an evidence-bound accuracy skeptic; outline revised.
4. **Draft**: one writer produces the self-contained HTML, cites evidence, invents no numbers.
5. **Review**: parallel read-only: voice firewall, readability advocate, accuracy checker.
6. **Revise**: one reviser applies all three critiques.
7. **QA**: self-contained HTML, valid Mermaid, no em dashes, guards honored, high-stakes spot-reads.

Keepers carried from the proven runs: empirical verification over doc-trust, adversarial verify at
two points (outline + draft), framing guards applied verbatim, evidence-to-files, single-threaded
writer/reviser with read-only fan-out elsewhere, resume-from-journal on a quota wall.

## Defaults (locked 2026-06-17)

- Inputs: `target` + `question` only. Section template and house CSS are fixed.
- Recon fan-out fixed at 3-5 slices; guards auto-derived; the accuracy critics reuse the
  post-task-antagonist skeptic stance (inlined here so the skill is self-contained).

## Cost

~1M subagent tokens per tutorial. Budget per the Quota-aware practices: fresh window,
resume-from-journal. Artifacts land in `~/teach-codebase-runs/`, never inside the studied repo.

## Known limitation

Not yet exercised by a live end-to-end run inside this skill packaging (the two proven runs predate
it). The acceptance gate is a live run on a real codebase target.
