# AIToolbox product and engineering roadmap

## Product thesis

AIToolbox is a dependable working surface for both people and AI agents. An agent
should discover what is available, understand how and when a utility is safe to
call, perform deterministic work through structured interfaces, inspect evidence,
and pass results back to a person. It should not need to spend model tokens
reinventing basic parsing, conversions, validation, or context preparation.

Keep the existing browser URL and all 129 human utility routes compatible. Add a
new Agent Hub without replacing browser-only workflows or curated resources. The
catalog is not an agent that controls the user's computer; MCP makes the
toolbox's own capabilities discoverable, rather than granting every possible
permission.

## Architecture

```text
Human website                         Agent host
  React/Vite static UI                  MCP client
         |                                 |
         |                          stdio or loopback HTTP
         |                                 |
         +---- shared capability definitions + catalog metadata
                     |                     |
            existing browser tools    official MCP SDK server
            and curated references    bounded deterministic operations
                                          |
                             pure/local helper functions
```

One project and one existing website. No new cloud deployment, billable provider,
database, AI key, identity service or public execution surface is necessary for
the first version.

- `src/data/tools.ts`: human tools and categories, preserved.
- `src/data/resources.ts`, `skills.ts`, `security.ts`: reference catalogs,
  imported directly instead of copied into a second agent database.
- `src/data/agent-capabilities.ts`: machine-readable executable operation catalog,
  used by the MCP server and website.
- `mcp/catalog.ts`: exact local resource IDs, access mode, reference metadata and
  paginated discovery.
- `mcp/operations.ts`, `validation.ts`, `json-tools.ts`: local operation registration,
  bounded inputs/results and transport adapters over shared logic.
- `src/lib/jsonTools.ts`, `structuredData.ts`: pure schema inference, validation,
  structural diff and JSON bounds with focused unit tests; no MCP dependencies.
- `mcp/server.ts`, `stdio.ts`, `http.ts`: official MCP SDK and local transports.
- `mcp/prompts.ts`: reusable agent workflows, not model calls.

The pure operations must remain independent of host internals and transport.
Input schemas, examples and names belong to the shared manifest. Agents can
inspect those definitions even when a human is viewing the public static website.

## Phase 1 — implemented foundation

| Category | What agents can do now |
| --- | --- |
| Structured data | Format, validate, read paths, structurally compare, infer TypeScript/schema, validate a bounded schema subset, convert JSON/YAML/CSV |
| Encoding and integrity | UTF-8 Base64/hex/URI transformations, SHA-256/384/512 digests |
| Text and context | Text statistics, line transforms and diff, code-point chunks, budget estimation, slug |
| Agent safety | Heuristic secret detection and masking; context and structured-output workflows |
| Time and network | Cron validation, UTC timestamp conversion, URL/IP/CIDR/MAC inspection; no network execution |
| Numbers | Exact integer base conversion, Roman numerals, percent calculation |
| Discovery | Search and read every local catalog category; access resource metadata and security checklist |

There are **37 callable MCP operations** and five reusable prompts in this
foundation. Every existing browser utility, curated resource, skill and security
reference is discoverable through MCP, including seasonal resource entries.
Each browser metadata entry indicates whether it has a corresponding executable
operation or remains browser-only. Explicit external reference-only metadata
does not mean the linked service is integrated or available to the agent.

### Acceptance criteria

- Every existing browser tool route still works; no loss of browser utilities.
- Agent Hub reflects the same executable manifest and real resource catalog.
- Actual MCP clients initialize, list, read resources, call tools and request
  prompts via both stdio and loopback Streamable HTTP.
- Every registered operation has one working example, typed arguments, bounded
  inputs/results and stable error types; malformed inputs do not leak snippets.
- External URIs are never used for local file reads or HTTP retrieval. No
  permission, install, model or destructive command execution is exposed.
- Tests and builds run without third-party credentials or paid calls.

## Phase 2 — expand agent-first utility coverage

Prioritize useful deterministic operations rather than inflating the tool count.

1. **Data extraction and normalization:** JSON Pointer updates as a new returned
   value (no file writes), bounded JSONPath subsets, safe structured transformations,
   CSV dialect/options, XML parser with external entities disabled, Unicode
   normalization, schema comparison, redact selected fields.
2. **Code and configuration:** parse/validate config, language-aware static
   formatters, structured OpenAPI and GraphQL schema inspection; no evaluating
   supplied expressions, running shell, package install or executing code.
   A browser-only feature can migrate after extracting a tested pure function.
3. **Software delivery helpers:** compare semantic versions, parse dependency
   manifests, check common config pitfalls, generate a dry-run checklist, verify
   checksums, produce test fixtures and reproducible reports. Inputs are supplied
   strings; no automatic repository mutation or secret scanning of local files.
4. **Agent context and reliability:** opt-in deterministic tokenizer for
   explicitly supported named encodings, safe chunk planning by sections,
   verified source citations and action/approval checkpoint templates.
   Keep model-specific estimates clearly labeled.
5. **Prompt and workflow library:** planning, review, debugging, release checks,
   research/source evaluation and privacy review, with examples and constraints.
   Workflows may propose tool calls, but do not silently perform actions.

Migrate each tool only after tests establish its behavior. Prefer shared pure
implementations so UI and MCP remain consistent, and document deliberate differences
(such as stricter CSV formula escaping and schema-validation limits). Client-specific
visual previews, graphical editors, interactive color pickers, and potentially unsafe
execution workflows should stay browser-only unless a useful bounded representation
can be designed. Do not simply expose arbitrary JavaScript or image manipulation
without a security/size review.

## Phase 3 — local extensibility and interoperability

- Version the capability contract and record deprecation aliases rather than
  silently renaming tools. Add golden fixtures and MCP Inspector/manual-client
  compatibility checks in CI. Add optional client-relevant profiles to avoid
  flooding a model's context with tools it does not need.
- Offer a verified, opt-in install/configuration guide for common MCP-compatible
  hosts and a self-test. Do not auto-install packages or modify another client's
  configuration. Consider a single packaged executable after reproducibility and
  supply-chain checks, not a mutable remote script.
- Evaluate migration to the official MCP v2 SDK and newer stateless protocol
  revisions while keeping existing v1 transport compatibility tested.
- Resource provenance: review official source links, publisher, last verified
  date, availability and licensing. Metadata is not a trust verdict. External
  fetches, if ever added, require approved host allowlists, no ambient credentials,
  bounded content and explicit user intent.

## Phase 4 — optional authenticated remote MCP (future, not enabled)

A public URL would let remote AI hosts call the deterministic tools without
installing a local server. It would also change privacy, abuse, cost and
availability responsibilities. This is **not part of the currently deployed
static site** and must not be exposed by port forwarding the local listener.

Before deployment:

1. Obtain owner approval on deployment target, visibility, credential model and
   spending limit; prefer the existing infrastructure if it can host this safely.
   Do not create a separate project merely for a speculative URL.
2. Choose official SDK HTTP adapter compatible with the deployment runtime and
   pinned protocol revisions. Stateless deterministic handlers are a good fit;
   versioned API, HTTPS, correct Origin/Host checks and server-generated
   connection metadata are required.
3. Add identity/authentication appropriate to MCP: validated tokens/OAuth where
   needed, scoped permissions, no access to user private catalogs by default.
   Separate public metadata from authenticated private input processing; never
   use API keys in URL query parameters or log request bodies.
4. Bound per-user/per-IP and global rates, concurrency, time, request/response
   size, and total usage. No arbitrary tool dispatch, shell, filesystem,
   untrusted network destinations, secrets collection or delegated account actions.
5. Publish a precise privacy statement, retention/no-log policy, security
   incident process, health/readiness, and independent test plan. Review connector
   host tracing and any vendor metrics separately.
6. Validate with real MCP clients, test authentication, replay, malformed
   payload, CORS/Origin rejection, denied URI access, abuse limits and operating
   cost before making it available. Document an immediate disable/rollback path.

The existing `npm run mcp:http` loopback process is an interoperability test and
local-only option, not a production server. Remote auth, shared throttling and
other network boundaries must be designed and approved before a hosted launch.

## Phase 5 — quality and success metrics

- **Correctness:** deterministic golden fixtures, round-trip/data-loss checks,
  structural differences and explicit unsupported cases.
- **Discovery:** all catalog entries carry stable IDs, clear access labels and
  searchable descriptions; no stale claims or fake callable tools.
- **Agent usability:** concise discovery results, examples, standardized
  error handling, and no tool schema/implementation drift. Prefer fewer reliable
  operations over many superficial aliases.
- **Privacy and security:** no secret/request logging, fail-closed limits, external
  references never act as instructions, regression tests for unsafe URI and malformed input.
- **Performance:** catalog remains static and cached by the host; no model spend
  for deterministic transforms; monitor size and execution time in tests.
- **Deployment:** keep incremental commits, reviewed PRs and existing production
  routes stable. Public MCP and paid/external integrations are separate approval
  decisions.

See [MCP setup and operations](MCP.md) and the Agent Hub for the implementation's
current capabilities; roadmap items are not represented as existing features.
