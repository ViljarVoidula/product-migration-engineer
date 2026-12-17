---
description: Initialize migration docs, constraints and Git, and optionally beads for tracking.
argument-hint: "[legacy system name]"
---

Set up this project for a legacy migration. The legacy system's name is: $ARGUMENTS (if empty, ask for it before step 4).

Load the `decision-gates` skill and follow it.

First, check what already exists (git, `.beads/`, `docs/`) and show the user the plan: what each step below will create and what it will keep. Ask them to confirm it before you change anything. Then do the steps in order and report what each one did. Do not overwrite a file that already exists: say it was kept.

1. **Git.** If this folder is not inside a git repository, run `git init`.
2. **Tracking (beads is optional).** Check `bd --version`. If absent from PATH check the Go bin directory (typically `$HOME/go/bin/bd`) and use the same verified executable throughout. Then ask how to track the work, unless `docs/migration/README.md` already has a `Tracking:` line:
   - **`bd` found:** track in beads as well as the documents (recommended), or documents only.
   - **`bd` missing:** documents only (recommended; nothing else to install, and beads can be added later by running this command again), or stop here to install beads first (point to "Installing beads" in the plugin's README).

   With beads chosen and no `.beads/` folder here, run `bd init`. Write the answer into `docs/migration/README.md` as `Tracking: beads` or `Tracking: docs`, following "Tracking: beads or docs only" in the `decision-gates` skill, and record it as a decision.
3. **Folders.** Create `docs/discovery/flows/`, `docs/discovery/interfaces/`, `docs/discovery/reviews/`, `docs/verification/`, `docs/openapi/`, `docs/design/adr/` and `docs/migration/slices/` if they are missing (`/design` adds `docs/design/<flow>/` per flow). Create `docs/discovery/decisions.md` with the decision log's header row from the `decision-gates` skill, and record each choice made during this command in it (the target stack is the first).
4. **Constraints.** If `docs/design/constraints.md` does not exist, show the user the default stack below, ask whether this project changes any of it, and write the file in this form with their answers:

   ```markdown
   # Target system constraints

   Fixed decisions for the new system. Design and migration agents read this file first and treat every line as given.

   | Area                     | Decision   | Decided |
   |--------------------------|------------|---------|
   | Language                 | Go         | <today> |
   | Database                 | PostgreSQL | <today> |
   | HTTP framework           | Gin        | <today> |
   | Static queries           | sqlc (SQL in `.sql` files, Go generated from it) | <today> |
   | Dynamic queries, scanning | sqlx (filters, sorting and search built at runtime) | <today> |

   ## Rules that follow from the stack

   - Data access goes through sqlc by default. Use sqlx only where a query's shape is decided at runtime, and say so in a comment.
   - No ORM. The schema is owned by SQL migrations, and sqlc reads the same schema.
   - Gin handlers stay thin: bind and validate the request, call a service, map the result to a response.

   ## Not yet decided

   - Hosting and deployment
   - Migration tool for the schema
   - API style beyond Gin's HTTP (gRPC or not)
   - Messaging and background jobs
   - Auth provider
   ```

5. **Epic** (only with `Tracking: beads`; otherwise write `Epic: n/a`). Reuse the recorded epic ID if valid. Otherwise search `bd list --all --type=epic --json` by exact system title. Resolve ambiguity or a closed match before proceeding. If none matches, create one:
   `bd create --title="Migrate <legacy system name>" --type=epic --priority=1 --description="Discover, redesign and migrate <legacy system name> step by step. Discovery output: docs/discovery/. Design: docs/design/. Migration slices: docs/migration/slices/."`
   For both new and existing epics ensure the id is present in `docs/migration/README.md` as `Epic: <id>`.
6. **Summary.** Tell the user what was created, and the order of work from here: `/discover <path to the legacy code>` (which agrees a discovery plan before any mapping starts), then `/design <flow>` and `/plan-migration <flow>` for each flow.
