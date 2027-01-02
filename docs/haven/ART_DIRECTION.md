# Rhythm Haven · Art direction

[Master specification, section 4](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L209) · [World bible](WORLD_BIBLE.md) · [Game design](GAME_DESIGN.md) · [Acceptance criteria](ACCEPTANCE_CRITERIA.md)

## The last crossing

At dusk a white hart comes down to the abandoned landing. Its antlers carry the same little bronze bells that hang from the aqueduct. When the keeper strikes, bells swing on both sides of the water. A player with the sound muted should still see that something across the channel has answered.

This is the visual premise of Reedwake. Give each region a different relationship between its landscape, its livelihood and its music. Let the player recognize the sound of a place from a single still frame.

**Current scope.** The market, bridges, two building interiors, the sounding vault, western kiln road, Latch and the causeway are explorable. The distant skyline beyond Vey remains scenery. Walk under different conditions including night, rain and late afternoon.

## Shape, color and light

Reedwake's three long curves are the arch, the sag in the bell rope and the gold inlay beneath the combatants. Repeat them at different scales. Break the symmetry with the broken ferry chain, mismatched piers and the height of the village on the two banks. Use wear to tell the story. Salt gathers under a brass eye. The quay is full of warm windows, yet no boat is tied to the landing.

| Visual role | Reference colors | Use |
| --- | --- | --- |
| Outlines and deep shadow | `#181229` · `#191932` · `#28162E` | Preserve a continuous silhouette in front of both bright water and dark stone. Use indigo in the shadow of white fur. |
| Keeper and partner | `#16606C` · `#DE252A` · `#773FBB` | Default to red and violet scarves. Players can match colors and hairstyles, so separate the keepers in depth and keep both silhouettes legible in motion. |
| Bellhart | `#EFEEE3` · `#EC9637` · `#5EF6E4` | Give the hart the largest area of ivory in the frame. Keep the copper tines, pendant and eyes distinct in profile. |
| Copper, stone and chalk | `#A3694D` · `#665364` · `#FFE79F` | Save narrow gold edges for sun-facing lips, rings and seams. Let submerged stone shift toward the cool color of the water. |
| Rhythm interface | `#51CEFF` · `#FF766C` over `#131F32` | These are the default strike and guard colors. Respect custom colors and preserve the separate sword and shield cues. |

The sun is the brightest sustained light. Place it in the gap between opponents, high enough to keep it off the blade and the stag's face. Use short white accents for impact. An attack should still read with flashes disabled. Group the village into warm roofs, a band of dark galleries and a few lit windows. Tiny highlights over an entire facade will compete with fingers reading notes.

The HD-2D study informs two choices. [Acquire's production interview](https://www.unrealengine.com/spotlights/octopath-traveler-s-hd-2d-art-style-and-story-make-for-a-jrpg-dream-come-true?lang=en-US) describes how combat lighting can connect an effect to its surroundings. [The pixel artist's account of visual development](https://nintendoeverything.com/octopath-traveler-devs-on-character-origins-visual-style-initial-hd-rumble-plans-much-more/) discusses the balance between apparent pixel size and scene depth. In Rhythm Haven those principles lead to responsive bells and ripples, a shared light direction, and a fixed character grid inside a perspective scene. Author original artwork, silhouettes, layouts and movement for each region.

## Compose the encounter

[Dunlin](../../game/haven/dunlin.js) supplies the live Three.js scene. [Field camera](../../game/haven/fieldCamera.js) adjusts its existing lens and position during the fight. [World](../../game/haven/world.js) updates the stage and [duellists](../../game/haven/duellists.js), renders them together, then draws the [highway](../../game/haven/highway.js). The highway reads the encounter clock. Camera or shader time must never affect judgements.

| Constraint | Reedwake reference |
| --- | --- |
| Space | Y points up. A unit is a metre. The stable combat mark sits at (43, 0, 6) on the eastern crossing. Canal water is at Y = −1.2. |
| Camera | Perspective, vertical FOV 38°, pitch 0.214 radians and base distance 12.9 m. Shift the projected center to 66.5% across for one keeper, 68.35% for two. |
| Rest pose | The keeper arrives near (41, 0, 6.06) and faces the hart. Test the sprite cutouts, bell and both weapon tips at rest, in a lunge and in recovery. |
| Play space | Keep the space between the actors open through a lunge. Place the second keeper farther upstage. Reserve the channel beneath the arch for the ending. |
| UI clearance | The default highway covers 28.35% with the left edge at 11.7375%. Its size and horizontal position can extend into the left 44%. Keep eyes, weapon contacts and narrative clues clear of that area. Check the upper vitals and lower song strip with the UI enabled. |
| Camera movement | Zoom contributes up to 9.3% magnification at full strength. Reduce magnification on narrow screens. Reduced motion skips camera travel and shake. |

To frame another battle, block in feet, eye lines, the largest weapon arc and a second player before building distant scenery. Project those points with the final camera after its projection matrix has been updated. If the viewport changes, refresh both the projection and its inverse. Keep the horizon and hard architectural edges away from the eyes. Check the composition again during the fastest attack and the widest camera move.

## Authoring scale and movement

Draw faces in the indexed [pixel sources](../../tools/haven/pixels/art). Each cel is 32 × 32. Place the eye anchor at row 20, eight pixels above the shoulder line in a neutral pose. Keep the jaw tapered and close to the scarf. Use three rows for each open eye. A short lid sits over the darker iris and a single brighter pixel carries the chosen eye color. Keep the cream corner small. On all four keeper cuts the iris centers stay three pixels apart. Read the `k` swatches on row 20 in zero-based coordinates. The pair at x = 14 and 17 moves to 16 and 19 at three-quarter view. Only x = 18 remains in open profile. The [topknot](../../tools/haven/pixels/art/partner.js) uses the same face anchors. Follow the ribbon around the bun through all eight directions and check the fringe over the far eye when the head turns.

The [outfitter](../../game/haven/tailor.js) draws the actual keeper in the selected colors. Check the walk, blink and turn at full length, then zoom in with Z. Compare Windswept, Topknot, Gale and Briar under the same light. Use `node tools/haven/poses.js` to review stride, shoulder and hand motion across all facings. Use [the headless editor workflow](../../tools/haven/pixels/README.md) to export, paint in an indexed PNG editor, import and verify the palette. The [runtime](../../game/haven/headAtlas.js) copies opaque runs exactly. Check native size and 3× with `node tools/haven/dunlinViews.js --portraits`.

### Face review

The two generated studies of keepers and residents served as reference for hair masses, shadow and proportion. Every shipped head comes from the authored pixel rows. The [press](../../tools/haven/pixels/press.js) exports [indexed sheets and palettes](../../art/haven/heads) and [the game atlas](../../game/haven/heads.json). It decodes each sheet and compares every pixel. Keep reference images outside the runtime and out of the atlas.

1. Run `node tools/haven/pixels/proof.js review`. Compare `cels.png` at native scale with its 6× nearest-neighbor enlargement in `output/playwright/haven/ink/review`. Check the brow, hairline, chin, ear, profile and closed lids. The [proof](../../tools/haven/pixels/proof.js) renders the source frames directly, including the braced combat profile. In `turn.png` and its 3× enlargement, inspect each head attached to its body through eight directions. Watch the back of the skull, fringe, cheek width and gap at the collar as the head turns.
2. Rebuild with `node tools/haven/pixels/press.js`. Run `node tools/haven/pixels/press.js --check` to detect stale output. Use [the portrait capture](../../tools/haven/portraitViews.js) for the live town actors, then check both Latch residents separately. A contact sheet alone cannot reveal an overlap with a moving scarf or weapon.
3. Have another reviewer inspect the native frames and the game view. Rework defects and repeat the same comparisons. On the fourth keeper pass the reviewer accepted all 36 cels, four cuts with five directions, three blinks and one combat profile each. On the second resident pass the reviewer accepted the 104 cels for thirteen people, including 39 blinks. These reviews cover the frames examined. Seek player feedback on readability in motion and unfamiliar combinations of complexion, iris color and hair.

### Equipment and movement

- **Actors.** Work at 36 source pixels per metre in [spriteRaster](../../game/haven/spriteRaster.js). The foot pivot is the origin and drawing Y increases downward. A 1.95 m silhouette occupies roughly 70 source pixels. Leave additional transparent space for attacks, antlers, loose cloth and extreme poses. Draw the rear limbs, torso, front limbs and carried objects in their intended occlusion order. Check every joint at maximum reach.
- **Pixels in motion.** Pose the parts and rasterize them back onto the same grid. The sRGB data texture uses nearest filtering without mipmaps. Current pose drawing targets 48 Hz, or 20 Hz in reduced motion, with an immediate redraw for a new strike. Body travel, shadows and trails can update on render frames. Note feedback must remain immediate during a chord.
- **Ground.** The 1152 × 224 paving texture covers a 24 × 4.66 m repeat, about 48 texels per metre on both axes. Keep the center ring round in plan view. Perspective foreshortening will flatten it on screen. Place chips, uneven mortar, fallen leaves and dappled shadow in the same coordinate space. Inspect a steep viewing angle for sparkling mortar.
- **Architecture.** Build actual depth into arches, capitals, timbers, eaves and bell skirts. The masonry shader samples a grain grid at 27 cells per metre on X and Z and 42 along Y. This is surface variation, a separate scale from actor pixels. Use a few broad planes of value at a distance. Give details near the crossing a clear material, joint or purpose.
- **Foliage.** Pin roots and vary bend along each stalk. A stem and its seed head must agree at their joint. Keep the highest contrast on sunlit tips. Use cutouts in the distant orchard and a few soft, out-of-focus branches in the nearest corners. Verify that the branches never cross the player or cover a judgement.

The [keeper](../../game/haven/spriteKeeper.js) carries the action through the shoulder, scarf and blade. A sword draws a white and sky-blue arc, a hammer sends an amber ring from a heavy impact, and daggers make short crossed jade cuts. Check both the silhouette and the location of the contact. For [the hart](../../game/haven/spriteBellhart.js), start the warning in the head and carry weight through the forelegs. The chain is the target of the winning stroke. The bell comes free about 0.18 s into the finish and hits the stone about 0.79 s in.

**Winning full combo.** After the bell lands, the [*Halfpenny*](../../game/haven/spriteFerry.js) appears beneath the arch as the hart departs. Twenty-three lights trace the return of the people aboard. The canopy lamp line keeps that count when reduced motion holds the apparition still and suppresses the flying lights. The boat uses a 136 × 88 texture on a 5.44 × 3.52 m plane, a coarser 25 texels per metre to preserve its silhouette at distance. Leave the open channel empty for ordinary victories.

## Rendering contract

`createDunlin(ctx)` owns the town scene, camera, terrain, landmarks, sky, planting, lights, weather and [canal](../../game/haven/dunlinRiver.js). An 18-minute day and shared rain cycle modulate the sun, hemisphere, fog and water. The 1408 × 1088 town reflection atlas captures architecture. Separate shaders animate ripples and lantern light. A shared actor design carries through [interiors](../../game/haven/interiors.js) and the [Alder Run](../../game/haven/alder.js) trails. These stages allocate on first visit and release when leaving the world.

In [Latch](../../game/haven/latch.js), keep the bridge inscription readable in reflection at low tide and the raised loft visible from the stairs. The paired [water](../../game/haven/latchSea.js) and [sky](../../game/haven/latchSky.js) views put the windmills above a band of sunlit foam. Let the camera rise at the lookout. Inspect the gold and crimson views of the landing, with and without rain. Test the cutaway roofs at the approach to each house.

## Earlier standalone lighting study

The measurements and render features below describe the isolated [causeway study](../../game/haven/causeway.js). For the live scene use the [Dunlin evidence](DEVELOPMENT_LOG.md#dunlin-evidence).

`createCauseway(ctx)` returns `{scene, camera, update(dt, t, view), dispose()}`. Time is in seconds. Build static geometry and paint textures at mount. Animate uniforms, transforms and dynamic buffers during play. Use the game's supplied `THREE` and renderer. Restore any previous render target, leave the renderer's global color and lighting state intact, and release only the resources owned by the stage.

| Technique in the study | Where the approximation ends |
| --- | --- |
| The warm directional light comes from (−6, 11, −9) with color `#FFDDA6` and intensity 2.75. The hemisphere adds cream sky and muted rose ground at 1.85. Sprites combine Lambert shading with their own emissive color and a painted rim. | The masonry uses authored vertex colors, directional value changes, grain and distance haze. It does not receive lights like a physically based material. Review actor and stone together when changing the lighting. |
| A soft contact patch and the animated cutout projected onto the lane follow each actor. | Projection assumes a flat lane. Steps, slopes and bridges with openings need a receiver that clips and follows the terrain. |
| The lake samples a 768 × 384 mirrored scene capture. The fragment shader reprojects it and distorts it with moving ripples. A strong impact sends a ring across the water. | The capture happens once, before actors mount. It contains static architecture and sky. The *Halfpenny* has a separate, rippled reflection. Free camera travel, actors and changing weather require a different capture strategy for accurate reflections. |
| Warm light shafts, glows at windows, several depth-separated mountain layers and prefiltered foreground leaves convey distance. | These are local art effects. General volumetric scattering, scene-wide depth of field, temporal lighting and occlusion through moving objects still require development. |
| Two damped oscillators drive hanging bells from impact intensity. Grass, vines, dust and near branches respond to time. | The pulse currently follows local impact strength. A separate shared event is needed for exact agreement between clients. The stage accepts `backgroundActivity` but the current options expose reduced motion and reduced flashes. |

Canvas textures carry sRGB data. The custom pigment and lake shaders write display colors directly for the current render path. When adding post-processing, verify the direct view and the reflected view against the same palette before changing the transfer function. Protect the highway from tone mapping, scene shake, bloom and blur.

## Review before accepting a scene

Start the local room service with `npm run haven`. In a second terminal run `npm run haven:play -- --quick` for a short check, `npm run haven:play -- --video` for the entire encounter, and `npm run haven:play -- --duet` to inspect two clients. The [browser harness](../../tools/haven/play.js) writes local captures under `output/playwright/haven/`. Examine the actual frames at native size and scrub the video. A scripted score only demonstrates that the test inputs reached the game.

1. **Read the causeway at rest.** At 16∶9, check the anchors above within two percentage points at idle. Find the two faces, hanging bells and gap under the arch at a glance. Spot the worn mooring and broken chain on a second look.
2. **Read a performance.** Review an attack, guard, missed guard, chord, hold and release with the HUD on. Check that a viewer can locate the impact, distinguish the partner and read the upcoming notes without waiting for a trail to clear. Check four and five campaign lanes, six and seven private lanes and both extremes of highway position and width.
3. **Test contact and depth.** Inspect the blade tip, boots, hooves, tree trunks and stem joints frame by frame. Look for floating feet, a cast shadow cutting through water, missing limbs, transparent planes sorting in front of a solid opponent and shimmer during camera drift.
4. **Test accessibility and framing.** Repeat a strong hit with motion and flashes reduced independently and together. Verify steady framing, a readable action silhouette, subdued glints and no impact-driven bell swing or ring when motion is reduced. Inspect portrait, 4∶3, 16∶10, 16∶9 and ultrawide windows for exposed edges.
5. **Check the last phrase.** Compare a miss, survival, victory and full combo. Check the bell at release, landing, the open water and the return to results. Replay and restart to catch a stale effect. Ask a player what changed at the landing before explaining the story.
6. **Measure costs.** Separate cold scene creation and shader compilation from steady frame times. Record viewport, browser, device, p50 and p95 frame intervals and any input delays. Visit another world and return repeatedly. Check both resource counts and room continuity. Revisit the scene on lower-powered hardware before treating performance as approved.

### Current evidence and open work

A standalone Chrome check examined landscape through 1920 × 1080, 720 × 1280 portrait, 1024 × 768 and 1920 × 720 ultrawide, plus zoom, a strong strike and reduced motion. At 16∶9 the rest anchors measured 52.73% and 79.71% across and 70.20% down. The 1.95 m reference measured 23.14% of screen height. A simulated 0.90 impulse produced about 0.37 radians of peak bell swing and no impulse-driven swing with motion reduced.

The environment alone at 1280 × 720 drew 19 calls, 78,080 triangles and 391 points in a steady frame. Six additional mount and disposal cycles exercised five target sizes each and restored the incoming render target. Renderer counts for stage geometry and textures returned to zero. These observations describe the local scene harness. They exclude sprites, the highway and network load.

An isolated ending check with both stage and actors compared two wins at approximately 2.5 s after the finish. The ferry and its reflection appeared with the full-combo flag and the ordinary win showed an empty channel. A separate frame showed the ferry with motion and flashes reduced. This test supplied the outcome directly. Check the full song transition with the judge, music and results active. Cold shader compilation, low-end graphics, input readability under extreme settings and human enjoyment need their own checks.

For the first explorable settlement, preserve the sense of a working quay. Follow a street from the fish steps to the windlass tower, showing how water reaches the upper houses. Let weather affect wet timber, chalk, cloth and reeds differently. Check the route in rain, at noon and after dark, from both directions. Build navigation, enterable structures and the transition into combat before accepting the town as a reusable visual standard.

## Reading the score

[Indexed note sheets](../../art/haven/notes/README.md) preserve the gem, bar and circle silhouettes. The sword points upward on a blue strike. A red guard has a shield. Pick an integer-sized emblem for the note at its final device resolution. Keep both shapes legible in the alternative palette. Run `node tools/haven/notesViews.js` and `node tools/haven/framing.js --notice` for the standalone art and the live encounter. [The field atlas](../../game/haven/folio.js) uses original stamps on a four-pixel-per-metre grid. Roads and vegetation fade to blank vellum at the edge of the ground the keeper has surveyed.

The [Keeper Arts book](../../game/haven/artsBook.js) repeats the same four 28 × 28 enamel cuts in the [in-play display](../../game/haven/artsHud.js). A raised glove, a note, a clock and a counterstrike should stay distinct by outline. The [rescue relics](../../game/haven/relics.js) have separate 32 × 32 drawings. Preserve the dark rim, the upper-left glint and the story detail that identifies each find. Compare a bell, a needle and a ratchet at their smallest results size and inside the book. Run `node tools/haven/pixels/relics.js` for [the icon proof](../../tools/haven/pixels/relics.js) at 1×, 2× and 8× on dark and light grounds.

The revised traveling keeper has a 33-pixel hip height, a 17-pixel spine and a 58-pixel eye height. Fit a narrow belt and tapered boots around those joints. Preserve contact with the ground during running, and keep the neck attached when a character leans forward. Draw the pommel behind the nape so the brass tip stays out of the face. The [battle pose](../../game/haven/spriteKeeper.js) lowers the hips into a guard and offsets the hand to preserve the tip path.

## Checking a keeper before a fight

Open the Outfitter with **V**. Use **F** for the combat guard and **Z** to inspect the face. A controller uses R3 and L3 respectively. Turn with the shoulder buttons. X or Square cycles weapons in combat view without changing equipment. The two views use the same palette and head stamp as the street and battle. Check all three weapons against the window frame. No point, pommel, ribbon or boot should clip.

On Umber and Ebony the lower Chestnut iris used to coincide with the cheek highlight. Keep the darker two-pixel ramp and the warm off-white on those pairings. Compare the [palette and pose tests](../../server/haven-guard.test.js) with the [two-player browser check](../../tools/haven/lookWalk.js). The [review log](DEVELOPMENT_LOG.md#guard-preview) records the visual review. Verify the count-in clears both combatants with `node tools/haven/framing.js --notice`.

## Silhouettes in motion

Keep the starting outfit readable from street distance. A teal tunic, scarf, belt, sheath and boots carry the silhouette. Let the supporting leg take the weight, bend the other knee and roll the foot through the step. Lead the arm swing from the shoulder and let the elbow follow. Keep residents balanced over their feet when they lean into a task. Fit hats to each turn of the head and check the brim against the brow in all eight directions.

The midnight-blue rhythm field borrows its brass edges from the causeway. Reserve the brightest highlights for the strike or guard symbol, the hold and the contact line. Keep the view of the combatants open between the nameplates and the phrase cue.

### Attack silhouettes

The [fight renderer](../../game/haven/duellists.js) paints a short sequence of frames around the weapon tip. A sword swings through a blue crescent, twin daggers leave hooked turquoise strokes and a hammer carries broad amber echoes of its head. Keep the partner’s strokes violet. Let a linked finish hold its arc for 340 ms. Preserve the eyes and keep the feet on their contact plane.

Anchor the enemy smear to the moving antler, wing, tail or armored head. Carry the line of action through contact and let it taper into recovery. Give the current hit priority over a second windup in quick passages. Check both normal play and **Reduce motion**.
