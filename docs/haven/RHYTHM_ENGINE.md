# Rhythm Haven · Rhythm engine

[Master specification §7](../../RHYTHM_HAVEN_MASTER_SPEC.md#L458) · [Combat design](COMBAT_DESIGN.md) · [Acceptance criteria](ACCEPTANCE_CRITERIA.md)

The current implementation supports the Bellhart, Windray and Dredger, the Hunter trial and private rehearsal. The local judge consumes song timestamps. Rendering, partner effects and storage can run at different rates. [World](../../game/haven/world.js) connects the [audio transport](../../game/haven/transport.js), [judge](../../game/haven/timing.js), [highway](../../game/haven/highway.js) and [results](../../game/haven/results.js).

## Playing and calibrating

| Lanes | Default physical keys, left to right |
| --- | --- |
| 4 | D F J K |
| 5 | D F Space J K |
| 6 | S D F J K L |
| 7 | S D F Space J K L |

In **Rhythm settings → Keys**, edit each layout separately. Binding a key already in use swaps lanes. The keyboard path uses physical key codes and event timestamps. Gamepad buttons use the time the game detects a changed button. The four-lane pad layout is LT, LB, RB, RT. Five lanes add A in the middle. Polling latency still matters on a pad. Two sources holding one lane must both release it.

The Bellhart offers four keys from the start and five after promotion to F. The Windray and Dredger use four. All Hands has a four-key promotion chart and an optional five-key rehearsal. Six and seven keys currently require a private import. To change five-key art shortcuts, select **5K** at the Bellhart before opening **K → Keys**. [Shortcut selection](../../game/haven/arts.js) reserves the lane keys first, then chooses replacements for conflicts. The default modifier moves from Space to Left Shift when Space plays the bell.

Start with audio, then measure input, then check the visual lead. All offsets use milliseconds. Let `P(t)` be the playing position reported for a performance timestamp, `A` the audio delay, `I` the input delay and `V` the visual lead.

| Control | Range | Effect of a positive value |
| --- | --- | --- |
| Audio delay | −300 to +300 | Shift the reference clock later to match late sound. Song position is `P(now) − A`. |
| Input delay | −250 to +250 | Credit a late tap earlier. The live judge receives `P(event.timeStamp) − A − I`. |
| Visual lead | −300 to +300 | Bring notes to the line earlier. The highway draws at `P(now) − A + V`. |

For a target at 2,000 ms, a press at transport position 2,048 ms with audio delay +18 and input delay +30 scores exactly on time. Increasing visual lead changes only the picture. The same input correction applies to live timeout advancement. Playback already has corrected timestamps, so it advances at song position.

The [tap test](../../game/haven/settings.js) plays four warmup clicks and twelve measured clicks at 600 ms intervals. Tap Space or a pad button once per click. The suggestion **replaces** the existing input delay when applied. It measures after audio correction and ignores duplicate taps on a beat. It filters deviations from the median using three times the median absolute deviation, clamped to 15–60 ms. It needs six stable samples covering at least 67% of submitted beats, a median absolute deviation at most 32 ms and an offset within ±250 ms. Repeat after changing speakers or headsets. The visual test uses a separate moving marker.

Highway approach time is 350–3,500 ms, default 1,160. Reducing it increases visual speed while every target stays on its original audio timestamp. Settings include hit line, note size, lane width, horizontal position, gem/bar/circle shapes, strike and guard colors, a blue/amber alternative, reduced motion and reduced flashes.

## Clock and input contract

The transport schedules a decoded buffer in Web Audio. It maps performance time onto the output clock using a recent `getOutputTimestamp()` pair when available. It smooths small changes over 150 ms. The fallback subtracts reported base and output latency from context time and smooths over 240 ms. Reacquire the clock on return of fresh timestamps or any discontinuity above 35 ms. Convert epoch-based key timestamps to the performance timeline before judging. Late starts skip elapsed samples. Scheduled starts expose negative pre-roll.

**Rhythm settings → Sound & access → Note accents** controls the percussion part. The default level is 50%. Set it to zero for the recording alone. The game mixes one accent per distinct instant of the selected arrangement, including hold releases. The song and this part share an audio context, start time and seek offset, including after pause or phrase restart. Private imports keep their own mix. Run `node tools/haven/pulse.js` to inspect both sources and the actual cue samples in Chrome. Use `--preview` to render a Bellhart listening copy with FFmpeg.

On a solo pause during an active sustain, freeze the clock and preserve the judged head. Request the held lane again before resuming. A duet stays live while a menu is open. Hot replacement retains the running chart, transport and judge. New timing rules take effect on the next run.

The current field is 28.35% of the viewport wide and starts at 11.7375% from the left. At an 80% hit line, the default 1.16 s approach puts the same two notes about 91% farther apart than the previous 2.22 s setting. The note height multiplier is 0.8. Neither playback rate nor timing windows change. The first load of layout version 5 migrates the old 2,220 ms setting once for layouts 2–4. Players can select it again. Other approach values, custom bindings and calibration carry over. Tested via [settings](../../server/haven-settings.test.js) and the [live play harness](../../tools/haven/play.js).

All chart, live and replay APIs use milliseconds. The judge rounds to integer microseconds internally. A positive delta is late. A negative delta is early. The first inclusive threshold that contains the absolute error determines the grade.

| Rules v1 | Tap or hold head | Physical release | Points per unit |
| --- | ---: | ---: | ---: |
| Perfect | 22 ms | 27.5 ms | 10 |
| Great | 50 ms | 62.5 ms | 8 |
| Good | 100 ms | 125 ms | 5 |
| Miss | Outside window or omitted | Outside window or omitted | 0 |

Each lane has a queue. Held key repeats are ignored. A closer same-lane head can take priority over a skipped note. An input expires earlier deadlines first. Frame advancement defers timeout presentation by 40 ms to accommodate event dispatch. Hit windows remain fixed. On out-of-order delivery, inputs are inserted chronologically and replayed from the last usable checkpoint, saved every 128 edges. The judge suppresses duplicate unchanged callbacks. A correction cannot erase an effect a player has already seen.

### Temporary changes in scroll speed

[The highway](../../game/haven/highway.js) calculates visual distance from the same song time as the ordinary approach. Cold Fingers eases in over 460 ms. The lead-in to each guard compresses by up to a quarter, and simultaneous heads and releases use one distance. Later notes inherit the accumulated compression so their order stays intact. A newly announced defense blends into the spacing over the greater of 700 ms and 90% of the approach period. Overclock eases the near field up to 125% over 700 ms and gives distant notes extra time to settle. In both cases the calculation stops at the effect’s expiry. The audio rate stays fixed. [Projection checks](../../server/haven-arts-scroll.test.js) exercise chords, releases and changes in initiative.

## Versioned data

| Structure | Contract |
| --- | --- |
| [Bellhart chart v2](../../game/haven/bellhart.js) | `id`, `version`, `keys`, `duration`, `finalImpact`, descriptive metadata, `weapon`, `staminaRatio`, `tempoMap`, `phrases`, `notes`. Duration includes the audio tail. Final impact marks the last playable event. |
| Timing point | `time`, `beatLength`, `bpm`, `meter`, `inherited`. The tempo map describes meter and beat lines. Attack times already include musical phrasing. Never add the grid offset to them again. |
| Phrase | `start`, `name`, `first` note index, `count`. Authored phrases carry `voice` and `defense`. Generated variants can carry `variant`. |
| Note | `time` ≥ 0, zero-based integer `lane`, optional later `end`, optional boolean `defense`. Sort by time. Equal times on different lanes form a chord. Each same-lane note must start strictly after the preceding tap or release. |
| Replay v1 | `version` denotes rules. `chartVersion` identifies content. Record `chartId`, `chartChecksum`, `keys`, `staminaRatio`, `weapon`, `practice`, `seed`, `generatorVersion`, `modifiers`, `windows`, `commitMs`, `graceMs`, `time`, `finished` and `inputs`. Each chronological input is `[correctedSongMs, lane, down]` with 1 for press and 0 for release. |
| Equipment | `arts` is the bit mask of equipped arts. Bits 0–3 represent Ghost Note, Cold Fingers, Overclock and Riposte in order. `relic` is 1 for Felt Clapper, 2 for Sail Needle or 3 for Sun Ratchet. Omit each empty field for compatibility with previous runs. |
| Art input | Use `[correctedSongMs, -1-slot, 1]` for a successful cast. Slots run from 0 through 3. There is no release event. |

Call `createJudge(chart)`, deliver `press` and `release`, advance elapsed song time, and call `finish()` once the final window closes. `replay()` returns the edge log. `createPlayback` advances a replay for viewing, while `replayJudge` reconstructs its state immediately. Both check chart metadata and edge ordering. The checksum detects stale arrangements, including altered notes or stamina requirements. It cannot establish that a human played the run. Rules changes require a rules version review. Chart edits and generator changes need their own version review and replay compatibility tests.

For a full encounter, pass `{arts,relic}` as the second argument. Send accepted skills through `cast(slot,ms)`. A cast precedes physical edges at the same timestamp. [The judge](../../game/haven/timing.js) tracks the predicted time of full SP recovery in integer microseconds, preserving fractional recovery between uses. It rejects a late insertion if it would invalidate a previously accepted cast. Replay reconstructs the original equipment even when the keeper has since changed it.

### Mixed-width duets

[The sender](../../game/haven/ensemble.js) submits the chart identity and equipment for each player, followed by up to 2,048 edges in batches of 32. Let `u` denote the corrected microseconds plus 6,000,000. Both formats use a nonnegative 32-bit integer per edge.

| Width | Physical lane | Art activation |
| --- | --- | --- |
| 4K | `8u + 2 × lane + down` | `8u + 2 × slot + 1` with bit 31 set |
| 5K | `16u + 2 × lane + down` | `16u + 10 + slot`, reserving codes 14 and 15 |

[The room](../../server/haven-verdict.js) reconstructs each part from its own key count, weapon and seed. It rejects a different equipment declaration at submission and rejudges the input history before deciding the team result. [Mixed-width tests](../../server/haven-five-verdict.test.js) cover both formats. The [keeper service](../../server/haven-character.js) separately verifies rank, personal rescues and equipped items for local registered records.

The [local record store](../../game/haven/records.js) rejudges personal bests on read and submission. It scopes IndexedDB entries by chart identity and default rules. Prelude and Tollgate use distinct standard chart identities. Higher score wins, then higher accuracy. Exact ties keep the earlier replay. Storage failures can leave records in memory for the session. Generated, modified and imported practice charts are excluded.

The [local importer](../../game/haven/library.js) handles user-selected 4–7 lane osu!mania taps and holds in loose files or archives. It preserves song times, selects the matching recording and finds rehearsal boundaries that avoid splitting chords or holds. A local chart's duration is a scheduling hint ending one second beyond its last event. The private matching flow compares independently selected material on each device. No song is added to the shipped soundtrack through this flow.

## Verification and open work

Run from the repository root with Node, Playwright and Chrome available. The browser flag enables the two-tab IndexedDB test.

```powershell
$env:HAVEN_BROWSER_RECORDS = '1'
node --test server/haven-chart.test.js server/haven-timing.test.js server/haven-library.test.js server/haven-settings.test.js server/haven-records.test.js server/haven-quantum.test.js server/haven-editor.test.js server/haven-results.test.js
```

The initial integrated run passed 68 tests with no skips. [Timing tests](../../server/haven-timing.test.js) exercise 4–7 lanes at simulated 30, 60, 90, 120, 144, 165 and 240 fps, overlapping deadlines and out-of-order edges. [Bellhart tests](../../server/haven-chart.test.js) compare every event of a 96-unit performance at 24, 60, 144 and 240 fps with two 400 ms render gaps. [Calibration tests](../../server/haven-settings.test.js) exercise outliers, signs and the audio fallback. [Record tests](../../server/haven-records.test.js) include real browser persistence.

Still required under [`7](../../RHYTHM_HAVEN_MASTER_SPEC.md#L458) and [`22](../../RHYTHM_HAVEN_MASTER_SPEC.md#L1522) are hardware latency measurements, high-polling keyboard and gamepad trials, drift and audio-route changes on real devices, sustained load, recovery across longer outages and device changes, expanded spectating and competitive review. Two-guest rooms already support observing a public solo fight, mixed weapon duets and server verdicts. Keep those checks separate from local replay parity and from the player studies needed to assess feel.

## Rehearsing a passage

[Pattern selection](../../game/haven/drills.js) reads the resolved arrangement. The drill keeps its original absolute timestamps, complete chord groups and release edges. The previous two seconds of audio provide the pickup when available. A phrase includes notes by head time even when a release extends beyond its boundary. Both playback and the preview allow the tail to finish. Each repetition creates a new judge on the same arrangement. Completed takes contribute to a local best accuracy for this loop only. Choose **Finish take** to reach results, or **Return** to leave immediately. Replaying the last take leaves the comparison alone. [Browser checks](DEVELOPMENT_LOG.md#pattern-practice).

## Keyboard and controller handoff

The active input prompts and the sources of held lanes have separate lifetimes. [The runtime](../../game/haven/world.js) stores a map from keyboard code or numeric controller button to lane. A released source ends the note only if it was the final source for that lane. On controller disconnect, release only numeric entries. A keyboard event or pointer press can return to desktop prompts when no controller button remains down. Changing input mode in Haven keeps the pause state. During a paused solo sustain, resume audio only after the player has retaken every required lane. Check with `node tools/haven/play.js --holds --hot` and `node tools/haven/lookWalk.js`.
