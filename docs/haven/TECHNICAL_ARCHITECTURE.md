# Rhythm Haven · Technical architecture

The [master specification](../../RHYTHM_HAVEN_MASTER_SPEC.md) sets the production target. The [public game](https://geekiie.github.io/super-saiyan-gogeta/) supports two guests. The [opening](CONTENT_DATABASE.md) spans Dunlin, the mill, the Knotted Oar, the sounding vault, Alder Run, Latch, the Dry Bell and the Chain Drum. The [catalog](../../game/haven/catalog.js) identifies the Bellhart, Windray and Dredger. [All Hands](../../game/haven/oar.js) is a separate Hunter trial. The [passkey keeper service](IDENTITY.md) runs locally. Public authentication, shared shards and production capacity remain open.

## Local execution

Use Node 22.19 or later, a desktop browser with WebGL 2, Web Audio and hardware acceleration, and the checked-in dependency lock.

~~~powershell
npm ci
npm run haven
~~~

Open [the local game](http://localhost:5173/?localRooms). Create a lobby, release the cursor with Escape and select Rhythm Haven. To test a second client, open the same URL in a second browser context and enter the six-character lobby code. Both players travel when one selects a world. The query parameter directs both sockets to local Workers. Passkey testing requires the localhost hostname. The numeric loopback URL supports guest play.

The [local launcher](../../tools/haven/dev.js) snapshots the room and battle Workers with esbuild and runs two in-memory Miniflare services on loopback ports 8787 and 8788. A watched Worker reload dropped active WebSockets during initial testing. Keep the Workers pinned during play and restart the command after server changes. Restarting destroys local rooms. The game at port 5173 continues to offer client file changes through the explicit Update button. Set PORT before starting for another HTTP port.

The [account host](../../tools/haven/accountHost.js) also runs an isolated local Worker with SQLite persistence. The browser uses same-origin POSTs under `/haven/`. See [Identity](IDENTITY.md). WebAuthn belongs to the optional keeper register. Lobby membership stays separate. Server claims rejudge the official song before crediting personal clears. Guest codex and story saves are browser-local.

For live guest rooms, `npm run dev` uses the public Workers by default. For score editing, run `npm run haven:editor` and open [the editor](http://127.0.0.1:5219/). The loopback server exposes the three encounters and the trial read-only. Export your changes before closing.

## Runtime ownership

The [shell](../../shell/main.js) owns the renderer, player settings, lobby, clock and update transaction. [Runtime](../../game/runtime.js) mounts [Haven](../../game/haven/world.js) when the battle channel selects the new world. It relinquishes pointer lock. The other worlds keep their input and UI paths. The shared audio mixer loads sound banks. The dedicated [music transport](../../game/haven/transport.js) maps browser input timestamps to the audio device clock.

The [dev page](../../tools/dev.js) and hosted page defer [eight recordings](../../shell/deferred.js) until needed. These cover four exploration themes, three enemy songs and the trial. The [updater](../../shell/updates.js) verifies each against the installed manifest, shares pending reads and keeps the last four successful recordings in memory by hash. During an update, changed recordings must verify before installation. Unchanged tracks can stay deferred. Development retains superseded files until restart. A replacement Pages deployment may drop old hashes that a running browser has yet to load.

Game modules are standalone JavaScript blobs. Resolve peers through `ctx.modules` and data through `ctx.sources`. Server and authoring tools import deterministic game code directly. A changed hash transfers the whole file. Keep charts separate from recordings. Before scaling the catalog, plan regional asset packs, retention across deployments, storage budgets and rights metadata.

The live session holds transport, judge, plan, imported buffers and input state. Replacement views take ownership before the previous runtime disposes. Each view separately owns DOM, render assets, listeners and effects. Exit releases session resources. A current song keeps its original timing implementation and chart during a hot update. A subsequent run uses the replacement. Re-importing local tracks can be necessary when a patch replaces the matching code.

[Combat settings](../../game/haven/settings.js) control the player, partner and enemy effects, shake, camera travel and background motion independently on each device. The renderer consumes these values. The transport, judge and network verdict use the same timing at every level.

## Build and deployment

- `npm run build` embeds every recording in `dist/index.html`. `npm run build -- --web` writes the streaming page there and embeds the full game in `dist/Super-Saiyan-Gogeta.html`. Both editions share `dist/manifest.json` and the content hashes.
- [Publish game](../../.github/workflows/publish.yml) uses the web build on `main`, publishes the artifact to Pages and extracts the portable file from that artifact for the `play` release. [Test published game](../../.github/workflows/check-live.yml) runs `npm test` on that commit after publication succeeds. Browser suites require separate opt-in.
- Pages deploys neither Worker. Ship compatible room protocol changes separately before clients depend on them. The battle Worker uses `wrangler.battle.jsonc`. Keep the private keeper service on loopback.

## Trust and synchronization

- Lobby and battle WebSockets keep the two players in the same room across district travel and client updates. The public room code grants access to guest play. The optional local register authenticates a keeper separately from lobby membership.
- [Outfits](../../game/haven/appearance.js) use six digits for a hairstyle and five palette indices. The [travel handler](../../server/haven.js) validates that appearance and an optional relic ID for the visible clasp. Creator, walking figure and combatant share indexed art. Guests save by lobby nickname. The local register binds the look and equipment to a keeper.
- [Exploration](../../game/haven/explore.js) advances movement at 240 simulation ticks per second. [Presence](../../server/haven-presence.js) filters positions by zone. [Observation](../../game/haven/observe.js) shares public fight visuals while retaining independent travel, camera and journal control. A player can walk to the causeway from any district.
- [Latch](../../game/haven/latchQuest.js) samples a shared 75-second tide. The fleet call uses three scheduled hits at 0, 220 and 920 ms. The scene uses the same start time for the studs and water rings. [Chapters](../../game/haven/chapters.js) persist the pennant and keepsake per local journal. They can differ across clients.
- [The Dry Bell](../../game/haven/dryQuest.js) unlocks the Chain Drum separately for each keeper. Either recipient of the water qualifies. The Dredger rescue and first watch lead to [The spare beat](../../game/haven/dunlinQuest.js). The cup, handline or public roll and resulting keepsake stay in the local journal.
- [Ensemble](../../game/haven/ensemble.js) selects the lowest round trip to estimate server time, collects separate consent and schedules a start about four seconds ahead. Each local audio clock then drives play. Partners choose weapons and equipment independently. Rank F opens five-key Bellhart for any of the three weapons alongside a four-key player. The song advances locally through a disconnect. Opening the menu leaves a duet running.
- The [recovery handler](../../server/haven-reconnect.js) opts in only if both clients advertise support at ready time for an official duet. Each seat receives a separate random 128-bit capability in memory. A dropped seat has until the earlier of 12 seconds or round expiry to present it with the current attempt token. Both seats may return independently. A restored client keeps its original audio clock, skips missed visual strikes and resumes its ordered replay from the server's next edge. A negative offset requests the header. Storage alarms and access checks expire snapshots. Settlement preserves short-lived receipts without raw journals. Cancellation and world changes invalidate the round. [Recovery tests](DEVELOPMENT_LOG.md#recovering-a-duet) include the public worker.
- The [room handler](../../server/haven.js) validates descriptors, gates phases and limits visual events. For official duets the [verifier](../../server/haven-verdict.js) reconstructs both charts, rejudges input journals with each player’s selected arts and relic, and computes normalized contributions. Journals expire or are deleted on settlement. The guest relay has no authenticated ownership record. The private service separately verifies personal claims, rank and equipment.
- [Private practice](MUSIC_AND_BEATMAPPING.md) requires both people to select matching media independently. Per-attempt comparison uses Web Crypto. No imported music or replay is uploaded. Private practice produces no verified team result.
- [Local records](../../game/haven/records.js) keep standard best replays separately for Prelude, Tollgate, Crosswind and Undertow. IndexedDB has an in-memory fallback. Rejudge on retrieval. These records confer no ranked or inventory rights.
- [Profiles](../../game/haven/callingCard.js) request the partner’s card while the book is open. The card includes appearance, trial mark, creature results and eight four-key training measures by weapon. It omits keeper names, account IDs, private songs and raw inputs. The relay validates the format only. A card grants no rewards.

## Development checks

Run the optional suites from PowerShell in the repository root. Use installed Chrome or set `HAVEN_BROWSER` to a compatible Playwright channel. The flags are local to this terminal. Claims accepts `1` for Bellhart, `windray` for Latch or `all` for both. Dredger has separate [server checks](../../server/haven-dredger-character.test.js) and a walkthrough.

~~~powershell
$env:HAVEN_BROWSER_RECORDS = '1'
$env:HAVEN_BROWSER_PASSPORT = '1'
$env:HAVEN_BROWSER_ACCOUNTS = '1'
$env:HAVEN_BROWSER_CLAIMS = 'all'
$env:HAVEN_BROWSER_EDITOR = '1'
$env:HAVEN_BROWSER_RANK = '1'
$env:HAVEN_BROWSER_BACKGROUND = '1'
npm test -- --test-concurrency=4
npm run build -- --web
npm run haven:coverage
~~~

Keep `npm run haven` running in another terminal for the local play checks. Use the web build above for both delivery checks. [Online stream](../../tools/haven/onlineStream.js) exercises release URLs against local files and redirected sockets.

~~~powershell
npm run haven:play -- --quick
npm run haven:play -- --holds --hot
npm run haven:play -- --account
node tools/haven/observe.js --quick --walk
node tools/haven/observe.js --five
node tools/haven/observe.js --windray
node tools/haven/observe.js --dredger
node tools/haven/explore.js --tour --pad --portraits
node tools/haven/questWalk.js
node tools/haven/vaultWalk.js
node tools/haven/latchWalk.js
node tools/haven/dryWalk.js
node tools/haven/dredgerWalk.js
node tools/haven/quayWalk.js
node tools/haven/oarWalk.js
node tools/haven/fiveWalk.js
node tools/haven/artsWalk.js
node tools/haven/relicWalk.js
node tools/haven/profileWalk.js
node tools/haven/latchViews.js --details --weather --survey
node tools/haven/lookWalk.js
node tools/haven/lookRegister.js
node tools/haven/poses.js
node tools/haven/strokeViews.js review --feet --fps=60
node tools/haven/stream.js --web
node tools/haven/onlineStream.js
node tools/haven/pixels/relics.js
node tools/haven/pixels/press.js --check
node tools/haven/dunlinViews.js --portraits
npm run haven:play -- --video
npm run haven:play -- --import --duet
npm run haven:play -- --duet --mixed
~~~

For a published build, run `node tools/haven/explore.js --public=77289e6 --tour --pad --portraits --zoom` with the expected published commit prefix in place of `77289e6`. The tool checks the live manifest before creating its own room. It saves screenshots and a travel summary under `output/playwright/haven/explore` by revision. The wheel check covers the street, map, tavern and practice fight. The hooks audio probe runs locally.

The walkthroughs use fresh contexts and synthetic input. Account checks use virtual authenticators. Captures go under `output/playwright/haven`. Video records the page without sound. Frame intervals describe the test configuration only. See the [development log](DEVELOPMENT_LOG.md) and [known issues](KNOWN_ISSUES.md).
