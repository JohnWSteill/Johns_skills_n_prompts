# Skills and Prompts

Reusable Claude Code skills and prompt-engineering artifacts I built and use in daily work:
multi-agent workflows, adversarial verification and eval, and AI-assisted authoring. These are
working artifacts, not demos. They are lightly generalized from a personal vault (local paths and
internal names swapped for placeholders), so the engineering stands on its own.

## Layout

- `skills/`: installable Claude Code skills.
- `prompts/`: standalone prompts and methodology docs.
- `ai_drills/`: design and build notes from a personal practice track on agentic workflows,
  including a full adversarial stress-test report.

## Start here

**`skills/teach-codebase/`** is the centerpiece. It turns `(codebase + question)` into a
self-contained HTML tutorial through a multi-agent pipeline: read-only recon fan-out (evidence
written to files, not returned as blobs), an outline that encodes fact-corrections as named guards,
adversarial verification at two points (a pedagogy antagonist and an evidence-bound accuracy skeptic
on the outline; a voice, readability, and accuracy review trio on the draft), a single-threaded
writer and reviser with structured returns, completeness gates that trust files on disk over agent
return counts, and deterministic run dirs so a journal resume re-runs only the failed tail.
`teach_codebase.workflow.js` is the actual pipeline.

**`ai_drills/teach_codebase_build_2026-06-17.md`** is how that skill was hardened: six adversarial
review lenses, 18 adjudicated findings (4 major), fixed single-threaded, then re-checked by an
independent agent that re-read every file against the live code rather than the fix summary. It is
the clearest record here of how I build and verify agent systems.

## The rest

- `prompts/literature_agent.prompt.md`: a six-step agentic literature-review loop wiring a local
  Zotero SQLite database and the Semantic Scholar API, with explicit anti-pattern guards. In real
  use by teammates and a mentee.
- `prompts/post_writing_editing.md`: an antagonistic-editor pattern. Parallel reviewer subagents
  drive AI-tells out of human-facing prose, framed by a prose-risk-by-audience model.
- `ai_drills/post_task_antagonist.md`: a self-applied rubric for grading my own collaboration with
  the model across six leverage axes, built to counter self-preference bias.
- `prompts/project_coach.prompt.md`: a project-doc design prompt (two-reader model, plus
  minimum-viable-scope versus later-milestone discipline).
- `skills/grill-with-docs/`: a skill that stress-tests a plan against a domain model and records the
  decisions as ADRs.
- `ai_drills/workflow_patterns.md` and `ai_drills/quota_aware_ultracode.md`: a workflow-pattern
  taxonomy and a token-budgeting discipline for long multi-agent runs.

## Note

These come from a private productivity vault, so a few retain its vocabulary (a sprint cadence,
"areas of focus"). The ideas do not depend on it.
