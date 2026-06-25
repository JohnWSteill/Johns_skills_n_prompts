export const meta = {
  name: 'teach-codebase',
  description: 'Turn a codebase plus a question into a deep, accurate, peer-voiced, self-contained HTML tutorial',
  phases: [
    { title: 'Recon' },
    { title: 'Outline' },
    { title: 'Critique' },
    { title: 'Draft' },
    { title: 'Review' },
    { title: 'Revise' },
    { title: 'QA' },
  ],
}

// ---- inputs ----
const target = args && args.target
const question = args && args.question
if (!target || !question) {
  throw new Error('teach-codebase requires args.target (a codebase path) and args.question (a string).')
}

// deterministic slugs (no Date.now / Math.random in workflow scripts; determinism gives a
// stable run dir, which is what makes a Workflow journal resume re-fire the tail near-free).
// A short content hash is folded onto each slug so two targets/questions that share a truncated
// prefix (or two paths sharing their last two segments) never collide into one cached run dir.
const slugify = (s, n) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, n).replace(/^-+|-+$/g, '')
const shortHash = (s) => {            // deterministic, pure-literal (no crypto / Date.now / Math.random)
  let h = 0x811c9dc5                  // FNV-1a 32-bit
  const str = String(s)
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(16).padStart(8, '0')
}
// targetSlug folds the FULL path into the hash (readable last-two-segment label, disambiguating suffix).
const targetSlug = `${slugify(target.split('/').filter(Boolean).slice(-2).join('-'), 40) || 'target'}-${shortHash(target)}`
const questionSlug = `${slugify(question, 40) || 'tutorial'}-${shortHash(question)}`

const RUNS_ROOT = process.env.HOME + '/teach-codebase-runs'   // outside the studied repo; any scratch dir
const runDir = `${RUNS_ROOT}/${targetSlug}/${questionSlug}`
const evidenceDir = `${runDir}/evidence`
const critiqueDir = `${runDir}/critique`
const reviewDir = `${runDir}/review`
const htmlPath = `${runDir}/tutorial.html`

// Pinned: the ONE allowed external asset. Stated once here, referenced by draft, revise, and QA,
// so the version/URL is deterministic across runs and QA can assert an exact string.
const MERMAID_CDN = 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js'

// House CSS as a literal, mirrored from assets/house.css (kept in sync; that file is the human-
// editable copy the README/SKILL describe). Passing it inline means the heavy draft agent emits
// only HTML and never has to read+inline a file, removing the silent-CSS-truncation risk from the
// single most overloaded step.
const HOUSE_CSS = `/* teach-codebase house stylesheet. Inlined into each tutorial's <style> block so the
   output HTML stays self-contained (the only external asset is the Mermaid CDN). */

:root {
  --ink: #1b1f24;
  --muted: #5b6470;
  --rule: #e3e7ec;
  --accent: #2f6f8f;
  --code-bg: #f5f7f9;
  --warn-bg: #fff7e6;
  --warn-rule: #e0b850;
  --maxw: 820px;
}

html { -webkit-text-size-adjust: 100%; }
body {
  margin: 0;
  color: var(--ink);
  background: #fff;
  font: 16px/1.62 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
}
main { max-width: var(--maxw); margin: 0 auto; padding: 2.4rem 1.2rem 5rem; }

h1, h2, h3, h4 { line-height: 1.25; font-weight: 650; }
h1 { font-size: 1.9rem; margin: 0 0 0.3rem; }
h2 { font-size: 1.4rem; margin: 2.4rem 0 0.6rem; padding-top: 1.2rem; border-top: 1px solid var(--rule); }
h3 { font-size: 1.12rem; margin: 1.6rem 0 0.4rem; }
h4 { font-size: 1rem; color: var(--muted); margin: 1.2rem 0 0.3rem; }

p, li { margin: 0.5rem 0; }
a { color: var(--accent); text-decoration: none; }
a:hover { text-decoration: underline; }

code, pre, .cite { font-family: "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace; }
code { background: var(--code-bg); padding: 0.1em 0.35em; border-radius: 4px; font-size: 0.88em; }
pre { background: var(--code-bg); padding: 0.9rem 1rem; border-radius: 8px; overflow-x: auto; font-size: 0.86em; line-height: 1.5; }
pre code { background: none; padding: 0; }

/* file:line citation tag, e.g. <span class="cite">parser.py:142</span> */
.cite { font-size: 0.78em; color: var(--muted); background: var(--code-bg); padding: 0.05em 0.3em; border-radius: 3px; }

blockquote { margin: 1rem 0; padding: 0.2rem 1rem; border-left: 3px solid var(--rule); color: var(--muted); }

/* a callout for the load-bearing facts the framing guards protect */
.guard { background: var(--warn-bg); border: 1px solid var(--warn-rule); border-radius: 8px; padding: 0.7rem 1rem; margin: 1.1rem 0; }
.guard b { color: #8a6d1a; }

table { border-collapse: collapse; width: 100%; margin: 1rem 0; font-size: 0.92em; }
th, td { border: 1px solid var(--rule); padding: 0.45rem 0.6rem; text-align: left; vertical-align: top; }
th { background: var(--code-bg); }

.mermaid { margin: 1.2rem 0; text-align: center; }
.lead { font-size: 1.05rem; color: var(--muted); }
.footer { margin-top: 3rem; padding-top: 1rem; border-top: 1px solid var(--rule); font-size: 0.82em; color: var(--muted); }`

// reused adversarial stance (inlined so this production skill stays self-contained; this is
// the post-task-antagonist stance, the locked default for the accuracy critics).
const SKEPTIC = 'Adopt a fresh, stake-free skeptic stance: you did not write this and you assume it is biased toward "looks right". Be evidence-bound (flag only what you can refute from the cited code or evidence), refute or steelman the opposite of each claim instead of nodding, and never manufacture nitpicks to look busy. Surface the highest-leverage problems only.'

const SLICES_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['slices'],
  properties: {
    slices: {
      type: 'array', minItems: 3, maxItems: 5,
      items: {
        type: 'object', additionalProperties: false, required: ['title', 'focus'],
        properties: { title: { type: 'string' }, focus: { type: 'string' } },
      },
    },
  },
}
const QA_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['ready', 'blockers', 'notes'],
  properties: {
    ready: { type: 'boolean' },
    blockers: { type: 'array', items: { type: 'string' } },
    notes: { type: 'string' },
  },
}
const SETUP_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['target_exists', 'source_file_count', 'dirs_ready'],
  properties: {
    target_exists: { type: 'boolean' },
    source_file_count: { type: 'integer' },
    dirs_ready: { type: 'boolean' },
  },
}

// ---- Phase 1: Recon (read-only fan-out, evidence to files) ----
phase('Recon')
log(`teach-codebase: target=${target} question="${question}" -> ${runDir}`)

// Deterministic setup: create the run-dir skeleton up front (so no later write has to mkdir),
// and probe the target for readable source BEFORE spending survey tokens (a missing or code-less
// target is an honest first-class failure here, not a survey forced to fabricate slices).
const setup = await agent(
  `Set up and sanity-check before recon. Run exactly these and report:
1. \`mkdir -p ${evidenceDir} ${critiqueDir} ${reviewDir}\` then confirm the three dirs exist (dirs_ready).
2. Confirm the target \`${target}\` exists as a readable directory or file (target_exists).
3. Count readable source files under \`${target}\` (source_file_count): use something like \`find ${target} -type f \\( -name '*.py' -o -name '*.js' -o -name '*.ts' -o -name '*.jsx' -o -name '*.tsx' -o -name '*.java' -o -name '*.go' -o -name '*.rs' -o -name '*.c' -o -name '*.h' -o -name '*.cpp' -o -name '*.rb' -o -name '*.php' -o -name '*.cs' -o -name '*.swift' -o -name '*.kt' -o -name '*.scala' -o -name '*.sh' \\) 2>/dev/null | wc -l\`, and widen the pattern if the codebase uses other source extensions. READ ONLY; do not modify the target.
Return the three values exactly.`,
  { schema: SETUP_SCHEMA, label: 'setup', phase: 'Recon' }
)
if (!setup || !setup.dirs_ready) throw new Error(`Run-dir skeleton was not created under ${runDir}; cannot continue (check disk/permissions).`)
if (!setup.target_exists) throw new Error(`Target path does not exist or is unreadable: ${target}. Fix the target path and re-fire.`)
if (!setup.source_file_count) throw new Error(`Target ${target} has zero readable source files; nothing to teach. Point at a code dir, not a docs-only or empty path.`)

const survey = await agent(
  `Survey the codebase at \`${target}\` to plan a teaching tutorial answering: "${question}".
READ ONLY. Never modify the codebase. Inspect the top-level layout (entry points, core modules, tests, config) just enough to partition the work.
Propose 3 to 5 NON-OVERLAPPING recon slices that together cover what a reader needs to understand the answer. Each slice is a short title plus a one-sentence focus naming which files/dirs to read and what to extract. Bias the slices toward the question, not a generic tour.`,
  { schema: SLICES_SCHEMA, label: 'survey', phase: 'Recon' }
)
const slices = (survey && survey.slices ? survey.slices : []).slice(0, 5)
// The target already passed the readable-source probe above, so an empty result here means the
// survey agent itself failed, not a code-less target. Re-fire (journal resume re-runs the tail).
if (!slices.length) throw new Error('Recon survey agent returned no slices (it likely failed mid-run, since the target already passed the source-file probe). Re-fire the workflow.')

const reconPrompt = (s, i) =>
  `Recon slice ${i + 1}/${slices.length}: "${s.title}". Focus: ${s.focus}
Codebase: \`${target}\`. Question: "${question}". READ ONLY (never write to or modify the codebase).
Read the relevant files closely. Write a precise evidence digest to \`${evidenceDir}/recon-${i}.md\`: the concrete facts, structures, and flows the tutorial needs, EACH anchored to a \`relative/path.ext:line\` citation. Verify claims against the actual code; if a planning doc and the code disagree, the code wins and you say so explicitly. Invent no numbers. Return only a one-line headline of what your slice found.`

await parallel(slices.map((s, i) => () => agent(reconPrompt(s, i), { label: `recon-${i}`, phase: 'Recon' })))

// Completeness gate: trust the files on disk, not the agent return count. A recon agent that
// died mid-phase silently leaves no evidence/recon-i.md; re-fire just the missing indices once,
// then re-check the disk and throw if any are still absent so the failure is clean and resumable.
const missingIdx = async () => {
  const present = await agent(
    `Read-only check. For i in 0..${slices.length - 1}, report which \`${evidenceDir}/recon-\${i}.md\` files exist and are non-empty. Run \`for i in $(seq 0 ${slices.length - 1}); do test -s ${evidenceDir}/recon-$i.md && echo $i; done\`. Return ONLY the list of indices that PASSED, as JSON like {"present":[0,1,2]}.`,
    { schema: { type: 'object', additionalProperties: false, required: ['present'], properties: { present: { type: 'array', items: { type: 'integer' } } } }, label: 'recon-gate', phase: 'Recon' }
  )
  const have = new Set((present && present.present) || [])
  return slices.map((s, i) => i).filter(i => !have.has(i))
}
let missing = await missingIdx()
if (missing.length) {
  log(`recon: re-firing ${missing.length} missing slice(s): ${missing.join(', ')}`)
  await parallel(missing.map(i => () => agent(reconPrompt(slices[i], i), { label: `recon-${i}-retry`, phase: 'Recon' })))
  missing = await missingIdx()
}
if (missing.length) throw new Error(`Recon left holes after one retry: missing evidence for slice(s) ${missing.join(', ')}. Re-fire the workflow (journal resume re-runs only the failed tail).`)
log(`recon: ${slices.length}/${slices.length} evidence files present`)

// Output gate for single-writer phases (outline/outline-revise/draft/revise): a writer that
// dies before writing returns a path that does not exist, and the next phase would consume the
// hole silently. Assert the artifact is present and non-empty (test -s), converting a silent
// corrupt-output into a clean, resumable failure.
const assertFile = async (path, who, ph) => {
  const r = await agent(
    `Read-only existence check. Run \`test -s ${path} && echo OK || echo MISSING\`. Return {"ok": true} only if the file exists and is non-empty, else {"ok": false}.`,
    { schema: { type: 'object', additionalProperties: false, required: ['ok'], properties: { ok: { type: 'boolean' } } }, label: `gate-${who}`, phase: ph }
  )
  if (!r || !r.ok) throw new Error(`${who} produced no usable output at ${path} (missing or empty). Re-fire the workflow; journal resume re-runs only the failed tail.`)
}
const outlinePath = `${runDir}/outline.md`

// ---- Phase 2: Outline (+ named framing guards) ----
phase('Outline')
await agent(
  `Draft the section outline for a teaching tutorial answering "${question}" about \`${target}\`.
Read exactly the evidence files \`${evidenceDir}/recon-0.md\` through \`${evidenceDir}/recon-${slices.length - 1}.md\` (this run produced ${slices.length} slices; ignore any higher-index recon-*.md left over from a prior run). Build a logical teaching arc: motivate the question, build the needed concepts, then deliver the payoff answer.
Encode every fact-correction or easy-to-get-wrong point as a NAMED FRAMING GUARD, one line each: \`GUARD <name>: <the exact claim downstream writers must preserve verbatim>\`.
Write the outline plus its GUARD list to \`${outlinePath}\`. Return a one-line summary.`,
  { label: 'outline', phase: 'Outline' }
)
await assertFile(outlinePath, 'outline', 'Outline')

// ---- Phase 3: Outline critique (parallel antagonists), then revise ----
phase('Critique')
await parallel([
  () => agent(
    `Organization/pedagogy antagonist. Read \`${runDir}/outline.md\` and the evidence in \`${evidenceDir}/\`. Attack the TEACHING STRUCTURE only: wrong order, missing motivation, leaps a newcomer cannot follow, sections that do not earn their place. Be specific and constructive. Write your critique to \`${critiqueDir}/outline-pedagogy.md\`. Return a one-line headline.`,
    { label: 'critique-pedagogy', phase: 'Critique' }
  ),
  () => agent(
    `Accuracy skeptic. ${SKEPTIC}
Read \`${runDir}/outline.md\` and the evidence in \`${evidenceDir}/\`. Pressure-test the central claim and each GUARD: is it actually supported by the cited code, or an overstatement? Re-derive the riskiest claims from the evidence. Write evidence-bound findings to \`${critiqueDir}/outline-accuracy.md\`. Return a one-line headline.`,
    { label: 'critique-accuracy', phase: 'Critique' }
  ),
])
await agent(
  `Revise the outline at \`${outlinePath}\` by applying both critiques in \`${critiqueDir}/\` (pedagogy + accuracy). Restructure freely; this is the cheap place to fix things, before prose exists. Correct or tighten the GUARD list as the accuracy critique requires. Overwrite \`${outlinePath}\`. Return a one-line summary of what changed.`,
  { label: 'outline-revise', phase: 'Critique' }
)
await assertFile(outlinePath, 'outline-revise', 'Critique')

// ---- Phase 4: Draft (single writer) ----
phase('Draft')
await agent(
  `Write the tutorial as a SINGLE self-contained HTML file at \`${htmlPath}\`.
Sources: the revised outline \`${outlinePath}\` (honor every GUARD verbatim) and the evidence in \`${evidenceDir}/\`.
Rules: peer-developer voice (no teacher-y or boastful tone); cite evidence inline as a \`<span class="cite">path:line</span>\` wherever you make a concrete claim; invent NO numbers (only what the evidence supports); wrap the body in <main>; NO em dashes in the prose.
Self-containment: put the house CSS below verbatim inside a single <style> block in the <head>. Do not read any CSS file; this IS the stylesheet.
Diagrams: render with Mermaid. Emit each diagram as a \`<div class="mermaid">...</div>\` block AND include, exactly once before </body>, the loader and init so the blocks actually render: \`<script src="${MERMAID_CDN}"></script>\` followed by \`<script>mermaid.initialize({ startOnLoad: true });</script>\`. The Mermaid CDN script is the ONLY external asset allowed; everything else is inline.
Return only the path you wrote.

HOUSE CSS (inline verbatim):
${HOUSE_CSS}`,
  { label: 'draft', phase: 'Draft' }
)
await assertFile(htmlPath, 'draft', 'Draft')

// ---- Phase 5: Review (parallel, read-only; critiques to files, no HTML edits) ----
phase('Review')
await parallel([
  () => agent(
    `Voice firewall / fluff-cutter (a house voice-firewall discipline). Read \`${htmlPath}\`. Find every AI-tell, em dash, and teacher-y or boastful phrasing, and give the terse peer-dev rewrite. List each edit with the offending text to \`${reviewDir}/voice.md\`. Do NOT edit the HTML. Return a one-line headline.`,
    { label: 'review-voice', phase: 'Review' }
  ),
  () => agent(
    `Readability advocate. Read \`${htmlPath}\`. Flag where it is too terse to actually teach a newcomer: unexplained jumps, undefined terms, a missing worked example. Write specific fixes to \`${reviewDir}/readability.md\`. Do NOT edit the HTML. Return a one-line headline.`,
    { label: 'review-readability', phase: 'Review' }
  ),
  () => agent(
    `Technical-accuracy checker. ${SKEPTIC}
Read \`${htmlPath}\`, the evidence in \`${evidenceDir}/\`, and the GUARDs in \`${runDir}/outline.md\`. Verify EVERY concrete claim and every \`path:line\` citation against the actual evidence; flag hallucinated numbers, broken or fabricated citations, and any GUARD that regressed. Write findings to \`${reviewDir}/accuracy.md\`. Do NOT edit the HTML. Return a one-line headline.`,
    { label: 'review-accuracy', phase: 'Review' }
  ),
])

// ---- Phase 6: Revise (single reviser) ----
phase('Revise')
const revised = await agent(
  `Apply ALL three review critiques in \`${reviewDir}/\` (voice, readability, accuracy) to the HTML at \`${htmlPath}\`. Preserve every GUARD verbatim. Keep it self-contained: CSS stays inline; the only external asset is the pinned Mermaid CDN \`${MERMAID_CDN}\` (loader script + mermaid.initialize() call present). Overwrite the file. Return { applied: the critiques you applied, guards_preserved: true only if every GUARD survived verbatim }.`,
  { label: 'revise', phase: 'Revise', schema: { type: 'object', additionalProperties: false, required: ['applied', 'guards_preserved'], properties: { applied: { type: 'array', items: { type: 'string' } }, guards_preserved: { type: 'boolean' } } } }
)
await assertFile(htmlPath, 'revise', 'Revise')
if (revised && revised.guards_preserved === false) log('revise: WARNING reviser reports a GUARD was not preserved; QA must catch this')

// ---- Phase 7: QA ----
phase('QA')
const qa = await agent(
  `Final QA on \`${htmlPath}\`. Verify: it is valid self-contained HTML (CSS inlined); the ONLY external reference is the pinned Mermaid CDN \`${MERMAID_CDN}\` and that exact URL is present as a <script src=...> tag with a matching mermaid.initialize() call (so the .mermaid blocks actually render); every Mermaid block is syntactically valid; there are NO em dashes in the prose; every GUARD from \`${outlinePath}\` is honored; and spot-read the two highest-stakes sections against the evidence in \`${evidenceDir}/\`. Return your verdict (ready=true only if a human could ship this as-is).`,
  { schema: QA_SCHEMA, label: 'qa', phase: 'QA' }
)

return {
  htmlPath,
  runDir,
  slices: slices.map(s => s.title),
  ready: qa ? qa.ready : false,
  blockers: qa ? qa.blockers : ['QA agent did not return a verdict'],
  notes: qa ? qa.notes : '',
}
