# Rhythm Haven · Technical architecture

The [master specification](../../RHYTHM_HAVEN_MASTER_SPEC.md) sets the production target. This branch runs Dunlin, two interiors, the Alder Run wilderness, the Bellhart and a local keeper service. Production hosting and operating capacity remain open.

## Local execution

Use Node 22.19 or later, a desktop browser with WebGL 2, Web Audio and hardware acceleration, and the checked-in dependency lock.

~~~powershell
npm ci
npm run haven
~~~

Open [the local game](http://localhost:5173/?localRooms). Create a lobby, release the cursor with Escape and select Rhythm Haven. To test a second client, open the same URL in a second browser context and enter the six-character lobby code. Both players travel when one selects a world. Use the exact local URL. The production Workers do not yet include this branch. Passkey testing requires the localhost hostname. The numeric loopback URL supports guest play.

The [local launcher](../../tools/haven/dev.js) snapshots the room and battle Workers with esbuild and runs two in-memory Miniflare services on loopback ports 8787 and 8788. A watched Worker reload dropped active WebSockets during initial testing. Keep the Workers pinned during play and restart the command after server changes. Restarting destroys local rooms. The game at port 5173 continues to offer client file changes through the explicit Update button. Set PORT before starting for another HTTP port.

The [account host](../../tools/haven/accountHost.js) also runs an isolated local Worker with SQLite persistence. The browser uses same-origin POSTs under `/haven/`. See [Identity](IDENTITY.md). WebAuthn belongs to the optional keeper register. Lobby membership stays separate. Server claims rejudge the official song before crediting personal clears. Guest codex and story saves are browser-local.

## Runtime ownership

The [shell](../../shell/main.js) owns the renderer, player settings, lobby, clock and update transaction. [Runtime](../../game/runtime.js) mounts [Haven](../../game/haven/world.js) when the battle channel selects the new world. It relinquishes pointer lock. The other worlds keep their input and UI paths. The shared audio mixer loads sound banks. The dedicated [music transport](../../game/haven/transport.js) maps browser input timestamps to the audio device clock.

The [dev page](../../tools/dev.js) leaves the three large recordings out of its initial payload. The [updater](../../shell/updates.js) verifies on-demand bytes against the installed manifest, shares pending reads and retains the last four successful recordings by hash. Changed files still require verification before installation. Retired recordings advertised during a dev session remain available through that session. Restarting the server ends that guarantee. `npm run build` continues to include the recordings in the portable page. [Stream tests](../../tools/haven/stream.js) cover both routes.

Game modules are standalone JavaScript blobs. Resolve peers through `ctx.modules` and data through `ctx.sources`. Server and authoring tools import deterministic game code directly. The update manifest covers JS, JSON, CSS and SVG. A hash change currently transfers one whole file. Music lives in its own file so code and chart edits do not resend it. A large public catalog will need on-demand asset packs, integrity checks, cache budgets and rights-aware manifests before expansion. Embedding 1,000 tracks in the initial HTML would be prohibitive.

The live session holds transport, judge, plan, imported buffers and input state. Replacement views take ownership before the previous runtime disposes. Each view separately owns DOM, render assets, listeners and effects. Exit releases session resources. A current song keeps its original timing implementation and chart during a hot update. A subsequent run uses the replacement. Re-importing local tracks can be necessary when a patch replaces the matching code.

## Trust and synchronization

- Lobby and battle WebSockets remain the same two-client room mechanism. They provide room membership for co-play. They lack persistent account identity. This is a development environment.
- [Exploration](../../game/haven/explore.js) advances movement at 240 simulation ticks per second. [Presence](../../server/haven-presence.js) filters positions by zone. [Observation](../../game/haven/observe.js) shares public fight visuals while retaining independent travel, camera and journal control. A player can walk to the causeway from any district.
- [Ensemble](../../game/haven/ensemble.js) samples server time, selects the lowest round trip, negotiates separate consent, and schedules a shared start about four seconds ahead. After start each local audio clock drives play. A dropped partner can leave the remaining player finishing solo. A paused duet still progresses for everyone.
- The [room handler](../../server/haven.js) validates the arrangement descriptor, gates phases and rate-limits visual events. These effects do not determine scores. For official duets the [verifier](../../server/haven-verdict.js) reconstructs both charts from trusted data, checks submitted input journals under server rules and computes normalized contributions. Bounded journals expire or are deleted on settlement. No permanent competitive benefit is awarded.
- [Private practice](MUSIC_AND_BEATMAPPING.md) requires both people to select matching media independently. Per-attempt comparison uses Web Crypto. No imported music or replay is uploaded. Private practice produces no verified team result.
- [Local records](../../game/haven/records.js) keep validated standard replays in IndexedDB, with a memory fallback. Rejudge on retrieval. Never treat this store as an authoritative inventory or ranked leaderboard.

## Development checks

~~~powershell
$env:HAVEN_BROWSER_RECORDS = '1'
$env:HAVEN_BROWSER_PASSPORT = '1'
$env:HAVEN_BROWSER_ACCOUNTS = '1'
$env:HAVEN_BROWSER_CLAIMS = '1'
npm test
npm run build
npm run haven:coverage
npm run haven:play -- --quick
npm run haven:play -- --holds --hot
npm run haven:play -- --account
node tools/haven/observe.js --quick --walk
node tools/haven/explore.js --tour --pad
node tools/haven/questWalk.js
node tools/haven/pixels/press.js --check
node tools/haven/dunlinViews.js --portraits
npm run haven:play -- --video
npm run haven:play -- --import --duet
npm run haven:play -- --duet --mixed
~~~

The play commands need a running local launcher. Playwright defaults to installed Chrome. Set HAVEN_BROWSER to another installed compatible browser channel when needed. The tests use fresh contexts, synthetic keyboard input, generated test notes and the original Bellhart recording. Output goes under `output/playwright/haven`. Video captures the page without audio. The measured rAF intervals describe the test configuration only. See [development log](DEVELOPMENT_LOG.md) and [known issues](KNOWN_ISSUES.md).
