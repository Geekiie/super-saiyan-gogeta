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
| Brass on the wind | 24.021 | Hold each bowed tone and release on the accent. No other lane interrupts a sustain. |
| The hart returns | 32.009 | Apply the same release skill to defensive holds. |
| Whitewater | 35.999 | Play the first two-hand chord and a short alternating pickup. |
| A bell beneath the reeds | 40.003 | Hear groups of three, three and two eighth notes under the returning ensemble. |
| Last parry | 48.028 | Guard the final brass and bell response. |
| Unbound | 51.995 | Return to offense and close with both hands on the inner lanes. |

## Initiative and consequences

[Timing](../../game/haven/timing.js) resolves the musical exchange. [Highway](../../game/haven/highway.js) draws the next action, a second symbol when a change is visible, and the combo. Following the player's layout adjustment, the default field is 28.35% of screen width with a 11.7375% gap at the left, smaller gems and 2.22 s of lookahead. The camera eases down over 980 ms. The arms and hooves settle at 830 ms and the field appears at 850 ms. The keeper and the Bellhart anticipate movements on the right.

| Action | Success | Miss |
| --- | --- | --- |
| Strike | Attack and contribute full offensive force. | Lose combo and yield initiative. No immediate HP loss. |
| Guard | Parry or evade, prevent damage and contribute reduced force. | Lose combo, take damage and restart recovery. |
| Hold | The head establishes a sustained action. The release scores separately. | A missed head forfeits both units with one miss and at most one HP penalty. A broken hold loses the release. |

An authored red note always requires defense. An ordinary miss starts a defensive interval after a 700 ms commitment window measured from the judgement. The player can rely on the notes already inside that window. Two successful defensive judgements with targets in the recovery interval schedule a return to offense after another 700 ms. A miss resets that count. Both members of a chord cross a transition together. Each member scores independently. A hold keeps the state set by its head through release. The base chart forces 17 defensive heads including two sustains, giving 19 defensive judgements in a clean run.

### Health, stamina and score

The keeper begins with 100 HP. Each missed red event costs `clamp(ceil(100 / (0.12 × totalUnits)), 3, 14)` HP. Prelude costs 9 HP per missed defense. The enemy begins at 100% stamina. Reaching zero stamina leaves all remaining notes playable. A run can end in victory, survival with the enemy escaping, or defeat at zero HP.

1. The [timing windows](RHYTHM_ENGINE.md#clock-and-input-contract) award 10, 8, 5 or 0 points for Perfect, Great, Good or Miss. Each tap contributes one scoring unit. A hold contributes two.
2. Accuracy is earned points divided by ten times judged units. Score is `round(100000 × earnedPoints / totalUnits)` with a maximum of 1,000,000. Each successful judgement increments combo. Full combo requires all units judged with zero misses.
3. The stamina target uses **authored** state. Sum 10 per offensive unit and 4 per defensive unit, multiply by ten and by the chart's stamina ratio, then round up. The ordinary ratio is 0.80. Bellhart uses 0.70, so Prelude needs `(77 × 10 + 19 × 4) × 10 × 0.70 = 5922` force.
4. Earned force uses **played** state. Multiply each judgement's points by 10 for a strike or 4 for a guard. A forced guard after a mistake can reduce offensive output even when the subsequent hit is perfect. Stamina reaches zero when accumulated force meets the target. The displayed percentage stays above zero until then.

Grades use unrounded accuracy. SS+ requires 100%, SS 98%, S 95%, A 90%, B 80%, C 70% and D 60%. Lower results earn F. Full combo measures continuity. A run made entirely of Good judgements can keep its combo and still lack enough force to win. The relationship between full combo and the strongest finishing outcome needs further design and player testing under [§15](../../RHYTHM_HAVEN_MASTER_SPEC.md#L1151).

The [results view](../../game/haven/results.js) shows score, grade, accuracy, maximum combo, HP, stamina depletion, damage, timing distribution, lane accuracy and comparisons with a local best when available. The 5 ms histogram excludes misses. Lane accuracy retains their weight. Inspect individual errors, filter to misses, replay the performance or rehearse the passage.

## Weapons and Quantum Notes

The [version 1 generator](../../game/haven/quantum.js) is specific to Bellhart. Each weapon follows a different part of the same recording. The standard authored longsword chart remains the local record reference. Seeded paths are excluded from those records.

| Weapon | Arrangement | Presses | Holds | Chords | Peak units in a second | Musical role |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| Longsword | Prelude | 90 | 6 | 4 | 4 | Balanced melody, reflected answers and isolated releases |
| Hammer | Anvil | 142 | 0 | 46 | 6 | Low strings, repeated snare strikes and heavy chords up to three keys |
| Daggers | Quickstep | 141 | 0 | 1 | 5 | Alternating bell pickups, fiddle ornaments and rapid runs |

The generator chooses whole authored phrases before the run. Eight choices and a mirrored stance give 512 paths per weapon. The first fiddle call, answer and reprise share one choice. A seed changes the fingering within a weapon while preserving every attack time and forced guard.

Generated paths require at least 200 ms between distinct instants, up to three simultaneous presses and at most six units per rolling second. The same finger needs at least 225 ms on hammer and 400 ms elsewhere. Hammer allows two quick repeated taps. Lane load cannot exceed 35% of all units. The hand totals must differ by at most 8% of the total. The strain estimate decays by half every 500 ms and cannot exceed 2.1. These thresholds describe the opening arrangements and need validation against human play.

The [editor](../../tools/haven/editor/) supports arranging and inspecting charts. The 1,536 weapon paths are variations of **one** composition and encounter. Further work includes generalized authored constraints for other songs, ability interactions, new key counts, comparative difficulty measurement and certification for competitive use.

## Choreography and cooperation

[Duellists](../../game/haven/duellists.js) selects cuts, rising blows, thrusts, returning swings, airborne attacks and ripostes. A successful guard can lead into a riposte. Compatible events arriving within 68 ms add impacts to the current motion. A visible thread joins a held weapon to the bell and breaks on release. Hammer blows send out orange arcs. Daggers leave paired turquoise strokes. Reduced motion and flash controls constrain the presentation. The [world](../../game/haven/world.js) routes local judgements immediately and limits repeated strike sounds inside 48 ms.

On a solo win the keeper cuts the binding, the bell falls, the stag bows and escapes. A winning full combo reveals the ferry *Halfpenny* and its reflection behind the causeway. The game waits past the last scoring window before resolving the action. The bell reaches the paving about 790 ms into the sequence. The full recording has room for the decay. The local outcome and its animation can precede a partner's result.

**Two-person local rooms** · [Duet client](../../game/haven/ensemble.js), [room](../../server/haven.js) and [shared verdict](../../server/haven-verdict.js). Seeded weapon arrangements share the song clock. Server verification reconstructs trusted arrangements and judges each player's edges. The current design gives equal weight to each player's force divided by their own target, capped at 1.25 per person. Both must survive and their average must reach one. When both succeed on the same target within 50 ms of each other, a chord counts as one synchronized accent. Pending or unverified results must remain distinguishable from a verified team victory. Replay validation alone cannot establish human input or justify ranked rewards. Private imported recordings remain a rehearsal path.

The same causeway in the town scene is also visible to a nearby traveler. [Observation](../../game/haven/observe.js) shares the current pose, elapsed time and visual actions of a full public solo run. A spectator controls their own movement and background music. A local file, lesson, practice or replay is private.

## Evidence and next decisions

The [chart tests](../../server/haven-chart.test.js) verify phrase boundaries, isolated sustains, chord spacing and a complete perfect replay. [Generator tests](../../server/haven-quantum.test.js) exercise every path for all three weapons and compare their clocks. Five [verdict tests](../../server/haven-verdict.test.js) passed with a simulated room, including independent weapon seeds, support limits, invalid submissions and cancellation. Real client play and human feedback still need separate review.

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

Remaining design work includes distinct failure choreography, independent effect controls for allies and enemies, weapon mastery, further weapon families, magic, SP, abilities, items, stealth entry, qualifiers, bosses with multiple stamina bars, party finishers, individual loot and progression. Check the [master requirements](ACCEPTANCE_CRITERIA.md) before treating any milestone as complete.
