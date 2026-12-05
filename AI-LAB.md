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
