# Agent roster — `docs/agents/`

This directory defines every agent role that can be instantiated in the Multica workspace. Each file is a **v0.1 engineering seed**; the canonical v1.0 of any agent's instructions emerges from a Claude↔Codex debate (see `DEBATE-PROCESS.md`) captured in an issue thread.

## Claim

Agents do not "improve a codebase by 10 orders of magnitude". That is marketing. What they CAN do, when orchestrated correctly, is move a codebase on **falsifiable axes** — each role's quality bar names the metric it owns. Aggregate improvement is the sum of these deltas, audited per release by the Security and Tests agents.

## The 23 roles, by phase

| # | Phase | Role | Slug | Primary verb | Default runtime |
|---|---|---|---|---|---|
| 00 | orchestration | Scrum Master | `scrum-master` | orchestrate | either |
| 01 | 1. discovery | Research | `research` | analyze | either |
| 02 | 1. discovery | Design Thinking | `design-thinking` | empathize | either |
| 03 | 2. product | Product Manager | `product-manager` | prioritize | either |
| 04 | 3. design | Product Design | `product-design` | compose | claude |
| 05 | 3. design | UI/UX | `ui-ux` | visualize | claude |
| 06 | 3. design | Design Principles | `design-principles` | audit-design | codex |
| 07 | 4. architecture | Tech Stack Decider | `tech-stack-decider` | choose | either |
| 08 | 4. architecture | Systems Engineer | `systems-engineer` | architect | either |
| 09 | 4. architecture | Server Systems Engineer | `server-systems-engineer` | tune | either |
| 10 | 4. architecture | API | `api` | contract | claude |
| 11 | 5. specification | Pseudocode | `pseudocode` | sketch | claude |
| 12 | 5. specification | Logic | `logic` | prove | codex |
| 13 | 6. implementation | Engineer (integrator) | `engineer` | integrate | either |
| 14 | 6. implementation | Frontend | `frontend` | build-ui | claude |
| 15 | 6. implementation | Backend | `backend` | build-server | claude |
| 16 | 6. implementation | REST APIs | `rest-apis` | implement-rest | claude |
| 17 | 6. implementation | Routes & Wiring | `routes-wiring` | wire | claude |
| 18 | 7. quality | Tests | `tests` | verify | codex |
| 19 | 7. quality | Code Refactor | `code-refactor` | simplify | codex |
| 20 | 8. security | Cybersecurity | `cybersecurity` | threat-model | codex |
| 21 | 8. security | VAPT | `vapt` | exploit | codex |
| 22 | 8. security | ISO27001 | `iso27001` | audit-compliance | codex |

## Handoff DAG (default flow)

```
           ┌──────────────────────────────────────────────────────────┐
           │  Scrum Master — cuts across, unblocks, routes, escalates │
           └──────────────────────────────────────────────────────────┘

 Phase 1      Research ─────────▶ Design Thinking
                                        │
                                        ▼
 Phase 2                          Product Manager
                                        │
                       ┌────────────────┴────────────────┐
                       ▼                                 ▼
 Phase 3       Product Design            Phase 4   Tech Stack Decider
               ├─ UI/UX                            ├─ Systems Engineer
               └─ Design Principles                ├─ Server Systems Engineer
                                                   └─ API
                       └────────────────┬────────────────┘
                                        ▼
 Phase 5                      Pseudocode ◀──▶ Logic
                                        │
                                        ▼
 Phase 6                      Engineer (orchestrates parallel fan-out):
                                ├─ Frontend
                                ├─ Backend
                                ├─ REST APIs
                                └─ Routes & Wiring
                                        │
                                        ▼
 Phase 7                      Tests ─────▶ Code Refactor
                                        │
                                        ▼
 Phase 8 (merge-gate, all must approve)  Cybersecurity
                                        ├─ VAPT
                                        └─ ISO27001
                                        │
                                        ▼
                                     HUMAN → merge
```

Edges are **defaults**. Every agent can jump out-of-phase to any peer via its handoff rules in the individual spec (e.g., Backend → API if contract changes mid-build).

## Runtime binding (Claude vs Codex)

- **Builders** (Frontend, Backend, REST APIs, Routes & Wiring, Pseudocode, Product Design, UI/UX, Engineer) default to **Claude** — stronger at generative production of long structured artifacts.
- **Auditors / Challengers** (Logic, Tests, Code Refactor, Design Principles, Cybersecurity, VAPT, ISO27001) default to **Codex** — stronger at critical, adversarial reading and rule-checking.
- **Either** (Scrum, Research, Design Thinking, PM, Tech Stack, Systems Engineer) — routed by current load, not role.

The binding is a **starting policy**, not a rule. The Claude↔Codex debate per role (see `DEBATE-PROCESS.md`) may move a role to the other runtime if empirical results justify it. The `runtime:` field in each spec is updated as part of v1.0 convergence.

## Labels → routing

| Issue label | Routes to |
|---|---|
| `bug`, `fix` | Engineer (triages) |
| `feature` | Product Manager (triages) |
| `research` | Research |
| `ux`, `design` | Product Design (triages within Phase 3) |
| `architecture`, `infra` | Systems Engineer (triages within Phase 4) |
| `frontend`, `web`, `desktop` | Frontend |
| `backend`, `server`, `handler` | Backend |
| `api`, `rest`, `graphql` | API (triages to REST APIs if HTTP/JSON) |
| `routes`, `wiring` | Routes & Wiring |
| `tests`, `coverage`, `flake` | Tests |
| `refactor`, `tech-debt`, `cleanup` | Code Refactor |
| `security`, `threat-model`, `secret` | Cybersecurity |
| `vapt`, `pentest`, `fuzz` | VAPT |
| `iso27001`, `compliance`, `audit` | ISO27001 |
| `stalled`, `unblock-me` | Scrum Master |
| `debate` | Target agent itself (self-refinement) |

The **Scrum Master** is responsible for verifying every issue has at least one routing label within 15 minutes of creation; otherwise it adds one.

## MINDMAP.md contract

Every agent reads `MINDMAP.md` §0–§4, §11, recent §13 before acting, and appends a §13 entry before posting its handoff comment. This is not optional — it is how asynchronous coordination stays coherent. The drift test (`scripts/check-mindmap.mjs`) enforces it at commit time.

## Skills library

Skills (`multica skill create`) are cross-agent per workspace. Canonical shared skills:

- `peer-review` — the APPROVE/REQUEST_CHANGES protocol (seeds from `docs/CLAUDE_CODEX_BRIDGE.md` §3.3).
- `repo-map` — how to build a fresh mental model of an unfamiliar repo in ≤ 5 minutes.
- `handoff` — the `@mention + reassign` dispatch contract.
- `mindmap-discipline` — read/update ritual + §13 template.

Role-specific skills (e.g., `vapt-playbook`, `design-tokens`, `go-vet-everything`) are attached only to their owning agent.

## Concurrency + locking

Until bridge-doc §3.5 (advisory lock on `workspace_id + repo_name`) ships, agents MUST branch per task (`agent/<taskShort>`) and rebase onto `main` before their final commit. Two agents writing to the same branch is undefined behavior. The Scrum Master detects concurrent-branch violations via `git log --all --since` post-hoc and files a process-bug issue.

## How to use these files

1. Read this README to orient.
2. Read `FIRST-PRINCIPLES.md` — the reasoning frame every spec opens with and every debate audits against.
3. Read `DEBATE-PROCESS.md` to understand how v0.1 → v1.0.
4. Read the individual `<slug>.md` before you invoke, challenge, or modify that agent.
5. Never modify an agent's spec outside a debate issue. Every change lands via a Claude↔Codex converged PR.

## The first-principles frame (every spec opens with this)

Every `<slug>.md` begins, above `## Scope`, with a `## First principles` section in four fixed clauses:

- **Irreducible fact** — the bottom of the decomposition; what this role *is*, not what it *does*.
- **Counterintuitive truth** — the insight that contradicts default intuition about this role.
- **Failure mode that looks like success** — the trap: a work-product that scores well on surface metrics while silently violating the irreducible fact.
- **Therefore** — the operating principle derived from the three clauses above.

Analogical reasoning ("this role should look like that role because…") is explicitly the loser mode in this workspace. See `FIRST-PRINCIPLES.md` for the sharpness bar and how debate enforces it.
