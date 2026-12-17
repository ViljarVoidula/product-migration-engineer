---
description: Plan reversible slices for one designed process, and track accepted slices in beads when the project uses it.
argument-hint: "<flow> [legacy path] [new codebase path]"
---

Plan the migration of the flow named in: $ARGUMENTS

Load the `decision-gates` skill first and follow it throughout. You run in the main session and own every conversation with the user. The agent you start can't ask anything. It returns a report ending in "Decisions needed", which you turn into questions.

## 0. Preflight

Read the current evidence summary and `docs/discovery/reviews/<flow>.md` after resolving the flow. Require case IDs in slice acceptance criteria and traceability. Schedule /verify-flow against the target before cutover. Keep unresolved critical runtime gaps as release blockers.

Resolve the flow, the legacy path and the new codebase the same way `/design` does:

- the flow from the arguments, matched against `docs/design/*/`;
- the legacy path from the arguments or the `Legacy root:` line in `docs/discovery/system-map.md`;
- the new codebase from the arguments, a `go.mod` nearby, or by asking.

Read `docs/design/constraints.md`, `docs/discovery/decisions.md`, `docs/migration/README.md` (for the epic id), and the flow's `journey.md` and `architecture.md`. Then check readiness:

- **`journey.md` or `architecture.md` is missing:** stop and suggest `/design <flow>`.
- **Either one isn't accepted:** say which one, and return to `/design` and stop.
- **A plan already exists for this flow:** say which slices exist, their status, and their beads ids. Resume the next selected slice from the existing order. Reopen only affected plan sections. Slices that already have beads ids keep them.

## 1. Gate: release constraints

Unless `docs/migration/release.md` already answers them, ask in one batch:

- **Owners:** who owns the product, the engineering, and the release (the person who sets stop thresholds and approves each step).
- **Routing tools available:** gateway or reverse proxy, a feature-flag service, DNS, a client release, or none.
- **Downtime:** whether any downtime is acceptable, and the release windows and freeze periods.
- **Data obligations:** retention, audit, and anything that must never be lost or duplicated, such as payments, legal records or messages to customers.

Write the answers to `docs/migration/release.md` and record them as decisions.

## 2. Gate: the planning plan

In a few lines, say what the migration-planner will produce and the decisions you expect to come back with. Ask the user to confirm, and record the answer.

## 3. Plan

Run the `migration-planner` agent with the flow name, the legacy path and the new codebase path. When it returns, show:

- the strategy and the routing seam it found, with `path:line`;
- the slices in order, with their sizes;
- the consumers and side effects that need care;
- any slice that can't be rolled back cleanly.

## 4. Gate: migration decisions

Ask, in batches of up to 4, only unresolved decisions for the selected slice and shared strategy:

1. **Routing approach and seam.**
2. **The active slice.**
3. **Source of truth per phase,** and the sync method.
4. **Rollback for writes made after cutover:** sync back to the legacy system, a forward-fix-only window, or hold writes. Mark this question **Irreversible or costly**.
5. **Stop thresholds and observation windows.** These are the release owner's call. If they are someone other than the user, record the user's answer as provisional until the release owner confirms.
6. **Owner for the active slice.**
7. **Slice boundaries:** any slice the user wants merged, split or reordered.

Before acceptance, save the reviewed legacy cases under `docs/verification/<flow>/<flow-NN>/inventory.json` using the groups format in VERIFY.md. Include each role/fixture, stable case IDs and protected controls. Review against all criteria, including negative paths. Record SHA-256 of that file in the accepted slice with the decision ID. Reapproval is required if the digest changes. For a process with no applicable HTTP or UI, document why and require equivalent isolated test evidence instead.

Then apply the answers. Put the decision ids into `plan.md` and the slice files. If boundaries changed, refresh affected dependencies and details before confirmation. Require explicit acceptance of the flow section and detailed active slice including case IDs per role. Set `Status: accepted (D-xxx)` only on confirmed items. Leave future rows proposed. Provisional decisions cannot authorize release.

## 5. Track (beads)

Skip this step if `docs/migration/README.md` says `Tracking: docs`, `bd` isn't on the PATH, or there's no epic; say which, and set each slice's `Beads:` line to `n/a`. The slice table and order in `plan.md` then track the work. Otherwise show the issues you will create, and ask before you create them.

1. **Flow epic.** Unless `bd list --all --parent <epic> --title-contains "Migrate flow: <flow>" --json` finds an exact title and parent match, create it:
   `bd create --title="Migrate flow: <flow>" --type=epic --priority=1 --parent=<epic> --description="Plan: docs/migration/plan.md. Design: docs/design/<flow>/."`
2. **One task per accepted slice,** reuse the recorded issue ID or match the exact slice ID under its flow epic including closed issues, even when the title has changed:
   `bd create --title="Slice <flow>-<NN>: <title>" --type=task --priority=<1 for the first slice, else 2> --parent=<flow epic> --description="docs/migration/slices/<file>. Outcome: <outcome>. Rollback: <type>."`
3. **Order between slices:** only for existing issues with no such edge, `bd dep add <later slice> --blocked-by <earlier slice>`.
4. **Record the ids.** Write each issue id into the slice file's `Beads:` line.

## 6. Wrap up

Report:

- the plan and slices that were accepted;
- the decisions made, and those still open or provisional;
- the beads issues created;
- the files written.

Recommend the next step: `/slice <flow-NN> build` for the selected accepted slice, the first on the flow's critical path. Ask before starting.
