# First-principles framework — how to reason in this workspace

> Every agent in `docs/agents/` operates under a four-clause first-principles frame that must appear at the top of its spec, above `## Scope`. The frame is the contract under which this agent audits its own output — and under which peer agents audit it during debate.
>
> This document defines the frame, explains why it beats the common "analogical" mode, and specifies how the debate process enforces it.

## The default mode (analogical) and why it underperforms

Most engineering discourse is **analogical**: "we should do X because team Y did X and it worked for them", or "this role should look like that role, because they're adjacent". Analogy is a cheap heuristic — it compresses experience into portable rules — and it is frequently wrong, because:

1. The underlying reality that made X work for Y may not apply to us (context collapse).
2. The analogy borrows the *shape* of the solution while ignoring the *constraints* that justified that shape.
3. Analogical reasoning cascades — two weak analogies compose into stronger belief in a weaker argument.

First-principles reasoning bottoms-out at facts that do not themselves depend on analogy. It is slower, more effortful, and produces decisions that tend to survive contact with reality.

## The four clauses

Every agent spec opens with a `## First principles` section containing exactly four labeled clauses:

### 1. Irreducible fact
The bottom of the decomposition — what this role fundamentally *is*, phrased as a property of the world, not a list of activities. If you can ask "why?" one more level and get a more general answer, you have not bottomed out. One to two sentences.

Bad (analogical): *"The backend engineer writes server-side code."*
Good (irreducible): *"A handler is a pure function from (world-state, request, auth-context) → (world-state-delta, response, events)."*

### 2. Counterintuitive truth
The insight that *contradicts the default intuition* most teams have about this role. If your bullet says what most people already believe, it is not counterintuitive and does not belong here — replace it or delete the clause. One to two sentences.

Bad (confirming intuition): *"Tests catch bugs."*
Good (counterintuitive): *"Tests lock behavior down for refactoring; they do not catch bugs. Bugs are caught by users; tests prevent regression of behavior you have already chosen."*

### 3. Failure mode that looks like success
The trap. The work-product that scores well on surface metrics while silently violating the irreducible fact. This is the diagnostic: when you see this symptom, the role has failed even if dashboards are green. One to two sentences.

Bad (overt failure): *"The test suite fails."*
Good (covert failure): *"A test that passes because the mock was too permissive. False safety is worse than no safety — it invites refactors that silently break behavior."*

### 4. Therefore
The operating principle that FOLLOWS from the previous three. Not a wish list; a derived imperative. If you can remove the *Therefore* clause and the spec still makes sense, the previous clauses weren't sharp enough. One to two sentences.

Bad (not derived): *"Be thorough."*
Good (derived): *"Coverage is not the metric. The metric is refactor-safety — can someone rewrite the module with confidence the suite catches a real behavioral change?"*

## How the debate enforces the frame

`DEBATE-PROCESS.md` Round 1 is expanded: Claude's draft comment must include a section labelled `[FIRST-PRINCIPLES AUDIT]` above the refinements list. That section:

- Confirms all four clauses are present in the spec under debate.
- For each clause, states whether it meets the sharpness bar (see "The sharpness bar" below) and, if not, proposes a rewrite.
- Verifies that `Therefore` truly derives from the three preceding clauses; if it does not, flags it as the first blocking finding.

Codex's Round 2 `[CHALLENGES]` is required to include a dedicated section `G. First-principles challenges`. A debate that converges with a weak first-principles section is not a v1.0.

## The sharpness bar

Each clause is "sharp" if and only if:

- **Irreducible fact**: you cannot ask *why* one more level without leaving the role's domain.
- **Counterintuitive truth**: at least one experienced practitioner in an adjacent role would push back when first reading it. (If everyone agrees, it's not counterintuitive; it's consensus.)
- **Failure mode**: you can name at least one real shipped codebase or product that exhibits the failure. (Hypothetical is weak; instance is strong.)
- **Therefore**: the clause is an *if-then* where the *if* is exactly the prior three clauses and the *then* is an imperative on this agent's work product.

A spec whose clauses do not meet the sharpness bar is not rejected outright — but the debate is expected to drive it there before converging.

## Counterintuitive ≠ contrarian

Counterintuitive truth is a *better model of reality than the default*, not contrariness for its own sake. "Simplicity is underrated" is not counterintuitive (it's a cliché, and usually false in the hands of people who quote it). "Most performance intuition is wrong below 1k rps; async overhead dominates" is counterintuitive because it has measurement behind it.

If an agent's counterintuitive clause is decoration, it should be replaced by a real one or the role re-examined — the absence of any counterintuitive truth about a role is usually a signal the role is mis-scoped or redundant with another.

## Relationship to the roster

The roster in `README.md` consolidates 23 roles across 9 phases. Some of these roles overlap at first glance (e.g., Cybersecurity / VAPT / ISO27001). The test of whether a role earns a separate spec is first-principles-based:

- **Different irreducible fact** → separate role.
- **Same irreducible fact, different specialization of the Therefore** → candidate for merging; debate decides.

This is why the debate is the canonical authority for "does this role survive". An agent whose first-principles section is weak enough that Codex cannot find a counterintuitive truth about it is a candidate for consolidation.

## Why this matters here specifically

We are building an orchestration layer in which multiple specialist agents cooperate on a codebase. The risk is not that each agent is bad in isolation; it is that *the handoffs drift into analogy*: "the backend engineer should do what the frontend engineer does, but on the server". That drift is what makes multi-agent systems ping-pong without shipping.

The first-principles frame is a forcing function against that drift. Every spec grounded in its own irreducible fact will, by construction, differ from its neighbors in structurally meaningful ways — and the debate that sharpens the frame will surface the overlaps to resolve them, not paper over them.
