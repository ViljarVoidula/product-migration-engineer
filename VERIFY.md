# Verify a migration flow with Playwright

Use a test tenant and synthetic data on an approved local or staging build. Review routes first. Some applications change state even on GET. Use a disposable environment for those systems.

## One-time setup

From the migration workspace, point PME at a trusted checkout of this plugin. Use Node 20+ and pnpm. The plugin checkout owns the dependencies. The legacy and target applications need no package changes.

```bash
export PME=/absolute/path/to/product-migration-engineer
pnpm --dir "$PME" install --frozen-lockfile
pnpm --dir "$PME" exec playwright install chromium  # skip for API-only use
claude --plugin-dir "$PME" --add-dir /absolute/path/to/legacy
```

For marketplace installs, tell Claude the checkout path if the installed copy lacks dependencies. Run all profile and check commands from the same migration workspace. Keep the same PME variable in your private terminal.

## Choose a login method

- **Public or anonymous** — Use the reserved profile `anonymous`. No setup.
- **Browser, SSO or MFA** — Run the following in your own terminal. Sign in directly in Chromium, return to the application, then press Enter in the terminal. The optional final argument is the login path.

```bash
node "$PME/scripts/verify.js" login https://legacy.example.test reader /login
```

- **API bearer token** — Use this instead for an API token. Paste it at the hidden terminal prompt without the Bearer prefix.

```bash
bash "$PME/scripts/token.sh" https://api.example.test api-reader
```

Give Claude only the origin and profile alias. Use a separate alias per role. Repeating setup replaces that profile. Use the exact origin without a trailing slash. HTTP is allowed only on localhost, 127.0.0.1 and [::1]. For separate UI and API origins, configure each independently.

Profiles are scoped by working directory, origin and alias. The runner stores reusable session material in plaintext under `~/.migration-sessions/` with owner-only file permissions on Unix. This is outside the project in a typical checkout. Other processes running as you can read it. Use short-lived test accounts, keep debug logging off and never paste state into chat or tickets. Browser profiles replay cookies and app local storage/IndexedDB. Direct API checks reuse cookies only, or an explicit bearer profile. SessionStorage-only apps need a dedicated login fixture. Sign in again when the session expires.

## Run in Claude Code

```text
/product-migration-engineer:discover /absolute/path/to/legacy
/product-migration-engineer:verify-flow order-status legacy reader
/product-migration-engineer:verify-flow order-status target reader
```

Discovery prepares cases even without a running system. On reruns the command checks the selected environment and compares documented outcomes using shared case IDs. Provide the origin and approved paths when asked. Always include a protected positive control for authenticated profiles.

## Run directly

Example `docs/verification/order-status/legacy-reader.json` for a single origin. Replace the illustrative paths and expected values with reviewed fixtures. Remove the UI case for an API-only service.

```json
[
  {"id":"REQ-001-api","kind":"api","path":"/api/orders/demo","status":200,"json":{"order.status":"paid"}},
  {"id":"REQ-001-ui","kind":"ui","path":"/orders/demo","visible":"[data-testid=order-status]","text":"Paid"}
]
```

```bash
node "$PME/scripts/verify.js" run https://legacy.example.test reader docs/verification/order-status/legacy-reader.json
node "$PME/scripts/verify.js" clear https://legacy.example.test reader
```

Clear deletes the local profile. Revoke active sessions separately with the provider. Run `pnpm --dir "$PME" test` to exercise the runner against a temporary loopback fixture.

## What results mean

- API checks issue GET without following redirects. Optional JSON assertions compare exact scalar values using dot-separated keys or array indexes. Use a separate anonymous case for expected 401/403 responses.
- UI checks open a fresh Chromium context per case, require a successful response at the expected URL, wait for a visible locator and optionally check its text. They restrict routed requests to same-origin GET/HEAD, disable service workers and close routed WebSockets. Third-party assets, redirects, GraphQL POST or live updates can prevent verification. These controls are not a network sandbox.
- Standard output contains case IDs, kinds and results. Exit codes are 0 for pass, 1 for failed checks and 2 for setup/input failures. A 401 or login redirect can indicate stale authentication. Verify role and fixture before classifying a regression.
- Use separate isolated integration tests for writes, multistep interactions, asynchronous outcomes, accessibility and load. A smoke check alone cannot establish release readiness.

## Compare a slice

For each role, select the reviewed case IDs from the accepted slice before testing. Include a protected control for authenticated roles. Keep the same alias across origins. Capture each attempt in a new directory. For example, from the migration workspace with the two reviewed case files already prepared, use Bash to prevent replacing a previous run.

```bash
(
  set -C
  node "$PME/scripts/verify.js" run https://legacy.example.test reader old.json order-status-01 legacy v1 demo > old.jsonl
  node "$PME/scripts/verify.js" run https://target.example.test reader new.json order-status-01 target v2 demo > new.jsonl
  node "$PME/scripts/compare.js" old.jsonl new.jsonl order-status-01 reader demo v1 v2 REQ-001-api REQ-001-ui
)
```

Check each command's exit status. Comparison returns 0 for matching passed checks, 1 for missing, failed or changed checks and 2 for invalid evidence. It prints differences and a count. Even when both tests pass, changing the expected status, JSON assertions, UI text, route or locator requires review. Link intentional differences to their decisions and replacement tests. Never edit a result to turn it green.

The build and fixture labels are supplied by the operator. Verify actual deployed versions, feature flags, role permissions, fixture contents and the complete case list separately. The comparison cannot detect the same omission from both case lists and the planned IDs. Independently check coverage against every acceptance criterion. Do not mix partial results from different runs.
