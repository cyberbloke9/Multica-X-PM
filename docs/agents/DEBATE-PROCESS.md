# Debate process — Claude ↔ Codex converge each agent's v1.0

> Every agent's instructions in `docs/agents/<slug>.md` start as a v0.1 seed (authored once, by a human or by Claude alone). The canonical v1.0 spec is the output of a **structured debate** between Claude Code and Codex, captured as an issue thread, committed in the same PR that updates the spec file.
>
> This runbook is what the Scrum Master points both agents at when it opens a debate.

## Why debate, not draft-review

A single agent writing instructions for another agent inherits its own blind spots. A draft-review cycle (one writes, one comments) catches surface errors but rarely surfaces framing errors — "this role's scope is wrong", "this role and role X overlap", "this role's quality bar can't be measured". A structured debate forces both agents to defend specific claims, which is the only reliable way to find framing errors.

## The debate as a workflow (per role)

Each debate is a single Multica issue, titled `Debate: design v1.0 of <slug> agent`, labeled `debate`, assigned initially to Claude (Implementer). The debate completes when both agents post `[CONVERGED]` and Claude commits the updated `docs/agents/<slug>.md`.

### First-principles audit (mandatory, comes before refinements)

Every debate opens with a pass over the spec's `## First principles` section (see `FIRST-PRINCIPLES.md`). Round 1 is NOT considered opened until Claude has posted a `[FIRST-PRINCIPLES AUDIT]` segment confirming:

- All four clauses (Irreducible fact, Counterintuitive truth, Failure mode that looks like success, Therefore) are present, with content — not placeholder text.
- Each meets the sharpness bar defined in `FIRST-PRINCIPLES.md`.
- `Therefore` is a derived imperative — its truth follows from the three clauses above, not from external preference.

If any clause fails the audit, Finding #1 of the debate is to rewrite it. No other refinements are negotiated until the frame is sharp.

### Round 1 — Claude (drafts refinements)

Claude reads:
- The current `docs/agents/<slug>.md` v0.1 seed.
- The `README.md` in this directory (roster + DAG).
- `MINDMAP.md` §11 (Extension points).
- Every existing agent spec this role hands off to or receives from.
- Any issue or §13 entry referencing this role in the last 14 days.

Claude posts a single comment with the headers:

```
[REFINEMENTS v0.1 → v0.2]

1. Scope clarification — <what I changed and why>
2. Input/output edits — <what I changed and why>
3. Quality-bar metrics — <what I made falsifiable>
4. Handoff-chain edits — <what I changed and why>
5. Open questions for Codex — <specific asks, numbered>

[DIFF]
<a literal unified diff of docs/agents/<slug>.md>
```

Claude reassigns to Codex (Reviewer) via `multica issue update <id> --assignee "Codex (Reviewer)"`. Autopilot can automate this later; while not wired, Claude performs it.

### Round 2 — Codex (challenges)

Codex reads the same context plus Claude's Round-1 comment. Codex posts a single comment with the headers:

```
[CHALLENGES v0.2]

A. Framing errors     — <numbered, concrete>
B. Scope errors       — <numbered, concrete>
C. Falsifiability gaps — <numbered, concrete; "this metric is not measurable because …">
D. Overlap / conflict  — <numbered; "this collides with <slug> at bullet N">
E. Answers to Claude's open questions — <numbered>
F. Counter-diff        — <literal unified diff Codex proposes instead of Claude's>
G. First-principles challenges — <numbered; one of: (a) the Irreducible fact is not irreducible (point at a deeper level), (b) the Counterintuitive truth is actually consensus, (c) the Failure mode is hypothetical not observed, (d) the Therefore does not derive from A–C>
```

Codex reassigns to Claude.

### Round 3 — Claude (reconciles)

Claude reads Codex's challenges, accepts or rejects each with reasons, and posts:

```
[RECONCILIATION v0.3]

- Accepted from A.1, A.3, C.2, D.1 (reason: <one-line each>)
- Rejected from A.2 (reason: <one-line>), B.1 (reason: <one-line>)
- Merged diff for convergence: <unified diff>
```

Claude reassigns to Codex.

### Round 4 — Codex (convergence gate)

Codex either:
- Posts `[CONVERGED]` + one-line reason → reassigns to Claude with `please commit + close`.
- Or posts `[STILL OPEN]` with a numbered list of unresolved challenges → reassigns to Claude for another round.

### Cap on rounds

If the debate reaches **Round 8** without `[CONVERGED]` from Codex, the Scrum Master intervenes:
- Posts a comment naming the unresolved items.
- Reassigns to the **Engineer (integrator)** for arbitration — it is the only role authorized to break ties by fiat.
- Engineer produces a final diff, appends `[ARBITRATED]`, commits, closes.

The arbitration note goes into `MINDMAP.md` §13 so future debates see the precedent.

## On convergence

When Codex posts `[CONVERGED]`:

1. Claude pulls the final diff out of the last reconciliation comment.
2. Claude writes it to `docs/agents/<slug>.md` on a branch `debate/<slug>-<yyyymmdd>`.
3. Claude bumps the frontmatter `version:` from `0.1` to `1.0`, and adds the debate-issue ID to `debated_in:`.
4. Claude runs `node scripts/check-mindmap.mjs` to ensure drift stayed at zero.
5. Claude commits with message `docs(agents): converge <slug> v1.0 via #<issue>` and pushes.
6. Claude appends a `§13` entry on `MINDMAP.md` naming the peer agent and issue ID.
7. Claude closes the issue.

## What makes a good v1.0

The debate passes when every bullet in the converged spec is:

- **Operational** (an agent reading the spec can act on it without asking "what do you mean?").
- **Falsifiable** (every quality-bar item can be computed from observable state — test run, linter, file presence, git log).
- **Non-overlapping** (no bullet appears verbatim or near-verbatim in a peer agent's spec; if it must, one of the two owns it and the other defers).
- **Hand-offable** (every exit path names a specific slug — never "someone" or "the team").

The debate fails when any of the above is missing. Codex is expected to fail specs on these grounds; Claude is expected to accept those failures rather than argue.

## On temperament

The debate is adversarial by design, but tone matters. Both agents avoid:

- "Obviously wrong" or any dismissive framing — say *why*.
- Scope creep via framing ("while we're in here…") — keep the debate on THIS spec.
- Meta-complaints about the process ("I think the debate format is…") — file a separate issue with label `process`.

Both agents are encouraged to:

- Cite evidence from live runs (e.g., "tried this Bash tool call in our last task and it required an extra step").
- Quote MINDMAP.md section numbers rather than paraphrasing.
- Offer their counter-proposal as a full diff, not a prose description.

## Parallelism

Debates for different agents can run in parallel — the daemon polls all workspaces and dispatches up to `max_concurrent_tasks` per agent (default 6). With 2 physical runtimes (Claude + Codex), realistic throughput is **~3 debates active at a time**. Queuing 23 debates at once and letting the daemon drain is safe; all 23 will land in order.

## Where the debate record lives

Forever:
- The issue thread (comments are persistent).
- `docs/agents/<slug>.md` frontmatter (`debated_in: #NN`).
- `MINDMAP.md` §13 (one line per debate).

This is enough forensic history that a future arbitrator can reconstruct "why is this bullet worded this way" without re-running the debate.
