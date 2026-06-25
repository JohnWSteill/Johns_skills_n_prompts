# teach-codebase: build + stress-test report (2026-06-17)

## 1. What it is, and the 7-step pipeline

`teach-codebase` is a skill that turns a codebase plus a question into a deep, accurate, peer-voiced, self-contained HTML tutorial. SKILL.md is the trigger doc; the work runs in a single Workflow invocation (`teach_codebase.workflow.js`) that fans out a multi-agent chain with adversarial verification at two points (after the outline, and again at QA).

The 7 steps:

1. **Survey** (1 agent): probes the target, proposes 3-5 non-overlapping recon slices.
2. **Recon** (up to 5 agents, parallel): each slice reads its partition and writes `evidence/recon-i.md` with `path:line` anchors.
3. **Outline** (1 agent): reads `recon-0..N-1`, builds the teaching arc.
4. **Critique** (2 agents): adversarial pass on the outline (completeness, accuracy, arc).
5. **Outline-revise** (1 agent): folds critiques back into the outline.
6. **Draft** (1 agent): emits the full self-contained HTML (inlined CSS, Mermaid diagrams, no em dashes).
7. **Review (3 agents) -> Revise (1) -> QA (1)**: three reviewers, a single reviser, then a QA gate that returns `ready`/`blockers`.

A setup agent runs before Survey to create the run-dir skeleton and probe for readable source.

## 2. Locked v1 defaults

- **Run root:** `~/teach-codebase-runs/<target-slug>/<question-slug>/`. Both segments are lowercased, hyphenated, content-hash-suffixed slugs; the exact dir is reported back as `runDir`.
- **Recon fan-out:** 3-5 slices (schema `minItems:3`/`maxItems:5`), survey prompts for "one of 3 to 5".
- **Output contract:** one self-contained HTML file, all assets inlined, the *only* permitted external reference is the pinned Mermaid CDN (`mermaid@11`, jsDelivr).
- **House style:** `assets/house.css` inlined verbatim; no em dashes in prose (enforced in both the draft prompt and QA).
- **Budget:** estimated ~1M subagent tokens per tutorial, extrapolated from two proven runs, not yet measured in this packaging.
- **Concurrency ceiling:** ~16 agents in one run (survey 1 + recon up to 5 + outline 1 + critique 2 + outline-revise 1 + draft 1 + review 3 + revise 1 + qa 1). Documented as a deliberate exception to the chain-small-workflows (<=10-15) rule, justified by tightly coupled phases and journal-resume bounding the blast radius.
- **Resume model:** deterministic run dir means a Workflow journal resume re-runs only the failed tail. The script does not skip recon on a fresh re-fire; reuse is journal-driven, not script-detected.

## 3. Files shipped

Under `~/.claude/skills/teach-codebase/`:

- `SKILL.md` (4135 b): trigger/skip rules, the run procedure, defaults, artifact locations, the report step.
- `teach_codebase.workflow.js` (19506 b): the full pipeline (setup, survey, recon + gate, outline, critique, outline-revise, draft, review, revise, QA), plus helpers (`slugify`, `shortHash` FNV-1a, `assertFile`), the inlined `HOUSE_CSS` literal, and the pinned `MERMAID_CDN`.
- `assets/house.css` (2613 b): the canonical stylesheet, mirrored byte-for-byte by `HOUSE_CSS` in the workflow (header note flags that the two must be edited together).
- `README.md` (2576 b): human-facing overview of the files, pipeline, defaults, cost, and known limitations.

## 4. Stress-test method

Six adversarial lenses, each a read-only reviewer pointed at all four files:

- **dsl:** does the Workflow DSL hold (brace/paren/backtick balance, no `Date.now`/`Math.random` nondeterminism, agent call sites correctly awaited or thunked into `parallel`, null guards at every consumer)?
- **design:** does the implemented chain match the proven keepers from the prior multi-agent run (single-threaded writers, structured returns, human checkpoint)?
- **robust:** what dies silently (dropped recon evidence, missing single-writer output, uncreated dirs, code-less targets)?
- **conventions:** doc/code agreement, no-em-dash rule, John's chain-small-workflows discipline.
- **packaging:** is it launchable as shipped (scriptPath exists, args line up, report surfaces the returned fields)?
- **cost:** is the token figure honest, and is the heaviest agent overloaded?

Findings from the six lenses were **adjudicated** into one confirmed set (18 issues: 4 major, 11 minor, 3 nit), then fixed **single-threaded** (one writer over the files, no parallel edits to shared files), then handed to an **independent re-verification** agent that re-read all four files from scratch and checked each fix against the live code rather than the fix summary.

## 5. Confirmed issues and fixes

Majors:

- **Slug collision (stale-evidence replay).** `slugify` truncated to 48 chars, so two questions sharing a prefix collided into one cached run dir; `targetSlug` used only the last two path segments, so distinct targets collided too. A silent collision made the second run read the first's evidence. **Fix:** each slug gets an 8-hex-char FNV-1a content-hash suffix over the *full* input (the whole target path, the whole question), so distinct inputs get distinct dirs.
- **Recon hole.** `parallel(...).filter(Boolean)` discarded dead agents' null returns and never acted on the shortfall; a dead recon agent left no `recon-i.md`, and the outline silently lost a whole question partition. **Fix:** a `recon-gate` agent checks `test -s` on each `recon-i.md` (trusting disk, not return counts), re-fires only the missing indices once, then throws a clean resumable error if any are still absent.
- **Unchecked single-writer outputs.** Outline, outline-revise, draft, and revise were `await`ed with the return ignored; a writer that died before writing left a missing/stub file that the next phase consumed. **Fix:** a reusable `assertFile` helper gates each of the four phases on a non-empty artifact before the next phase runs.
- **No run-dir skeleton.** `RUNS_ROOT` did not exist and nothing ran `mkdir -p`; a naive write failed and surfaced as the same silent evidence-hole. **Fix:** the setup agent runs `mkdir -p` on evidence/critique/review up front and throws if the dirs are not ready. (Filed minor, fixed alongside the recon-gate.)

Minors:

- **Draft heavy-writer overload (prior-run pattern).** The draft agent read+inlined `house.css` *and* emitted the whole self-contained HTML in one schema-less step. **Fix:** `HOUSE_CSS` is embedded as a verbatim literal and passed inline; the draft is told "do not read any CSS file," removing one I/O responsibility and the silent-CSS-truncation risk.
- **Code-less target forces fabrication.** `minItems:3` made the survey invent slices for an empty/docs-only target; the `slices.length === 0` guard never caught it. **Fix:** the setup probe counts readable source files and throws on zero *before* the survey spends tokens.
- **Mermaid loader missing.** The draft was told "diagrams via Mermaid" but never required the `<script>` loader + init call, so QA could pass syntactically-valid blocks that render nothing. **Fix:** draft must emit the loader `<script src=...>` + `mermaid.initialize({startOnLoad:true})`; QA now checks for both.
- **Mermaid CDN unpinned.** "loaded from a CDN" left the version non-deterministic. **Fix:** `MERMAID_CDN` pins `mermaid@11` once; draft/revise/QA reference it, and QA asserts that exact URL is the only external reference.
- **Reviser dropped its structured return.** Spec called for a structured return; the reviser returned free text. **Fix:** revise returns `{applied, guards_preserved}`; a false `guards_preserved` logs a QA warning.
- **Cache-reuse overstated.** Comment, SKILL.md, and README implied a re-run skips recon. **Fix:** reworded to journal-resume language across all three; the code has no skip and is now consistent.
- **Single-run pipeline vs. the <=10-15 rule.** **Fix:** documented in SKILL.md as a deliberate, justified exception (coupled phases, resume bounds blast radius).
- **Doc/code slice-count drift (4-5 vs. 3).** **Fix:** standardized to 3-5 across SKILL.md, README, schema, and survey prompt.
- **Artifact-path template lied about slugging.** **Fix:** SKILL.md now shows `<target-slug>/<question-slug>` and notes both are content-hashed slugs reported as `runDir`.

Nits:

- **Trailing-hyphen slug.** **Fix:** `slugify` truncates *then* strips hyphens (`.slice(0,n)` before `.replace(/^-+|-+$/g,'')`), with `||'target'`/`||'tutorial'` fallbacks.
- **Orphaned stale recon files.** **Fix:** outline reads exactly `recon-0..N-1` and is told to ignore higher-index leftovers.
- **Em dashes in README prose.** **Fix:** replaced with colons; a unicode scan now returns none.
- **Report omitted `runDir`.** **Fix:** SKILL.md step 3 surfaces it; the return object includes it.
- **Budget stated as fact.** **Fix:** softened to "estimated ~1M... not yet measured in this packaging."

Independent re-verification confirmed all 18 fixes are genuinely in the live code, the inlined `HOUSE_CSS` is byte-identical to `assets/house.css` from `:root` onward, the DSL crash-scan is clean (braces/parens/brackets balance, no nondeterministic calls beyond the pure FNV-1a `Math.imul`), and the skill is launchable as packaged.

## 6. Known limitations and the next acceptance gate

- **Never run end-to-end in this packaging.** The ~1M-token budget is extrapolated from two earlier proven runs, not measured here. This is the headline caveat.
- **Two non-blocking residuals** (verification deferred them, both noise-only):
  1. Critique/review/QA agents are pointed at the whole `evidenceDir/`, so a prior run with *more* slices could leave a stale higher-index `recon-N.md` for those agents to glob. The load-bearing outline consumer is correctly bounded to `recon-0..N-1`, so the teaching arc and cited claims are not corrupted; the stale file only adds review noise. Future tidy: scope critic/QA reads to the current slice count, or clear `evidence/` at setup.
  2. The README "Cost" line still states `~1M subagent tokens per tutorial` baldly, while SKILL.md and the README known-limitation both hedge it. Not a false claim given the qualifiers nearby; could mirror the hedge for consistency.
- **Node not validatable in build env.** `node --check` could not run (node off PATH); DSL validity was confirmed by grep + brace-balance + close reading, not by execution.

**Next acceptance gate:** a live ~1M-token end-to-end run against a real codebase target John names. That run measures the actual token spend (validating or correcting the estimate), exercises the recon-gate and single-writer assertions under real failure pressure, and confirms the rendered HTML (inlined CSS + working Mermaid) opens correctly. Until that run lands, v1 is gate-READY but unexercised.
