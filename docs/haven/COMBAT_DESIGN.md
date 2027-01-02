# Rhythm Haven · Combat design

[Master specification §§8–16](../../RHYTHM_HAVEN_MASTER_SPEC.md#L538) · [Rhythm engine](RHYTHM_ENGINE.md) · [Game design](GAME_DESIGN.md) · [Acceptance criteria](ACCEPTANCE_CRITERIA.md)

## What a player does

At Reedwake Causeway the keeper meets a stag carrying a bell. The sword plays a rising fiddle phrase. The Bellhart answers with its reflection. Strike on blue, guard on red, hold through a sustained tone and lift on its ending accent. Break the stag's stamina and survive through the final chord to free it. The finishing blow releases the bell.

The [authored Prelude](../../game/haven/bellhart.js) is the first encounter. Its 66-second recording uses a nominal 120 BPM pulse in 4/4 with the beat grid starting at 12 ms. Actual note timings follow the played accents. The first input is at 1.504 s, the last two-hand chord at 55.034 s. The ten phrases cover 90 presses, six separately judged releases and four two-key chords. That gives 96 scoring units across 92 distinct instants. Left and right hands take 49 and 47 units respectively.

| Passage | Time in seconds | What changes |
| --- | ---: | --- |
| The first toll | 0.000 | Hear the call before playing. Alternate inner keys and add each outside lane separately. |
| Across the water | 8.024 | Follow a seven-note rising and falling fiddle line. |
| Antlers lowered | 12.020 | Guard against the reflected melody. |
| Second crossing | 15.959 | Retake the melodic line, then play the extra bells. |
| Brass on the wind | 24.021 | Follow the piano and release on the answering bell. No other lane interrupts a sustain. |
| The hart returns | 32.009 | Apply the same release skill to defensive holds. |
| Whitewater | 35.999 | Play the first two-hand chord and a short alternating pickup. |
| A bell beneath the reeds | 40.003 | Hear groups of three, three and two eighth notes under the returning ensemble. |
| Last parry | 48.028 | Guard the final brass and bell response. |
| Unbound | 51.995 | Return to offense and close with both hands on the inner lanes. |

## Initiative and consequences

[Timing](../../game/haven/timing.js) resolves the musical exchange. [Highway](../../game/haven/highway.js) draws the next action, a second symbol when a change is visible, and the combo. Following the player's layout adjustment, the default field is 28.35% of screen width with a 11.7375% gap at the left, smaller gems and 1.16 s of lookahead. The camera eases down over 980 ms. The arms and hooves settle at 830 ms and the field appears at 850 ms. The keeper and the Bellhart anticipate movements on the right.

| Action | Success | Miss |
| --- | --- | --- |
| Strike | Attack and contribute full offensive force. | Lose combo and yield initiative. No immediate HP loss. |
| Guard | Parry or evade, prevent damage and contribute reduced force. | Lose combo, take damage and restart recovery. |
| Hold | The head establishes a sustained action. The release scores separately. | A missed head forfeits both units with one miss and at most one HP penalty. A broken hold loses the release. |

An authored red note always requires defense. An ordinary miss starts a defensive interval after a 700 ms commitment window measured from the judgement. The player can rely on the notes already inside that window. Two successful defensive judgements with targets in the recovery interval schedule a return to offense after another 700 ms. A miss resets that count. Both members of a chord cross a transition together. Each member scores independently. A hold keeps the state set by its head through release. The base chart forces 17 defensive heads including two sustains, giving 19 defensive judgements in a clean run.

### Health, stamina and score

The keeper begins with 100 HP. Without a relic, each missed red event costs `clamp(ceil(100 / (0.12 × totalUnits)), 3, 14)` HP. Prelude costs 9 HP per missed defense. The enemy begins at 100% stamina. Reaching zero stamina leaves all remaining notes playable. A run can end in victory, survival with the enemy escaping, or defeat at zero HP.

1. The [timing windows](RHYTHM_ENGINE.md#clock-and-input-contract) award 10, 8, 5 or 0 points for Perfect, Great, Good or Miss. Each tap contributes one scoring unit. A hold contributes two.
2. Accuracy is earned points divided by ten times judged units. Score is `round(100000 × earnedPoints / totalUnits)` with a maximum of 1,000,000. Each successful judgement increments combo. Full combo requires all units judged with zero misses.
3. The stamina target uses **authored** state. Sum 10 per offensive unit and 4 per defensive unit, multiply by ten and by the chart's stamina ratio, then round up. The ordinary ratio is 0.80. Bellhart uses 0.70, so Prelude needs `(77 × 10 + 19 × 4) × 10 × 0.70 = 5922` force.
4. Earned force uses **played** state. In the basic loadout, multiply each judgement's points by 10 for a strike or 4 for a guard. A forced guard after a mistake can reduce offensive output even when the subsequent hit is perfect. Stamina reaches zero when accumulated force meets the target. The displayed percentage stays above zero until then.

Grades use unrounded accuracy. SS+ requires 100%, SS 98%, S 95%, A 90%, B 80%, C 70% and D 60%. Lower results earn F. Full combo measures continuity. A run made entirely of Good judgements can keep its combo and still lack enough force to win. The relationship between full combo and the strongest finishing outcome needs further design and player testing under [§15](../../RHYTHM_HAVEN_MASTER_SPEC.md#L1151).

The [results view](../../game/haven/results.js) shows score, grade, accuracy, maximum combo, HP, stamina depletion, damage, timing distribution, lane accuracy and comparisons with a local best when available. The 5 ms histogram excludes misses. Lane accuracy retains their weight. Inspect individual errors, filter to misses, replay the performance or rehearse the passage. Active arts add a line with use counts, initiative saves and empowered hits where applicable. A first personal clear shows the found relic. Later runs show the relic worn.

## Keeper Arts

Equip arts in Dunlin with **K**, including inside the mill or the Knotted Oar. [Each choice](PROGRESSION.md#keeper-arts-and-rescue-relics) occupies one skill point. Hold **Space** with four keys or **Left Shift** with five, then tap the indicated key. On a controller, hold **Y** and tap a direction. These are defaults. The [Keys page](../../game/haven/artsBook.js) lets the player change the keyboard shortcuts.

| Art | Key | Direction | Effect |
| --- | --- | --- | --- |
| Ghost Note | Z | Left | The first miss leaves initiative and recovery alone. It still breaks combo, lowers accuracy and costs HP on a guard. |
| Cold Fingers | X | Up | Ease defensive arrivals toward 75% of the normal approach speed. Keep a chord together and use the original judgement times. |
| Overclock | Period | Right | Raise approach speed toward 125%. From 700 ms after the cast, add 1.5 times each strike’s timing points to force. This is 15% of base strike force. |
| Riposte | Slash | Down | A Perfect guard contributes 100 force, the same as an ordinary Perfect strike. Other guards keep their usual value. |

Start each full fight with 100 SP. Recover 2 SP per second up to 100. A cast costs 40 SP and starts one ten-second window shared by the four arts. Even if Ghost Note absorbs a miss immediately, wait out the rest of that window to cast again. Rehearsal, imported charts and Hunter trials do not spend SP. [Timing tests](../../server/haven-arts-timing.test.js) check the effect boundaries and delayed inputs. [Scroll tests](../../server/haven-arts-scroll.test.js) check the common line and target ordering. Review dense transitions and readability with players.

## Rescue relics

Choose one [relic](../../game/haven/relics.js) or leave the ribbon empty. A personal rescue unlocks the keepsake for future encounters against any of the three creatures. The authored target, timing windows, score and combo rules stay fixed. In the following table, force multipliers apply to points for the judgement.

| Find | Source | Benefit | Cost |
| --- | --- | --- | --- |
| Felt Clapper | Bellhart | A missed guard costs one less HP, with a minimum of one. | Successful guards earn ×3 force instead of ×4. |
| Sail Needle | Windray | A Perfect strike earns ×11 force. | Great and Good strikes earn ×8. |
| Sun Ratchet | Dredger | Successful guards earn ×6 force. | A missed guard costs one more HP. |

Riposte brings a Perfect guard to exactly 100 with either guard relic. With the Sail Needle and Overclock, a Perfect strike earns 110 + 15 force. Neither effect raises the score. [Replay tests](../../server/haven-relic-timing.test.js) and [duet checks](../../server/haven-relic-verdict.test.js) exercise separate equipment on one clock.

## Weapons and Quantum Notes

The [version 1 generator](../../game/haven/quantum.js) has a separate set of phrases for each of the three encounters. The following table covers the Bellhart. Each weapon follows a different part of the same recording. The standard authored longsword chart remains the local record reference. Seeded paths are excluded from those records.

| Weapon | Arrangement | Presses | Holds | Chords | Peak units in a second | Musical role |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| Longsword | Prelude | 90 | 6 | 4 | 4 | Balanced melody, reflected answers and isolated releases |
| Hammer | Anvil | 142 | 0 | 46 | 6 | Low strings, repeated snare strikes and heavy chords up to three keys |
| Daggers | Quickstep | 141 | 0 | 1 | 5 | Alternating bell pickups, fiddle ornaments and rapid runs |

The generator chooses whole authored phrases before the run. Eight choices and a mirrored stance give 512 paths per weapon. The first fiddle call, answer and reprise share one choice. A seed changes the fingering within a weapon while preserving every attack time and forced guard.

Generated Bellhart paths require at least 200 ms between distinct instants, up to three simultaneous presses and at most six units per rolling second. The same finger needs at least 225 ms on hammer and 400 ms elsewhere. Hammer allows two quick repeated taps. Lane load cannot exceed 35% of all units. The hand totals must differ by at most 8% of the total. The strain estimate decays by half every 500 ms and cannot exceed 2.1. These thresholds describe the opening arrangements and need validation against human play.

The [editor](../../tools/haven/editor/) supports all three encounters. Each creature has 512 paths per weapon. Changing fingering leaves the composition count unchanged. Further work includes additional ability interactions, six- and seven-key campaign parts, comparative difficulty measurement and certification for competitive use.

### The center bell

Rank F unlocks [three five-key parts](../../game/haven/bellhartFive.js) for the Bellhart. Tollgate gives the center 19 judgements, Bellfounder 25 and Skimming 26. Every phrase keeps the timing, holds, chord sizes and guard states of the corresponding four-key part. With the thumb counted separately, total left and right finger loads differ by one judgement on each of the [1,536 seeded paths](../../server/haven-five-chart.test.js). The two keepers can choose their widths and weapons independently. Tollgate and Prelude have separate standard bests. They share one personal rescue history.

### The Chain Drum

The [Dredger](../../game/haven/dredger.js) has seven defensive phrases among eighteen. The opening horn has an answering guard. A long bass swell brings the fastest figures to a stop. The horns return for a final climb. All three arrangements attack the bronze on the same last chord.

| Weapon | Part | Presses | Releases | Chords | Peak units in a second | Musical role |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| Longsword | Undertow | 408 | 14 | 25 | 7 | Hold the cor anglais line and the bass swell. |
| Hammer | Pile Driver | 529 | 0 | 173 | 11 | Strike drum and low brass accents in chords of up to three keys. Mark both ends of the bass swell. |
| Daggers | Riptide | 535 | 1 | 1 | 10 | Alternate hands over the high strings and reed ornaments. Bring both hands together on the last chord. |

[All 1,536 routes](../../server/haven-dredger-chart.test.js) preserve the two targets in *A held breath*. The sword and hammer share 338 target times across the song, sword and daggers 397, hammer and daggers 350. [Replay checks](../../server/haven-dredger-verdict.test.js) cover mixed arrangements. Test with players whether the quieter passage gives enough time to recover and whether the hammer chords remain readable in the reprise.

## Choreography and cooperation

[Duellists](../../game/haven/duellists.js) selects cuts, rising blows, thrusts, returning swings, airborne attacks and ripostes. A successful guard can lead into a riposte. Compatible events arriving within 68 ms add impacts to the current motion. A visible thread joins a held weapon to the bell and breaks on release. The partner's hammer sends two compression waves to the target. Daggers alternate short hooked cuts. The light trails follow the grip and tip. Each planted leg supports the other through the step, with separate airborne timing for the rescue. Reduced motion and flash controls constrain the presentation. The [world](../../game/haven/world.js) routes local judgements immediately and limits repeated strike sounds inside 48 ms.

On a solo win the keeper cuts the binding, the bell falls, the stag bows and escapes. A winning full combo reveals the ferry *Halfpenny* and its reflection behind the causeway. The game waits past the last scoring window before resolving the action. The bell reaches the paving about 790 ms into the sequence. The full recording has room for the decay. The local outcome and its animation can precede a partner's result.

**Two-person guest rooms** · [Duet client](../../game/haven/ensemble.js), [room](../../server/haven.js) and [shared verdict](../../server/haven-verdict.js). Seeded weapon arrangements share the song clock. Server verification reconstructs trusted arrangements and judges each player's edges. The current design gives equal weight to each player's force divided by their own target, capped at 1.25 per person. Both must survive and their average must reach one. When both succeed on the same target within 50 ms of each other, a chord counts as one synchronized accent. Pending or unverified results must remain distinguishable from a verified team victory. Replay validation alone cannot establish human input or justify ranked rewards. Private imported recordings remain a rehearsal path.

At the [Chain Drum](../../game/haven/drum.js), the keeper stays on the same deck facing the fish in the water. On a win, the [chain](../../game/haven/dredgerEffects.js) breaks 180 ms into the finishing sequence. The loose tooth lands at 840 ms. At 2,650 ms the bell answers and the shutters open. A winning full combo reveals the whole mill. Both keepers must hold their combos in a duet. A [local two-client check](../../tools/haven/dredgerWalk.js) with synthetic inputs produced 350 synchronized accents on hammer and daggers.

[Observation](../../game/haven/observe.js) shares the pose, elapsed time and visual actions of a full public solo run. The Dredger also shares song position to align the water and shutters. A spectator controls their own movement and background music. A local file, lesson, practice or replay is private.

## Evidence and next decisions

The [chart tests](../../server/haven-chart.test.js) verify phrase boundaries, isolated sustains, chord spacing and a complete perfect replay. [Generator tests](../../server/haven-quantum.test.js) exercise every path for all three weapons and compare their clocks. Five [verdict tests](../../server/haven-verdict.test.js) passed with a simulated room, including independent weapon seeds, support limits, invalid submissions and cancellation. Independent browsers exercise the duet with automated inputs. Human feedback is still needed.

Run the [balance simulation](../../tools/haven/analyze_balance.js) on the same seeded inputs with each stamina target.

```powershell
node tools/haven/analyze_balance.js 150 0.80
node tools/haven/analyze_balance.js 150 0.70
```

Each run verified 1,050 replays over seven timing bands. These selected rows show why Prelude uses 0.70.

| Simulated timing deviation | Mean accuracy | Mean misses | Wins at 0.80 | Wins at 0.70 |
| --- | ---: | ---: | ---: | ---: |
| 40 ms | 81.6% | 1.27 | 48.7% | 100.0% |
| 50 ms | 75.4% | 3.99 | 0.7% | 59.3% |
| 60 ms | 68.5% | 9.12 | 0.0% | 0.7% |

The simulation varies input timing independently. It does not model reading mistakes, fatigue, anticipatory learning or keyboard rollover. The lower target lets a player recover a few errors without changing grades. Test this assumption with first-time players and experienced rhythm players. Watch the first defensive transition, the first hold release, the fast pickup and the last chord. Compare errors by lane and phrase before changing windows.

Remaining design work includes distinct failure choreography, weapon mastery, further weapon families, magic, more arts, consumable items, stealth entry, qualifiers, bosses with multiple stamina bars, party finishers, performance-based loot and deeper progression. Check the [master requirements](ACCEPTANCE_CRITERIA.md) before treating any milestone as complete.

## Practice after a fight

[Pattern practice](DEVELOPMENT_LOG.md#pattern-practice) identifies center notes, independent holds and taps, releases, repeated strikes, chords, guard transitions, staircases and short runs. For each candidate passage the coach weighs a miss at ten, Good at four and Great at one. At least two points of loss on the relevant pattern are required. The result suggests the highest-loss pattern, otherwise the usual phrase option remains available where applicable. A drill uses the same weapon, seed and passage. Imported songs retain private practice without automatic recommendations. No practice session awards rank, loot or a standard record.

## Movement and framing

The keeper steps through strikes and recovers into the next cut. Defense alternates between a parry, a leap and a low dodge. The Bellhart lowers its head to charge, the Windray dives and the Dredger coils before striking. Follow the point of contact with the blade and the push from the planted foot with dust. The camera responds to the direction of impact while the note field stays still. Reduced motion or zero camera motion suppresses the impact movement.

Wheel zoom remembers separate exploration and combat settings during a visit. Combat has a tighter range to keep opponents clear of the field. Maps and menus retain their own scrolling.
