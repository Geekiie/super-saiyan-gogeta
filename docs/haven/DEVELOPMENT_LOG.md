# Rhythm Haven · Development log

## Baseline

The charter was saved as [the master file](../../RHYTHM_HAVEN_MASTER_SPEC.md) in `62f8a47` and read before implementing this world. The baseline bundled HTML was 2,819 KiB. All 15 pre-existing tests passed. Chrome on the development computer rendered the existing lobby and arena at 1440 × 900. The 120-frame browser callback sample had approximately 6.1 ms median and 95th percentile intervals. The test allows SwiftShader and does not establish a hardware GPU budget.

## Bellhart integration · 1 January 2027

Build the `rhythm-haven` branch using [these commands](TECHNICAL_ARCHITECTURE.md). The initial integrated snapshot passed 103 Node and browser-enabled cases, including the original suites, without skips. The intermediate local build `a4277680fac2` was 4,867 KiB while additional art was in progress. Evidence below records the tested encounter and limitations. Actual screenshots and captures remain local in `output/playwright/haven`. The scripts regenerate them.

### Combat evidence

The coordinator launched through the actual lobby, selected the fourth world, and inspected the full-screen scene, blue strikes, red guards, score, health, enemy stamina, holds, impact, finisher and results. A first render exposed inherited shell styling that narrowed the encounter view and obscured the vital bars. Replaced those outer section elements and verified the revised desktop layout. An interim sprite pose also exposed a missing limb defect. The artist fixed the pose and inspection confirmed all four legs and antlers.

- `npm run haven:play -- --video` captured a full solo run. Audio-timed scripted keyboard events produced 96 perfect judgements, 1,000,000 points, an SS+ grade and a persisted local best. Median and 95th percentile browser callback intervals were 6.1 and 6.2 ms. The 95th percentile absolute synthetic scheduling error was 5.24 ms. This is a developer measurement, independent of hardware input delay.
- `npm run haven:play -- --holds` played the lesson, selected Brass on the wind, paused 100 ms into a hold, lifted the key in the menu, resumed and retook the key. Both edges scored perfect at −7.831 and −9.581 ms. Replay and Retry returned to that exact phrase. This guards two defects caught by independent review.
- `npm run haven:play -- --quick` verified a ten-note rehearsal and no best submission, pause, resume and return to the original room. The note log exposes timing per note, including early release. Additional scripted browser tests checked practice looping, 4–7 key remapping, visual preview, distinct assigned colors and reduced effects.
- [Engine tests and settings](RHYTHM_ENGINE.md) cover configurable lane geometry and note shapes, signed visual/audio/input offsets and replay consistency under frame stalls, chords, holds, releases and out-of-order events. An injected 64 ms tap offset in Chrome yielded a 67 ms estimate. The local calibration UI still requires real input hardware trials.
- [The combat guide](COMBAT_DESIGN.md) explains stamina and initiative. [Art direction](ART_DIRECTION.md) documents 3D composition and sprite checks. Artistic and commercial approval remain open.

### Duet evidence

Two independent Chrome contexts joined one loopback lobby. Both players had to opt in. `npm run haven:play -- --duet --mixed` performed the 141-hit dagger and 142-hit hammer parts with deterministic seed 123. Both were SS+, both received the same server-rejudged victory, 94 synchronized accents and zero remaining enemy stamina. Each returned to the same room. This validates two clients with scripted input on one desktop. It establishes no other concurrency or distance guarantees.

A separate `--import --duet` run created a seven-key test map over the original recorded piece on each client. Both reached a five-unit full combo, no best record, and returned to the same arena. Mismatched maps, altered recordings, consent withdrawal, proof expiry and oversize payloads are covered by [library](../../server/haven-library.test.js) and [room](../../server/haven-ensemble.test.js) tests. One early run lost both sockets when the watched server reloaded. Replaced that watcher with a frozen service snapshot. Subsequent complete solo and mixed runs retained their rooms.

### Authoring evidence

The coordinator opened the [editor](../../tools/haven/editor/README.md), selected Brass on the wind, enabled a loop, generated the Anvil part with seed 123, exported the score and launched Playtest. CLI validation returned checksum `7d3f941f`, 142 notes, 10 phrases, a peak of six inputs/s, 73 left and 69 right presses, and no warnings. Local capture names are `inspection.png` and `inspection-play.png`. [Automated checks](../../server/haven-editor.test.js) cover edits, round trips and validation. Generator checks currently exercise the complete 512 phrase paths per weapon.
