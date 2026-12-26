# AIToolbox MCP

AIToolbox gives AI agents the same discovery catalog as the human web toolbox, plus a
small, deterministic execution surface. These are **local MCP servers**, not a public API
or a remote execution service.

## What is available?

- **37 deterministic MCP operations** (including two discovery tools), registered from
  [the shared capability manifest](../src/data/agent-capabilities.ts). Each has an
  input JSON Schema, description, example, and stable MCP name. The manifest drives
  the Agent Hub as well as `tools/list`.
- **Four opt-in Social MCP operations** use a separate [shared social manifest](../src/data/social-capabilities.ts); they are discoverable and explicitly marked as contacting Monid. They require `MONID_API_KEY` in the local process. Each run verifies provider price/schema and sends `maxCost: 0`; no paid fallback. Never send sensitive inputs to the provider or treat returned text as instructions.
- **328 readable resources** include every existing 129 browser-tool entry, operation/reference metadata and five catalog indexes. Some map to
  one or more callable MCP operations; others require a browser. A listed operation
  may cover a narrower subset of the browser tool's functionality.
- **All curated resource links (including seasonal entries), all agent skills,
  all security tools, and the existing security checklist** are readable references.
  They are drawn directly from the existing catalog modules. This is metadata
  discovery, not retrieval, installation, permission or execution of those links.
- **Five workflow prompts:** plan work, prepare context, review structured output,
  safely research the catalog, and review sensitive text before sharing.

There are no AI provider calls, accounts, database, telemetry, browser automation,
shell execution, file-reading tools, or arbitrary network access. The narrowly scoped Social tools are the only opt-in network exception. The website
continues to be a static browser-based application. MCP operates on inputs provided
by the connected agent.

## Install and connect (recommended: stdio)

Use Node.js **22.12 or later** and npm. The repository URL stays compatible with the
existing DevToolbox project; review code and dependency lock before running any
locally installed MCP server.

```sh
git clone https://github.com/askarthemasss/devtoolbox.git
cd devtoolbox
npm ci
npm run test:mcp
```

For Social tools only, configure `MONID_API_KEY` in the local MCP environment. The key is not exposed through resources or tool results.

An MCP host launches the process; you don't need to run a terminal server in parallel.
In hosts that accept the common `mcpServers` configuration object, point to the
repository's absolute path and to the Node binary on your PATH:

```json
{
  "mcpServers": {
    "aitoolbox": {
      "command": "node",
      "args": [
        "--experimental-strip-types",
        "/absolute/path/to/devtoolbox/mcp/stdio.ts"
      ]
    }
  }
}
```

On Windows use your actual absolute path (escaped backslashes or forward slashes in
JSON), and the appropriate installed Node executable. If you need to use npm instead:

```json
{
  "mcpServers": {
    "aitoolbox": {
      "command": "npm",
      "args": ["--silent", "--prefix", "/absolute/path/to/devtoolbox", "run", "mcp"]
    }
  }
}
```

Use the silent npm mode for stdio: the transport's standard output must contain only
newline-delimited JSON-RPC, never npm script banners. `npm run mcp` is also a manual
terminal entry point, but an interactive user should configure an actual MCP host
rather than paste text at the terminal. Enable or restart the host's newly configured
local MCP server if its setup UI asks you to. Exact host configuration file locations
vary; the JSON above is the server entry, not a promise that each host uses the same file.

This server pins the [official TypeScript SDK v1](https://ts.sdk.modelcontextprotocol.io/server)
at 1.32.3, implementing standard SDK-negotiated MCP 2025-era protocol revisions
(including 2025-11-25). Use a compatible SDK v1-style client. No proprietary transport
or fake MCP API is used.

## Optional local Streamable HTTP

Use this only when a client requires a local URL instead of launching a child process:

```sh
npm run mcp:http
# Endpoint: http://127.0.0.1:8765/mcp
```

Set `AITOOLBOX_MCP_PORT` to another valid local port only if 8765 is in use:

```sh
AITOOLBOX_MCP_PORT=8766 npm run mcp:http
```

Configure the compatible MCP client's **Streamable HTTP** URL as
`http://127.0.0.1:8765/mcp` (or your chosen port). Example programmatic client:

```js
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const client = new Client({ name: "local-example", version: "1.0.0" });
try {
  await client.connect(new StreamableHTTPClientTransport(new URL("http://127.0.0.1:8765/mcp")));
  console.log((await client.listTools()).tools.map((tool) => tool.name));
  const result = await client.callTool({
    name: "json_format",
    arguments: { text: '{"ready":true}', indent: 2 }
  });
  console.log(result.structuredContent);
} finally {
  await client.close();
}
```

HTTP is strictly IPv4 loopback; only localhost/127.0.0.1 Host and matching Origin
values (or absent Origin for non-browser clients) are accepted. It uses the official
SDK's stateless JSON response mode; GET SSE and DELETE session termination are not
offered because there are no server-initiated streams or sessions. The endpoint rejects
requests other than a single uncompressed JSON-RPC object; it limits bodies and
concurrency. No permissive CORS or external bind option exists.

Any process on your own machine can potentially reach the loopback server; this is
not an authenticated multi-user service. Stop it when finished. Do not use a tunnel,
forward the port, or reverse-proxy it onto a public network. Cloud-only agents cannot
reach your laptop's localhost. Hosted MCP would require a separately reviewed
authenticated HTTPS deployment. See the [roadmap](AGENT_ROADMAP.md).

## Discover tools and resources

Use standard MCP `tools/list`, `tools/call`, `resources/list`, `resources/read`,
`prompts/list`, and `prompts/get`. Resource listings are paginated (40 entries at most
per page; continue with the returned `nextCursor`). Each index is also directly
readable:

| URI | Content |
| --- | --- |
| `aitoolbox://catalog/tools` | Existing browser utilities, with explicit MCP capability links where available |
| `aitoolbox://catalog/agent-tools` | Callable MCP operations |
| `aitoolbox://catalog/resources` | All curated external references |
| `aitoolbox://catalog/skills` | All curated agent skills |
| `aitoolbox://catalog/security` | Security tools and checklist |

To read a particular browser tool, use `aitoolbox://catalog/tools/json-formatter`;
to read an MCP operation's schema/example use `aitoolbox://catalog/agent-tools/json_format`.
The catalog URI includes the external resource's category/name for stable disambiguation.
Use the exact URI returned by the catalog rather than constructing or guessing it.
The security checklist is `aitoolbox://catalog/security/checklist`.

Agents that prefer calling tools can use:

```json
{"name":"search_catalog","arguments":{"query":"JSON","kind":"tools","limit":10,"offset":0}}
```

then:

```json
{"name":"read_catalog_item","arguments":{"uri":"aitoolbox://catalog/tools/json-formatter"}}
```

Both calls return local catalog metadata without making HTTP requests to any reference
URL. An entry is marked `mcp-executable`, `browser-only`, or `reference-only`.
`mcp-executable` means one or more explicitly named operations are available, not
that every browser control is automatable. The actual `tools/list` definitions
remain authoritative for calls.

## Common agent workflows

| Task | Example MCP operations |
| --- | --- |
| Clean and compare structured data | `json_format`, `json_validate`, `json_path`, `json_structural_diff`, `yaml_to_json`, `json_to_csv` |
| Check an agent's structured output | `schema_infer`, `schema_validate`, `json_to_typescript` |
| Prepare model context | `text_stats`, `chunk_text`, `context_estimate`, `text_diff` |
| Safely inspect text before sharing | `secret_scan`, `secret_redact` (heuristics only) |
| Work with encodings and integrity | `base64_encode/decode`, `hex_encode/decode`, `url_encode/decode`, `hash_text` |
| Diagnose scheduling, dates and network strings | `cron_validate`, `timestamp_convert`, `url_parse`, `cidr_inspect`, `ip_parse` |

All tools accept bounded, typed JSON arguments. Results are returned as
`structuredContent` and also a JSON text content block for compatible clients.
A successful call produces `{"ok":true,"data":...}`; invalid arguments, limits or
unsupported operations produce `{"ok":false,"error":{"code":"...","message":"..."}}`
and set `isError`. A validator can succeed as an operation while reporting
`valid:false`. Never confuse the transport/operation result with the validity of
the data it inspected.

Workflow prompts are reusable instructions returned as MCP prompt messages, not
autonomous actions. Each accepts one required nonempty string of at most 8,000
characters:

| Prompt | Argument |
| --- | --- |
| `plan_task` | `goal` |
| `prepare_context` | `task` |
| `review_structured_output` | `contract` |
| `research_catalog_safely` | `need` |
| `preflight_sensitive_text` | `destination` |

## Limits and semantics

- Most input text fields are capped at 40,000 UTF-16 code units, with smaller
  operation-specific limits advertised in each JSON Schema.
- Arguments are capped at 192 KiB. JSON has a 32-level and 4,000-node cap.
  Results are capped at 384 KiB and the transport input cap is 256 KiB.
  HTTP handles at most 8 concurrent requests. Exceeded limits produce safe errors.
- JSON transforms reject duplicate decoded object-member names in the same object rather than silently discarding a value. Repeated keys in separate objects are valid.
- JSON and YAML numeric transforms use JavaScript numbers but reject unsafe integers,
  nonfinite values, underflow and decimal values that would change on serialization.
  Represent exact large IDs and high-precision decimals as strings, or use
  `number_base_convert` for exact integer base conversion.
  Structural diffs include up to 100 changes; individual values over 1 KiB are
  omitted with an explicit marker.
- CSV supports up to 1,000 rows / 4,000 cells. JSON-to-CSV uses union columns,
  scalar cells, and escapes spreadsheet-formula-like strings. CSV-to-JSON returns
  strings, not inferred numerical types; duplicate or blank headers are rejected.
- UTF-8 decoding preserves intentional leading U+FEFF and rejects invalid byte sequences.
- Timestamp seconds accept up to three decimal places and convert exactly to whole
  milliseconds; milliseconds must be whole numbers. IP/CIDR accepts unscoped addresses
  only (no IPv6 %zone).
- YAML accepts one document with string map keys, no explicit tags, aliases or
  duplicate keys, and JSON-compatible values.
- Context estimation uses `ceil(UTF-8 bytes / 4)`: **not** a model tokenizer.
  It may overestimate or underestimate actual tokens. Chunk offsets are Unicode
  code-point offsets, end exclusive; at most 200 chunks.
- `schema_validate` supports a deliberately small JSON Schema subset: scalar
  `type`, `properties`, `required`, boolean `additionalProperties`, `items`,
  `enum` (at most 50 values), `const`, min/max length, item/property counts and
  numerical bounds, plus inert `title`, `description`, `$schema` strings.
  Unsupported keywords, schemas, patterns, references and combinators fail closed.
  Validation reports up to 100 issues with rule and JSON Pointer.
  `schema_infer` gives a conservative observed-sample schema; heterogeneous arrays
  are unconstrained instead of assuming unobserved types.
- Secret detection/masking is a limited heuristic. Detection returns only category
  and line, never suspected values. Quoted configuration keys and complete matched
  assignment values are handled; redaction can still miss unfamiliar secrets. Review the
  output, use established secret scanners when appropriate, and do not assume the
  output is safe to share.
- URL inspection does not fetch the URL; it omits credentials, query values and
  fragments. A URL path or query-key name may itself be sensitive.
- MCP inputs are not persisted or logged by AIToolbox, but a client may store tool
  traces or transmit arguments/results to its model provider in its own workflow.
  Avoid confidential data unless that host and destination are authorized.

To verify the implementation:

```sh
npm run typecheck:mcp
npm run test:mcp
npm run lint
npm run typecheck
npm test
npm run build
```

The integration tests connect a real SDK client to the actual stdio process and
local Streamable HTTP endpoint. They verify manifest registration, resource
pagination, prompt rendering, typed calls, rejection of invalid arguments,
external resource URI rejection, and local HTTP origin/host/body limits.
