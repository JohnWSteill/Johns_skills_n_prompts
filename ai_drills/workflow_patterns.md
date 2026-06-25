# Workflow patterns practice

**Status:** AI Drills hopper candidate (developed).
**Parent:** [AI Drills, Tips & Tricks](../AI_Drills_Tips_and_Tricks.md)

Outcome: each of the 6 dynamic-workflow patterns I actually need, run once on real work, within budget.

The six (Anthropic's masterclass, distilled; the raw transcript is superseded):

1. **Classify and Act**: a cheap classifier routes each input to the right handler. Apply: inbox-sprint triage; routing captured items to bug / skill / story.
2. **Fan Out and Synthesize**: mutually-exclusive parallel agents in clean contexts, then a barrier merge. Apply: a multi-AOF review pass; the standup/leadership multi-source pull.
3. **Adversarial Verification**: N skeptics check output against a rubric built *before* the run (the rubric is the pseudo-plan they push against). Apply: the post-task antagonist; fact-checking a written artifact.
4. **Generate and Filter**: overgenerate, then a separate judge scores against a rubric (generator and judge must differ). Apply: story naming; drill-candidate generation.
5. **Tournament**: pairwise brackets, a fresh unbiased agent per match, a deterministic loop holds the bracket. Apply: rank this hopper by leverage; rank job postings.
6. **Loop Until Done**: run until the outcome is hit, no fixed count. Apply: sweep session JSONLs for a non-duplicative improvement list; hunt a flaky test.

Meta-lessons: rubric before verifiers; workflows are token-heavy, use sparingly; sharing one = a folder of rubric + skill.md + workflow.js.

Also absorbs: subagents (when/why to isolate); agent teams (research preview; token use scales proportionately).

Reading / watching that feeds this candidate (consume when it activates, or curiosity wins):
- [I'm using claude --worktree for everything now](https://youtu.be/yv8VZpov8bk?si=1fzSu7X1KpEVA31w)
- [Subagents vs teams](https://code.claude.com/docs/en/agent-teams)

Compass: velocity = the right shape beats single-context slogs (lever R4); portfolio = capability #2 practice.

## Role-Separated Agents

Folded in 2026-06-18 from the (now retired) `Role_Separated_Agents/` project; this is the "revisit Role-Separated Agents" pointer in the patterns list above. Parked exploration: tags were `sd/2`.

**Purpose:** Explore whether role-separated, simultaneous AI agents can meaningfully reduce cognitive load, review burden, or cost in complex technical work, without sacrificing architectural control or correctness. Exploratory tooling project, not a commitment to workflow change.

**Core Question:** Does separating agent roles (e.g., executor, reviewer, spec-checker) and running them in parallel provide net benefits over a single tightly supervised agent, after accounting for supervision, coordination, and token cost?

### Proposed Experiment Shape

- Use a non-Copilot service (likely Claude Code or AMP) as the execution environment
- Define explicit agent roles with asymmetric permissions (only one agent writes code; others critique)
- Constrain experiments to small, well-specified phases to avoid runaway cost or complexity
- Compare against baseline workflow on: cognitive load, review effort, iteration count, subjective frustration/confidence, token and dollar cost

### Non-Goals

- No attempt to fully automate development
- No replacement of IDE-centric workflow
- No optimization for demos, vibes, or novelty
- No expectation of positive results

**Success Criteria:** Clear evidence (positive or negative) about where role-separated agents add value, and where they simply externalize existing thinking at higher cost.

**Status:** Parked. Revisit when agent tooling stabilizes, costs drop, or a concrete pain point emerges.
