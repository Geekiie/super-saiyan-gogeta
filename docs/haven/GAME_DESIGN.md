# Rhythm Haven · Game design

[Master specification](../../RHYTHM_HAVEN_MASTER_SPEC.md) · [World bible, including spoilers](WORLD_BIBLE.md) · [Acceptance criteria](ACCEPTANCE_CRITERIA.md)

An adventurer hears a familiar enemy across the marsh, follows its call and takes a friend into the fight. The friend knows the drum part. The adventurer has spent a week learning the fiddle. On the last chord they cut a chain that has been holding a ferry gate shut for nine years.

A keeper can now walk the canal district, meet its residents, descend the Dry Bell and explore the kiln and salt roads. The Bellhart, the Windray and the Dredger each have three weapon parts and eight codex leaves. A complete first region, skill trees and larger communities are still ahead. Use the [inventory](CONTENT_DATABASE.md) to distinguish playable steps from the longer narrative below.

Open **Character** with V or LB while exploring or before a fight. Name the keeper and choose hair style, hair color, skin, eyes, coat and scarf. Turn the figure through eight angles and walk in place. Switch between the full figure and a close-up with Z or L3. Save applies the appearance in town and combat. A canceled draft stays private. The lobby nickname still identifies the guest save.

Press **M** or controller **X** in town for the field atlas. Each keeper maps their own journey. Walk near a landmark to learn its name. Switch between visited districts with Left and Right or LB and RB. **L** or **Y** hides names. The journal also has an Open map button. Routes and carried objects offer clues without an objective arrow.

Open the [keeper profile](../../game/haven/profile.js) with **P** while exploring or **LB** in the journal. Switch between your book and your partner’s with Q or E, or controller X. Left and Right or LB and RB turn the weapon pages. Inspect a skill with Enter or A. The eight points show speed, accuracy, stamina, reading, coordination, technique, chords and holds. A dash means too few examples. Try the longsword for holds or the hammer for chords.

These are provisional training marks. Each weapon keeps one whole four-key run per enemy song. Five-key results have their own standard best at the Bellhart and do not enter these marks. Repeating the same part can improve that run. Learning another song adds equally to the overall picture. A visiting keeper appears under their lobby name with an unverified record. Their character alias stays private. Reading a partner’s card grants no credit.

In the Knotted Oar, ask Hob about four hooks or inspect the pans. The lesson uses the keeper’s actual bindings. A successful strike swings the matching pan. Stay upright and reach 70% accuracy in each exercise to earn a place at the Low Table. The next hook leads directly to Hob’s instructions. Replays are for review.

The Hunter board offers [All Hands](../../game/haven/oar.js) even to keepers who skip the lessons. Finish the four-key trial with HP remaining and at least 80% accuracy to go from F− to F. Hob’s brass records the best pass. Come back for a five-key rehearsal with a bell between the pans. A missed rehearsal costs no rank.

After promotion, press **C** in Dunlin and select **5K** for the Bellhart. The center bell moves under the thumb on **Space** or controller **A**. Your friend can play four keys or choose a different weapon. The first handbell enters at 1.504 seconds in the same recording. Both keepers meet at the final chord.

Open **Keeper Arts** with **K** while exploring or choosing an encounter, or **RB** in the journal. A first personal rescue gives one point and a relic. In Dunlin, spend the point on Ghost Note, Cold Fingers, Overclock or Riposte. Change your choice freely. On the Relics page, select one find for the journey or select it again to leave the ribbon empty. Use Left and Right or LB and RB to turn pages. Save with **S** or **X**. See [combat controls and effects](COMBAT_DESIGN.md#keeper-arts).

On Latch road, taking a rubbing and walking the salt road are independent choices. The fishing village rewards looking down at the water and listening for a boat. Finch can trace the clue on the keeper’s palm at any tide. Each keeper decides how to welcome the new arrival, even if the two friends choose different pennants.

## What the player learns from a fight

- **Listen to find it.** A visible antler turns in the reeds as a bell answers a drum across the water. The same shape and rhythm identify the animal in the codex. Use directional captions and environmental motion so players can find it with sound off.
- **Choose a part.** The sword follows the tune. A hammer could play the drummer's displaced accents while a bow holds through the answering horn. Let a player audition a short passage, see the hand pattern and change weapon before committing. Keep one ensemble clock.
- **Play the exchange.** Aim at a stable line on the left. Blue attacks and red guards share the same controls and distinct silhouettes. Let the right side show the result of the player's hands immediately. A missed attack gives the opponent a chance to strike. Protect already committed notes from sudden changes.
- **Recognize improvement.** When a player survives but the enemy escapes, point to one trainable passage. Let the player hear it again within a few seconds. Preserve the full song after a stamina break. The final stroke belongs to the musician who earned it.
- **Carry something home.** Victories teach a fact about the place, deepen an illustrated enemy record or open a route. Assign the permanent skill point once per completed enemy entry. Proficiency comes from demonstrated play across varied charts. Trial performances at the Hunter Tavern determine rank.

## Opening encounter in development

The first playable location is Dunlin market. Use WASD or the stick to move, Shift or RB to run, E or A to interact and J or Y to open the field journal. Follow the road east or press C for [encounter choices](../../game/haven/hud.js). Selecting an encounter walks the keeper to the crossing. A movement key or B cancels the approach. The lens lowers on the same stage while the keeper draws a weapon and the hart sets its hooves. The first notes appear after the stance. A second traveler can watch, walk away or opt into a duet before the performance.

The three weapon choices are longsword, hammer and daggers. The [chart](../../game/haven/bellhart.js) defines *A Bell Beneath the Reeds*, Prelude, version 1. Its ten phrases contain 90 note objects, including six holds, for 96 judgements. The opening has room to listen before the first input. The final pair lands at 55.034 seconds in a 66-second recording.

| Passage | What to teach or check in playtests |
| --- | --- |
| The first toll | Start on an inner lane and introduce the outer lanes separately. Can a new player find the line before the first bell at 1.504 s? |
| Across the water · Antlers lowered | The stag answers the sword's rising sweep in reverse. Can a player tell who has the initiative without looking away from the lane? |
| Second crossing | Repeat the gesture with extra accents. Look for missed outer lanes after a guard. |
| Brass on the wind · The hart returns | The first sustained notes stand alone. Can players see when to lift, including on a defensive hold? |
| Whitewater | First simultaneous pair, then a brief burst. Watch for a device blocking the second key and for one impact hiding the other. |
| A bell beneath the reeds · Last parry | The accent grouping returns in the opponent's answer. Can players identify the pattern on a second hearing? |
| Unbound | Both hands close the phrase. Let the last chord sound through the finisher. Check timing of the animation in a late hit, miss and full combo. |

The [room protocol](../../server/haven.js) negotiates the built-in duet and relays visual events. A partner's apparent hit confers no verified rewards. A [local osu!mania import](../../game/haven/library.js) belongs to private rehearsal. Keep user audio, maps, rankings and campaign progression separate. A familiar song can enter the public catalog after the team has the supplied material and appropriate permission. Each campaign enemy still needs its own musical identity.

## First hour to build

Introduce the region in short, skippable scenes punctuated by play. Keep direct access to the opening duel for repeat visits. The following sequence gives a first-time player a way to learn the same piece without being tested on every technique at once.

### 1 · A fare for the dead

At the Dunlin fish steps, Tavi sells a passenger a ticket. She folds it into a paper boat and lets it go. His second customer does the same thing. Follow either boat or speak to Tavi. The stream carries the tickets inland toward a shuttered gate. A ferry sign points seaward.

Let the player choose to buy a passage for someone or ask for work. Tavi parts a brass token at its dovetail and gives the keeper the passenger half. One line covers both paths.

> “Hold on to that. My mother checks them on the way back.”

Walking beside the canal reveals the practice barge, a return path, and the tower on the ridge. Open the map by discovery. Give a clear visual line from the brass dovetail to the matching shape on the tavern door.

### 2 · Supper on four hooks

At The Knotted Oar four pans hang in the galley. The cook taps two, waits for an answer and then adds the outside pair. Mirror the player's actual key bindings beneath the hooks. If the player takes no action, the cook finishes the phrase and offers another round. Experts can walk straight through. Offer calibration at the drum skin, with manual adjustment always available.

Dessa catches a falling pan. Its red outline introduces a guard. A swinging kettle teaches holding a note until its hook reaches the rail. Lowering a tray with both hands teaches a chord. The player can repeat any exercise independently, slow the approach or take a friend along. No food, money or rank is lost on failure.

### 3 · The twenty-fourth ticket

The tavern wall lists twenty-three missing people. Tavi has a ticket numbered twenty-four. The player can ask Dessa about the missing name or learn it by rubbing the brass against the old fare board on Latch road. A skiff from the tavern and a trail through the kilns reach the same meeting place. A friend who takes the other path can contribute a different clue.

At the causeway, the first hoof lands in time with the frame drum. Keep the preview opt-in. Offer a rehearsal before combat and a way to gather the party. Daylight, rain and the location of the sun continue through the fight. The official encounter is available around the clock. The existing Prelude is the first full performance.

| Outcome to author | World reaction | Next action |
| --- | --- | --- |
| Defeat | Tavi pulls the keeper onto the dock. A single wet hoofprint on the boards shows where to stand next time. | Retry immediately, rehearse the hardest phrase or leave by skiff. |
| Survive an escape | A broken link washes ashore. The scratch marks match the ticket. | Take a rubbing to Dessa. She can free the chain with the player's help in a shorter guided exercise. |
| Break stamina and finish | The sword cuts the trapped link. The hart rises and drinks from the opening. | Walk down the newly exposed steps. |
| Full combo finish | The last two inputs cross the blade's reflection with the blade itself. All twenty-three bells in the gatehouse turn toward the party in succession. | Award a personal illustration of the crossing. Keep the story reachable on an ordinary clear. |

The same clear should advance both eligible friends. A late spectator can request a replay or a new run. In mixed-skill parties preserve each player's own judgement history, including any assists.

### 4 · An answer in flour

At the bottom step, a damp paper packet comes up through the grate. Have the player unfold it. The inside is dusted with barley flour. It carries a child's coat measurement, a date nine years ago and a question.

> “Dessa, could you measure him again? I think I've done the sleeves too short.”

A second packet follows, then a dozen, all different sizes. The last is dated today. Let Tavi sit with the letters while the player decides what to tell the town. Publishing the news brings volunteer crews to the dock and freezes the survivors' pensions. Telling the families privately leaves the boats empty until Dessa secures wages. Both paths require the families' consent before a public crossing. Revisit the fish steps to see who has left work and who is still there. These choices affect personal commissions, available help and dialogue. They must coexist in the shared town.

## Beyond the first hour

**The Dry Bell, playable route.** At Dunlin’s ferry landing, ride the lift before or after the Bellhart duel. Read the float in the west glass, match the diamond marks on the east bells and cross the service chain. The casting turns when a keeper solves the counterweights. At the sun wheel, compare two requests for a single cup of water. Take home a pear pip or a blue reed. The journal gives an optional second call to hear the outcome on the walk back.

The [puzzles](../../game/haven/dryQuest.js) accept untimed choices and show every call in text. Friends share the space. Each keeper operates their own gates, can solve the route alone and keeps their own choice on this device. The lift returns them to the same room. Either gift opens the way through the sun wheel.

**Further dungeon play to develop.** In the lift, read the stroke of a pressure gauge and tap against its return. In the casting chamber, sustain one line while another player marks the release. Provide a solo arrangement with the same pulse. On the chain walk, use echoes and moving links to find the missing support. At each landing, let the party try another weapon against a short passage before risking a full encounter.

**First regional boss, playable.** Walk through to the [Chain Drum](../../game/haven/drum.js) and approach the sturgeon. Choose **Follow the chain** and then **Rehearse the quiet passage** to play the first reed phrase. Choose **Meet the Dredger** to select a weapon and play solo or together. A friend who has sent the cup can walk over to watch. Combat stays on the same deck.

Follow the horn call into the strings. The reed takes over as the water stills. The shutter opens a crack. On a win the final stroke breaks the tooth holding the chain. A winning full combo opens the whole view of the mill. In a duet both keepers must keep their combos for that ending. Listen through the wheel after the fight. Return by the south walk.

**The spare beat, playable.** Learn the boarding call from the mill and get the first watch seal from Dessa in either order. Take both to Tavi. He knows why the second beat is empty. Bring his knots to Dessa and choose between a handline for the families and a public roll on slate. At the ferry post, follow the knots by choosing **Tap, rest, tap, tap** at your own pace. A thread slips across the water. See [the two replies](WORLD_BIBLE.md#the-spare-beat).

**Next crossing to develop.** Carry the party and their skiff through the water into a barley field. Test the transition with one player disconnecting as the boat leaves.

**The widow’s ledger, further work.** The current route pays the watch through Sella or Bram and collects Inga’s signature. In the proposed expansion, after the decision about the letter, a wounded pilot checks an empty larder each market day. Help her find paid passage for the people keeping the gate open. A crew recruited at the tavern can replace a lost stipend, or an elected guild can fund a ferry from voluntary dues. Keep an attainable route for an unaffiliated solo player. Revisit the household after the first crossing to see who came home.

**The spoons at Wick End.** On dry mornings, a kiln worker keeps removing spoons from the alders. Find the tree which still rattles after its spoon comes down. Its roots touch an abandoned inlet. Divert a little water into the old reservoir to reveal a hidden practice chamber. The worker starts wearing a spoon at her belt and will later point out the route to travelers. Offer the clue again via the workshop log if the worker is elsewhere.

## Continuity checks for implementation

1. Record discovered clues individually. Resolve fare, letter, pension choice, gate access and illustrated reward separately. Repeated fights, reconnects and party changes must preserve choices and award each unique reward once.
2. Let friends with different story states meet on the same causeway. Show the inviting player's destination before consent. Keep personal choices private, and offer a short recap when a friend enters a later chapter.
3. An expert can bypass every exercise. A beginner can return from an assisted route and earn a fresh unassisted record. The two histories remain distinguishable.
4. Ask first-time players to play without coaching. After the first run, ask what the stag wanted, where to practice a release, how to meet their friend again and what they would try on a second visit. Record confusion alongside timing and performance data.
