---
name: decision-gates
description: Use when running migration or product discovery work (the codebase-mapper and flow-extractor agents, /discover, /migration-init, and later design and migration planning) so the user sets the plan and confirms key decisions before work depends on them. Defines when to stop and ask, how to ask, and how to record the answer.
---

# Decision gates

Migration and product discovery is the user's call at every turn that matters: what to migrate, in what order, what the old system's odd behaviour means, and what to keep. The agents gather evidence and propose; the user decides; the decision is written down.

Subagents cannot talk to the user. They run to the end and return a report. So the main session owns every conversation with the user: it asks before it sends an agent, and it reads each agent's "Decisions needed" section and asks the user before acting on it.

## When to stop and ask

Ask before any of these, and never act on your own guess:

| Gate | Example |
|---|---|
| **Plan** | Before work starts: the scope, the order, and what is out of scope. |
| **Scope** | Which repositories, modules or environments to examine, and which to leave alone. |
| **Priority** | Which flow to trace first, which slice to migrate first. |
| **Meaning** | An inferred rule, a conflict between code and documents, or behaviour the code doesn't settle. |
| **Keep or change** | An oddity or likely bug in the old system: carry it over, fix it, or drop it. |
| **Target** | Anything in or not yet in `docs/design/constraints.md`. |
| **Irreversible or costly** | Anything outward-facing, expensive to undo, or touching production. |

Don't ask about things that are evidence rather than choices (what the code does), or reversible mechanics with an obvious default (file names, the order of sections). Pick, and mention it in one line.

## How to ask

- **One decision per question.** Ask with AskUserQuestion when it is available, or as a short numbered list when it is not.
- **Give 2 to 4 options,** with your recommendation first, marked "(Recommended)". Each option says what follows from choosing it: what gets done, what gets skipped, what it costs.
- **Make each question stand on its own.** Name the flow, module or rule it is about, with the evidence (`path:line`) in a line. The user may see only the question.
- **Batch them.** Ask up to 4 related decisions at once, at a natural stopping point rather than one at a time mid-task. Put the decisions that block the next step first.
- **"You decide" is an answer.** Record it as delegated, with the option you chose.
- **No answer means no action.** Don't proceed past a gate without one. Do the work that doesn't depend on it, then ask again.

## Recording decisions

Every answered gate goes into `docs/discovery/decisions.md`, newest last, and into beads when the project uses it:

```markdown
| ID | Date | Decision | Options considered | Chosen | By | Evidence | Beads |
|----|------|----------|--------------------|--------|----|----------|-------|
| D-001 | 2026-12-17 | Pilot flow | order-status lookup; checkout; invoicing | order-status lookup | user | flows ranked in system-map.md | bd-12 |
```

```bash
bd create --title="Decision: <short question>" --type=decision --parent=<epic> \
  --description="Chosen: <option>. Options: <a>; <b>. By: <user|delegated>. Evidence: <path:line or doc>."
bd close <id> --reason="Decided: <option>"
```

Agents read `decisions.md` before they start, and treat every row as given. A decision is changed only by a new row that says which one it replaces.

## Agent reports

Every discovery agent ends its reply with this section. The main session turns it into questions:

```markdown
## Decisions needed

1. **<question>** — blocks: <what cannot proceed without it>
   - Options: <a> (recommended: <why>) / <b> / <c>
   - Evidence: <path:line, doc, or "none found">
```

An agent that met no decision says "Decisions needed: none".
