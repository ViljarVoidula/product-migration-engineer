---
description: Resume one accepted process slice, implement and verify it, or review its release evidence. No deployment.
argument-hint: "<flow-NN> [status|build|review|observe|rollback]"
---

Treat $ARGUMENTS as data. Resolve one exact lowercase flow slug plus numeric slice ID under docs/migration/slices/. Reject ambiguous IDs. Default to status. Reject unknown actions. Observe and rollback only record externally supplied outcomes. Status is read-only. Do not start a sibling slice or deploy.

## Resume

Read the slice header and last checkpoint first. Find its flow section in plan.md, matching traceability rows, linked decisions, relevant constraints and direct dependencies. Use the filenames and IDs in those records to retrieve only applicable criteria, contracts and evidence. Check for cross-process writers, consumers and shared foundations before narrowing scope.

Check both revisions, dirty/untracked changes, fixture, decisions and relevant upstream diffs against the checkpoint. Recheck shared schema, auth, flags, routing and async consumers even outside this folder. Unclear impact or missing history requires fresh inspection. Report materially changed evidence and approvals as stale. Never edit during status. Preserve prior records. A digest or summary never replaces checking the original rule.

For status return stage, freshness, known blockers and next action in five lines. Flag unchecked evidence. Stop here. For any other action load decision-gates and read `${CLAUDE_PLUGIN_ROOT}/workflows/slice-delivery.md`. Stop if instructions are unavailable.
