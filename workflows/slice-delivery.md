## Record release outcomes

Handle these two actions before entry checks. They never deploy, change traffic or run a rollback. Validate release-owner evidence for this exact slice, cohort and deployed build. Keep the prior checkpoint and decision history.

- **rollback** — Record a reported rollback even when approvals or checks have expired. Mark this slice held, link the incident, reconciliation of post-cutover writes and recovery owner. Flag transitive dependents as blocked in the plan, and in beads when the project tracks there. Never mark them safe until independently rechecked.
- **observe** — Require a passing review on this build, owner approval, actual rollout times, completed observation window, thresholds versus measured outcomes, side-effect and reconciliation checks and no unresolved blockers. Missing evidence leaves the slice pending. Record observed only on success, then close the matching slice issue if the project tracks in beads. Do not close the process if another cohort, consumer or retirement check remains.

For either action update the checkpoint and traceability, then stop.

## Entry checks

Require accepted journey, architecture, process plan section and slice with valid decision IDs, owner, tested outcome defined by REQ and criterion IDs, approved case inventory, source of truth, rollback for writes and satisfied prerequisites. Check actual prerequisite outcomes including cross-flow dependencies and cycles. A closed planning ticket is insufficient. Stop on unmet entry checks and report holds with pointers. Keep provisional thresholds as release blockers. Scope changes go back to planning.

## Build

Only for an explicit build request, confirm target path and scope under decision-gates. Work in the target only. First reproduce the legacy outcome with characterization tests and synthetic fixtures. Separate approved changes. Implement one vertical outcome behind a default-off switch. Cover error, denied, tenant isolation, retry, duplicate delivery, concurrency and recovery paths where applicable. Include telemetry and reversible schema expansion. Never run real migrations or trigger external effects. Run relevant project tests and affected consumer regressions. For writes, test reconciliation, replay, partial failures and rollback preserving new writes in isolation. Record actual commands and failures. Missing environment means untested. Stop at review.

## Review

Follow runtime-verification for this slice using the accepted inventory and its recorded digest. Compare against pinned legacy evidence, inspect the target diff and use the skill’s single independent evidence-verifier review for the slice including all roles. Check end-to-end outcomes beyond smoke tests, performance against agreed targets, data drift, operational alerts and rollback rehearsal. Require evidence or a justified N/A per criterion. Hold on missing, stale, failed, incompatible or provisional evidence. Report hold or ready for release-owner review. Neither means shipped.

## Checkpoint

After each action update this slice's checkpoint and matching traceability rows. Record stage, source and target revisions including dirty state, decision IDs, case and evidence paths, blockers and next action in at most eight lines. Keep detailed evidence separately. Mark observed only after the release owner supplies rollout evidence, completed observation window, reconciliation and outcome measures. On rollback reopen dependent readiness. Recommend the next unblocked slice in this process only, the most important first (critical-path slices before supporting ones), never the quickest. Before retiring a path verify zero remaining consumers across processes, retention and recovery obligations. Close the process only after every disposition and release outcome is accounted for.
