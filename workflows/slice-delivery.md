## Entry checks

Require accepted journey, architecture, process plan section and slice with valid decision IDs, owner, tested outcome defined by REQ and criterion IDs, approved case inventory, source of truth, rollback for writes and satisfied prerequisites. Check actual prerequisite outcomes including cross-flow dependencies and cycles. A closed planning ticket is insufficient. Report holds with pointers. Keep provisional thresholds as release blockers. Scope changes go back to planning.

## Build

Only for an explicit build request, confirm target path and scope under decision-gates. Work in the target only. First reproduce the legacy outcome with characterization tests and synthetic fixtures. Separate approved changes. Implement one vertical outcome behind a default-off switch. Cover error, denied, tenant isolation, retry, duplicate delivery, concurrency and recovery paths where applicable. Include telemetry and reversible schema expansion. Never run real migrations or trigger external effects. Run relevant project tests and affected consumer regressions. For writes, test reconciliation, replay, partial failures and rollback preserving new writes in isolation. Record actual commands and failures. Missing environment means untested. Stop at review.

## Review

Follow runtime-verification for this slice. Compare against pinned legacy evidence, inspect the target diff and run independent evidence-verifier once for the slice including all roles. Check end-to-end outcomes beyond smoke tests, performance against agreed targets, data drift, operational alerts and rollback rehearsal. Require evidence or a justified N/A per criterion. Hold on missing, stale, failed, incompatible or provisional evidence. Report hold or ready for release-owner review. Neither means shipped.

## Checkpoint

After build or review update only this slice's checkpoint and matching traceability rows. Record stage, source and target revisions including dirty state, decision IDs, case and evidence paths, blockers and next action in at most eight lines. Keep detailed evidence separately. Mark observed only after the release owner supplies rollout evidence, completed observation window, reconciliation and outcome measures. On rollback reopen dependent readiness. Recommend the next unblocked slice in this process only. Before retiring a path verify zero remaining consumers across processes, retention and recovery obligations. Close the process only after every disposition and release outcome is accounted for.
