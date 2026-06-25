# Quota-aware ultracode

**Status:** AI Drills hopper candidate (developed). Detail lives here (single-source); the [MVP Hopper](../MVP_Hopper.md) entry is pointer + compass only.
**Parent:** [AI Drills, Tips & Tricks](../AI_Drills_Tips_and_Tricks.md)

## Outcome

Heavy workflow use without quota lockouts; I set the wall myself, lower.

## Spec (2026-06-11 session)

- `/usage` preflight before any ultracode/workflow launch; require expected-run + ~15% headroom
- `+Nk` token-budget directive in every launch prompt = hard ceiling (agent calls throw past it); budget-guarded loops via `budget.remaining()`
- Calibration: after each budgeted run, note the `/usage` delta; build the personal "100k budget = X% of session" conversion
- Chain phases of <= 10-15 agents, check the gauge between phases (run-1 data: ~25k tokens/agent)
- Fan-outs on sonnet (`opts.model`); heavyweight model only for synthesis and the main loop
- Big runs late in the 5-hour window, never at window start
- Optional ambient gauge: ccusage statusline showing live block burn (verify current state when pulled)

## Graceful-wall handling

Added 2026-06-13, the pain hit 3x in one /meeting-prep session: three workflows each bricked on the session quota mid-run.

- **False wall**: a self-imposed ceiling ~10% before the real quota wall on every ultracode run, so normal Claude use stays available while the big run waits for reset (hitting the real wall locks John out of casual use too, which is the part that stings)
- **Auto-resubmit loop**: a `/loop`-style invocation that re-fires the workflow automatically after the quota resets, so John need not remember to come back hours later and restart by hand (resume-from-journal already makes a re-fire cheap and near-free on the cached prefix; this just automates the trigger)
- **BIG stretch**: migrate the quota-busting orchestration to a cloud/service runner that manages the reset cadence itself, fancier loop control, and possibly git-issues as the durable work queue

## Compass

velocity = prevents multi-hour lockouts AND preserves casual use during them; portfolio = workflow ops/budgeting (weak next to the rest of the hopper, but the pain is fresh and recurring).
