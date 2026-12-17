---
description: Map once, then trace and verify one selected business process.
argument-hint: "[legacy path] [flow]"
---

Resolve the legacy path and optional flow from $ARGUMENTS or the existing map. Ask only for missing inputs.

Load the `decision-gates` skill first and follow it throughout. You run in the main session and own every conversation with the user. The agents you start cannot ask anything; they return reports with a "Decisions needed" section, which you turn into questions.

Before starting, read `docs/design/constraints.md`, `docs/discovery/decisions.md` and `docs/migration/README.md` if they exist. If the project has no `docs/discovery/` folder, suggest `/migration-init` first.

## 1. Intake: the user's plan

Ask, in one batch, what you can't find in the repository:
- **Goal:** why migrate, and what a good outcome looks like (cost, speed, a product change, retiring the old stack).
- **Core value:** what users come for or pay for, and which flows the business can't run a day without. This sets the order of everything that follows.
- **Must-keep behaviour,** known pain points, and the users or systems that depend on the old one.
- **Scope:** which parts are in and which are out, and any deadline or release window.
- **Who decides:** whether the user decides alone or some decisions belong to someone else (product, security, data owner).

Update only changed answers in `docs/discovery/intake.md`.

- **Runtime checks.** Identify available local or staging builds, UI and API origins, test roles and synthetic fixtures. Ask for profile aliases only. Never ask for secrets or log them.

## 2. Gate: the discovery plan

Propose a short plan: what the codebase-mapper will cover, roughly how long, what is out of scope, and what you'll ask about afterwards. Ask the user to confirm it or change it. Record the answer as a decision.

## 3. Map

Reuse a current map. Check tracked and untracked changes since its revision, including new routes, jobs, schemas and shared modules. Refresh affected sections only, retaining the rest. Remap fully if impact is unclear. When needed run the `codebase-mapper` agent with the confirmed scope and the intake's must-keep list. When it returns, show the user a summary: module and entry-point counts, the candidate flows, and what was not examined.

## 4. Gate: which flows, in what order

Rank the candidate flows by importance, following "Importance before ease" in the `decision-gates` skill: core flows first, using the map's core-value section and the intake's core value, then by business impact. Ease and rollback don't move a flow up. Show each flow's tier with the ranking, and ask the user to confirm which flows are core. Ask which single process to trace now unless already selected, recommending the most important core flow first, or an enabling flow only when that core flow depends on it, saying which. Ask the mapper's "Decisions needed" in the same batch. Record the answers.

## 5. Trace

Trace only the selected process with flow-extractor. Queue other candidates. Reuse an up-to-date trace.

## 5a. Verify the observed behavior

For this process follow the runtime-verification skill, including api-surface-extractor and evidence-verifier. Confirm safe routes and test scope before network access. If only source is available, prepare the cases and report the runtime gaps. Include discrepancies in the next gate.

## 6. Gate: meaning and keep-or-change

From each flow report, ask about:
- **Inferred rules** the code doesn't settle: confirm, correct, or leave as an open question.
- **Oddities:** keep as it is, fix in the new system, or drop.
- **Open questions** that block requirements.

Batch up to 4 at a time, the ones that block the most first. Record every answer, and update the flow files and `requirements.md` to match: an inferred rule the user confirmed becomes a confirmed one, and a dropped behaviour is marked as dropped.

## 7. Wrap up

Report what was mapped, traced and decided, what is still open, and the next step you recommend (normally design this process; otherwise trace the next most important core flow, never a peripheral one because it is quick). Ask before starting it.
