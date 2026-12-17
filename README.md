# product-migration-engineer

A Claude Code plugin for migrating a legacy application to a new system step by step. It maps the old codebase, extracts its business flows, requirements and API surface, redesigns each flow's process and architecture, plans the move in reversible slices, and tracks the work in beads.

For authenticated API and UI checks, follow the [Playwright setup and login guide](VERIFY.md). Sign in privately in Chromium or enter a bearer token in your terminal. Claude gets a profile alias.

## What's in it

| Component | Kind | Does |
|-----------|------|------|
| `/migration-init` | command | Sets a project up: git, the `docs/` folders, the target constraints file, and, if you choose beads tracking, a beads epic for the legacy system |
| `/discover` | command | Runs discovery with you in the loop: asks your goals and scope, agrees a plan, maps the code, selects and traces one process, then asks you to settle each inferred rule, oddity and open question |
| `/slice` | command | Resume one accepted slice, build it in the target or review release evidence |
| `/verify-flow` | command | Runs repeatable API and UI checks against legacy or target builds |
| `runtime-verification` | skill | Prepares Playwright cases and compares sanitized results by requirement |
| `api-surface-extractor` | agent | Maps operations, consumers and UI states to test cases |
| `evidence-verifier` | agent | Reviews coverage, unsupported claims and discrepancies |
| `decision-gates` | skill | When the agents stop to ask you, how they ask (one decision per question, options with a recommendation), and how answers are recorded in `docs/discovery/decisions.md` (and beads, when used) |
| `codebase-mapper` | agent | Inventories the legacy codebase and writes `docs/discovery/system-map.md`, with one beads task per business flow when beads is used |
| `flow-extractor` | agent | Traces flows end to end and writes `docs/discovery/flows/*.md` and `docs/discovery/requirements.md` |
| `/design` | command | Designs one traced flow with you: agrees the product brief, runs the process-designer and asks which journey and which requirement changes you accept, then runs the solution-architect and asks you to settle the architecture option, quality targets, ADRs and breaking contract changes |
| `/plan-migration` | command | Plans one designed flow's migration with you: asks owners and release constraints, runs the migration-planner, asks you to choose the routing seam, first slice, source of truth and rollback approach, then creates the slices as beads issues |
| `process-designer` | agent | Turns a traced flow into a redesigned journey: pain points with evidence, two or more options, keep/change/retire per requirement, Given/When/Then criteria. Writes `docs/design/<flow>/journey.md` |
| `solution-architect` | agent | Designs the flow in the fixed stack: workload estimate, quality targets, options, boundaries, schema and indexes, consistency, tenancy, failure handling, observability, target OpenAPI contract with a compatibility check per consumer, legacy-to-new data mapping. Writes `architecture.md`, `contracts/` and ADRs |
| `migration-planner` | agent | Finds the routing seam and every reader and writer of the flow's data in the legacy code, then cuts the move into releasable slices, each with source of truth per phase, backfill, reconciliation, cutover and rollback. Writes `docs/migration/` |
| `api-reverse-engineering` | skill | Documents an API surface as OpenAPI 3.1 in `docs/openapi/`, including systems you only have running and not as source |

See the [migration playbook](MIGRATION-PLAN.md) for pilot setup, proposed agents, reusable prompts and release criteria.

## You decide, the agents propose

The agents gather evidence and propose; you set the plan and make the key decisions. Subagents can't ask questions themselves, so the main Claude Code session asks you at each gate. That covers the discovery plan, scope, which flow comes first, what an inferred rule means, whether to keep or fix the old system's oddities, which redesigned journey and architecture to adopt, quality targets, and how each slice is routed, cut over and rolled back. Design and migration documents stay `Status: proposed` until you accept them. Each agent ends its report with a "Decisions needed" list, and nothing that depends on an open decision goes ahead without your answer. Every answer is logged in `docs/discovery/decisions.md` (and as a beads `decision` issue when you use beads), and the agents treat it as given from then on.

## Requirements

- **git**, for revisions the agents cite and for beads if you use it.
- **beads (`bd`), optional.** With it, flows, slices and decisions also become issues with dependencies. Without it, everything is tracked in the `docs/` files, which carry status lines, the decision log and the slice order. `/migration-init` asks which you want, and you can add beads later. See [Installing beads](#installing-beads).
- **Node 20+** for runtime checks. Claude Code installs Playwright with the plugin; Chromium is a one-time download for UI or browser login. See [VERIFY.md](VERIFY.md).

## Install

In Claude Code:

```
/plugin marketplace add ViljarVoidula/product-migration-engineer
/plugin install product-migration-engineer@product-migration-engineer
```

or from a shell:

```bash
claude plugin marketplace add ViljarVoidula/product-migration-engineer
claude plugin install product-migration-engineer@product-migration-engineer
```

To get the latest version later:

```bash
claude plugin marketplace update product-migration-engineer
claude plugin update product-migration-engineer@product-migration-engineer
```

then run `/reload-plugins` or start a new session. Each commit on `main` is a new version. To stay on a fixed release instead, add the marketplace with a tag: `ViljarVoidula/product-migration-engineer#<tag>`.

### For a team

Commit this to the migration project's `.claude/settings.json`, so everyone who opens the project is offered the plugin:

```json
{
  "extraKnownMarketplaces": {
    "product-migration-engineer": {
      "source": { "source": "github", "repo": "ViljarVoidula/product-migration-engineer" },
      "autoUpdate": true
    }
  },
  "enabledPlugins": {
    "product-migration-engineer@product-migration-engineer": true
  }
}
```

The marketplace is added once a teammate trusts the folder. Each teammate still installs the plugin once per clone:

```bash
claude plugin install product-migration-engineer@product-migration-engineer --scope project
```

### From a local checkout

To try changes before pushing them, start Claude Code with the checkout loaded directly:

```bash
claude --plugin-dir /path/to/product-migration-engineer
```

Then, in the project that will hold the migration work:

```
/product-migration-engineer:migration-init <legacy system name>
```

and work through the stages, each of which asks you before it acts:

```
/product-migration-engineer:discover <path to the legacy code>
/product-migration-engineer:verify-flow <flow> legacy <profile>
/product-migration-engineer:design <flow>
/product-migration-engineer:plan-migration <flow>
/product-migration-engineer:slice <flow-NN> status
/product-migration-engineer:slice <flow-NN> build
/product-migration-engineer:slice <flow-NN> review
```

Give Claude access to the legacy code, for example by starting it with `--add-dir <legacy path>`. Legacy code stays read-only. Only an explicit slice build edits target code.

## Work one process at a time

For example, select order status, then migrate lookup for one tenant, expand to other tenants and retire the old read path. Keep unrelated processes queued. Check shared writers and consumers throughout. Plan each next slice just before building it. Return to `/plan-migration` after the preceding slice meets its observation criteria. If another process blocks it, record the dependency and agree the order before switching.

In a fresh session use `/product-migration-engineer:slice order-status-01 status`. The checkpoint points to the exact evidence to reopen. Review never deploys. After an external release, use `/product-migration-engineer:slice order-status-01 observe` with release-owner evidence. Use `rollback` to record an actual reversal and block dependent slices. Neither action changes traffic. See [comparison rules](VERIFY.md#compare-a-slice) for what the automated checks cover.

## Installing beads (optional)

```bash
CGO_ENABLED=0 go install github.com/steveyegge/beads/cmd/bd@latest
export PATH="$PATH:$(go env GOPATH)/bin"   # add this line to ~/.bashrc
```

A plain `go install` fails on Linux unless the ICU headers are installed (`libicu-dev`), which is why `CGO_ENABLED=0` is set. The pure-Go build has no embedded database, so `bd init` needs either the `dolt` binary on the PATH (`bd init --proxied-server`) or a full build: `sudo apt install libicu-dev` and then `go install` without `CGO_ENABLED=0`.

## Output layout in a migrated project

```
docs/
  discovery/intake.md              /discover (your goals, must-keep behaviour, scope)
  discovery/decisions.md           global and scoped decisions
  discovery/system-map.md          codebase-mapper
  discovery/flows/<flow>.md        flow-extractor
  discovery/requirements.md        flow-extractor
  discovery/interfaces/<flow>.md    API and UI inventory
  discovery/reviews/<flow>.md       independent coverage review
  verification/<flow>/              Playwright cases and sanitized results
  openapi/<service>.yaml           api-reverse-engineering
  design/constraints.md            /migration-init (fixed target stack: Go, PostgreSQL, Gin, sqlc, sqlx)
  design/<flow>/brief.md           /design (outcome, baseline, target, measures)
  design/<flow>/journey.md         process-designer
  design/<flow>/architecture.md    solution-architect
  design/<flow>/contracts/*.yaml   solution-architect (target OpenAPI 3.1)
  design/adr/NNNN-<slug>.md        solution-architect
  migration/README.md              /migration-init (beads epic id)
  migration/release.md             /plan-migration (owners, routing tools, downtime, data obligations)
  migration/plan.md                migration-planner (strategy, seam, consumers, slice order)
  migration/slices/<flow>-NN-*.md  migration-planner
  migration/traceability.md        migration-planner (rule → REQ → decision → contract → slice → test)
```

## License

MIT. See [LICENSE](LICENSE).
