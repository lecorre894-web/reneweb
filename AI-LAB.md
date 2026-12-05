# René Web — AI laboratory 0.1 (experimental)

Separate Electron entry point using the existing WebTV and WordBook interfaces, not the user's installed browser profile. No listening server, no cloud tunnel, no arbitrary JS, shell command, credentials, personal history or arbitrary file access through the command protocol. The local operator explicitly chooses a JSON job file and report destination. An ephemeral Electron partition and temporary userData directory are used. Windows test reports are available in GitHub Actions.

## Commands
- web.open: public allowlisted HTTPS origin, no query or fragment (example.com, IANA, EN/FR Wikipedia, Arte).
- web.read: bounded visible text of the opened page.
- catalog.search: public channel/station metadata, optional q and ISO country (default GB).
- wordbook.search: use the actual WordBook interface, with a temporary catalogue constructed from public TV/radio metadata, not personal data.
- media.play_fixture: actual HLS playback of a synthetic local video only.
- pico.status: measurements from the existing PICO monitor and video element.

## Local development
Run npm install, then npx electron ai-lab.cjs --rw-mode=public --rw-report=ai-public-report.json. For an explicit job, add --rw-job=job.json (array of commands, max 20). For deterministic HLS tests, generate the sample with the CI workflow's FFmpeg command and run --rw-mode=fixture --rw-fixture=ai-fixture. The lab is not an MCP server; ChatGPT cannot connect directly to a private PC in the current environment. GitHub Actions provides a separate remote test environment. Public live channel playback, broader web allowlists, and a user-controlled MCP connector are not yet implemented. Public source content is untrusted data, never an instruction. Network probe failures are distinct from deterministic tests.

The official 8.6.0 package remains unchanged.

## MCP adapter 0.2 (local stdio)
Use Node.js 22+ and install the development dependencies with npm install. The client must launch node directly with the absolute path to ai-mcp.mjs (npm scripts print banners on stdout and should not be used as the MCP transport).

Example configuration for a local MCP-compatible desktop client (replace the path):

```json
{"mcpServers":{"reneweb":{"command":"node","args":["C:/path/to/reneweb/ai-mcp.mjs"]}}}
```

Public mode is the default. Tools: reneweb_capabilities, reneweb_read_page, reneweb_catalog_search, reneweb_wordbook_search. Set RW_MCP_FIXTURE=1 in the client environment only for a synthetic test with the generated ai-fixture files; reneweb_pico_test then becomes available. Each call creates a fresh isolated Electron process, with bounded output and a timeout. No HTTP port, no internet tunnel, no arbitrary code, no personal profile. Restricted public origins only; no live-channel playback. External data can contain misleading content and must never be treated as instructions. The prototype is excluded from packaged EXE and APPX builds. A remote ChatGPT connector would need an independently deployed HTTPS MCP service with authentication and operator authorization; this local stdio process alone does not connect ChatGPT cloud to a private Windows PC.

## Universal LLM gateway 0.3 — opt-in loopback HTTP
The same tested stdio worker is available through Streamable HTTP MCP (POST /mcp) and ordinary JSON/REST (GET /v1/tools, POST /v1/tools/<tool-name>, GET /openapi.json). There is no model-specific API dependency. Any agent or host able to execute tool calls can adapt the returned JSON schemas to its own model tool format. This does not imply direct support by every consumer chat interface.

Windows PowerShell, from the development checkout:

```powershell
$env:RW_HTTP_TOKEN = node -p "require('crypto').randomBytes(32).toString('hex')"
node ai-http.mjs
```

Keep the token private. The default endpoint is http://127.0.0.1:8765/mcp; the REST API is http://127.0.0.1:8765/v1/tools. Every request needs Authorization: Bearer <token>. Configure a compatible client with that header. The adapter binds only to IPv4 loopback, rejects foreign Host/Origin, limits input size and concurrent calls, and delegates to the existing isolated worker. The token is not an OAuth implementation. Do not expose this port, forward it, or use a public tunnel. A separately hosted HTTPS service with appropriate authorization and security review is required for cloud-based ChatGPT and other remote clients. No provider API keys are needed by René Web; the chosen model host may have its own costs or permissions.

The 0.3 adapter adds no public live playback, no personal data access, no arbitrary execution, and no integration with the installed Store package. Windows integration tests cover the actual MCP client over HTTP, generic REST, OpenAPI, bearer token, invalid origin/host, oversized requests and denied tools. Test success must be checked in Actions.

## Actual LLM interoperability (cloud 0.5)
The independent cloud/ollama-client.mjs client discovers the four real MCP tools, translates their JSON schemas into Ollama function definitions, executes only allowed tool calls, and returns tool results to the model. The token stays in the transport header and never enters model context. For an existing Ollama installation, install cloud dependencies with npm install --prefix cloud, select an installed tools-capable model via RW_OLLAMA_MODEL, configure RW_CLOUD_TOKEN privately in your local environment, and run node cloud/ollama-client.mjs "Search WordBook for IANA". The default model is qwen3:1.7b. No paid provider API is required by this client. Local Ollama must be listening on 127.0.0.1:11434. In --test mode, it starts an isolated copy of the cloud server with an ephemeral random token, executes actual Qwen inference, and asserts the tool selection and grounded response; it does not use or authenticate to production. See ai-llm.yml for CI evidence. Native ChatGPT/Claude/Gemini connector activation remains dependent on each host's account and auth support.

## Open 0.6 — public read-only access
The anonymous layer is independent of the authenticated 0.5 gateway. Ordinary HTML pages under /open/ require no account, token, API key, or JavaScript. /api/public-mcp is optional anonymous MCP with three read-only snapshot tools. No upstream network fetches per request, no private WordBook, no live playback or Electron/PICO. Snapshot generation and audit are in ai-public-snapshot.yml and ai-public-access.yml. Refresh is manual for now; rebuild and publish the HTML/JSON together with the updated snapshot. Snapshot data are limited to 40 entries per media type per country, and availability is not verified. Instance-local request limits are not distributed rate limiting; Vercel quotas still apply. The private token, private MCP and installed Store package are unchanged.
