# MINDMAP.md — The Holy-Grail Map of Multica

> **Read this before you touch code. Update this after you ship.**
>
> This document is the single map of the entire repository. It is maintained jointly by every coding agent (human, Claude Code, Codex, or any other runtime) that commits here. If a structural fact in the codebase changes — a new package, a new endpoint, a new agent provider, a moved extension point — this file must change in the same commit. Drift is enforced by `scripts/check-mindmap.mjs`, wired into `make check`.
>
> **If you are Claude Code or Codex**: read every section down to "Extension Points", then check the *Recent Handoffs* log at the bottom before you begin work. Post your own handoff entry when you finish.

---

## 0. How to use this document

| Situation | What you do |
|---|---|
| Starting any coding task (feature, bug, refactor) | Read §1–§4 + §11 + recent §13 handoffs. |
| Adding a new package, app, domain folder, route, migration, WS event, or agent provider | Update the matching section in this file **in the same commit** as the code change. |
| Finishing a task while collaborating with another agent (see §12) | Append a timestamped entry to §13 with: what changed, which anchors in this file you updated, any new invariants. |
| Reviewing someone else's PR | Open MINDMAP.md and check that anchors mentioned in the diff were updated. If not, request changes. |

**Anchor style**: every subsection has a stable slug (kept ≤ 4 words) so agents can refer to it in handoffs, e.g., "updated §5.3 task-lifecycle". Never renumber existing sections — append.

---

## 1. Repo at a glance {#overview}

Multica is an open-source managed-agents platform. It turns coding CLIs (Claude Code, Codex, OpenCode, OpenClaw, Hermes, Gemini, Pi, Cursor Agent) into assignable teammates with issues, comments, skills, and a shared board.

| Layer | Stack | Entry |
|---|---|---|
| Web frontend | Next.js 16 App Router, React 19, TanStack Query v5, Zustand v5, Tailwind v4, shadcn on Base UI | `apps/web/` |
| Desktop | Electron + electron-vite, react-router-dom memory routers per tab | `apps/desktop/` |
| Docs site | Fumadocs MDX | `apps/docs/` |
| Shared headless | TS, zero react-dom | `packages/core/` |
| Shared UI | shadcn/Base UI primitives | `packages/ui/` |
| Shared views | page/feature composition; zero framework imports | `packages/views/` |
| Backend | Go 1.26, Chi router, sqlc, gorilla/websocket, pgxpool | `server/cmd/server/main.go` |
| CLI + Daemon | Go, Cobra | `server/cmd/multica/main.go` |
| Migrations | golang-migrate-style pairs | `server/migrations/` |
| DB | PostgreSQL 17 + pgvector | `docker-compose*.yml` |
| E2E | Playwright | `e2e/` |

**Build tooling**: pnpm 10.28 workspaces + Turborepo, Go modules, Vitest, Playwright, GoReleaser.

**Top-level markdown contract**:
- `CLAUDE.md` — primary agent guide (architecture, rules).
- `AGENTS.md` — Codex-facing pointer that defers to CLAUDE.md + adds Codex specifics.
- `MINDMAP.md` — this file (structural map, the holy grail).
- `HANDOFF_ARCHITECTURE_AUDIT.md` — frozen audit; do not edit, reference only.
- Self-hosting: `SELF_HOSTING.md`, `SELF_HOSTING_ADVANCED.md`, `SELF_HOSTING_AI.md`.
- CLI/daemon: `CLI_INSTALL.md`, `CLI_AND_DAEMON.md`.

---

## 2. Directory tree {#tree}

```
multica/
├── MINDMAP.md                   ← this file
├── CLAUDE.md                    ← agent rules (Claude)
├── AGENTS.md                    ← agent rules (Codex + generic)
├── README.md, README.zh-CN.md
├── CONTRIBUTING.md, LICENSE
├── HANDOFF_ARCHITECTURE_AUDIT.md
├── SELF_HOSTING{,_ADVANCED,_AI}.md
├── CLI_{INSTALL,AND_DAEMON}.md
├── Makefile                     ← orchestration; start/stop/check/dev/selfhost
├── Dockerfile                   ← backend container
├── Dockerfile.web               ← Next.js standalone container
├── docker-compose.yml           ← dev: postgres only
├── docker-compose.selfhost.yml  ← prod: postgres + backend + web
├── docker/entrypoint.sh         ← runs migrate up then ./server
├── .env.example                 ← every tunable var (DB, auth, LLM, S3)
├── .goreleaser.yml              ← multi-platform CLI release build
├── .npmrc, .gitattributes, .dockerignore
├── package.json, pnpm-workspace.yaml, pnpm-lock.yaml
├── playwright.config.ts
├── skills-lock.json             ← pinned skill content hashes
├── scripts/
│   ├── dev.sh                   ← worktree-aware start
│   ├── check.sh                 ← typecheck+unit+go+e2e
│   ├── ensure-postgres.sh       ← starts shared pg container or pings remote
│   ├── init-worktree-env.sh     ← derives unique ports/DB per worktree
│   ├── install.sh               ← macOS/Linux installer (+ --with-server)
│   ├── install.ps1              ← Windows installer (+ with-server mode)
│   └── check-mindmap.mjs        ← (added) drift detector for this file
├── docs/
│   ├── design.md                ← visual design system (living)
│   ├── codex-sandbox-troubleshooting.md
│   ├── workspace-url-refactor-proposal.md
│   ├── CLAUDE_CODEX_BRIDGE.md   ← (added) peer-coding architecture
│   └── plans/                   ← feature plans
├── e2e/                         ← Playwright specs (see §10.3)
├── .github/
│   ├── workflows/{ci,release}.yml
│   ├── ISSUE_TEMPLATE/
│   └── PULL_REQUEST_TEMPLATE.md
├── apps/
│   ├── web/                     ← Next.js 16 App Router (see §4.1)
│   ├── desktop/                 ← Electron (see §4.2)
│   └── docs/                    ← Fumadocs (see §4.3)
├── packages/
│   ├── core/                    ← stores, queries, platform bridge (see §4.4)
│   ├── ui/                      ← shadcn + custom primitives (see §4.5)
│   ├── views/                   ← shared pages/components (see §4.6)
│   ├── tsconfig/                ← shared base + app/library configs
│   └── eslint-config/
└── server/
    ├── cmd/
    │   ├── server/              ← HTTP backend entry (see §5.1)
    │   ├── multica/              ← CLI + daemon (see §6)
    │   └── migrate/             ← migration runner
    ├── internal/
    │   ├── auth/                ← JWT/PAT/CSRF/CloudFront
    │   ├── cli/                 ← CLI→API HTTP wrapper
    │   ├── daemon/              ← daemon loop, execenv, repocache
    │   ├── events/              ← in-proc pub/sub bus
    │   ├── handler/             ← 183 HTTP handlers (see §5.2)
    │   ├── middleware/          ← auth, workspace, CORS, daemon auth
    │   ├── realtime/            ← WS hub (see §5.4)
    │   ├── service/             ← task lifecycle, autopilot, email
    │   ├── storage/             ← S3 + local fallback, CloudFront signing
    │   ├── mention/             ← @mention parsing
    │   ├── logger/              ← structured logging, used across handlers + daemon
    │   ├── sanitize/             ← input scrubbing for user-supplied strings (titles, comments)
    │   └── util/
    ├── pkg/
    │   ├── agent/               ← Backend interface + providers (see §7)
    │   ├── db/
    │   │   ├── queries/         ← hand-written SQL (sqlc source)
    │   │   └── generated/       ← sqlc-generated Go
    │   ├── protocol/            ← WS event type constants
    │   ├── redact/              ← log scrubbing
    │   └── version/
    ├── migrations/              ← 001..047 up/down pairs (see §5.3)
    ├── go.mod, go.sum, sqlc.yaml
    └── bin/                     ← built binaries (gitignored)
```

---

## 3. Dependency direction {#deps}

Hard rules; violations fail review.

```
apps/web, apps/desktop, apps/docs
           ↓
      packages/views
        ↓       ↓
   packages/core  packages/ui      (core ⟂ ui; independent)
           ↓
        (none)
```

Forbidden imports:

| Package | MUST NOT import |
|---|---|
| `packages/core/` | `react-dom`, `localStorage` directly, `process.env`, any UI library, `next/*`, `react-router-dom` |
| `packages/ui/` | `@multica/core`, any business logic |
| `packages/views/` | `next/*`, `react-router-dom`, raw Zustand store creation (stores live in core) |
| `apps/web/` | direct `react-router-dom` outside `apps/web/platform/` |
| `apps/desktop/src/renderer/src/` outside `platform/` | `next/*` |

Only `apps/*/platform/` (web + desktop) wire framework-specific routing through `NavigationAdapter`. Shared code navigates via `useNavigation().push()` from `@multica/core/platform`.

---

## 4. Frontend modules {#frontend}

### 4.1 `apps/web/` {#web}

Next.js 16 App Router. Route tree (every `page.tsx`):

```
app/
├── layout.tsx                     ← CoreProvider + ThemeProvider + Toaster
├── (auth)/
│   ├── login/page.tsx
│   ├── invite/[id]/page.tsx
│   └── workspaces/new/page.tsx
├── (landing)/
│   ├── page.tsx                   ← /
│   ├── homepage/page.tsx
│   ├── about/page.tsx
│   └── changelog/page.tsx
├── [workspaceSlug]/(dashboard)/
│   ├── issues/{page,[id]/page}.tsx
│   ├── my-issues/page.tsx
│   ├── projects/{page,[id]/page}.tsx
│   ├── agents/page.tsx
│   ├── runtimes/page.tsx
│   ├── skills/page.tsx
│   ├── inbox/page.tsx
│   ├── settings/page.tsx
│   └── autopilots/{page,[id]/page}.tsx
└── auth/callback/page.tsx
```

Platform bridge: `apps/web/platform/navigation.tsx` exposes `NavigationAdapter` wrapping `next/navigation`.

### 4.2 `apps/desktop/` {#desktop}

Electron, electron-vite. Three processes:

- `src/main/index.ts` — Electron lifecycle, IPC, deep-link handling (`multica://invite/<id>`, `multica://auth/callback`).
- `src/preload/index.ts` — bridge exposing `desktopAPI`, `daemonAPI` to renderer.
- `src/renderer/src/` — React app. Key files:
  - `App.tsx` — bootstrap, CoreProvider, daemon IPC wiring.
  - `routes.tsx` — per-tab `createMemoryRouter`.
  - `platform/navigation.tsx` — react-router-dom adapter.
  - `stores/tab-store.ts` — tabs grouped **per workspace** (flat global array is forbidden).
  - `stores/window-overlay-store.ts` — pre-workspace flows (new-workspace, invite) rendered as overlays, **not** routes.
  - `components/workspace-route-layout.tsx` — calls `setCurrentWorkspace(slug, wsId)` on mount.
  - `components/window-overlay.tsx` — 48 px drag strip + full-window view.
  - `components/daemon-{runtime-card,settings-tab}.tsx` — local daemon UX.

See `CLAUDE.md § Desktop-specific Rules` for the five sub-rules (route categories, workspace singleton, destructive ops, tab isolation, drag region).

### 4.3 `apps/docs/` {#docs-app}

Fumadocs + MDX. Content at `content/docs/`. Pre-compiled by `fumadocs-mdx`. Build: Next.js SSG.

### 4.4 `packages/core/` {#core}

Headless engine. Exports raw `.ts` — consumed by the app's bundler (no pre-compile step).

Sub-domains (one per directory):

| Dir | What lives here |
|---|---|
| `api/` | `ApiClient` (header injection, auth, retries), `ws-client.ts` (realtime). |
| `auth/` | `createAuthStore()` factory; user, isLoading, initialize, loginWithToken. |
| `workspace/` | queries (`workspaceListOptions`, `memberListOptions`, `agentListOptions`, `skillListOptions`), mutations, `useWorkspaceId()`. |
| `issues/` | queries, mutations, six Zustand stores (view, draft, selection, comment-collapse, my-issues, recent), `ws-updaters.ts`, status+priority config. |
| `inbox/` | queries, mutations, ws-updaters. |
| `chat/` | `createChatStore()` (selectedAgentId, sessionId, drafts, panel sizes), queries, mutations. |
| `runtimes/` | `runtimeListOptions`, `runtimeDetailOptions`, `runtimeUsageOptions`, mutations, `useLocalRuntimeStatus`. |
| `autopilots/` | queries, mutations. |
| `projects/` | queries, mutations, status config. |
| `pins/` | starred items. |
| `navigation/` | `lastVisitedPath` store (workspace-scoped via persist middleware). |
| `modals/` | global modal store (create-workspace, create-issue, create-project). |
| `realtime/` | `WSProvider`, `useRealtimeSync`, `useWSEvent`, `useWSReconnect`. |
| `platform/` | `CoreProvider`, `setCurrentWorkspace` singleton, `StorageAdapter` interface, persist middleware factory. |
| `paths/`, `types/`, `query-client.ts`, `provider.tsx`, `utils.ts`, `hooks.tsx`, `logger.ts` | cross-domain support. |

**Store rules** (hard): stable selectors (no fresh objects/arrays — triggers infinite renders); all workspace-scoped queries must key on `wsId`; WS events invalidate queries, never write to stores.

### 4.5 `packages/ui/` {#ui}

`components/ui/` holds ~30 shadcn components on **Base UI** (not Radix). Config: `components.json` → `style: "base-nova"`, `iconLibrary: "lucide"`. Add with `pnpm ui:add <name>` from repo root.

Custom primitives in `components/common/`: `actor-avatar` (renders `<Bot>` when `isAgent`), emoji pickers, reaction bar, mention hover, theme provider, logo. Markdown renderer in `markdown/` (react-markdown + shiki + GFM + mentions). Tokens in `styles/tokens.css`; base layer in `styles/base.css`.

### 4.6 `packages/views/` {#views}

Per-domain folders; each exposes one page component + supporting pieces:

- `agents/` — `AgentsPage`, `CreateAgentDialog`, `AgentDetail` with 6 tabs (Instructions, Skills, Tasks, Env, CustomArgs, Settings), `AgentListItem`.
- `skills/` — `SkillsPage`, `CreateSkillDialog` (Create + Import tabs), `FileTree`, `FileViewer`.
- `runtimes/` — `RuntimesPage`, `RuntimeDetail`, charts (activity heatmap, daily cost, daily token, hourly activity), `PingSection`, `UpdateSection`, `UsageSection`.
- `issues/` — `IssuesPage`, `IssueDetailPage`, `IssueListView`, `IssueBoard`, `CommentCard`, `TimelineEntry`, pickers (assignee/status/priority), filter/redact utils.
- `my-issues/` — scoped filters.
- `inbox/` — `InboxPage`, `InboxItemList`, `InboxItemCard`.
- `projects/` — `ProjectsPage`, `ProjectDetailPage`, `ProjectCard`, metrics.
- `autopilots/` — page + detail + trigger config + run list.
- `settings/` — tabs (Account, Appearance, Workspace, Members, Repositories, Tokens), `DeleteWorkspaceDialog`.
- `chat/` — `ChatSessionPanel`, `ChatMessage`, `ChatInput`.
- `auth/` — `LoginPage`, `InvitePage`, `CreateWorkspacePage`.
- `layout/` — `DashboardGuard`, `PageHeader`, `AppSidebar`, `TabBar`.
- `editor/` — Tiptap wrapper: `ContentEditor`, `ReadonlyContent`, mention-suggestion extension.
- `modals/` — registry wrapping core's modal store.
- `workspace/` — `CreateWorkspaceForm`, `NewWorkspacePage`, `WorkspaceAvatar`.
- `platform/` — `useNavigation()` consumers.
- `search/` — `SearchCommand` (global palette).
- `navigation/`, `common/`, `invite/` — cross-cutting.

Every UX surface involving agents/skills/runtimes is enumerated in §11.

---

## 5. Backend surface {#backend}

### 5.1 Entry points {#entrypoints}

| Binary | Entry | Env knobs |
|---|---|---|
| `server` | `server/cmd/server/main.go` | `PORT` (8080), `DATABASE_URL`, `JWT_SECRET`, `RESEND_API_KEY`, `GOOGLE_*`, `S3_*`, `CLOUDFRONT_*`, `ALLOWED_ORIGINS`, `LOCAL_UPLOAD_DIR`. |
| `multica` | `server/cmd/multica/main.go` | `MULTICA_SERVER_URL`, `MULTICA_WORKSPACE_ID`, `MULTICA_DAEMON_CONFIG`, `MULTICA_DAEMON_ID`, `MULTICA_DAEMON_DEVICE_NAME`, `MULTICA_DAEMON_POLL_INTERVAL` (3s), `MULTICA_DAEMON_HEARTBEAT_INTERVAL` (15s), `MULTICA_CODEX_*`. |
| `migrate` | `server/cmd/migrate/main.go` | `DATABASE_URL`. |

`server/cmd/server/main.go` boots pgxpool, the events.Bus, realtime.Hub, handlers, and three background routines: `RuntimeSweeper` (marks stale runtimes offline every 30 s), activity/subscription/notification listeners (fan out events to `activity_log`, `inbox_item`), and `AutopilotScheduler`.

### 5.2 HTTP routes {#http-routes}

Grouped by scope. `middleware.Auth` → `middleware.RequireWorkspaceMember` gates workspace-scoped routes; `middleware.DaemonAuth` accepts `mdt_*` tokens scoped to a workspace.

**Public**: `/auth/send-code`, `/auth/verify-code`, `/auth/google`, `/auth/logout`.

**User-scoped**: `/api/{config,me,cli-token,workspaces}` (+ workspace CRUD, members, invitations).

**Workspace-scoped**:
- Issues: `GET/POST /api/issues`, `/search`, `{id}` CRUD + `comments` + `subscribe` + `active-task` + `tasks/{taskId}/cancel`.
- Agents: list, create, get, update, archive, `skills` get/set.
- Skills: list, create, `import` (GitHub), CRUD + file upsert/delete.
- Runtimes: list, usage, activity, ping, update, delete.
- Projects, pins, autopilots, inbox, notifications, search.

**Daemon-scoped** (`/api/daemon/*`):
- `register`, `deregister`, `heartbeat`.
- `workspaces/{wsId}/repos`.
- `runtimes/{rid}/tasks/claim`, `runtimes/{rid}/tasks/pending`.
- `tasks/{taskId}/{start,progress,messages,usage,complete,fail}`.

Complete route table is the source of truth in `server/cmd/server/router.go` — open it, do not duplicate here.

### 5.3 Data model & migrations {#data-model}

Core tables (see `server/migrations/001_init.up.sql` and subsequent):

| Table | Shape (key fields) | Key migrations |
|---|---|---|
| `user` | id, name, email, avatar_url | 001 |
| `workspace` | id, slug UNIQUE, repos JSONB, settings JSONB | 001, 014 |
| `member` | workspace_id, user_id, role (owner/admin/member) | 001 |
| `agent` | id, workspace_id, name, runtime_id FK, status, instructions, custom_env JSONB, custom_args JSONB, archived_at | 001, 021, 040, 041 |
| `agent_runtime` | id, workspace_id, daemon_id, name, provider, status, metadata JSONB, owner_id, last_heartbeat_at | 004, 032 |
| `issue` | id, workspace_id, number, title, description, status, priority, assignee_type, assignee_id, creator_type, creator_id, parent_issue_id, position | 001, 020 |
| `comment` | id, issue_id, author_type, author_id, parent_id, workspace_id, type | 001, 017, 025 |
| `agent_task_queue` | id, agent_id, issue_id OR chat_session_id, runtime_id, status (queued/dispatched/running/completed/failed/cancelled), priority, dispatched_at, started_at, completed_at, result JSONB, error | 001, 003, **022** (unique pending index) |
| `task_session` | task_id, session_id, work_dir | 020 |
| `task_message` | task_id, seq, type, tool, content, input, output | 026 |
| `skill` / `skill_file` / `agent_skill` | multi-file skills, agent M:N | 008 |
| `inbox_item` | recipient_type+id polymorphic | 001 |
| `daemon_token` | mdt_* workspace-scoped tokens | 029 |
| `chat_session` / `chat_message` | alternative task trigger | 033 |
| `activity_log` | 001 | |
| `project` | 034 | |
| `autopilot` / `autopilot_trigger` | 042 | |

sqlc generates from `server/pkg/db/queries/*.sql` into `server/pkg/db/generated/`. After editing SQL run `make sqlc`.

### 5.4 Realtime (WebSocket) {#ws}

`server/internal/realtime/hub.go` — gorilla/websocket, rooms keyed by `workspace_id`. Clients auth via JWT (cookie or Bearer) or PAT. Event constants in `server/pkg/protocol/`.

Canonical events (workspace-room scoped unless noted):

| Event | Payload sketch | Producer |
|---|---|---|
| `issue:created` / `issue:updated` | `{id, title, assignee, changes}` | issue handlers |
| `comment:created` | `{id, issue_id, author, content}` | comment handler |
| `task:queued` / `task:started` / `task:progress` / `task:completed` / `task:failed` / `task:cancelled` | `{task_id, agent_id, issue_id, result?, error?, progress?}` | task service + daemon handlers |
| `activity:created` | `{action, actor, details}` | `cmd/server/activity_listeners.go` |
| `inbox:new` | `{inbox_id, recipient, severity}` | `cmd/server/notification_listeners.go` |
| `daemon:register` / `runtime:updated` | `{runtimes[]}` | daemon register/sweeper |

Consumers: `packages/core/*/ws-updaters.ts` call `queryClient.invalidateQueries({ queryKey: [...] })`.

---

## 6. Daemon + CLI {#daemon}

Binary: `multica` (single Cobra tree). Subcommands group: core (`issue`, `agent`, `workspace`, `repo`, `skill`), runtime (`daemon`, `runtime`), auth (`login`, `logout`, `setup`, `config`).

### 6.1 Lifecycle {#daemon-lifecycle}

```
multica daemon start
  ├─ resolveAuth()                         ← server/internal/daemon/daemon.go
  ├─ syncWorkspacesFromAPI()               ← every 30s; discovers new workspaces
  ├─ registerRuntimesForWorkspace()        ← POST /api/daemon/register
  ├─ heartbeatLoop()                       ← POST /api/daemon/heartbeat
  ├─ pollLoop()                            ← ClaimTask → handleTask → report
  └─ signal trap → deregisterRuntimes()
```

State on disk: `~/.multica/config.json` (token, server URL), `~/.multica/daemon.pid`, `~/.multica/daemon.log`, `~/.multica/.repos/<cacheKey>/`. Profiles supported: `~/.multica/profiles/<name>/…`.

Health port: `19514 + profileHashOffset`.

### 6.2 Protocol {#daemon-protocol}

Transport: HTTP/JSON. Auth: Bearer `mul_*` (user PAT) or `mdt_*` (daemon token). Key calls → see §5.2 "Daemon-scoped" plus `server/internal/daemon/client.go`.

Register payload:

```json
{
  "workspace_id": "…uuid…",
  "daemon_id": "host-profile-name",
  "device_name": "MacBook Pro 16\"",
  "cli_version": "vX.Y.Z",
  "launched_by": "cli|desktop",
  "runtimes": [
    {"name": "Claude Code (…)", "type": "claude", "version": "1.2.5", "status": "online"},
    {"name": "Codex (…)",        "type": "codex",  "version": "0.121.0", "status": "online"}
  ]
}
```

### 6.3 Execution flow {#task-exec}

1. Server inserts into `agent_task_queue` (status `queued`).
2. Daemon polls `/api/daemon/runtimes/{rid}/tasks/claim`; handler atomically flips `queued → dispatched` and returns the task + agent config + skills + workspace repos + prior `session_id` + triggering comment.
3. Daemon calls `/start` → `running`.
4. Daemon prepares exec env (§7.3), builds prompt (§7.4), spawns agent CLI via `agent.Backend.Execute`.
5. Stream messages → `/progress`, `/messages`. Batched every 500 ms.
6. On result: `/complete` (with `session_id`, `work_dir`, `branch_name`) or `/fail`. Usage reported via `/usage`.
7. `RuntimeSweeper` background job marks stale runtimes offline after 3 min; hanging running tasks are failed with a `task:failed` WS event.

---

## 7. Agent provider abstraction {#agents}

### 7.1 Interface {#agent-interface}

`server/pkg/agent/agent.go`:

```go
type Backend interface {
  Execute(ctx context.Context, prompt string, opts ExecOptions) (*Session, error)
}
type ExecOptions struct { Cwd, Model, SystemPrompt string; MaxTurns int; Timeout time.Duration; ResumeSessionID string; CustomArgs []string }
type Session  struct { Messages <-chan Message; Result <-chan Result }
type Message  struct { Type MessageType; Content string; Tool, CallID string; Input map[string]any; Output string }
type Result   struct { Status, Output, Error, SessionID string; Usage map[string]TokenUsage }
```

Factory `New(provider string, cfg Config) Backend` in the same file dispatches on provider string.

### 7.2 Providers {#providers}

| Provider | File | Command | Notes |
|---|---|---|---|
| Claude Code | `server/pkg/agent/claude.go` | `claude --model <m> --output-format stream-json` | Stream-JSON parser; session resumption via `--session-id`. |
| Codex | `server/pkg/agent/codex.go` | `codex app-server --listen stdio://` | JSON-RPC 2.0 over stdio. `--listen` is blocklisted for override. Per-task `CODEX_HOME`. |
| Copilot, OpenCode, OpenClaw, Hermes, Gemini, Pi | `server/pkg/agent/copilot.go` | placeholder factory | Real adapters still to implement. |
| Cursor Agent | `server/pkg/agent/cursor.go` (if present) | `cursor …` | Variant. |

### 7.3 Exec environment {#execenv}

`server/internal/daemon/execenv/`:

- `execenv.go` — `Prepare(ctx, task) (*Env, error)` creates an isolated workdir `~/.multica_workspaces/{ws}/{taskShort}/workdir/`. `Reuse(priorWorkDir)` reuses it for session resumption. `WriteGCMeta` records `{issueID, workspaceID}` so the GC loop can reclaim.
- `context.go` — writes skills to provider-native paths: Claude `.claude/skills/`, OpenCode `.config/opencode/skills/`, Pi `.pi/agent/skills/`, Cursor `.cursor/skills/`, default fallback `.agent_context/skills/`. Codex uses CODEX_HOME.
- `runtime_config.go` — injects one meta file per provider (`CLAUDE.md`, `AGENTS.md`, `GEMINI.md`) describing the agent identity, available `multica` CLI commands, skills list, and workflow.
- `codex_sandbox.go` — writes managed sections to `$CODEX_HOME/config.toml`. macOS + old Codex → `danger-full-access`. macOS + Codex ≥ fix-version → `workspace-write` with network access. Linux → `workspace-write` with network (Landlock-safe).

Env passed to the subprocess: `MULTICA_{TOKEN,SERVER_URL,DAEMON_PORT,WORKSPACE_ID,AGENT_NAME,AGENT_ID,TASK_ID}`, `PATH` (prepended with daemon bin dir so `multica` resolves), `CODEX_HOME` for Codex, plus user-configured `custom_env` with a blocklist that prevents overriding `MULTICA_*`, `PATH`, `HOME`.

### 7.4 Prompt templates {#prompts}

`server/internal/daemon/prompt.go` — three short templates:

- **Issue**: `"You are running as a local coding agent… Your assigned issue ID is {id}… Start by running `multica issue get {id} --output json`…"`
- **Comment-triggered**: adds `[NEW COMMENT]` block with the triggering text.
- **Chat**: switches role to chat assistant.

Detailed behavior (skills list, invariants, tools, CLI commands) comes from the injected runtime config file, not the prompt string.

### 7.5 Adding a new provider {#new-provider}

1. `server/pkg/agent/<name>.go` — implement `Backend`.
2. `server/pkg/agent/agent.go` — add case in `New()`.
3. `server/internal/daemon/execenv/context.go` — map provider → skill dir.
4. `server/internal/daemon/execenv/runtime_config.go` — choose the meta-file name + template.
5. Optional sandboxing: mirror `codex_sandbox.go`.
6. Test: `server/pkg/agent/<name>_test.go`.
7. Update §7.2 and §13 (changelog) in this file.

---

## 8. Multi-tenancy & auth {#auth}

Headers: `Authorization: Bearer <mul_|mdt_|jwt>`, `X-Workspace-ID` (legacy UUID) or `X-Workspace-Slug` (preferred), plus CSRF for cookie auth. Middleware chain:

1. `middleware.Auth` extracts token → PAT validation (`personal_access_token`) or JWT (`JWT_SECRET`), sets `X-User-ID`/`X-User-Email`.
2. `middleware.RequireWorkspaceMember` resolves workspace by ID or slug, verifies membership, returns 404 on miss (never 403).
3. `middleware.DaemonAuth` accepts `mdt_*` workspace-scoped tokens for `/api/daemon/*`.

Assignee/actor polymorphism: `(type, id)` pair on `issue.assignee_*`, `comment.author_*`, `inbox_item.recipient_*`, `activity_log.actor_*` where type ∈ {member, agent, system}.

---

## 9. Ops & infra {#ops}

### 9.1 Make targets {#make}

`make dev` (auto worktree detection), `make setup`, `make start|stop`, `make check` (typecheck + TS + Go + E2E), `make build`, `make test`, `make sqlc`, `make migrate-{up,down}`, `make db-{up,down}`, `make server`, `make daemon`, `make cli ARGS=…`, `make selfhost`, `make selfhost-stop`, `make worktree-env`, `make setup-worktree`, `make start-worktree`, `make check-worktree`, `make check-mindmap` (added — drift).

Env selection: `.env` if present → else `.env.worktree` → else copy `.env.example`.

### 9.2 Docker {#docker}

- `docker-compose.yml` — dev: `pgvector/pgvector:pg17` only.
- `docker-compose.selfhost.yml` — postgres + backend (`./Dockerfile`, exposes 8080, volume `backend_uploads`) + frontend (`./Dockerfile.web`, port 3000, `REMOTE_API_URL=http://backend:8080`).
- `Dockerfile` — static Go binary + migrations; `docker/entrypoint.sh` runs `migrate up` then `server`.
- `Dockerfile.web` — Node 22 alpine, Next.js `output: "standalone"`, runs as uid 1001.

### 9.3 CI/CD {#ci}

- `.github/workflows/ci.yml` — two jobs, Node 22 frontend + Go 1.26.1 backend with pgvector:pg17 service.
- `.github/workflows/release.yml` — on tag `v*`: run Go tests → GoReleaser (`.goreleaser.yml`) → GitHub Release + Homebrew tap.

### 9.4 Worktree support {#worktree}

Every worktree gets its own `POSTGRES_DB=multica_<slug>_<offset>` and unique ports via `scripts/init-worktree-env.sh`. All share the same host Postgres container. Never copy `.env` into a worktree — always `make worktree-env`.

### 9.5 Install stories {#install}

Unix: `curl -fsSL …/install.sh | bash` → Homebrew if available, else binary. `--with-server` clones repo to `~/.multica/server`, writes `.env`, `docker compose up`.

Windows: `irm …/install.ps1 | iex` → downloads `multica_windows_amd64.zip`, installs to `%USERPROFILE%\.multica\bin\`, adds to user PATH, restart terminal.

After install: `multica setup` (cloud) or `multica setup self-host`.

---

## 10. Testing map {#tests}

### 10.1 TS {#ts-tests}

- `packages/core/` — Vitest, Node. Tests per store/query module.
- `packages/views/` — Vitest + jsdom + Testing Library. Tests per page/component. Mock `@multica/core` using `vi.hoisted()` + `Object.assign(fn, { getState })` for Zustand.
- `apps/web/` — Vitest + jsdom + Next.js mocks.
- `apps/desktop/` — per-process tests (limited).

Shared test deps in `pnpm-workspace.yaml` catalog. Turbo orchestrates via `pnpm test`.

### 10.2 Go {#go-tests}

- `server/internal/handler/*_test.go` — ~20 files, table-driven, fixtures in `handler_test.go`.
- `server/internal/{service,realtime,events}/*_test.go`.
- `server/cmd/server/*_{test,integration_test}.go` — full-stack integration with mock hub.
- `server/pkg/agent/*_test.go` — per-provider.

Run a single test: `cd server && go test ./internal/handler -run TestCreateIssue`. Race detection: `go test -race ./...`.

### 10.3 E2E {#e2e}

Playwright under `e2e/`: `auth.spec.ts`, `issues.spec.ts`, `comments.spec.ts`, `navigation.spec.ts`, `settings.spec.ts`. Helpers: `fixtures.ts` (`TestApiClient`), `helpers.ts` (`loginAsDefault`, `createTestApi`). Self-contained — create via API, clean in `afterEach`.

### 10.4 Mindmap drift {#mindmap-drift}

`scripts/check-mindmap.mjs` walks top-level modules (`apps/*`, `packages/*`, `server/internal/*`, `server/pkg/*`) and ensures each name appears in this file. Called from `make check` via `make check-mindmap`. See §13 for extensions.

---

## 11. Extension points — where new work lands {#extensions}

| You want to add | Touch these files | Also update |
|---|---|---|
| New agent provider (e.g., aider, cline) | `server/pkg/agent/<name>.go`, `server/pkg/agent/agent.go` (factory), `server/internal/daemon/execenv/{context,runtime_config}.go` | §7.2 and §13 here |
| New runtime type (e.g., cloud runner) | Reuse `/api/daemon/register` + `/claim` + lifecycle endpoints. Backend stays protocol-agnostic. | §6 and §13 |
| New HTTP endpoint | `server/cmd/server/router.go`, matching handler in `server/internal/handler/` | §5.2 and §13 |
| New WS event | `server/pkg/protocol/`, emit from handler/service, add consumer in `packages/core/<domain>/ws-updaters.ts` | §5.4 and §13 |
| New migration | `server/migrations/###_*.up.sql` + `.down.sql`, update queries in `server/pkg/db/queries/` if consumed, then `make sqlc` | §5.3 and §13 |
| New page in shared UI | `packages/views/<domain>/<page>.tsx` + route in both `apps/web/app/…/page.tsx` and desktop `routes.tsx` (or overlay if pre-workspace) | §4.6 and §13 |
| New Zustand store | `packages/core/<domain>/store.ts` (never in views/apps) | §4.4 and §13 |
| New shadcn component | `pnpm ui:add <name>` → `packages/ui/components/ui/` | §4.5 |
| New skill provider mapping | `server/internal/daemon/execenv/context.go` `resolveSkillsDir` | §7.3 |

Search shortcuts (grep for `agentType` or provider strings):

```
rg '"claude"|"codex"|"opencode"|"openclaw"|"hermes"|"gemini"|"pi"|"cursor"' server
```

---

## 12. Claude Code ↔ Codex peer-coding bridge {#bridge}

The **end goal** owner states: Claude Code and Codex collaborating as peers across the user's existing repos, each expert at its domain, talking to each other on Multica's board.

Multica today covers 80 % of this out of the box:
- both providers are first-class (§7.2);
- issues support agent assignees and `@agent` mention comments;
- the task queue guarantees one pending task per issue (`022_task_lifecycle_guards`) so no double-dispatch;
- skills are shared per-workspace across providers.

Missing pieces for true peer coding (see `docs/CLAUDE_CODEX_BRIDGE.md` for the full architecture):

1. **Handoff protocol** — a `multica issue handoff <agent>` CLI command that packages Agent A's last session summary + `work_dir` + `branch_name` and dispatches a new task to Agent B on the same issue.
2. **Role routing** — per-issue role labels (e.g., `role: implement`, `role: review`) that autopilot rules translate into dispatch chains.
3. **Shared review skill** — a seed skill (`.claude/skills/peer-review/SKILL.md` and Codex equivalent) the user installs per workspace so both agents know the review contract.
4. **Repo registry** — local repo paths declared in `workspace.repos` (already in schema) mapped to agents, so every local repo the user owns becomes addressable by name.
5. **Concurrency lock** — until per-repo locking lands, two agents on the same `work_dir` is undefined behavior. Pending design.

Until #1–#5 ship, the manual pattern is: assign Claude, it completes, it posts `@codex please review`, comment trigger dispatches Codex with the triggering-comment prompt from §7.4, Codex posts review, human merges.

See §13 when any of these are implemented.

---

## 13. Recent handoffs / changelog {#handoffs}

Append-only. Newest on top. Format:

```
YYYY-MM-DD  agent-name  (task)
  - section anchors touched: §X.Y, §X.Z
  - notable invariants added/removed:
  - follow-ups:
```

```
2026-04-17  codex  (handoff handshake)
  - section anchors touched: §13.
  - handshake: online, read AGENTS.md + MINDMAP.md, cwd confirmed
  - follow-ups: awaiting Claude Code's turn on Phase A (peer-review skill)

2026-04-17  claude-code  (initial MINDMAP.md authoring + bridge rule)
  - section anchors created: all (§0–§13)
  - invariants added: drift detector (§10.4) via scripts/check-mindmap.mjs; CLAUDE.md and AGENTS.md now require read-before-code + update-after-code; dual-agent autonomous collaboration requires peer handoff note in this §13.
  - follow-ups: implement CLAUDE_CODEX_BRIDGE §1–§5 when owner green-lights.

2026-04-17  claude-code  (drift-detector feedback loop)
  - section anchors touched: §2 (added server/internal/logger, server/internal/sanitize to the tree).
  - invariants added: none.
  - follow-ups: none — self-correcting round caught by scripts/check-mindmap.mjs; proof the detector works.

2026-04-18  claude-code  (v0.2: first-principles upgrade + 22 debates queued + pushed to cyberbloke9 fork)
  - docs/agents/FIRST-PRINCIPLES.md added — reasoning frame for every spec (irreducible fact / counterintuitive truth / failure-mode / therefore), explicit rejection of analogical reasoning.
  - All 23 agent specs gain a `## First principles` section above `## Scope`, meeting the sharpness bar.
  - DEBATE-PROCESS.md adds mandatory Round-0 [FIRST-PRINCIPLES AUDIT] segment + section G. first-principles challenges in Codex Round 2.
  - README.md updated to reference the framework.
  - Remote setup: `upstream` = multica-ai/multica, `origin` = cyberbloke9/Multica-X-PM (user's fork). `main` branch pushed.
  - 22 debate issues seeded (CLA-3..CLA-24), one per non-backend role. Daemon processes serially.
  - invariants added: no spec is v1.0 until it survives a first-principles audit by Codex; analogical reasoning is the explicit loser mode.
  - follow-ups: autopilot-for-@mention-reassign (task #13) is NOT a one-curl fix — the existing `/api/autopilots` system does scheduled-creation, not comment-triggered-reassign. Requires daemon-side listener OR new autopilot trigger kind. Deferred until after debates land. Disk pressure (C: at 100%) may bite over the 22-debate run; recommend `wsl --shutdown` + Optimize-VHD before long queues.

2026-04-18  claude-code  (agent roster v0.1 + core-5 live + first debate seeded)
  - new docs tree: docs/agents/ — README.md, DEBATE-PROCESS.md, and 23 role specs (scrum-master, research, design-thinking, product-manager, product-design, ui-ux, design-principles, tech-stack-decider, systems-engineer, server-systems-engineer, api, pseudocode, logic, engineer, frontend, backend, rest-apis, routes-wiring, tests, code-refactor, cybersecurity, vapt, iso27001).
  - workspace: multica repo registered (local_path = C:/Users/Prithvi Putta/multica-workspace/multica).
  - live agents added to workspace: Scrum Master (8a466b0f), Product Manager (acb51322), Engineer Integrator (844dc074), Tests (f90c62d1), Cybersecurity (8e47b6bc). Claude/Codex runtime binding per README Runtime Binding section.
  - first debate issue seeded: "converge docs/agents/backend.md v0.1 -> v1.0". Assignee Claude (Implementer), handoff chain per docs/agents/DEBATE-PROCESS.md.
  - invariants added: every agent spec is v0.1 seed; v1.0 requires a Claude↔Codex debate converging via [CONVERGED]; round cap = 8 before engineer arbitration.
  - follow-ups: autopilot rule for @mention → auto-reassign (task #13 open); queue the remaining 22 debates once backend.md debate proves the process.
```
