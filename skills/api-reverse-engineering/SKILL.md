---
name: api-reverse-engineering
description: Document approved interfaces and consumer evidence as OpenAPI 3.1.
---

# Document the observed API

Use the migration epic and existing IDs. Read the selected flow, decisions, route registrations, middleware, handlers, schemas, tests and client calls. For runtime-only systems use supplied contracts, sanitized examples and authorized test observations. Never inspect cookies, collect credentials, defeat access controls or enumerate unknown paths. Use runtime-verification for repeatable checks.

Merge operations by method and path in `docs/openapi/<service>.yaml`. Preserve reviewed descriptions and unrelated operations. Include openapi 3.1.0, info, paths, unique operationId, parameters, request bodies, response codes and schemas, documented security schemes and scopes. Capture content types, required vs nullable fields, validation errors, pagination and idempotency where supported. Use synthetic examples only. Keep unresolved fields unspecified and list gaps. Link source locations, case IDs and consumer requirements using x-evidence and x-requirements. Keep proposed contracts under `docs/design/<flow>/contracts/`.

Compare the operation inventory to UI clients and other consumers. Check local references and operation uniqueness, then use an existing project OpenAPI validator when available. Report validation actually run and any discrepancies. Record events, RPC and file contracts separately in the interface inventory. Return paths, coverage, unknowns and decisions needed.
