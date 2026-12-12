# René Turbo Multi-Engine V1

Additive experimental launcher based on the validated native Turbo sources. René retains Blink in all internal tabs. Edge/Opera launch installed Blink browsers, Firefox installed Gecko; WebKit launches the separately installed Playwright WebKit test browser, not Apple Safari. No UA impersonation, executable bundling, auto-download, native engine fusion or session migration. External windows have their own security/privacy settings. The URL is entered explicitly, defaults to Fast.com, and never derives from an active tab. Disabled in sensitive mode. WebKit readiness in the menu checks the CLI and Node, not the browser binary; install it separately before use.

Windows optional WebKit setup: in %LOCALAPPDATA%/ReneWeb-MultiEngine, install playwright@1.65.2 then run node node_modules/playwright/cli.js install webkit. Do not install obsolete Safari for Windows. The existing native Gecko/WebKit source-port prototypes are independent and not compiled here.

Tests: node --test test-multi-engine.cjs; node --check main.js; node --check preload.js; node --check rw-multi-engine-ui.js. No native recompilation needed for this JS-only change. Build an isolated candidate with existing custom Electron and do not publish automatically.
