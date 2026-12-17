---
name: decision-gates
description: Use in migration commands to scope context, resolve decisions and record approvals.
---

# Decision gates

Migration and product discovery is the user's call at every turn that matters: what to migrate, in what order, what the old system's odd behaviour means, and what to keep. The agents gather evidence and propose; the user decides; the decision is written down.

Subagents cannot talk to the user. They run to the end and return a report. So the main session owns every conversation with the user: it asks before it sends an agent, and it reads each agent's "Decisions needed" section and asks the user before acting on it.

## Scope and reuse

One flow is one business process. Map broadly once, queue other processes by ID, then work on one active slice. Retrieve shared tables by exact IDs, global decisions and affected entities. Include superseding decisions and unresolved dependencies. Check revisions, uncommitted changes and affected callers before reusing prior work. Expand when coverage is uncertain.

Pass each agent the scope, paths, revisions, relevant IDs and unresolved questions, never the full conversation. Ask for changed findings, evidence pointers, blockers and next action in about 150 words plus necessary decisions. Keep detailed evidence in artifacts. Skip unchanged stages and settled questions. A confirmed scope covers its stated steps until risks or inputs change. Serialize shared writes, check IDs before appending, and update by ID. Never truncate a risk to fit a budget.

## When to stop and ask

Ask before any of these, and never act on your own guess:

| Gate | Example |
|---|---|
| **Plan** | Before work starts: the scope, the order, and what is out of scope. |
| **Scope** | Which repositories, modules or environments to examine, and which to leave alone. |
| **Priority** | Which flow to trace first, which slice to migrate first. |
| **Meaning** | An inferred rule, a conflict between code and documents, or behaviour the code doesn't settle. |
| **Keep or change** | An oddity or likely bug in the old system: carry it over, fix it, or drop it. |
| **Target** | Anything in or not yet in `docs/design/constraints.md`. Once decided, ask before adding it to that file's table, and then add it, so the file and the log never disagree. |
| **Irreversible or costly** | Anything outward-facing, expensive to undo, or touching production. |

Don't ask about things that are evidence rather than choices (what the code does), or reversible mechanics with an obvious default (file names, the order of sections). Pick, and mention it in one line.

## Importance before ease

Every ranking the agents propose (which flow to trace, design or migrate first, which slice goes first, which pain point to fix, where to spend design effort) puts the most important work first, not the easiest.

| Tier | What belongs here |
|---|---|
| **Core** | The product's value proposition and its critical path: the job users come or pay for, the flows whose failure stops the business (revenue, the main user outcome, the compliance the product exists to provide). |
| **Enabling** | Only what a core flow can't run without: the identity, data or integration it reads or calls. |
| **Supporting** | Makes the core better or cheaper to run: notifications, admin tools, reports, imports. |
| **Peripheral** | Everything else: examples, resets, rarely used settings. |

Within a tier, rank by business impact: users or revenue affected, how often it runs, and what a failure costs.

- **Never recommend work because it is small, easy, read-only or low risk.** Size and risk decide *how* the important work is done (thin slices, read paths first within it, one cohort first, shadow runs, flags), not *whether* it goes first.
- **Recommend a lower tier first only when a core flow depends on it,** and say which core flow it unblocks. Take only the part the core needs.
- **The pilot is the thinnest end-to-end slice of the most important core flow,** not a separate easy flow. It proves the new system can carry the product's value.
- **The first cohort is small, not trivial.** Limit the blast radius by size (one tenant, a few users, a share of traffic), but pick a cohort that really uses the core flow. An idle or test tenant proves nothing about the core.
- **Evidence for importance:** the user's stated value proposition (`intake.md`); README, pricing or marketing text; where data and writes concentrate (largest tables, busiest writers); money, compliance and legal code; the code most other modules depend on; the most-changed areas in git history. Cite it. Where the evidence is thin, say so and ask: the user's view of what is core wins.

## How to ask

- **One decision per question.** Ask with AskUserQuestion when it is available, or as a short numbered list when it is not.
- **Give 2 to 4 options,** with your recommendation first, marked "(Recommended)". Each option says what follows from choosing it: what gets done, what gets skipped, what it costs.
- **Make each question stand on its own.** Name the flow, module or rule it is about, with the evidence (`path:line`) in a line. The user may see only the question.
- **Batch them.** Ask up to 4 related decisions at once, at a natural stopping point rather than one at a time mid-task. Put the decisions that block the next step first.
- **"You decide" is an answer.** Record it as delegated, with the option you chose.
- **No answer means no action.** Don't proceed past a gate without one. Do the work that doesn't depend on it, then ask again.

## Tracking: beads or docs only

beads is optional. `docs/migration/README.md` has a `Tracking:` line, set by `/migration-init`:

- `Tracking: beads` — work items, dependencies and decisions also go into beads under the epic named on the `Epic:` line.
- `Tracking: docs` — nothing is written to beads. The documents carry the state on their own: the decision log, the flows table in the system map, the `Status:` lines of design and migration documents, the slice table and order in `plan.md`, and `traceability.md`. Beads columns and `Beads:` lines say `n/a`.

Every bd step anywhere in this plugin runs only with `Tracking: beads`, `bd` on the PATH and a `.beads/` folder. If the line says beads but `bd` is missing, say so once, carry on docs only for this run, and don't fail. With no `Tracking:` line, treat the project as `Tracking: docs` if `bd` is missing, and as `Tracking: beads` if `bd` and `.beads/` are there. Never install beads or run `bd init` without asking.

## Recording decisions

Prefix new decision questions with [global], [flow] or [flow-NN] using actual IDs. Check untagged historical decisions for applicability. Every answered gate goes into `docs/discovery/decisions.md`, newest last, and into beads when the project tracks in beads (see above; otherwise the Beads column says `n/a`):

```markdown
| ID | Date | Decision | Options considered | Chosen | By | Evidence | Beads |
|----|------|----------|--------------------|--------|----|----------|-------|
| D-001 | 2026-12-17 | Pilot flow | checkout (core); invoicing (core); order-status lookup (supporting) | checkout | user | core value in system-map.md | bd-12 |
```

```bash
bd create --title="Decision: <short question>" --type=decision --parent=<epic> \
  --description="Chosen: <option>. Options: <a>; <b>. By: <user|delegated>. Evidence: <path:line or doc>."
bd close <id> --reason="Decided: <option>"
```

Agents read `decisions.md` before they start, and treat every row as given. A decision is changed only by a new row that says which one it replaces.

## Document status

Design and migration documents (`brief.md`, `journey.md`, `architecture.md`, ADRs, `plan.md`, slice files) start with a status line:

- `Status: proposed` — written by an agent. Nothing that depends on it should be treated as settled.
- `Status: accepted (D-xxx)` — the user accepted it; the decision id says when and what.
- `Status: rejected (D-xxx)` or `Status: superseded by <file>`.

Only the main session sets `accepted`, and only after the user answers. An agent that has to work from a document that isn't accepted says so at the top of its own output and in its reply.

## Agent reports

Every agent ends its reply with this section. The main session turns it into questions.

What goes in it:

- **Only what is still open.** A change that just applies a recorded decision isn't asked again: cite the decision id in the document and leave it out.
- **Group what stands or falls together.** New requirements that only exist because of one option, or keeps that follow from the chosen journey, are one decision ("accept these five as a set"), with the members listed. The user can still split a group.
- **Most blocking first, at most 8.** Anything beyond that goes under "Later decisions" as one line each; the main session asks those in a later round. An agent's "always include" list names what must appear in one of the two sections; this cap decides which.
- **Tag the scope.** Start each with `[<flow>]` or `[global]`, so a decision that binds every flow is visible as such.
- **Facts are not decisions.** Things nobody can choose but someone has to know (does the platform support X, how many tenants exist) go under "Facts to confirm", each with who could answer it. The main session asks them alongside the decisions they unblock.
- **Need decided, mechanism not.** If a requirement needs something the constraints leave "Not yet decided" (a notification channel, a queue), name the need, leave the mechanism to the agent that owns it, and don't ask the user to pick a mechanism early.

The form:

```markdown
## Decisions needed

1. **<question>** — blocks: <what cannot proceed without it>
   - Options: <a> (recommended: <why>) / <b> / <c>
   - Evidence: <path:line, doc, or "none found">
```

An agent that met no decision says "Decisions needed: none".

Agents never query the legacy system's data or production systems themselves. When a number would settle a question (a baseline, how many rows break a new rule), they write the read-only query and say who should run it against a copy.
