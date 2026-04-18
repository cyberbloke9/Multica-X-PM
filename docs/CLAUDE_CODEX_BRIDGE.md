# Claude Code ↔ Codex Peer-Coding Bridge

> Architecture spec, not an implementation plan. Nothing here is merged until explicitly approved.

## 0. Goal

Let Claude Code and Codex work as peer coding agents across a user's many local repositories, each expert at its own domain, coordinating through Multica's issue board. The user assigns work, the agents talk to each other in comments, hand off via structured commands, and a shared `MINDMAP.md` per repo keeps every agent oriented.

This spec is meant to be read alongside `MINDMAP.md` at the repo root. Section numbers reference that file.

## 1. What Multica already gives us

- Both providers are first-class: `server/pkg/agent/claude.go` and `server/pkg/agent/codex.go` implement the same `Backend` interface (MINDMAP §7.1).
- The issue table already supports polymorphic agent assignees and comment-triggered re-dispatch (MINDMAP §5.3).
- Task-coalescing migration `022_task_lifecycle_guards` guarantees at most one pending task per issue (MINDMAP §5.3), so two agents cannot stomp on the same issue concurrently.
- Per-task isolated `work_dir` under `~/.multica_workspaces/{ws}/{taskShort}/workdir/` plus opt-in reuse via `task_session` (MINDMAP §7.3).
- Skills are per-workspace, not per-agent (MINDMAP §5.3), so a "peer-review" skill is automatically available to both providers.
- WebSocket events `task:completed`, `comment:created`, `issue:updated` (MINDMAP §5.4) propagate to every listening client in real time.

In other words, we do not need a separate orchestration plane. The existing task queue plus comment-triggered dispatch plus skills is already a peer-coding substrate — it just needs a handful of explicit protocols on top.

## 2. The four roles

| Role | Runs on | Strengths to lean into |
|---|---|---|
| **Implementer** | either Claude Code or Codex | Writes code, runs tests, proposes PR. |
| **Reviewer** | the other of the two | Reads the diff, runs targeted tests, asks questions, requests changes, or approves. |
| **Arbiter** | a third agent (optional) | Breaks ties when reviewer keeps rejecting. Typically a larger/slower model. |
| **Human** | user | Kicks off the plan, merges PRs, sets role preferences per domain. |

The mapping of provider → role is per-user config, stored on the agent row (`agent.instructions` already carries per-agent system prompt; we add a `preferred_role` field in a new migration — see §6).

## 3. Five missing pieces

### 3.1 Handoff command

A new CLI subcommand on the daemon: `multica issue handoff <issueID> --to <agentName> [--role review|implement|arbiter] [--note "..."]`.

Semantics:
1. Resolve the current task for the issue. Load its `task_session` (session_id + work_dir) and `branch_name`.
2. POST to a new server endpoint `/api/issues/{id}/handoff` with `{target_agent_id, role, note, source_task_id}`.
3. Server cancels any pending task on the issue (idempotent — uses the existing `CancelTasksForIssue`) and enqueues a new task for `target_agent_id`, seeded with `prior_work_dir = source.work_dir`, `prior_branch = source.branch_name`, and the note.
4. Daemon claims the new task normally. The prompt template for handoffs is added to `server/internal/daemon/prompt.go`:

```text
You are acting as the {role} on an in-progress task. Your peer agent {peer.name} ({peer.provider}) just finished their turn and handed the issue to you.

Their notes: {note}
Their working directory (preserved): {prior_work_dir}
Their branch: {prior_branch}
Issue: {issueID}

Start by running `multica issue get {issueID} --output json` to see the current state, then:
- if role=review: read the diff on {prior_branch}, run targeted tests, post review comment, either approve or request changes via handoff back.
- if role=implement: continue the implementation.
- if role=arbiter: adjudicate disputed comments and pick the next action.
```

### 3.2 Role labels & autopilot chain

Use the already-planned autopilot triggers (MINDMAP §5.3, migration `042_autopilot`) to automate the review loop. Example rule:

- **When** `task:completed` on an issue with label `needs-review` **by** an agent with `preferred_role=implement`,
- **Then** `handoff --to <reviewer> --role review --note "completion summary attached"`.

No new tables — just new autopilot action types (`AutopilotAction.Kind = "handoff"`).

### 3.3 Seed skill: `peer-review`

A ~40-line markdown skill installed per workspace that teaches both agents the review contract:

- Checklist: types, tests, lint, MINDMAP.md, migrations, docs.
- How to post a review: structured comment with `APPROVE` / `REQUEST_CHANGES` / `COMMENT` header.
- When to escalate to arbiter: ≥ 2 rejection rounds.
- How to hand back: `multica issue handoff <id> --to <impl> --role implement --note "change X"`.

Stored like any other skill (MINDMAP §5.3), `agent_skill` rows link both agents to it.

### 3.4 Local-repo registry

`workspace.repos` (JSONB on the workspace row) already exists and is fetched by the daemon (MINDMAP §6.2 — `GET /api/daemon/workspaces/{wsId}/repos`). Extension:

- Each repo entry gains an optional `local_path` (only meaningful on the daemon side, stored client-side in `~/.multica/config.json` not on the server — privacy).
- Agent prompts gain `Available local repos:` listing: `name → local_path`.
- `multica repo use <name>` becomes a thin wrapper around `cd $local_path && git worktree add` into the task work_dir, so an agent can pick any of the user's repos by name.

### 3.5 Concurrency lock

While the task-queue unique index prevents two agents claiming the same issue, an `autopilot` chain could theoretically enqueue two non-pending tasks on different issues touching the same repo. Solve by:

- Adding an advisory lock keyed by `workspace_id + repo_name` in `server/internal/service/task.go` before dispatching to the daemon. Release on `task:completed` / `task:failed` / timeout.
- Simpler fallback until the lock ships: agents MUST acquire git-level locks by branching before edits (`git checkout -b agent/{taskShort}`). This is already the pattern Claude and Codex do naturally; we just document it.

## 4. Data model deltas

All additive. Numbered for migration order.

| Migration (next after existing 042) | Table | Columns |
|---|---|---|
| `043_agent_preferred_role.sql` | `agent` | `preferred_role TEXT NULL` — values: `implement`, `review`, `arbiter`, NULL (any). |
| `044_handoff_link.sql` | `agent_task_queue` | `source_task_id UUID NULL REFERENCES agent_task_queue(id)`, `handoff_role TEXT NULL`, `handoff_note TEXT NULL`. |
| `045_repo_lock.sql` | new `repo_lock` | `workspace_id`, `repo_name`, `task_id`, `acquired_at`, UNIQUE(workspace_id, repo_name). |

No schema deltas needed to `skill`, `autopilot` — reuse existing tables.

## 5. API deltas

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/issues/{id}/handoff` | Implements §3.1. Body: `{target_agent_id, role, note}`. Returns the new task. |
| GET | `/api/agents?preferred_role=review` | Filter for reviewer selection UI. |
| POST | `/api/repo-locks` / DELETE `/api/repo-locks/{id}` | Internal; used by TaskService. |

Update `server/cmd/server/router.go` and `server/internal/handler/issue.go` accordingly. Matching `multica issue handoff` CLI entry in `server/cmd/multica/cmd_issue.go`.

## 6. Daemon deltas

- `server/internal/daemon/prompt.go` — add the handoff template (§3.1).
- `server/internal/daemon/types.go` — extend `Task` with `SourceTaskID`, `HandoffRole`, `HandoffNote`, `PriorWorkDir`, `PriorBranch`.
- `server/internal/daemon/execenv/execenv.go` — `Reuse(priorWorkDir)` already handles work_dir reuse; ensure it's exercised when `PriorWorkDir != ""`.

## 7. UI deltas

- `packages/views/agents/components/tabs/settings-tab.tsx` — add `preferred_role` dropdown.
- `packages/views/issues/components/issue-detail-page.tsx` — add a "Hand off to…" action next to the assignee picker.
- `packages/views/autopilots/…` — allow `handoff` as an action type in the trigger builder.

## 8. Testing strategy

- Go: `server/internal/service/task_test.go` — handoff creates child task, preserves session/work_dir, cancels prior.
- Go: `server/pkg/agent/claude_test.go` and `codex_test.go` — prompt builder produces the handoff template with all fields.
- TS: `packages/core/issues/mutations.test.ts` — `useHandoffIssue()` optimistic update.
- TS: `packages/views/issues/components/handoff-dialog.test.tsx` — dialog happy path and agent filtering by role.
- E2E: `e2e/handoff.spec.ts` — assign issue to Claude, simulate completion via TestApiClient, trigger autopilot, confirm Codex is assigned next and sees the prior session.

## 9. Rollout order

1. **Phase A** (low risk, no behavior change): seed `peer-review` skill, document handoff protocol in `MINDMAP.md` §12. Agents cooperate manually via comments.
2. **Phase B**: add `preferred_role` (migration 043) and UI control.
3. **Phase C**: add `source_task_id` linking (migration 044), `POST /api/issues/{id}/handoff`, and the `multica issue handoff` CLI.
4. **Phase D**: wire the `handoff` action into autopilot. End state: assign once, let the loop run.
5. **Phase E**: repo lock (migration 045) once real users hit concurrency pain.

Each phase ends with a MINDMAP.md §13 handoff entry.

## 10. Non-goals

- No re-implementing the provider CLIs. We orchestrate, we do not replace.
- No embedded agent (no calling the Anthropic or OpenAI API from the server). The daemon spawns the user's local CLIs; keys stay local.
- No custom LLM routing layer. Each agent uses the model it prefers (`Model` field on task, already in `agent.runtime_config`).

## 11. Open questions

- Should the arbiter role be a *third* provider (e.g., Gemini Pro) or a larger-context run of one of the two? Current proposal is unopinionated — set `preferred_role=arbiter` on whichever agent the user trusts.
- Do we model the review result (`APPROVE`/`REQUEST_CHANGES`) as a first-class column on `agent_task_queue` or keep it free-form in the comment? Proposed: parse from the review comment header, store as `task_message.role = "review_decision"`. Revisit if the parser gets brittle.
- For repos not yet in a Multica workspace, do we auto-import from `git config --get remote.origin.url`? Simpler than a UI flow. Defer.
