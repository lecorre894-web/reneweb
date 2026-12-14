# René IA Browser V1

Separate experimental branch from Engine Suite V2 / 9.3.0. The installed app, Chromium sources and remote control are unchanged. This first bridge uses actual installed Chrome and Edge via CDP with the existing Windows Node 22. Google is a search service, not a third rendering engine.

Windows only for actual browser launch. Run `node --test native/rene-ai-browser/test.cjs` and `node native/rene-ai-browser/demo.cjs`. Approve each visible session. The demo reads example.com in both browsers, closes each and reports PASS only if the expected text is present.

Use a trusted local MCP client supporting stdio and 2025-11-25 or 2025-06-18. Command: Windows node.exe; argument: full Windows path to native/rene-ai-browser/mcp.cjs. For WSL clients use /mnt/c/.../node.exe with Windows argument. Six tools: open/navigate, Google search, read, click, type, close. Each browser uses an ephemeral profile; no automatic sign-in or cookies import. Browser sandbox, TLS, OS restrictions, native site permission prompts remain. No permission grants, arbitrary eval tool, shell tool, downloads API, uploads, credentials API or network server. Click/type require a local Windows dialog. Use only a trusted local client; loopback DevTools is not authentication against other local processes; redirects, subresources and web interactions are not a network sandbox. Avoid sensitive sessions. Page text is untrusted, and results may be shared with the selected AI provider. Temporary profiles are removed best-effort at close. This is not a full browser agent yet (one controlled tab per engine, no iframe controls, screenshots or native dialogs via MCP, no persistence). Other AI services must explicitly support local MCP or an equivalent host; this is not universal cloud access or a new AI model. No paid dependency; AI provider may have its own fees.

No new Chromium compilation. No automated publishing or installation. Tests are mocked policy/protocol tests, demo is separate real Windows check.

## Startup diagnostics V1.1

Session directories and startup logs are stored under `%LOCALAPPDATA%/ReneAI-Browser/sessions`. Failed launches preserve their isolated profile for diagnosis; successful closes remove only the temporary profile best-effort. The launcher exit status is reported, but the readiness test waits for the unique DevToolsActivePort file. No enterprise policy change or sandbox bypass. Startup logs may contain local paths; review before sharing.

## V1.2 — independent network validation

The demo uses a temporary compatibility profile (only --disable-quic), checks CDP and a fixed synthetic DOM without network, then separately validates HTTPS on example.com and Google. It reports actual negotiated protocol and response status where available. Google consent or a different page is not counted as a pass; at least one target must pass per browser. The MCP default remains standard; the trusted local client may set RENE_AI_NETWORK_PROFILE=compatibility. No system proxy, DNS, policy, TLS or sandbox modifications. Do not infer bandwidth improvement from these tests.
