---
description: Set up the current project for a legacy migration — git, beads, the docs folders, the target constraints file, and a beads epic for the legacy system.
argument-hint: "[legacy system name]"
---

Set up this project for a legacy migration. The legacy system's name is: $ARGUMENTS (if empty, ask for it before step 4).

Do the steps in order and report what each one did. Do not overwrite a file that already exists: say it was kept.

1. **Git.** If this folder is not inside a git repository, run `git init`.
2. **Beads.** Check `bd --version`. If `bd` is missing, stop and tell the user to install it with `go install github.com/steveyegge/beads/cmd/bd@latest` and make sure Go's bin folder (`go env GOPATH`/bin) is on their PATH. If there is no `.beads/` folder here, run `bd init`.
3. **Folders.** Create `docs/discovery/flows/`, `docs/openapi/`, `docs/design/adr/` and `docs/migration/slices/` if they are missing.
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

5. **Epic.** Unless `bd list` already shows an open epic for this legacy system, create one:
   `bd create --title="Migrate <legacy system name>" --type=epic --priority=1 --description="Discover, redesign and migrate <legacy system name> step by step. Discovery output: docs/discovery/. Design: docs/design/. Migration slices: docs/migration/slices/."`
   and write its id into `docs/migration/README.md` as `Epic: <id>`.
6. **Summary.** Tell the user what was created and that the next step is to run the codebase-mapper agent with the path to the legacy code.
