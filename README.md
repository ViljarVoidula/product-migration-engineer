# product-migration-engineer

A Claude Code plugin for migrating a legacy application to a new system step by step. It maps the old codebase, extracts its business flows, requirements and API surface, and tracks the work in beads.

## What's in it

| Component | Kind | Does |
|-----------|------|------|
| `/migration-init` | command | Sets a project up: git, beads, the `docs/` folders, the target constraints file, and a beads epic for the legacy system |
| `/discover` | command | Runs discovery with you in the loop: asks your goals and scope, agrees a plan, maps the code, asks which flows to trace, traces them, then asks you to settle each inferred rule, oddity and open question |
| `decision-gates` | skill | When the agents stop to ask you, how they ask (one decision per question, options with a recommendation), and how answers are recorded in `docs/discovery/decisions.md` and beads |
| `codebase-mapper` | agent | Inventories the legacy codebase and writes `docs/discovery/system-map.md`, with one beads task per business flow |
| `flow-extractor` | agent | Traces flows end to end and writes `docs/discovery/flows/*.md` and `docs/discovery/requirements.md` |
| `api-reverse-engineering` | skill | Documents an API surface as OpenAPI 3.1 in `docs/openapi/`, including systems you only have running and not as source |

See the [migration playbook](MIGRATION-PLAN.md) for pilot setup, proposed agents, reusable prompts and release criteria.

## You decide, the agents propose

The agents gather evidence and propose; you set the plan and make the key decisions. Subagents can't ask questions themselves, so the main Claude Code session asks you at each gate. That covers the discovery plan, scope, which flow comes first, what an inferred rule means, and whether to keep or fix the old system's oddities. Each agent ends its report with a "Decisions needed" list, and nothing that depends on an open decision goes ahead without your answer. Every answer is logged in `docs/discovery/decisions.md` (and as a beads `decision` issue), and the agents treat it as given from then on.

## Requirements

- **beads (`bd`)**, the issue tracker the agents write to. See [Installing beads](#installing-beads).
- **git**, since beads keeps its data next to a git repository.
- **Claude in Chrome**, only for the `api-reverse-engineering` skill on a running system.

## Install in a project

In Claude Code, from any project:

```
/plugin marketplace add /home/viljar/Projects/product-migration-engineer
/plugin install product-migration-engineer@product-migration-engineer
```

Once this repository is pushed to a git host, use its URL or `owner/repo` in place of the local path, so other machines and teammates can install it the same way.

Then, in the project that will hold the migration work:

```
/product-migration-engineer:migration-init <legacy system name>
```

and run the `codebase-mapper` agent with the path to the legacy code.

## Installing beads

```bash
CGO_ENABLED=0 go install github.com/steveyegge/beads/cmd/bd@latest
export PATH="$PATH:$(go env GOPATH)/bin"   # add this line to ~/.bashrc
```

A plain `go install` fails on Linux unless the ICU headers are installed (`libicu-dev`), which is why `CGO_ENABLED=0` is set. The pure-Go build has no embedded database, so `bd init` needs either the `dolt` binary on the PATH (`bd init --proxied-server`) or a full build: `sudo apt install libicu-dev` and then `go install` without `CGO_ENABLED=0`.

## Output layout in a migrated project

```
docs/
  discovery/intake.md              /discover (your goals, must-keep behaviour, scope)
  discovery/decisions.md           every decision you made, read by every agent
  discovery/system-map.md          codebase-mapper
  discovery/flows/<flow>.md        flow-extractor
  discovery/requirements.md        flow-extractor
  openapi/<service>.yaml           api-reverse-engineering
  design/constraints.md            /migration-init (fixed target stack: Go, PostgreSQL, Gin, sqlc, sqlx)
  design/adr/                      solution-architect (planned)
  migration/README.md              /migration-init (beads epic id)
  migration/slices/                migration-planner (planned)
```
