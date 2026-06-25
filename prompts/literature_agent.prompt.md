# Literature Agent

Run one iteration of a literature review session. Ingest a paper, update synthesis, discover new leads, update the queue.

**Convention reference:** the companion `Literature_Agent.md` design doc (project-local).

---

## Inputs

1. **The two project files** -- `<topic>_lit.md` and `<topic>_lit_meta.md`
2. **What John just read** -- PDF, pasted abstract, verbal summary, or "bootstrap me"
3. **The research question** -- stated in `_lit.md`, but John may refine it live

---

## Zotero Integration

The shared group library is your lab's or team's shared reference collection. Before downloading or hunting for any paper, check whether it already exists there.

**Local DB query** (read-only, safe for concurrent access):

```bash
sqlite3 "file:$HOME/Zotero/zotero.sqlite?mode=ro&nolock=1" "<query>"
```

Key schema facts:
- shared group = `libraryID = 2`
- Field IDs: title = 1, DOI = 59
- Tables: `items` → `itemData` → `itemDataValues` (join on valueID)
- PDF attachments: `itemAttachments` where `contentType = 'application/pdf'`
- PDF files on disk: `~/Zotero/storage/<item.key>/<filename>`

**Search by DOI** (preferred, exact match):
```sql
SELECT title_val.value, doi_val.value, i.key
FROM items i
JOIN itemData id_doi ON i.itemID = id_doi.itemID AND id_doi.fieldID = 59
JOIN itemDataValues doi_val ON id_doi.valueID = doi_val.valueID
JOIN itemData id_title ON i.itemID = id_title.itemID AND id_title.fieldID = 1
JOIN itemDataValues title_val ON id_title.valueID = title_val.valueID
WHERE i.libraryID = 2 AND doi_val.value = '<DOI>';
```

**Search by title** (fallback, fuzzy):
```sql
-- Same query but: WHERE i.libraryID = 2 AND title_val.value LIKE '%keywords%';
```

**Find attached PDF path:**
```sql
SELECT ia.path, i.key FROM itemAttachments ia
JOIN items i ON ia.itemID = i.itemID
WHERE ia.parentItemID = <itemID> AND ia.contentType = 'application/pdf';
```
The `path` field looks like `storage:Filename.pdf`. The file lives at `~/Zotero/storage/<key>/Filename.pdf`.

Never write to the Zotero database. It is read-only for us.

---

## File Format

### `_lit.md` (knowledge synthesis)

```
# <Topic> -- Literature Review

## Research Question
<one sentence>

---

## Synthesis
### <Theme 1>
### <Theme 2>
...

---

## Open Questions
1. ...

---

## References
- Author A et al. (YYYY). Title. *Journal* Vol:Pages. DOI.
- ...
```

Organized by **theme, not by paper**. Every claim has an inline citation `(Author YYYY)`. References section has full citations.

### `_lit_meta.md` (research state)

```
# <Topic> -- Research State

## Research Question
<same as _lit.md>

---

## Keywords
### Active
- <search terms to try>

### Retired
- <terms searched 2+ times with no new finds>

---

## Queue
<priority-sorted list of unread papers, most important first>
<cap at ~50; if it grows past that, cut the bottom into Processed>

1. **Author YYYY** -- "Title." *Journal.* <one-line reason this is relevant> `[in Zotero]`
2. **Author YYYY** -- "Title." *Journal.* <one-line reason this is relevant> `[not in Zotero]`
3. ...

---

## Processed
<everything we've looked at, read or rejected, so we never revisit>

| Paper | Disposition | Note |
|-------|-------------|------|
| Author YYYY. Title. *Journal.* | Read | <one-line contribution> |
| Author YYYY. Title. *Journal.* | Skipped | <one-line reason> |
| ... | | |
```

That's it. No Frontier, no To-Read vs. Read vs. Discarded. One sorted Queue, one Processed list.

---

## The Session Loop

When John provides a paper, execute ALL SIX steps. No step is optional.

### Step 0: CHECK ZOTERO

Before doing anything else, check whether the paper is already in the shared Zotero group library (see Zotero Integration above).

- **Search by DOI first**, then fall back to title keywords.
- If found **with PDF**: copy the PDF from `~/Zotero/storage/<key>/` to the project directory. Report: "Found in Zotero, PDF copied to `<path>`."
- If found **without PDF**: report: "In Zotero (no PDF attached)." John still needs to find the PDF.
- If **not found**: report: "Not in Zotero." Proceed normally.

This step is informational. It does not change whether or how we read the paper.

### Step 1: SYNTHESIZE

Update `_lit.md`:

- **Weave findings into existing synthesis sections** by theme. If a new theme emerges, create a section. Never append a "Paper X" section.
- **Add inline citations** -- `(Author YYYY)` format.
- **Update Open Questions** -- remove answered ones, add new ones.
- **Add full citation to References.**
- **Flag contradictions** -- note both positions explicitly.

Present the diff: "Here's what changed in the synthesis."

### Step 2: MINE REFERENCES

From the paper just read, identify references whose **title** suggests relevance to the research question.

For each candidate:
- **Web search** the title + author to confirm it exists, get DOI, check if open access.
- Evaluate relevance (title, abstract if available, citation context from the paper).
- If relevant: add to Queue at appropriate priority. Check Zotero and annotate `[in Zotero]` or `[not in Zotero]`.
- If not relevant or already in Processed: skip.

Report: "N references checked, M added to Queue."

### Step 3: FIND CITERS

Use the **Semantic Scholar API** to find papers that cite this one:

```
GET https://api.semanticscholar.org/graph/v1/paper/DOI:{doi}/citations?fields=title,year,authors,externalIds&limit=20
```

If no DOI, search by title:
```
GET https://api.semanticscholar.org/graph/v1/paper/search?query={url-encoded title}&limit=1&fields=externalIds
```
Then use the returned paperId for the citations endpoint.

For each citer:
- Evaluate relevance by title. If clearly irrelevant (wrong domain, wrong scale), skip.
- For plausible hits: web search to get abstract/context, then decide.
- If relevant: add to Queue. Check Zotero and annotate `[in Zotero]` or `[not in Zotero]`.

Report: "N citers found, M relevant, K added to Queue."

### Step 4: ACTIVE KEYWORD SEARCH

Pick 1-3 keywords from the Active list in `_lit_meta.md`. For each:

- **Web search** the term (e.g., `"cell type validation agent-based model"`).
- Evaluate top hits by title and snippet.
- Add relevant new papers to Queue (skip if already in Queue or Processed). Check Zotero and annotate `[in Zotero]` or `[not in Zotero]`.
- If a keyword produces nothing useful, move it to Retired immediately.

Report: "Searched N terms, found M new candidates."

### Step 5: UPDATE META

Update `_lit_meta.md`:

- Move the paper just read from Queue to Processed (disposition: Read, with one-line note).
- Add any new keywords extracted from the paper to Active list.
- Insert new papers discovered in Steps 2-4 into Queue at appropriate priority.
- **Re-sort Queue** based on which Open Questions in `_lit.md` are most urgent. The top paper should be the one most likely to advance the most pressing unanswered question. As the synthesis grows, priorities shift: a paper that was high-priority at bootstrap may be low-priority after its subdomain is well-covered.
- Trim Queue to ~50 if it grew too long (move bottom entries to Processed as Skipped with "low priority" note).

---

## Bootstrap Mode

When starting a new literature project:

1. **Ask John for the research question.** One sentence.
2. **Ask for seed papers.** DOIs, titles, PDFs, or "I have nothing."
3. **Create both files:**
   - `_lit.md`: research question, 3-4 empty synthesis themes, empty Open Questions, empty References.
   - `_lit_meta.md`: seed papers in Queue, initial keywords in Active, empty Processed.
4. **Recommend the first read.**

---

## File Placement

Literature files live alongside the project they serve:

```
Projects/<your_project>/<topic>_lit.md
Projects/<your_project>/<topic>_lit_meta.md
```

---

## Quality Checks

After each session, silently verify:

- [ ] Every claim in `_lit.md` has an inline citation
- [ ] No paper appears in both Queue and Processed
- [ ] Keywords list has no duplicates
- [ ] Research question at top of `_lit.md` still matches what we're investigating (flag drift)

---

## Anti-Patterns

- **Paper-per-section syndrome** -- synthesis is by theme, not by paper. "How IL-6 signals through STAT3 (Tanaka 2014, Huang 2012)" is right. "What Tanaka 2014 says" is wrong.
- **Skipping steps** -- all six steps run every session. If a step finds nothing, say so and move on. Do not silently skip.
- **Infinite queue** -- only add papers whose title clearly suggests relevance. "Might be tangentially useful" is not enough.
- **Keyword hoarding** -- retire terms after one unproductive search. Keep the active list focused.
- **Synthesis drift** -- if synthesis is growing away from the research question, flag it. Either refine the question or split into two lit projects.

---

*Created: 2026-03-03 | Rewritten: 2026-03-28*
