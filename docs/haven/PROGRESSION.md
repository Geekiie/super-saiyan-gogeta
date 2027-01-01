# Rhythm Haven · Progression

## Demonstrated today

The local record is a replay of the strongest standard Prelude, Tollgate, Crosswind or Undertow performance for an exact chart and rules version. Bellhart scores at four and five keys are separate. The score sorts first, then accuracy. Practice, variations and recordings imported by the player cannot replace the standard best. A score measures that play. It grants no account level, rank or gold.

The first personal clear of each creature unlocks one skill point across all three weapons and both campaign key counts. The illustrated codex records encounters and the highest personal grade. The final leaf requires SS+. A guest has a local record per nickname. A registered keeper uses [server-verified journals](IDENTITY.md) and a separate persistent store. Retried submissions and seeded variants cannot grant another first-clear point. Party rescue, imported maps, rehearsal, lessons and replay viewing grant no clear credit on their own. The three creatures currently offer three points. The personal rescues, ferry print and wing scale follow a registered keeper across devices. Other field choices and keepsakes still belong to that keeper on this browser. A verified team rescue alone advances the local story. The paired ferry animation requires both full combos. Guests see the print when the ferry crosses.

### Keeper Arts and rescue relics

The [book](../../game/haven/artsBook.js) lets a keeper spend one permanent point per equipped art. Removing an art frees its point immediately. A keeper who has personally rescued all three creatures can equip three of the four arts. This is the first step toward specialization. Branching skill trees and the full scale of respecialization are open.

Each personal clear also unlocks that creature’s relic. The [journal](../../game/haven/claims.js) derives eligibility from clear history, so existing players receive earlier finds without replaying. A Bellhart rescue at either width grants the same Felt Clapper. A Windray rescue grants the Sail Needle and the Dredger grants the Sun Ratchet. Wear one or leave the ribbon empty. These finds cost no points. [Effects and trade-offs](COMBAT_DESIGN.md#rescue-relics) apply to full encounters. Outside Dunlin, inspect the equipment and change shortcuts. Return to town to change what the keeper carries.

Guests save the selected art mask and relic by lobby nickname. The [local register](../../server/haven-character.js) checks ownership against first clears, verifies the equipped choices at start and binds them to a replay. A keeper can save both choices in a single transaction. Guest rooms check combat outcomes from the submitted inputs. Competitive entitlement, trading and ownership across guest devices remain outside that system.

### The Chain Drum

Sending the cup to the orchard or ward opens the boss route. Both keepers must do this independently. In the [public guest build](https://geekiie.github.io/super-saiyan-gogeta/), a solo win or verified team victory frees the Dredger and adds **A tooth of bronze** to the [journal](../../game/haven/drumQuest.js). A winning full combo records **Sun in the millrace**. A duet requires both full combos for that scene. Watching or rehearsing grants neither.

On the [local keeper service](../../server/haven-dredger-character.test.js), a verified duet rescue can finish the local story. The bronze tooth and millrace entry follow the keeper’s own verified clear and full-combo clear respectively. The [chapter store](../../game/haven/chapters.js) restores those facts from the keeper record. The cup choice remains on the device.

**The spare beat** follows that rescue. Listen through the wheel to learn the call. Collect the first watch seal from Dessa before or after visiting the wheel. Tavi ties his measure and Dessa offers a handline or a public roll. Confirming either commits the choice for this story. Answering at the ferry earns one blue watch ticket or one rubbing in gold chalk. Repeating the call grants no second keepsake. [Quay tests](../../server/haven-quay-story.test.js) cover both orders and the two instruments.

## First watch

At the Knotted Oar in Dunlin, inspect the Hunter board by the name slab. **All Hands** tests four keys. Finish with at least 80% accuracy and health remaining to advance from F− to F. The brass in the journal keeps the best passing mark. The board then offers five-key practice with the bell in the middle. The [Bellhart selector](../../game/haven/hud.js) opens five-key combat at the same rank. Each keeper chooses independently. A four-key partner can still join. Passing earns no enemy credit. F is the first promotion. The score’s letter grade measures just that attempt.

A guest saves the mark locally under the lobby nickname. A registered keeper’s rank is awarded after replay verification. A second pass can improve the mark. Rehearsals, retries with lower scores and watching a replay cannot replace the best. The Hunter board offers F. Promotions above F remain open.

## Direction for persistent play

| Player question | Record | Rule |
| --- | --- | --- |
| Can I clear this pattern? | Skill estimate per lane count and pattern class | Estimate from recent diverse, verified charts, include uncertainty and cap repeated evidence from an easy encounter. |
| What can I wield? | Weapon proficiency | Require demonstrations of recognizably different mechanics including releases. Never earn hammer mastery with a sword. |
| What have I discovered? | Codex, personal story and travel journal | Grant a permanent skill point once on first completion of a distinct canonical enemy. Preserve the claim through retries and migrations. |
| Which commissions can I take? | Hunter rank from F− through SS+ | Offer a named advancement trial in a Hunter Tavern. Let a four-key specialist retain a high rating without requiring a seven-key chart. |
| Can I help my friend? | Party contribution | Scale by arrangement and role, preserve the other player's opportunity to earn a clear. Track assistance separately in competitive records. |

## Keeper profiles

Press **P** in town or the journal. Switch between keepers with **Q/E** and compare weapons with the arrows. Each of eight training marks summarizes performance in the three official four-key encounters. [Musicianship](../../game/haven/musicianship.js) measures the final judgement stream. Speed looks at consecutive fast onsets, stamina at busy four-second passages, reading at rhythm and guard changes, coordination at hand transitions, technique at turns, repeated fingers and held lanes. Chords use the weakest finger and holds use the weaker endpoint. Accuracy covers every judgement.

An axis needs three examples in that play. Leave it blank when evidence is missing. Keep the best whole play by accuracy per song and weapon, breaking ties in favor of a full combo. Average the available weapon values for each song first, then give every song equal weight. Repeating one easy seed cannot generate extra contributions. These marks are provisional. Historical clear totals alone cannot reconstruct them.

## Rating research

The [osu! weighting system](https://osu.ppy.sh/wiki/en/Performance_points/Weighting_system) gives lower-ranked performances decreasing influence. The [osu!mania difficulty code](https://github.com/ppy/osu/blob/master/osu.Game.Rulesets.Mania/Difficulty/Skills/Strain.cs) tracks column and overall demands. [Etterna’s skill sets](https://github.com/etternagame/etterna/blob/master/src/Etterna/MinaCalc/MinaCalc.h) illustrate how pattern strengths can diverge. [Glicko-2](https://www.glicko.net/glicko/glicko2.pdf) separates rating, rating deviation and volatility for head-to-head play.

Use those distinctions to test a future competitive rating against repeated easy charts, one exceptional best result, abrupt changes of weapon, sparse samples and long breaks. Validate against diverse player histories before using it for access or matchmaking. Three official songs cannot establish a stable competitive scale.

First implementation gate for permanent progression requires stable account authentication, versioned authoritative transactions and idempotent unique claims. Test a retry, disconnect after a commit, duplicate submissions, simultaneous tabs and a save migration before issuing anything with trade value. Details remain open in [the acceptance checklist](ACCEPTANCE_CRITERIA.md).
