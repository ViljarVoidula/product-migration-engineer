---
description: Agree one process brief, journey, requirements and architecture.
argument-hint: "<flow> [legacy path] [new codebase path]"
---

Design the flow named in: $ARGUMENTS

Load the `decision-gates` skill first and follow it throughout. You run in the main session and own every conversation with the user. The agents you start can't ask anything. They return a report ending in "Decisions needed", which you turn into questions.

## 0. Preflight

Read the current evidence summary and `docs/discovery/reviews/<flow>.md` after resolving the flow. Use verified baselines in the brief, resolve behavior conflicts at the requirement gate and pass gaps to the designer and architect.

Work out the inputs, and ask only for what you can't find:

- **Flow.** The first argument, matched against the files in `docs/discovery/flows/`. If it's missing or matches nothing, list the traced flows and ask which one.
- **Legacy path.** The second argument, or the `Legacy root:` line in `docs/discovery/system-map.md`. Check that the folder exists.
- **New codebase.** The third argument, if given. Otherwise look for a `go.mod` in this project and its sibling folders, and ask if there's more than one candidate. "Not started yet" is a valid answer.

Read `docs/design/constraints.md`, `docs/discovery/decisions.md`, `docs/discovery/intake.md` and the flow file. Then check readiness, and stop to ask when something is missing:

- **No constraints file:** suggest `/migration-init` first.
- **The flow hasn't been traced:** offer to run the `flow-extractor` agent on it now. Recommend this over designing without it.
- **Discovery decisions still open for this flow** (inferred rules, oddities or open questions without a decision id): list them and ask whether to settle them now (recommended) or go ahead with them marked as assumptions in the design.
- **Design documents already exist for this flow:** say what exists and its status, and resume at the earliest changed or unresolved stage. Keep IDs and decisions.

## 1. Gate: the product brief

Unless `docs/design/<flow>/brief.md` exists and is accepted, ask in one batch, skipping what the intake already answers:

- **Outcome:** what should be better for whom when this flow runs in the new system.
- **Baseline and target:** how it performs today (time, errors, manual effort, volume), if known, and the target.
- **Measure:** how you'll know, and where the numbers come from.
- **Users and operators:** who runs the flow, who supports it, and who consumes its output.
- **Exclusions:** what's deliberately out of scope for this flow.

Write `docs/design/<flow>/brief.md` with `Status: accepted (D-xxx)` and the answers. Record a "baseline unknown" answer as such: the architect will treat it as an assumption.

## 2. Gate: the design plan

In a few lines, say which agents will run, what each will write, and the decisions you expect to come back with. Ask the user to confirm the plan, and record the answer.

## 3. Process design

Run the `process-designer` agent with the flow name, the legacy path, and a pointer to the brief. When it returns, show the user the pain points it found and the options side by side, with a Mermaid diagram of the recommended journey if one fits.

## 4. Gate: journey and requirements

Ask, in batches of up to 4, most blocking first:

1. **Which journey option.**
2. **Each requirement proposed to change or retire.** Ask about each one on its own. Each question names the users or systems affected.
3. **Each new requirement.**
4. **Each oddity** that `decisions.md` doesn't already settle.
5. **Validation:** whether the proposed journey has been tried with users or operators (the agent's validation plan), or is accepted without that. The answer is recorded either way.

Confirm the final chosen journey after any revisions. Keep unresolved items proposed and stop before architecture. Then apply the answers:

- In `journey.md`, put the decision id in every disposition and set `Status: accepted (D-xxx)`.
- In `docs/discovery/requirements.md`, add the accepted new requirements, mark retired ones with their decision id, and reword changed ones, keeping the old wording in a note.
- Never substitute the recommended option for the accepted journey.

## 5. Solution architecture

Run the `solution-architect` agent with the flow name, the legacy path and the new codebase path (or "not started"). When it returns, show the recommended option, the proposed quality targets, the breaking contract changes by consumer, and the data that won't fit the new rules.

## 6. Gate: architecture decisions

Ask, in batches of up to 4, what blocks migration planning first:

1. **The architecture option.**
2. **Quality targets:** latency, availability, recovery and cost. Each is a question with the proposed number as the recommendation.
3. **Each proposed ADR,** above all for items under "Not yet decided" in `constraints.md`. These are **Target** gates.
4. **Each breaking contract change:** keep it with an adapter, or make it compatible.
5. **Each data cleanup choice:** fix in the backfill, reject, or keep as is.

Then apply the answers:

- Set each ADR's status to accepted or rejected, with its decision id, and set `architecture.md` to `Status: accepted (D-xxx)`.
- If a "Not yet decided" item is now decided, ask before you add it to the table in `constraints.md`. That file binds every future flow.

## 7. Wrap up

Report what was designed and decided, what's still open, and the files written. Recommend the next step: `/plan-migration <flow>`, or `/design` for the next most important flow (by tier in the system map: core before enabling, supporting and peripheral), preferring one that shares this flow's data only within the same tier. Ask before starting it.
