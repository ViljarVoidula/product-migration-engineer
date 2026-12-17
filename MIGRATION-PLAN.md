# Claude Code migration playbook

Start with one user outcome that has measurable value, known consumers and a reversible routing boundary. For example, migrate order status lookup before changing order writes. Map broadly once, then repeat discovery through rollout for each flow.

## Start a pilot

From the target workspace, load this checkout and give Claude access to the legacy source. Use a read-only snapshot and record its revision. Install Git and beads as described in the [README](README.md).

```sh
claude --plugin-dir /absolute/path/to/product-migration-engineer --add-dir /absolute/path/to/legacy
```

Run `/product-migration-engineer:migration-init <system name>`. Confirm target constraints and identify a product owner, engineering owner and release owner. Run `/product-migration-engineer:discover <legacy-path> [flow]` to begin. For an existing slice use `/product-migration-engineer:slice <flow-NN> status`. The following prompt illustrates the pilot scope.

> Use codebase-mapper on <legacy path>. Rank the candidate flows by user impact, volume, dependencies, risk and ease of rollback. Mark missing evidence. Recommend one pilot and explain the choice. Run flow-extractor for the selected flow only. Report unmapped areas and the three questions most likely to change the design. Stop before redesign.

codebase-mapper, flow-extractor, api-surface-extractor, evidence-verifier, process-designer, solution-architect and migration-planner exist, driven by `/discover`, [`/verify-flow`](VERIFY.md), `/design` and `/plan-migration`. The remaining roles below are **proposed**. Paste their prompts into the main session now or package them as agents for repeat use.

## Build the plugin in three increments

1. **Discovery** — Exercise the contract extractor and evidence verifier. Test on a small fixture containing a UI action, route, permission check, failed validation and queued job. Seed one unsupported requirement and verify that it gets flagged.
2. **Design** — Add product research to the existing design and planning agents. Require a reviewed pilot brief and an architecture decision before generating delivery tasks.
3. **Delivery** — Use `/slice` for implementation and independent evidence review. Exercise the whole loop on the pilot, including a failed rollout rehearsal, before expanding to other flows.

Put each role in `agents/<name>.md` with YAML frontmatter containing `name`, a `description` that states when to use it, and `tools`. Start with Read, Grep and Glob for analysis. Let the main session save returned drafts and update beads. Give the implementer Edit, Write and Bash for target code and local tests only. Enforce legacy read-only access outside the prompts.

Keep orchestration in the main session. Add a user-invoked `skills/migrate-flow/SKILL.md` with `disable-model-invocation: true`, using this coordinator prompt.

> Take <flow>, <legacy revision>, <target path> and <stage>. Read the epic, system map, constraints and prior decisions. Run the requested stage using the roles below in order. Pass file paths and stable IDs to each role. Save reviewed outputs in the target workspace. Reuse matching issues and IDs on reruns. If evidence changes, flag affected decisions and tests for review. End with artifacts, blockers, owner and next action. Never claim approval, test success or production results without evidence. Never deploy or delete data.

## Role prompts and handoffs

Use this shared instruction for every role.

> Scope work to the selected flow. Separate observed behavior, inferred intent, proposed changes and approved decisions. Cite repository revision and path:line or a dated research source. Keep secrets and personal data out of outputs. Report missing evidence and who can resolve it. Preserve IDs from discovery through release.

### 1. Discover and verify

- **api-surface-extractor** — Trace inbound and outbound HTTP, RPC, events, jobs and file exchanges. Identify callers, owners, schemas, permissions, errors, retries, ordering, idempotency, rate limits and side effects. Write observed HTTP contracts to `docs/openapi/<service>.yaml` and other contracts to `docs/discovery/interfaces/<flow>.md`. Link operations to rule IDs. Mark unknowns. Use source and approved sanitized examples. For runtime-only systems, use the existing API skill only within approved access and use sanitized observations.
- **evidence-verifier** — Independently sample the source and tests, then reconcile every mapped entry point in scope with flows, requirements and contracts. Check alternate roles, flags, failures, async effects and hidden consumers. Record gaps, conflicts and uncovered branches in `docs/discovery/reviews/<flow>.md`. Return blocked if a critical rule or consumer is unknown.

**Exit when** each in-scope behavior has evidence or an explicit unresolved gap, and critical gaps are resolved. A documented legacy rule is a candidate requirement until product review.

### 2. Validate the product and redesign the process

- **product-researcher** — Identify user groups, operators, goals and unmet needs. Compare interviews, support cases and usage data with the code. Where evidence is missing, draft interview questions and an observation plan. Quantify frequency, completion, elapsed time, manual effort and error rates where possible. Write `docs/design/<flow>/brief.md` with outcome, baseline, target, measurement method, scope, exclusions and assumptions.
- **process-designer** — Diagram the current and proposed journeys by actor. Identify waits, duplicate input, handoffs and controls. Compare at least two ways to reduce effort. For each requirement choose keep, change or retire with rationale and owner. Assign IDs to new needs. Sketch key screens, accessibility, empty and error states, manual recovery and exceptions. Link each step to data and contract changes. Write `docs/design/<flow>/journey.md` with Given/When/Then criteria and prototype tasks for representative users.

**Exit when** users or operators have tried the proposed workflow, findings are recorded and the product owner accepts the scope, success measures and intentional behavior changes.

### 3. Choose the architecture and sequence the migration

- **solution-architect** — Read `docs/design/constraints.md`. Estimate peak requests, concurrency, data growth and hotspots with explicit assumptions. Agree latency, availability, recovery and cost targets. Compare a modular application with independently scaled components against those targets and team capacity. Choose the simplest option that meets the evidence. Document boundaries, data ownership, consistency, tenant isolation, failure handling, observability, capacity tests and triggers for scaling in `docs/design/adr/<flow>.md`. Version target contracts separately under `docs/design/<flow>/contracts/`. Explain compatibility for every consumer.
- **migration-planner** — Divide the journey into independently releasable vertical slices. Sequence dependencies in beads under the migration epic. For each slice as it becomes active write `docs/migration/slices/<id>.md` with owner, scope, acceptance tests, routing flag, source of truth per phase, schema expansion, resumable backfill, reconciliation, cutover, rollback and retirement criteria. Explain how writes made after cutover survive rollback. Avoid duplicate external effects during comparison.

**Exit when** engineering confirms the design, each slice has a testable outcome and the first slice can be reverted safely.

### 4. Implement, verify and release one slice

- **slice-implementer** — Work only in the target project on one ready slice. Write characterization tests from sanitized examples, then implement the smallest end-to-end change behind a disabled flag. Include compatibility adapters, migrations, telemetry and a runbook. Run relevant local tests. Report exact commands, results, remaining risks and links to changed files.
- **release-reviewer** — Independently compare the diff to requirements and approved deviations. Check contract, permissions, accessibility, integration, end-to-end, concurrency, load, failure recovery and data reconciliation results. Require rollback rehearsal evidence. Record pass, fail or untested per criterion in `docs/migration/slices/<id>-review.md`. Recommend hold or proceed with reasons.

**Release owner** sets numeric stop thresholds, observation windows and cohorts before rollout. Compare safe shadow reads, then enable a small cohort and expand only while business outcomes, errors, latency and data checks meet targets. On breach, pause, restore routing and reconcile writes per runbook. After the agreed stability window, verify zero remaining consumers, retention obligations and recovery readiness before retiring the old path. Record actual outcomes and update the next slice.

## Reusable skills to add

| Skill | Reusable output |
|---|---|
| `contract-audit` | Operation inventory, schema validation, consumer compatibility diff and sanitized fixtures |
| `product-validation` | Interview guide, journey comparison, usability test and outcome scorecard |
| `capacity-review` | Workload assumptions, alternatives, benchmark plan and measured limits |
| `slice-readiness` | Acceptance matrix, reconciliation checks, rollout thresholds and rollback drill |

Maintain one row per requirement in `docs/migration/traceability.md` throughout the loop.

```text
Flow | Rule / source | REQ | Decision / owner | Target step | Contract | Slice | Test / result | Release / outcome
```

A retired requirement still needs an approved decision and consumer impact check. Close the slice only after recording the measured result.

Claude Code references: [Loading plugins](https://code.claude.com/docs/en/plugins/overview), [subagents](https://code.claude.com/docs/en/sub-agents), [skills](https://code.claude.com/docs/en/skills).
