# Repository Guidelines

This file provides guidance to AI agents (Codex, OpenCode, and any other provider following the `AGENTS.md` convention) when working with code in this repository.

> **Single source of truth:** This file is a concise pointer document.
> All authoritative architecture, coding rules, commands, and conventions
> live in **CLAUDE.md** at the project root. Read that file first.

## MINDMAP.md — read before you code, update after you ship

`MINDMAP.md` at the repo root is the **holy-grail map** of this codebase. It is maintained jointly by every agent runtime (Codex, Claude Code, OpenCode, Cursor, Pi, …) and by humans. Treat it as the map of the territory — when it drifts, every agent gets lost.

**Hard workflow rule — applies to every coding task, no exceptions:**

1. **Before starting any work**, open `MINDMAP.md` and read §1–§4 plus §11 (Extension Points) plus the last few entries in §13 (Recent handoffs). Use it to locate the right files instead of re-exploring the tree.
2. **Before finishing any structural change** (new package, route, handler, migration, WS event, Zustand store, agent provider, skill mapping, runtime type, UX surface, env var, or CI job — see §11 for the full list), update the matching section of `MINDMAP.md` **in the same commit** as the code change.
3. **After finishing**, append an entry to §13 of `MINDMAP.md` naming the anchors you touched and any new invariants.

Drift is enforced by `scripts/check-mindmap.mjs`, wired into `make check` via `make check-mindmap`. PRs with unexplained drift fail CI.

### Dual-agent autonomous collaboration (Codex ↔ Claude Code)

When Codex and Claude Code (or any two peer runtimes) are executing a plan together autonomously — e.g., one implements and the other reviews, or they split issues inside the same milestone — both agents additionally follow this protocol:

- **On task claim**: re-read `MINDMAP.md` §13 first. Any anchor named in a recent handoff entry must be re-read in full before coding begins. This prevents stale mental models when the peer has just refactored the area you are about to touch.
- **On task complete**: append a §13 entry *even when no structural section changed*. Include: the issue ID, the peer agent name, whether the peer is now unblocked, and a one-line summary of what you produced. This is the only reliable asynchronous signal the peer has.
- **On conflicting edits to MINDMAP.md**: the later commit wins for §1–§12 body content, but **never rewrite the peer's §13 handoff entries** — §13 is append-only.
- **On ambiguity about who owns a task**: if two agents race to claim the same task, the Multica server's atomic `queued → dispatched` transition guarantees only one wins (see `MINDMAP.md` §6.3). The losing agent must not "help" by editing the winning agent's `work_dir`.

## Quick Reference

### Architecture

Go backend + monorepo frontend (pnpm workspaces + Turborepo) with shared packages.

- `server/` — Go backend (Chi router, sqlc, gorilla/websocket)
- `apps/web/` — Next.js frontend (App Router)
- `apps/desktop/` — Electron desktop app
- `packages/core/` — Headless business logic (Zustand stores, React Query hooks, API client)
- `packages/ui/` — Atomic UI components (shadcn/Base UI, zero business logic)
- `packages/views/` — Shared business pages/components
- `packages/tsconfig/` — Shared TypeScript config

### State Management (critical)

- **React Query** owns all server state (issues, members, agents, inbox, workspace list)
- **Zustand** owns all client state (current workspace selection, view filters, drafts, modals)
- All Zustand stores live in `packages/core/` — never in `packages/views/` or app directories
- WS events invalidate React Query — never write directly to stores

### Package Boundaries (hard rules)

- `packages/core/` — zero react-dom, zero localStorage, zero process.env
- `packages/ui/` — zero `@multica/core` imports
- `packages/views/` — zero `next/*`, zero `react-router-dom`, use `NavigationAdapter` for routing
- `apps/web/platform/` — only place for Next.js APIs

### Commands

```bash
make dev              # Auto-setup + start everything
pnpm typecheck        # TypeScript check
pnpm test             # TS unit tests (Vitest)
make test             # Go tests
make check            # Full verification pipeline (includes make check-mindmap)
make check-mindmap    # Drift detector for MINDMAP.md alone
```

See CLAUDE.md for the complete command reference. See `docs/CLAUDE_CODEX_BRIDGE.md` for the peer-coding architecture these rules are designed to support.
