# René Chromium — resource policy V1

Actual changes in this experimental branch:
- Network: previous preconnect policy gated by private partition, memory pressure, media/communication activity and battery mode. No new URL requests; normal HTTP cache remains Chromium-owned.
- Disk cache: startup budget 128–2047 MiB based on free space on the profile volume. Chromium still decides eviction. Unknown capacity defaults to 512 MiB.
- Scheduler: application-level gating of optional network speculation, conservative 3-observation hysteresis. No OS priority or Blink task scheduler modification. No suspension of playback, tabs or critical tasks.
- Media: existing HLS ABR and reserve logic retained. On devices reporting <=2 GiB deviceMemory, reduce only the HLS back buffer (90 to 30 seconds). Native video instrumentation remains from previous commit.
- GPU: stop forcing ignore-gpu-blocklist, default raster and zero-copy switches at startup; explicit existing user GPU preference and D3D11/overlay compatibility fix retained. Chromium chooses native safe path.
- V8/Skia/Viz: new deterministic JavaScript/Canvas/compositor pixel validation against reference and native engine. No speculative native changes to these cores. No measured acceleration.
- Oilpan/Style: existing native patch remains. Native C++ build and runtime security tests are still required.
- Existing app security and privacy mechanisms not rewritten; the inherited app needs a separate security review (notably permissive TV CORS response handling and legacy permissions). No guarantee of complete isolation.
No public EXE/APPX, no paid CI, no source changes on user's running checkout.