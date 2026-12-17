# Verify a migration flow with Playwright

Use a test tenant and synthetic data on an approved local or staging build. Review routes first. Some applications change state even on GET. Use a disposable environment for those systems.

## One-time setup

Use Node 20+. The plugin owns its dependencies; the legacy and target applications need no package changes. `PME` below is the plugin's folder.

**Installed from the marketplace.** Claude Code installs the plugin's npm dependencies (Playwright) by itself, from `package-lock.json`. Point `PME` at the installed copy and download the browser once (skip it for API-only checks):

```bash
export PME="$(ls -td ~/.claude/plugins/cache/product-migration-engineer/product-migration-engineer/*/ | head -1)"
npx -y playwright@1.66.0 install chromium
```

**From a local checkout** (to try changes before they are pushed):

```bash
export PME=/absolute/path/to/product-migration-engineer
npm --prefix "$PME" ci --ignore-scripts
npx -y playwright@1.66.0 install chromium
claude --plugin-dir "$PME" --add-dir /absolute/path/to/legacy
```

Keep the browser version the same as the `playwright` version in `package-lock.json`. Run all profile and check commands from the same migration workspace, with the same `PME` in your private terminal.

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

Clear deletes the local profile. Revoke active sessions separately with the provider. Run `npm --prefix "$PME" test` to exercise the runner against a temporary loopback fixture.

## What results mean

- API checks issue GET without following redirects. Optional JSON assertions compare exact scalar values using dot-separated keys or array indexes. Use a separate anonymous case for expected 401/403 responses.
- UI checks open a fresh Chromium context per case, require a successful response at the expected URL, wait for a visible locator and optionally check exact trimmed text. They restrict routed requests to same-origin GET/HEAD, disable service workers and close routed WebSockets. Redirect responses are blocked before following them. Third-party assets, redirects, GraphQL POST or live updates can prevent verification. These controls are not a network sandbox.
- Standard output contains case IDs, kinds and results. Exit codes are 0 for pass, 1 for failed checks and 2 for setup/input failures. A 401 or login redirect can indicate stale authentication. Verify role and fixture before classifying a regression.
- Use separate isolated integration tests for writes, multistep interactions, asynchronous outcomes, accessibility and load. A smoke check alone cannot establish release readiness.

## Compare a slice

Before building a slice, review its inventory against all requirements and acceptance criteria. Store it as `docs/verification/<flow>/<flow-NN>/inventory.json`. Record its SHA-256 and approval decision in the slice document. Check the digest again before running and reviewing. Use a protected positive control with meaningful JSON or UI text for every authenticated group. Keep profile aliases identical across origins.

```json
{
  "slice": "order-status-01",
  "groups": [
    {
      "role": "reader",
      "fixture": "demo",
      "control": "REQ-001-api",
      "cases": [
        {"id":"REQ-001-api","kind":"api","path":"/api/orders/demo","status":200,"json":{"order.status":"paid"}},
        {"id":"REQ-001-ui","kind":"ui","path":"/orders/demo","visible":"[data-testid=order-status]","text":"Paid"}
      ]
    },
    {
      "role": "anonymous",
      "fixture": "demo",
      "cases": [
        {"id":"REQ-002-denied","kind":"api","path":"/api/orders/demo","status":401}
      ]
    }
  ]
}
```

Example from the migration root after login for both origins. Replace example build IDs, hosts, fixture and expected values. Use fresh attempt directories. This example stops on a failed check and retains the output for diagnosis.

```bash
(
  set -eCu
  root=docs/verification/order-status/order-status-01
  plan="$root/inventory.json"
  old="$root/legacy-v1-01"
  new="$root/target-v2-01"
  for role in reader anonymous; do
    mkdir -p "$old/$role/demo" "$new/$role/demo"
    node "$PME/scripts/verify.js" run https://legacy.example.test "$role" "$plan" order-status-01 legacy v1 demo > "$old/$role/demo/run.jsonl"
    node "$PME/scripts/verify.js" run https://target.example.test "$role" "$plan" order-status-01 target v2 demo > "$new/$role/demo/run.jsonl"
  done
  node "$PME/scripts/compare.js" --inventory "$plan" order-status-01 v1 v2 "$old" "$new"
)
```

Comparison returns 0 for matching passed checks, 1 for differences or failed checks and 2 for invalid or missing inputs. It checks all planned groups, compares the baseline against approved assertions and flags changed status, JSON, text, paths or locators. The older positional comparison is a single-role diagnostic only.

For planned changes use a separate reviewed target case array with the same IDs. Preserve the mismatch, link the decision and verify the replacement test. Never edit a result to turn it green. For non-HTTP work document isolated test evidence.

Verify actual deployed versions, feature flags, role permissions, fixture contents and complete scope independently. Build and fixture labels are operator supplied. The inventory cannot detect a requirement omitted before approval. Do not mix partial results from different attempts.
