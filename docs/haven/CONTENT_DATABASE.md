# Rhythm Haven · Content inventory

The published guest opening contains **three playable enemies, three original enemy songs, one Hunter trial song and four original exploration themes**. Floor 01 has a playable opening. No floor is complete. There are **zero artistically approved or release-ready floors, enemies, tracks or quests**. See [scope and counting rules](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1922-L1976).

Count an enemy once across all encounters, charts, seeds, rehearsals and weapons. Keep draft recordings, sound effects, exploration loops and private player imports separate from the 1,000 enemy compositions. No licensed osu! catalog has been delivered. The [private songbook](../../game/haven/setlist.js) accepts supplied material on the player’s device.

## Playable encounter and audio

| ID | In the build | Verification and remaining work |
| --- | --- | --- |
| `bellhart` | [The Bellhart](../../game/haven/spriteBellhart.js) meets the keepers on the paved east crossing. The [duel](../../game/haven/duellists.js) has retreat, defeat and rescue endings. A winning full combo reveals the [Halfpenny](../../game/haven/spriteFerry.js). | [Solo and duet runner](../../tools/haven/play.js), [observer](../../tools/haven/observe.js). Review clarity and enjoyment with players. |
| `bellhart` v1 | *A Bell Beneath the Reeds* runs 66 seconds. [Prelude](../../game/haven/bellhart.js) has ten phrases, 90 note heads and six releases. [First steps](../../game/haven/tutor.js) teaches an excerpt. | [Chart tests](../../server/haven-chart.test.js). Check the learning curve and mix on player hardware. |
| `longsword`, `hammer`, `daggers` | Three four-key parts. [Quantum Notes](../../game/haven/quantum.js) offers alternate Prelude fingerings, Anvil with 142 heads and Quickstep with 141. | [Arrangement tests](../../server/haven-quantum.test.js) cover 512 phrase paths per weapon. Seeded arrangements remain unranked. |
| `bellhart` v1 · 5K | [Tollgate, Bellfounder and Skimming](../../game/haven/bellhartFive.js) give the center bell 19, 25 and 26 judgements respectively. Rank F unlocks all three. | [Five-key checks](../../server/haven-five-chart.test.js) cover 512 paths per weapon. [Mixed duet](../../tools/haven/fiveWalk.js) uses the same song and time as a four-key partner. |
| `windray` | [The Windray](../../game/haven/spriteWindray.js) is caught on the deck east of the signal loft. Cut the cord in the last phrase. A joint full combo brings out a school of tiny rays. | [Mixed duet](../../tools/haven/rayWalk.js), [choreography](../../server/haven-windray-duel.test.js), [flight poses](../../tools/haven/rayPoses.js). Human review remains open. |
| `windray` v1 | *A Net Full of Stars* runs 79 seconds. [Crosswind](../../game/haven/windray.js) has 12 phrases, 214 heads and six releases. The hammer has 280 heads and the daggers have 317. | [Chart verification](../../server/haven-windray-chart.test.js) checks 512 paths per weapon. |
| `dredger` | [The Dredger](../../game/haven/spriteDredger.js) is the first dungeon boss. Free the sturgeon in the [Chain Drum](../../game/haven/drum.js) to see the mill through the wheel. | [Two-guest run](../../tools/haven/dredgerWalk.js), [pose checks](../../tools/haven/dredgerPoses.js), [room verification](../../server/haven-dredger-verdict.test.js). Human difficulty review remains open. |
| `dredger` v1 | *When the River Held Its Breath* lasts 129 seconds. [Undertow](../../game/haven/dredger.js) has 18 phrases, 408 heads and 14 releases. Pile Driver has 529 heads. Riptide has 535 heads and one release. | [Chart checks](../../server/haven-dredger-chart.test.js) cover all 512 paths per weapon and replay through frame stalls. |
| `oar` v1 | *All Hands* is a separate 46 s examination at the Hunter board. [The arrangements](../../game/haven/oar.js) have 89 heads and four releases each at four and five keys. | [Public guest walk](../../tools/haven/oarWalk.js) at `6827398` verified the promotion, retry, bell rehearsal and fresh room. No creature, point or second song for the rehearsal. |
| `dunlin/canal`, `alder/kilns` | *Paper Boats at Dunlin* and *The Kilns at Wick End* play as 87 s and 94 s exploration loops. | [District walkthrough](../../tools/haven/questWalk.js) checks playback and the return to Dunlin. [Provenance and master archive](MUSIC_AND_BEATMAPPING.md). |
| `latch/thimble` | *A Sail for the Thimble* plays as a 100 s loop. It softens for the three knocks at the sounding post. | [Salt road walk](../../tools/haven/latchWalk.js) checks the theme and the spacing of the copper strikes. |
| `dry/cup` | *The Weight of a Cup* plays as a 95 s loop under the quay. It softens for the three east bells. | [Lift walk](../../tools/haven/dryWalk.js) recorded the change from Dunlin’s 87 s loop to 95 s and back for both guests. |
| `haven/shipbell` | One bell effect serves the finisher, the siphon, the east ropes and the sun wheel. | [Playback](../../game/haven/explore.js) uses rates 0.68, 1 and 1.4 at the siphon and 0.66, 0.92 and 1.32 at the east ropes. Both puzzles show the calls in text. |
| `haven/copper` | One pot strike with four pitches for Hob’s pans. Latch uses the same strike at 0.68× and the Dry Bell levers at 0.59×. | [Source and edit](MUSIC_AND_BEATMAPPING.md), [swing and cues](../../game/haven/panLesson.js). |
| `haven/vault` | One brass bell supports four call and response exercises at two speeds and the middle lane in Hob’s five-key rehearsal. | [Sounding bench](../../game/haven/echo.js), [trial cues](../../game/haven/world.js). The exercises do not count toward enemy music. |

## Places and cast

| Zone | Live landmarks, including doors and occupants | Evidence |
| --- | --- | --- |
| [Dunlin](../../game/haven/dunlin.js) | 12, from the fish steps and two banks of the canal to the fare board on Latch road. Reedwake Causeway is part of this zone. The [camera](../../game/haven/fieldCamera.js) shifts for battle on the existing street. | [Traversal](../../server/haven-travel.test.js), [routes to the causeway](../../server/haven-wayfinding.test.js), [two-player tour](../../tools/haven/explore.js) |
| [The Knotted Oar](../../game/haven/insideOar.js) | 5, including Hob, the copper pans, the name slab, the Hunter board and the exit. | [Interior plans](../../game/haven/interiors.js), [lessons and routes](../../server/haven-story.test.js) |
| [Saffron Mill](../../game/haven/insideMill.js) | 3, including Mile, the Saffron wheel and the exit. | [Interior plans](../../game/haven/interiors.js), [tour](../../tools/haven/explore.js) |
| [Alder Run](../../game/haven/alder.js) | 7, including the road back to Dunlin, Eda, the cold kiln, listening alder, chalk seam, bell siphon and Vey lookout. | [Road and collision tests](../../server/haven-alder.test.js), [quest walk](../../tools/haven/questWalk.js) |
| [The sounding vault](../../game/haven/resonator.js) | Under the Wick End alder. A sounding bench and a stair back to the road. | [Two-keeper walk](../../tools/haven/vaultWalk.js), [training tests](../../server/haven-echo.test.js) |
| [The Dry Bell](../../game/haven/dry.js) | 8, including the lift exit, brass arrows, sight glass, three bells, two counterweights, chalk line and sun wheel. | [Two guests](../../tools/haven/dryWalk.js) at `5f46cd3` tested both gates, wrong answers, separate choices, lift returns on the original connections and restoration after a reload. |
| [The Chain Drum](../../game/haven/drum.js) | 2 landmarks, the Dredger and the return to the sun wheel. Either recipient of the cup opens this route. | The [guest duet](../../tools/haven/dredgerWalk.js) on `3d7c731` confirmed 350 synchronized accents against both replays. A local run also checked both personal saves, the mill and the return to the quay. |
| [Latch](../../game/haven/latch.js) | 8, including the western exit, skiff, gantry, bridge, hidden ledge, loft, Finch and Sivi. Seven stilt house exteriors. | [Terrain](../../server/haven-latch-travel.test.js), [story](../../server/haven-latch-story.test.js), [camera survey](../../tools/haven/latchViews.js), [two guests](../../tools/haven/latchWalk.js) |

Thirteen human NPCs have dialogue. Tavi, Dessa, Inga, Bram, Sella, Linn, Perrin and Orro follow outdoor routes. Hob works in the tavern, Mile in the mill and Eda in the kiln yard. Finch mends nets at the jetty and Sivi dyes sails at the eastern quay. Kettle, the [spaniel](../../game/haven/citizenSpaniel.js), follows a ninth outdoor route in Dunlin. Nera, Iven and the children at the watch appear in the story without additional walkable NPCs.

The [indexed sheets](../../art/haven/heads) contain 140 head cels. Thirteen villagers have eight each. Four keeper hairstyles have nine each. The [outfitter](../../game/haven/tailor.js) offers eight choices each for hair color, skin, eyes, coat and scarf. Palette swaps add no new cels. The [pixel press](../../tools/haven/pixels/README.md) builds and imports the editable PNGs. [Round-trip checks](../../server/haven-pixels.test.js) and [in-game pose captures](../../tools/haven/portraitViews.js) cover different stages of the process.

## Journal and keepsakes

[Dunlin](../../game/haven/dunlinQuest.js), [Alder Run](../../game/haven/alderQuest.js), [Latch](../../game/haven/latchQuest.js), [the Dry Bell](../../game/haven/dryQuest.js) and [the Chain Drum](../../game/haven/drumQuest.js) share one journal. The entries below describe playable steps. The fifth chapter of the ferry story joins the paid watch and the miller’s call. Each player’s progress is stored locally by district and keeper ID or guest nickname when storage is available. These items have no trade or inventory value.

| Journal ID | Title | Recorded outcome |
| --- | --- | --- |
| `fare` | A fare for the dead | Tavi gives half of ticket 24. A keeper can bypass this stage. |
| `ticket` | The twenty-fourth ticket | Free the chain by winning or by surviving an escape and finishing the last phrase with Dessa’s help. A full combo victory also earns the crossing print. |
| `flour` | An answer in flour | Collect the barley letters, share them with Tavi and choose public or private news with Dessa. |
| `ledger` | The widow’s ledger | Sella or Bram pledges wages. Inga signs. Dessa awards the first watch seal. Sailing still requires consent. |
| `boarding` | The spare beat | [After the Dredger](../../server/haven-quay-story.test.js), take the boarding call and watch seal to Tavi. Choose a handline or a public roll with Dessa. Answer at the ferry for a blue watch ticket or a rubbing in gold chalk. |
| `hooks` | Supper on four hooks | Survive each of four standard practice phrases at 70% accuracy or better for the Low Table cup. |
| `trial` | All Hands | The board accepts a direct challenge. The journal gives a reminder after four lessons. At 80% accuracy or better with HP remaining, the four-key pass earns Hunter rank F, stamped brass and access to five-key rehearsal and Bellhart combat. |
| `spoons` | The spoons at Wick End | Inspect the orchard handles and trace the intake with Perrin to receive a whistling spoon. |
| `echo` | A reply in brass | Use Perrin’s spoon to find the hidden stair and return one complete bell call. The wheel turns. A voice answers. |
| `ash-yard` | A place at the fire | Send one supper order from Vey and return to Eda for a kiln token. The token records one of three dishes. |
| `thimble` | A dry first step | Identify the boat by its call. Hoist gold for a market welcome or crimson for privacy. The keeper receives one keepsake. |
| `windray` | Nine knots of red | Rescue the mother from the net. A scarlet knot marks the personal rescue. The wing scale records an unbroken release. |
| `net-calls` | The fleet in cork | Reading the gantry records three boat calls as a clue to the same quest. |
| `dry-chain`, `dry-roll`, `dry-chalk` | A bridge of links, A tide on the ceiling, The chalk keeper | Stages of one dungeon route. Admit two measures, ring 3 · 1 · 2 and cross the service chain. Fill both buckets, then drain the east bucket. Tracing the tide marks is optional. |
| `dry-sun`, `dry-reply` | A cup to spare, Down the speaking pipe | Send the cup to the orchard for a Blush pear pip or the ward for a blue organ reed. Ring 2 · 2 · 1 or 1 · 2 · 2 respectively for the optional reply. |
| `drum`, `drum-sun` | A tooth out of true, Sun in the millrace | Free the Dredger to finish the first entry. A winning full combo reveals the second. See [progression](PROGRESSION.md) for the bronze tooth and duet rules. |
| `burners`, `chalk-gong`, `customs` | The burners’ call, Half a loaf, Things worth remembering | The siphon puzzle, the optional blue letter unlocking salt bread, and local discoveries. These supporting entries add no separate quests. |

[Dunlin tests](../../server/haven-story.test.js) cover the wage branches, the assisted ending, schedules and save restoration. [Alder tests](../../server/haven-alder-story.test.js) check all 81 four-strike sequences, clue order, the optional letter and the single token. The full narrative still needs independent human review.

The [codex](../../game/haven/codex.js) has a hidden silhouette and eight illustrated leaves for each creature from F to SS+. The [mastery rules](../../game/haven/mastery.js) grant the deepest leaf for a perfect clear. The first personal clear of each creature yields one skill point across all weapons. Guests keep a local record. The [keeper service](../../server/haven-character.js) rejudges registered attempts. [Codex](../../server/haven-codex.test.js) and [character](../../server/haven-character.test.js) tests cover discovery, point ownership and retries.

## Arts and equipment

[Keeper Arts](../../game/haven/artsBook.js) offers Ghost Note, Cold Fingers, Overclock and Riposte. Each costs one point to equip. The [equipment page](PROGRESSION.md#keeper-arts-and-rescue-relics) draws on the same three personal rescue records. The Bellhart gives a Felt Clapper, the Windray a Sail Needle and the Dredger a Sun Ratchet. Each keeper can wear one relic independently of the three available points. These combat items have no resale price or trade function.

## Keeper profiles

The [profile](../../game/haven/profile.js) displays a portrait, Hunter rank, creature records and eight provisional [training marks](../../game/haven/musicianship.js). Three four-key enemy songs and three weapons make nine possible best runs. Five-key Bellhart uses a separate standard score record and contributes no profile marks yet. Each song contributes equally to the overall marks. A skill needs at least three examples in a run to contribute. The [room card](../../game/haven/callingCard.js) carries an unverified summary. No competitive rank comes from it.

The [public duet check](../../tools/haven/profileWalk.js) at `cbc5426` compared longsword and hammer records with replayed inputs, checked both readers, confirmed that character aliases stayed private and verified the return to the local book after the partner disconnected.

## Planned

The Dry Bell’s additional cooperative puzzles, the voyage to the second shore and later terraces remain [design work](WORLD_BIBLE.md). No unique-hour estimate or production concurrency claim follows from this inventory.
