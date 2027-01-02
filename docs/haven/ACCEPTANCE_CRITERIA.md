# Rhythm Haven acceptance criteria

The [master specification](../../RHYTHM_HAVEN_MASTER_SPEC.md) is authoritative. Source links map the charter and all 37 sections to the checks below. Read a list with its heading. For a prohibition, check that the defect is absent. For a proposed example or experiment, record the trial and decision. A required outcome stays open until verified in its full stated scope.

[Current soundtrack request](#soundtrack-request) · [Dunlin review](#dunlin-review) · [Development phases](#33-development-phases) · [Quality review](#34-quality-control) · [Release criteria](#36-definition-of-completion)

## How to update

1. Keep incomplete, partial and unverified work open. Capture progress and known issues separately. Each box covers its entire linked passage. Check the individual systems as well as the integrated milestones.
2. When verified, change `[ ]` to `[x]` and append ` · [evidence](relative/path.md#section)` on the same line. Link to a repository record with build, reviewer, conditions, actual results, limitations and relevant artifacts. Paths are relative to this document. Reopen on regression or stale evidence. Repeat ongoing checks each milestone.
3. Run `node tools/haven/coverage.js` at the repository root. Add `--json` for per-section counts or `--strict` to fail while items remain open. Counts describe recorded checks only. They cannot measure completion percentage, judge artistic quality or establish whether evidence is sufficient.
4. After an authorized spec revision, review the diff, update all changed passages and line links, reopen affected checks and refresh the digest below. Keep source links in order. Each list entry gets its own box with the original label. Only list introductions, phase headings and concept headings may be unboxed. Preserve these conventions when adding criteria.

Master SHA-256 (UTF-8 with LF) `01ac5012c5a20d60a97d719ffdfb7034f6adee3a35fd196b59620ef9de74064e`

## Soundtrack request

The subsequent music request supplements §§13, 28, 29 and 36. Record it separately from the master.

- [ ] MUSIC-1 · Prioritize iconic songs familiar to osu! players for most of the soundtrack. Use user-supplied files or an authorized connected or local library. Record track identity, source, permitted uses and redistribution rights before including tracks in a public build. Never fetch or reconstruct protected recordings. Report actual coverage and any missing permissions. Preserve the target of at least 1,000 distinct original enemy compositions and track imported songs separately.

## Dunlin review

The independent checklist review compared `ebddba4` with `3544a75` and reran checks during integration. The [development log](DEVELOPMENT_LOG.md#dunlin-evidence) records the milestone. Checked mechanics apply to the playable content in the [inventory](CONTENT_DATABASE.md). Recheck them when the roster or player count grows. The first region, player acceptance and release gates remain open.

### Later player directions

| Direction | What to verify on each build |
| --- | --- |
| Keep the encounter in the overworld | Follow the keeper over the bridge to the marked paving. The camera turns to frame the actors on the right. Both take their stances before the notes appear. A nearby player can walk around the fight without joining. Compare [camera](../../game/haven/fieldCamera.js), [encounter](../../game/haven/world.js) and [observer captures](../../tools/haven/observe.js). |
| Inset the lanes and separate notes at speed | The later direction supersedes the original default width in §8. Preserve that linked source check for traceability. [Layout v5](../../game/haven/settings.js) defaults to 28.35% width, a 11.7375% left gap, 80% note size and a 1.16 s approach. Wheel zoom adjusts battle framing independently of the lanes. [Browser checks](../../tools/haven/play.js) measured 408 px at x = 169 on a 1440 px screen and 299 px at x = 124 on a 1056 px screen. [Migration checks](../../server/haven-settings.test.js) preserve calibration and custom layout values. Review dense charts with players. |
| Author genuine pixel art | The [pixel workflow](../../tools/haven/pixels/README.md) uses editable indexed PNGs and per-pixel source. [Round-trip checks](../../server/haven-pixels.test.js) cover the 140 head frames for 13 villagers and four keeper cuts. Review the topknot in all eight directions, especially the hair tie, three-row eyes and the far eye beneath the fringe. Character appeal, all other assets and Aseprite application testing remain open. |
| Create and customize keepers | [The outfit checks](DEVELOPMENT_LOG.md#the-salt-road-and-the-outfitter) cover guest names and saved palettes in town and duet, canceled changes, guest isolation and a local passkey restore. [Battle preview checks](DEVELOPMENT_LOG.md#guard-preview) cover the mirrored close-up, three grips and corrected Chestnut eyes. Exercise controller controls and the complete flow with players before accepting the interfaces in §30. |
| Deliver each playable update | Publish guest builds to the existing game. Verify the public revision and the player’s explicit Update action. Check both sockets, movement and music after installing from an older portable page. See [the guest release checks](DEVELOPMENT_LOG.md#the-salt-road-and-the-outfitter). |

### Reproduction and limits

- **Town and wilderness.** The [two-client tour](../../tools/haven/explore.js) entered the Knotted Oar and Saffron Mill. Its presence report showed separation and reunion, with one player visiting the mill. The [Alder walk](../../tools/haven/questWalk.js) recorded 87 s and 94 s themes, the bell sequence and a local keepsake across a return and reload. [Alder tests](../../server/haven-alder.test.js) covered roads in both directions at 30 and 144 Hz. Ground height ranges from 0.28 at the entrance to 13.12 at Vey lookout. All 81 possible four-strike calls were exercised in [story tests](../../server/haven-alder-story.test.js). The [tavern tests](../../server/haven-story.test.js) exercised the board rumor, four lessons and independent decisions. Rank trials, parties and guild recruitment remain open.
- **Salt road.** The [Latch walk](../../tools/haven/latchWalk.js) checks the shared village, both steps to the loft, the hidden path, the three knocks, alternative welcomes, keepsakes and return by skiff. The [scene survey](../../tools/haven/latchViews.js) covers occlusion and cleanup. Review clue discovery with players who have never seen the route.
- **Rendering.** The independent [scene run](../../tools/haven/dunlinViews.js) compared the market and ferry at 1152 × 720 in clear daylight and rainy darkness. Lanterns, shadows, fog and water reflections changed visibly. Sampling [the sky clock](../../game/haven/explore.js) once per second for 1,080 seconds yielded dawn, day, dusk, night and rain, with daylight spanning 0.08 to 1. The simulated bridge approach reached its mark within 0.066 m over 655 frames in Chrome on an RTX 3060 Ti. Geometry and texture counts returned to baseline. The scene harness uses a simulated companion and excludes rhythm UI.
- **Live observation.** In a separate full [two-client run](../../tools/haven/observe.js) at 1280 × 800, the performer received scripted input. The other Chrome context moved freely, opened its journal, received all 96 strike and release events through the ferry ending, started zero battle songs and sent zero scoring packets. The visitor can overlap the performer as a translucent silhouette. The observer sees the world action only. Rhythm-lane spectating, public encounters and four-person parties remain open.
- **Accounts and codex.** The first targeted run passed 87 of 88 tests. The [passport fixture](../../server/haven-passport.test.js) lacked the new head atlas. After adding it, all 88 passed with the four browser flags below. A [virtual passkey and local Worker](IDENTITY.md#verification) exercised restart, expiry and sign-out. A [timed claim](../../server/haven-claims.test.js) survived remount and reload. [Concurrent retries](../../server/haven-character.test.js) awarded one first-clear point. [Codex tests](../../server/haven-codex.test.js) covered the silhouette, all eight Bellhart grades and the final SS+ sketch. The [book](../../game/haven/codex.js) now covers the Bellhart, Windray and Dredger. Full-roster balance, book completion rewards, account recovery and authenticated shared-world identity remain open.
- **Music.** The [recording inventory](MUSIC_AND_BEATMAPPING.md#recordings-and-provenance) separates the Bellhart score from the three exploration loops. Browser playback checks confirm source starts and stops. Judging transition quality and beat clarity still requires listening. The [private songbook](../../game/haven/setlist.js) supplies no public osu! catalog.

Reproduce the focused review from the repository root in PowerShell. For the last three commands run `npm run haven` in a second terminal. Captures are local under `output/playwright/haven`.

```powershell
node tools/haven/pixels/press.js --check
$env:HAVEN_BROWSER_ACCOUNTS = '1'
$env:HAVEN_BROWSER_PASSPORT = '1'
$env:HAVEN_BROWSER_CLAIMS = '1'
$env:HAVEN_BROWSER_RECORDS = '1'
$suites = 'account','alder','alder-story','character','claims','codex','observe','passport','pixels','presence','settings','story','travel','wayfinding'
$paths = $suites | ForEach-Object { "server/haven-$_.test.js" }
node --test @paths
node tools/haven/dunlinViews.js --cast --name=checklist --walk --audit --peer --rain=.68 --daylight=.11 --size=1152,720 spawn ferry
node tools/haven/dunlinViews.js --cast --name=checklist-day --audit --peer --rain=0 --daylight=1 --size=1152,720 spawn ferry
node tools/haven/observe.js
node tools/haven/explore.js --tour --pad
node tools/haven/questWalk.js
```

## Index

- [00. Project charter](#00-project-charter)
- [01. Development philosophy](#01-development-philosophy)
- [02. Coordination and specialized agents](#02-coordination-and-specialized-agents)
- [03. Core game vision](#03-core-game-vision)
- [04. Art direction](#04-art-direction)
- [05. World structure](#05-world-structure)
- [06. World lore and story](#06-world-lore-and-story)
- [07. The rhythm engine](#07-the-rhythm-engine)
- [08. Combat presentation](#08-combat-presentation)
- [09. Blue and red note combat system](#09-blue-and-red-note-combat-system)
- [10. Rhythm patterns and weapon identity](#10-rhythm-patterns-and-weapon-identity)
- [11. Quantum Notes and beatmapping](#11-quantum-notes-and-beatmapping)
- [12. Abilities and items](#12-abilities-and-items)
- [13. Enemy encounters](#13-enemy-encounters)
- [14. Encounter initiation and qualifiers](#14-encounter-initiation-and-qualifiers)
- [15. Stamina, full combos and finishing blows](#15-stamina-full-combos-and-finishing-blows)
- [16. Results and rewards](#16-results-and-rewards)
- [17. Skill-based progression](#17-skill-based-progression)
- [18. Weapon mastery and player profiles](#18-weapon-mastery-and-player-profiles)
- [19. Armor, equipment and skill trees](#19-armor-equipment-and-skill-trees)
- [20. The codex](#20-the-codex)
- [21. Multiplayer first](#21-multiplayer-first)
- [22. Multiplayer technical architecture](#22-multiplayer-technical-architecture)
- [23. Guilds and economy](#23-guilds-and-economy)
- [24. Quests and living world](#24-quests-and-living-world)
- [25. Travel and exploration](#25-travel-and-exploration)
- [26. PvP and competitive gameplay](#26-pvp-and-competitive-gameplay)
- [27. Massive dungeons and raids](#27-massive-dungeons-and-raids)
- [28. Music and audio](#28-music-and-audio)
- [29. Content scale](#29-content-scale)
- [30. User interface](#30-user-interface)
- [31. Accessibility and onboarding](#31-accessibility-and-onboarding)
- [32. Development tools](#32-development-tools)
- [33. Development phases](#33-development-phases)
- [34. Quality control](#34-quality-control)
- [35. Autonomy and persistence](#35-autonomy-and-persistence)
- [36. Definition of completion](#36-definition-of-completion)
- [37. Final creative direction](#37-final-creative-direction)

## 00. Project charter

**Evidence needed** — Record a build that enters and exits every world from the shared launcher, with regression results and a review of the full release scope.

**Related** · [§1](#01-development-philosophy) · [§2](#02-coordination-and-specialized-agents) · [§3](#03-core-game-vision) · [§33](#33-development-phases) · [§36](#36-definition-of-completion)

- [ ] Name the persistent open-world multiplayer rhythm MMORPG Rhythm Haven. · [L1-L2](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1-L2)
- [ ] Coordinate game direction, art, engineering and delivery. · [L4-L5](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L4-L5)
- [ ] Design, implement, test and refine a large original MMORPG to professional quality in the existing Super Saiyan Gogeta engine. · [L7-L10](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L7-L10)
- [ ] Give this long-term goal sufficient creative freedom and time. Favor quality over speed. · [L12-L20](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L12-L20)
- [ ] Assess commercial viability and the depth needed to sustain a community over thousands of hours. · [L22-L25](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L22-L25)
- [ ] Ship Rhythm Haven as an independent world. · [L27-L31](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L27-L31)
- [ ] Preserve existing worlds, gameplay, tools and unrelated work. Integrate and regression-test necessary engine changes. · [L33-L37](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L33-L37)

## 01. Development philosophy

**Evidence needed** — Link each discipline to work, test results and remaining issues. Reconcile milestone reports with the full release criteria.

**Related** · [§2](#02-coordination-and-specialized-agents) · [§33](#33-development-phases) · [§34](#34-quality-control) · [§35](#35-autonomy-and-persistence) · [§36](#36-definition-of-completion)

- [ ] Run production with the care of an independent studio developing its flagship game. · [L43-L44](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L43-L44)

**Own and verify delivery in each discipline** · [L46](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L46)

- [ ] Game design · [L48](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L48)
- [ ] Engine development · [L49](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L49)
- [ ] Gameplay programming · [L50](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L50)
- [ ] Multiplayer architecture · [L51](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L51)
- [ ] Networking · [L52](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L52)
- [ ] Server infrastructure · [L53](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L53)
- [ ] Database design · [L54](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L54)
- [ ] Worldbuilding · [L55](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L55)
- [ ] Environmental design · [L56](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L56)
- [ ] Pixel art · [L57](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L57)
- [ ] 3D environment creation · [L58](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L58)
- [ ] Technical art · [L59](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L59)
- [ ] Shader development · [L60](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L60)
- [ ] Animation · [L61](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L61)
- [ ] Combat choreography · [L62](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L62)
- [ ] Particle effects · [L63](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L63)
- [ ] Music composition · [L64](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L64)
- [ ] Sound design · [L65](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L65)
- [ ] Beatmapping · [L66](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L66)
- [ ] Narrative development · [L67](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L67)
- [ ] Quest design · [L68](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L68)
- [ ] Character development · [L69](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L69)
- [ ] Economy design · [L70](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L70)
- [ ] Progression design · [L71](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L71)
- [ ] User interface · [L72](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L72)
- [ ] Accessibility · [L73](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L73)
- [ ] Performance optimization · [L74](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L74)
- [ ] Quality assurance · [L75](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L75)
- [ ] Automated testing · [L76](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L76)
- [ ] Actual gameplay testing · [L77](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L77)
- [ ] Content creation · [L78](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L78)
- [ ] Development tools · [L79](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L79)

- [ ] Own the whole experience. Count prototypes, proofs, demos, documents and vertical slices only as intermediate milestones. · [L81-L87](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L81-L87)
- [ ] Retain difficult objectives, split them into achievable creative and engineering milestones and keep developing them. · [L89-L93](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L89-L93)
- [ ] Give quality priority over speed at each review. · [L95](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L95)

## 02. Coordination and specialized agents

**Evidence needed** — Show the owners, integration contracts, independent review findings, coordinator’s reruns and synchronized project records for a milestone.

**Related** · [§1](#01-development-philosophy) · [§32](#32-development-tools) · [§34](#34-quality-control) · [§35](#35-autonomy-and-persistence)

- [ ] Maintain a persistent lead coordinator and use specialist agents extensively when available. · [L101-L103](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L101-L103)

**Assign specialist coverage** · [L105-L106](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L105-L106)

- [ ] 1. Engine and rendering · [L108](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L108)
- [ ] 2. Technical art and shaders · [L109](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L109)
- [ ] 3. Environment and world design · [L110](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L110)
- [ ] 4. Character art and animation · [L111](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L111)
- [ ] 5. Rhythm engine and timing · [L112](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L112)
- [ ] 6. Combat systems and choreography · [L113](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L113)
- [ ] 7. Multiplayer and server architecture · [L114](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L114)
- [ ] 8. Music and beatmapping · [L115](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L115)
- [ ] 9. RPG systems and progression · [L116](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L116)
- [ ] 10. Narrative and quest development · [L117](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L117)
- [ ] 11. User interface and experience · [L118](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L118)
- [ ] 12. Economy and social systems · [L119](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L119)
- [ ] 13. Testing and quality assurance · [L120](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L120)
- [ ] 14. Performance and optimization · [L121](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L121)
- [ ] 15. Creative direction and independent design critique · [L122](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L122)

- [ ] Adapt allocation to concurrency. Set explicit file ownership and integration contracts. · [L124-L127](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L124-L127)
- [ ] Keep a shared specification and investigate existing systems before replacing them. · [L129-L131](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L129-L131)
- [ ] Obtain independent reviews of important work, especially rendering, feel, sync, architecture and content. · [L133-L135](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L133-L135)
- [ ] Have the coordinator independently inspect, run, test and verify contributions. · [L137-L139](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L137-L139)
- [ ] Consolidate decisions and progress in the repository so another session can resume. · [L141-L143](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L141-L143)

**Keep each required document current** · [L145](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L145)

- [ ] GAME_DESIGN.md · [L147](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L147)
- [ ] ART_DIRECTION.md · [L148](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L148)
- [ ] TECHNICAL_ARCHITECTURE.md · [L149](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L149)
- [ ] WORLD_BIBLE.md · [L150](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L150)
- [ ] COMBAT_DESIGN.md · [L151](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L151)
- [ ] RHYTHM_ENGINE.md · [L152](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L152)
- [ ] PROGRESSION.md · [L153](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L153)
- [ ] MUSIC_AND_BEATMAPPING.md · [L154](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L154)
- [ ] CONTENT_DATABASE.md · [L155](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L155)
- [ ] ROADMAP.md · [L156](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L156)
- [ ] DEVELOPMENT_LOG.md · [L157](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L157)
- [ ] KNOWN_ISSUES.md · [L158](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L158)
- [ ] CURRENT_OBJECTIVES.md · [L159](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L159)
- [ ] ACCEPTANCE_CRITERIA.md · [L160](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L160)

- [ ] Compare documents against running features. Use them to support implementation. · [L162-L165](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L162-L165)

## 03. Core game vision

**Evidence needed** — Record one uninterrupted journey from exploration into combat. Compare novice and expert footage with equipment hidden and ask viewers how they identified the stronger performance.

**Related** · [§5](#05-world-structure) · [§7](#07-the-rhythm-engine) · [§8](#08-combat-presentation) · [§10](#10-rhythm-patterns-and-weapon-identity) · [§13](#13-enemy-encounters) · [§21](#21-multiplayer-first) · [§28](#28-music-and-audio) · [§37](#37-final-creative-direction)

- [ ] Give each enemy a distinct composition that the player performs to fight it. · [L171-L174](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L171-L174)
- [ ] Make actual rhythm skill the primary determinant of combat ability. · [L176-L177](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L176-L177)
- [ ] Support discovery of civilizations, kingdoms, guilds, adventurers and mysteries, weapons, quests, dungeons and ascent through a connected fantasy world. · [L179-L182](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L179-L182)
- [ ] Transition seamlessly into a vertical multi-lane rhythm battle. · [L184-L185](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L184-L185)
- [ ] Match every successful input to a visible physical action in fast, fluid choreography. · [L187-L191](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L187-L191)
- [ ] Make weapon choice change how the music is played. · [L193](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L193)
- [ ] Give each enemy a musical identity and each region a musical culture. · [L195-L197](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L195-L197)
- [ ] Stage each major boss as a memorable interactive performance. · [L199-L200](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L199-L200)
- [ ] Convey increasing power through genuine mastery visible to spectators. · [L202-L206](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L202-L206)

## 04. Art direction

**Evidence needed** — Review native-resolution stills, motion and comparison captures in representative locations, weather and lighting. Document provenance, art critique, changes and final review.

**Related** · [§8](#08-combat-presentation) · [§28](#28-music-and-audio) · [§30](#30-user-interface) · [§32](#32-development-tools) · [§34](#34-quality-control)

- [ ] Study the HD-2D fantasy principles of Octopath Traveler. · [L212-L215](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L212-L215)
- [ ] Establish an original visual identity with comparable atmosphere, detail, lighting and cohesion. · [L217-L219](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L217-L219)
- [ ] Audit originality of characters, maps, assets, environments, compositions, interfaces and artwork. · [L221-L222](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L221-L222)

**Demonstrate each visual element in context** · [L224](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L224)

- [ ] Beautifully detailed pixel art characters · [L226](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L226)
- [ ] High-quality 3D environments · [L227](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L227)
- [ ] Pixel-art environmental textures · [L228](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L228)
- [x] A slightly angled top-down camera · [L229](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L229) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [ ] Strong perspective and environmental depth · [L230](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L230)
- [ ] Cinematic lighting · [L231](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L231)
- [x] Dynamic shadows · [L232](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L232) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [ ] Volumetric light · [L233](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L233)
- [ ] Atmospheric perspective · [L234](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L234)
- [ ] Selective depth of field · [L235](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L235)
- [ ] Bloom · [L236](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L236)
- [x] Environmental reflections · [L237](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L237) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [ ] Beautiful water rendering · [L238](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L238)
- [ ] Physically convincing material responses · [L239](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L239)
- [ ] Subtle ambient occlusion · [L240](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L240)
- [ ] Moving foliage · [L241](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L241)
- [ ] Dynamic grass · [L242](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L242)
- [ ] Layered environmental particles · [L243](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L243)
- [x] Weather · [L244](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L244) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [ ] Wind · [L245](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L245)
- [x] Fog · [L246](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L246) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [ ] Clouds · [L247](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L247)
- [x] Day and night cycles · [L248](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L248) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [ ] Detailed architecture · [L249](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L249)
- [ ] Dramatic elevation changes · [L250](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L250)
- [ ] Beautiful color grading · [L251](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L251)
- [ ] Environmental storytelling · [L252](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L252)

- [ ] Evoke an animated fantasy diorama with consistent pixel density, visual language, sprite scale, materials, lighting and detail. · [L254-L258](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L254-L258)
- [ ] Ground sprites in 3D through light, shadows and environmental interactions. · [L260-L264](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L260-L264)

**Check that the following defects are absent** · [L266](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L266)

- [ ] Generic low-poly environments · [L268](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L268)
- [ ] Primitive geometry used as finished assets · [L269](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L269)
- [ ] Empty environments · [L270](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L270)
- [ ] Flat lighting · [L271](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L271)
- [ ] Unintentional texture stretching · [L272](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L272)
- [ ] Inconsistent pixel sizes · [L273](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L273)
- [ ] Excessive blur · [L274](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L274)
- [ ] Plastic-looking materials · [L275](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L275)
- [ ] Excessive bloom · [L276](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L276)
- [ ] Generic asset-store aesthetics · [L277](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L277)
- [ ] Unmodified repeating procedural terrain · [L278](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L278)
- [ ] Visually disconnected sprites · [L279](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L279)
- [ ] Cheap particle explosions · [L280](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L280)
- [ ] Default engine UI · [L281](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L281)
- [ ] Unnecessary floating interface elements · [L282](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L282)

- [ ] Build repeatable visual test scenes and tools. Regularly capture stills and gameplay. · [L284-L287](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L284-L287)
- [ ] Inspect at native resolution and critique composition, light, atmosphere, readability, motion, density and cohesion. · [L289-L292](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L289-L292)
- [ ] Iterate to visual approval based on rendered quality beyond shader compilation. · [L294-L296](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L294-L296)

## 05. World structure

**Evidence needed** — Trace routes between floors and across each region. Include discovery states, streaming profiles, navigation without a map overlay and a per-region inventory.

**Related** · [§4](#04-art-direction) · [§6](#06-world-lore-and-story) · [§24](#24-quests-and-living-world) · [§25](#25-travel-and-exploration) · [§29](#29-content-scale) · [§32](#32-development-tools)

- [ ] Connect 100 substantial explorable floors of increasing challenge, with entire civilizations in a vertical world. · [L302-L306](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L302-L306)
- [ ] Create original cosmology, architecture, terminology, geography, history and a reason for this structure. · [L308-L311](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L308-L311)

**Review the range of possible places and encounters on each floor** · [L313](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L313)

- [ ] Kingdoms · [L315](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L315)
- [ ] Regions · [L316](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L316)
- [ ] Cities · [L317](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L317)
- [ ] Villages · [L318](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L318)
- [ ] Forests · [L319](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L319)
- [ ] Mountains · [L320](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L320)
- [ ] Deserts · [L321](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L321)
- [ ] Oceans · [L322](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L322)
- [ ] Islands · [L323](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L323)
- [ ] Caves · [L324](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L324)
- [ ] Underground civilizations · [L325](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L325)
- [ ] Ancient ruins · [L326](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L326)
- [ ] Castles · [L327](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L327)
- [ ] Dungeons · [L328](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L328)
- [ ] Hidden settlements · [L329](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L329)
- [ ] Dangerous wilderness · [L330](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L330)
- [ ] Secret locations · [L331](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L331)
- [ ] World bosses · [L332](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L332)
- [ ] Environmental puzzles · [L333](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L333)

- [ ] Establish geographic and cultural diversity. · [L335](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L335)

**Explore these starting themes** · [L337](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L337)

- [ ] Golden pastoral highlands · [L339](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L339)
- [ ] Ancient overgrown forests · [L340](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L340)
- [ ] Rain-soaked medieval cities · [L341](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L341)
- [ ] Floating mountain monasteries · [L342](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L342)
- [ ] Frozen kingdoms · [L343](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L343)
- [ ] Bioluminescent caverns · [L344](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L344)
- [ ] Flooded civilizations · [L345](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L345)
- [ ] Volcanic industrial kingdoms · [L346](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L346)
- [ ] Giant subterranean cities · [L347](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L347)
- [ ] Celestial observatories · [L348](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L348)
- [ ] Crystalline deserts · [L349](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L349)
- [ ] Abandoned mechanical civilizations · [L350](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L350)
- [ ] Floating ocean fragments · [L351](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L351)
- [ ] Eternal twilight environments · [L352](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L352)
- [ ] Monumental ancient temples · [L353](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L353)
- [ ] Regions where the laws of nature have broken down · [L354](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L354)

- [ ] Develop additional memorable environments beyond these examples. · [L356-L357](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L356-L357)

**Verify in every major region** · [L359](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L359)

- [ ] A major hub city · [L361](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L361)
- [ ] Smaller settlements · [L362](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L362)
- [ ] Roads connecting settlements · [L363](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L363)
- [ ] Directional road signs · [L364](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L364)
- [ ] Discoverable landmarks · [L365](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L365)
- [ ] Region-specific enemies · [L366](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L366)
- [ ] Region-specific music · [L367](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L367)
- [ ] Local NPCs · [L368](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L368)
- [ ] Unique architecture · [L369](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L369)
- [ ] Local resources · [L370](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L370)
- [ ] A Hunter Tavern · [L371](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L371)
- [ ] Distinct conflicts · [L372](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L372)
- [ ] Regional storylines · [L373](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L373)
- [ ] Optional quests · [L374](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L374)
- [ ] Hidden secrets · [L375](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L375)
- [ ] At least one substantial dungeon · [L376](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L376)
- [ ] Meaningful reasons to revisit · [L377](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L377)

- [ ] Place enemies and discoveries intentionally. Let curiosity guide exploration without uniform spawns or automatic marker clutter. · [L379-L384](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L379-L384)
- [ ] Reveal the map gradually. Make landmarks sufficient for navigation. · [L386-L389](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L386-L389)
- [ ] Craft transitions between regions and elevations. · [L391](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L391)
- [ ] Profile streaming, spatial partitioning and resource management at world scale. · [L393-L394](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L393-L394)

## 06. World lore and story

**Evidence needed** — Follow the main story and optional branches across floors. Review continuity, decisions and the conclusion with both lore readers and combat-focused players.

**Related** · [§3](#03-core-game-vision) · [§5](#05-world-structure) · [§13](#13-enemy-encounters) · [§24](#24-quests-and-living-world) · [§28](#28-music-and-audio) · [§37](#37-final-creative-direction)

- [ ] Develop an original narrative and history in which music is fundamental to existence. · [L400-L403](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L400-L403)

**Investigate original treatments of these concepts** · [L405](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L405)

- [ ] An ancient civilization · [L407](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L407)
- [ ] The relationship between sound and physical reality · [L408](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L408)
- [ ] The origin of the world's 100 floors · [L409](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L409)
- [ ] Lost musical knowledge · [L410](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L410)
- [ ] Ancient instruments · [L411](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L411)
- [ ] Forgotten kingdoms · [L412](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L412)
- [ ] Creatures whose existence is tied to music · [L413](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L413)
- [ ] Political conflict · [L414](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L414)
- [ ] Competing interpretations of history · [L415](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L415)
- [ ] The disappearance of previous civilizations · [L416](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L416)
- [ ] An extraordinary shared objective that adventurers pursue · [L417](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L417)

- [ ] Sustain a central mystery and desirable long-term objective throughout the game. · [L419-L422](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L419-L422)
- [ ] Give reaching the final floor narrative weight and community significance. · [L424-L425](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L424-L425)

**Deliver each narrative element** · [L427](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L427)

- [ ] A complete main storyline · [L429](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L429)
- [ ] Regional story arcs · [L430](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L430)
- [ ] Recurring characters · [L431](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L431)
- [ ] Memorable antagonists · [L432](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L432)
- [ ] Rival adventurers · [L433](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L433)
- [ ] Companion characters · [L434](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L434)
- [ ] Political factions · [L435](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L435)
- [ ] Guild history · [L436](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L436)
- [ ] Environmental storytelling · [L437](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L437)
- [ ] Hidden lore · [L438](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L438)
- [ ] Optional character stories · [L439](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L439)
- [ ] Multiple consequential decisions where appropriate · [L440](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L440)
- [ ] Substantial endgame storytelling · [L441](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L441)

- [ ] Review for depth, varied dialogue, original storytelling and economical exposition. · [L443-L444](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L443-L444)
- [ ] Establish specific motivations, personalities, history, traditions, conflicts, food, festivals, economies, religion and mythology. · [L446-L449](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L446-L449)
- [ ] Provide abundant optional reading alongside a comfortable combat-focused path. · [L451-L455](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L451-L455)

## 07. The rhythm engine

**Evidence needed** — Compare timestamped replays, per-note judgements and results across frame rates, refresh rates, device changes and stalls. Record latency distributions, boundary cases and experienced-player reviews.

**Related** · [§9](#09-blue-and-red-note-combat-system) · [§11](#11-quantum-notes-and-beatmapping) · [§17](#17-skill-based-progression) · [§22](#22-multiplayer-technical-architecture) · [§31](#31-accessibility-and-onboarding) · [§34](#34-quality-control)

- [ ] Prioritize timing. Study osu!mania and other established vertical scrolling rhythm games. · [L461-L465](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L461-L465)
- [ ] Build an original precise, responsive, configurable engine with notes scrolling down to a judgement line. · [L467-L470](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L467-L470)

**Exercise each mode and control** · [L472](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L472)

- [x] 4-key gameplay · [L474](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L474) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [x] 5-key gameplay · [L475](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L475) · [evidence](DEVELOPMENT_LOG.md#the-center-bell)
- [ ] 6-key gameplay · [L476](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L476)
- [x] 7-key gameplay · [L477](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L477) · [evidence](DEVELOPMENT_LOG.md#duet-evidence)
- [ ] Fully customizable keybindings · [L478](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L478)
- [x] Independent scroll speed · [L479](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L479) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [x] Audio calibration · [L480](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L480) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [x] Visual offset calibration · [L481](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L481) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [x] Input latency calibration · [L482](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L482) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [x] Configurable hit positions · [L483](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L483) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [x] Adjustable lane widths · [L484](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L484) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [x] Adjustable note sizes · [L485](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L485) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [x] Adjustable highway position · [L486](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L486) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [x] Multiple note shapes · [L487](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L487) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [x] Customizable colors · [L488](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L488) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [ ] Colorblind accessibility · [L489](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L489)
- [x] Reduced visual effects · [L490](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L490) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [x] Practice mode · [L491](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L491) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [x] Section practice · [L492](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L492) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [x] Replay recording · [L493](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L493) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [x] Replay playback · [L494](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L494) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [ ] Spectating · [L495](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L495)
- [x] Per-note timing statistics · [L496](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L496) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)

- [x] Start at four keys and cap standard play at seven. · [L498-L500](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L498-L500) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [x] Verify judgement windows, scoring, combo, accuracy and performance statistics against known inputs. · [L502-L503](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L502-L503) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [x] Use high-resolution input timestamps and a stable audio clock independent of rendering. · [L505-L508](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L505-L508) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [ ] Confirm consistency across frame rates, displays and hardware. · [L510-L511](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L510-L511)

**Test each condition** · [L513](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L513)

- [x] Frame drops · [L515](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L515) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [ ] Audio interruptions · [L516](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L516)
- [ ] Clock drift · [L517](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L517)
- [ ] High polling rate keyboards · [L518](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L518)
- [x] Simultaneous inputs · [L519](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L519) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [x] Long notes · [L520](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L520) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [x] Releases · [L521](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L521) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [x] Chords · [L522](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L522) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [ ] Focus changes · [L523](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L523)
- [ ] Device changes · [L524](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L524)
- [ ] Network latency · [L525](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L525)
- [ ] Reconnection · [L526](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L526)

- [x] Automate timing and replay tests. Require identical judgements for identical timestamped inputs at every supported frame rate. · [L528-L531](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L528-L531) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [ ] Seek competitive rhythm players’ assessment of standalone quality. · [L533-L535](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L533-L535)

## 08. Combat presentation

**Evidence needed** — Compare sparse and dense replays frame by frame. Check hit-to-impact timing, animation continuity, lane visibility, layout and effects controls in solo and party battles.

**Related** · [§4](#04-art-direction) · [§7](#07-the-rhythm-engine) · [§9](#09-blue-and-red-note-combat-system) · [§15](#15-stamina-full-combos-and-finishing-blows) · [§30](#30-user-interface) · [§31](#31-accessibility-and-onboarding)

The player subsequently requested a narrower, inset field. The [new layout](#dunlin-review) governs development. The original percentage below remains open for traceability. Do not restore it as a default.

- [ ] Transition into cinematic combat with a left highway near 35–40% by default and battle action on the right. · [L541-L547](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L541-L547)
- [ ] Test proportions for readability and spectacle. · [L549](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L549)

**Show in battle** · [L551](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L551)

- [x] The player's character · [L553](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L553) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [ ] Party members · [L554](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L554)
- [x] The enemy or enemies · [L555](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L555) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [x] The surrounding environment · [L556](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L556) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [x] Weapon attacks · [L557](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L557) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [ ] Dodges · [L558](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L558)
- [ ] Parries · [L559](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L559)
- [ ] Blocks · [L560](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L560)
- [ ] Counterattacks · [L561](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L561)
- [ ] Magic · [L562](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L562)
- [ ] Projectiles · [L563](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L563)
- [ ] Environmental destruction · [L564](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L564)
- [x] Dynamic camera movement · [L565](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L565) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [ ] Damage reactions · [L566](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L566)
- [ ] Powerful finishing moves · [L567](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L567)
- [ ] Spectacular boss attacks · [L568](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L568)

- [ ] Make combat fast and satisfying with meaningful visual feedback on each successful note. · [L570-L572](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L570-L572)
- [ ] Keep dense attack chains fluid without repeatedly restarting animations. · [L574-L577](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L574-L577)

**Demonstrate choreography capabilities** · [L579](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L579)

- [ ] Chaining attack sequences · [L581](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L581)
- [ ] Blending compatible motions · [L582](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L582)
- [ ] Alternating attack directions · [L583](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L583)
- [ ] Connecting dodges to counterattacks · [L584](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L584)
- [ ] Maintaining physical positioning · [L585](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L585)
- [ ] Producing convincing weapon arcs · [L586](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L586)
- [ ] Synchronizing impacts to musical accents · [L587](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L587)
- [ ] Coordinating multiple players · [L588](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L588)
- [ ] Responding immediately to misses · [L589](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L589)
- [ ] Handling extremely high note densities · [L590](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L590)
- [ ] Grouping rapid inputs into coherent multi-hit choreography · [L591](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L591)

- [ ] Support anticipation while timing actual impacts to performance. · [L593-L594](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L593-L594)
- [ ] Combine procedural selection, authored animation, additive effects, trails, afterimages, flashes, directional particles, environmental feedback and camera work. · [L596-L599](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L596-L599)
- [ ] Convey exceptional power during skilled performances of difficult songs. · [L601-L602](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L601-L602)
- [ ] Keep upcoming notes readable and protect timing in the busiest effects sequences. · [L604-L606](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L604-L606)
- [x] Provide independent settings for personal, party and enemy effects, shake, flashes, camera movement and background activity. · [L608-L610](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L608-L610) · [evidence](DEVELOPMENT_LOG.md#combat-effects)

## 09. Blue and red note combat system

**Evidence needed** — Replay hit, miss, forced defense, mixed and recovery sequences. Compare each visible state at commitment and judgement against damage, initiative and animation logs.

**Related** · [§7](#07-the-rhythm-engine) · [§8](#08-combat-presentation) · [§10](#10-rhythm-patterns-and-weapon-identity) · [§11](#11-quantum-notes-and-beatmapping) · [§12](#12-abilities-and-items)

- [ ] Make a successful blue offensive note trigger an attack. · [L616-L620](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L616-L620)

**Verify influence on attack damage and effectiveness** · [L622](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L622)

- [ ] Timing accuracy · [L624](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L624)
- [ ] Weapon · [L625](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L625)
- [ ] Weapon mastery · [L626](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L626)
- [ ] Active abilities · [L627](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L627)
- [ ] Enemy vulnerabilities · [L628](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L628)
- [ ] Current combat state · [L629](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L629)
- [ ] Relevant equipment · [L630](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L630)
- [ ] Special mechanics · [L631](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L631)

- [ ] On a blue miss, lose initiative and enter defensive red notes. · [L633-L634](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L633-L634)
- [ ] On a red hit, avoid the enemy attack by dodging, parrying, blocking or another defense. · [L636-L639](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L636-L639)
- [ ] Apply damage on a red miss and return to blue offense after defensive recovery. · [L641-L644](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L641-L644)
- [ ] Blend initiative changes with enemy-authored defensive sequences at musical boundaries. · [L646-L649](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L646-L649)
- [ ] Explore mixed states and additional weapon or ability rules. · [L651-L653](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L651-L653)
- [ ] Commit visible states before judgement and clearly telegraph upcoming transitions. · [L655-L659](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L655-L659)
- [ ] Playtest for fair, intuitive, exciting and responsive exchanges with each opponent. · [L661-L665](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L661-L665)

## 10. Rhythm patterns and weapon identity

**Evidence needed** — Review annotated charts, strain measurements, attack sequences and player feedback for every weapon on the same composition. Compare hand balance and audio accents.

**Related** · [§7](#07-the-rhythm-engine) · [§8](#08-combat-presentation) · [§9](#09-blue-and-red-note-combat-system) · [§11](#11-quantum-notes-and-beatmapping) · [§18](#18-weapon-mastery-and-player-profiles) · [§28](#28-music-and-audio)

- [ ] Make weapon choice fundamentally change the patterns performed against the same enemy. · [L671-L674](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L671-L674)

**Research and verify each established pattern** · [L676-L677](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L676-L677)

- [ ] Streams · [L679](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L679)
- [ ] Jumpstreams · [L680](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L680)
- [ ] Handstreams · [L681](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L681)
- [ ] Chordstreams · [L682](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L682)
- [ ] Jacks · [L683](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L683)
- [ ] Minijacks · [L684](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L684)
- [ ] Longjacks · [L685](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L685)
- [ ] Chordjacks · [L686](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L686)
- [ ] Anchors · [L687](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L687)
- [ ] Staircases · [L688](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L688)
- [ ] Inverse staircases · [L689](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L689)
- [ ] Rolls · [L690](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L690)
- [ ] Split rolls · [L691](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L691)
- [ ] Trills · [L692](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L692)
- [ ] Bursts · [L693](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L693)
- [ ] Chords · [L694](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L694)
- [ ] Jump patterns · [L695](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L695)
- [ ] Hand patterns · [L696](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L696)
- [ ] Long notes · [L697](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L697)
- [ ] Long-note releases · [L698](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L698)
- [ ] Long-note shields · [L699](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L699)
- [ ] Long-note rice mixtures · [L700](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L700)
- [ ] Technical patterns · [L701](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L701)
- [ ] Alternating patterns · [L702](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L702)
- [ ] Polyrhythmic patterns · [L703](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L703)
- [ ] Speed changes where appropriate · [L704](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L704)

- [ ] Evaluate finger strain, hand balance, readability, musical fit, density and transitions. · [L706-L708](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L706-L708)

### Initial weapon concepts · [L710](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L710)

- [ ] Longswords balance streams, controlled jumps, short bursts and technical sequences for both beginners and experts. · [L712-L720](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L712-L720)
- [ ] Hammers deliver deliberate strikes through jacks, minijacks, chordjacks, repeated notes, large chords and percussion accents. Keep heavy note visuals readable. · [L722-L732](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L722-L732)
- [ ] Daggers use dense streams, alternation, fast bursts and speed sequences for agile multi-hit attacks and evasions. · [L734-L741](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L734-L741)
- [ ] Katanas combine staircases, rolls, directional sequences and technical streams with precise counters and exceptional perfect-phrase choreography. · [L743-L751](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L743-L751)
- [ ] Great swords commit to slow powerful accents, sustained notes, chord releases, heavy jumps and charging. · [L753-L758](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L753-L758)
- [ ] Axes pair aggressive sweeps with alternating chords, hand patterns, uneven accents and explosive bursts. · [L760-L765](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L760-L765)
- [ ] Scythes flow in wide circles through rolls, mirrored patterns, broad transitions and sweeping long notes. · [L767-L772](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L767-L772)
- [ ] Bows combine draw-and-release holds, precision, alternating attack and defense, and projectile sequences. · [L774-L779](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L774-L779)
- [ ] Test bow initiative switches every four relevant notes. · [L781-L782](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L781-L782)
- [ ] Throwing knives fire rapid projectiles on short bursts, alternating lanes, repeated accents and direction changes. · [L784-L789](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L784-L789)
- [ ] Test knife initiative switches every eight relevant notes. · [L791-L792](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L791-L792)
- [ ] Magic disciplines use holds, overlaps, precise releases, layers, sustained chords and complex simultaneous inputs. Differentiate elements rhythmically. · [L794-L802](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L794-L802)
- [ ] Evaluate additional original classes for meaningful gameplay. · [L804-L805](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L804-L805)
- [ ] Keep all arrangements musically coherent. Contrast hammer and dagger accents while preserving the song’s identity. · [L807-L810](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L807-L810)
- [ ] Give each weapon animations, sound, hit effects, movement, passives, strengths, weaknesses and progression. · [L812-L814](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L812-L814)
- [ ] Confirm that players develop real preferences and mastery. · [L816-L817](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L816-L817)

## 11. Quantum Notes and beatmapping

**Evidence needed** — Regenerate versioned charts from seeds, compare hashes and judgement logs, inspect extreme seeds and perform an editor round trip from source audio through section playtest.

**Related** · [§7](#07-the-rhythm-engine) · [§10](#10-rhythm-patterns-and-weapon-identity) · [§13](#13-enemy-encounters) · [§22](#22-multiplayer-technical-architecture) · [§32](#32-development-tools)

- [ ] Build Quantum Notes from authored musical information and procedural beatmap constraints for every composition. · [L823-L827](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L823-L827)

**Represent and validate each chart field** · [L829](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L829)

- [ ] Tempo maps · [L831](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L831)
- [ ] Time signatures · [L832](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L832)
- [ ] Timing changes · [L833](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L833)
- [ ] Musical phrases · [L834](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L834)
- [ ] Instrument layers · [L835](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L835)
- [ ] Melodic accents · [L836](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L836)
- [ ] Percussive accents · [L837](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L837)
- [ ] Sustained sounds · [L838](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L838)
- [ ] Harmonic changes · [L839](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L839)
- [ ] Pattern families · [L840](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L840)
- [ ] Density ranges · [L841](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L841)
- [ ] Difficulty targets · [L842](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L842)
- [ ] Weapon-specific interpretation · [L843](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L843)
- [ ] Enemy attack windows · [L844](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L844)
- [ ] Special attack windows · [L845](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L845)
- [ ] Rest sections · [L846](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L846)
- [ ] Boss phase transitions · [L847](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L847)
- [ ] Permitted lane arrangements · [L848](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L848)
- [ ] Finger strain limits · [L849](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L849)

- [x] Collapse selected patterns into valid alternatives reproducibly from the seed. Fix the selection before reading begins. · [L851-L857](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L851-L857) · [evidence](DEVELOPMENT_LOG.md#authoring-evidence)
- [ ] Preserve variety and musical quality over hundreds of plays. Justify every placement musically. · [L859-L862](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L859-L862)

**Reject variants with these defects** · [L864](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L864)

- [ ] Physically impossible patterns · [L866](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L866)
- [ ] Unintended excessive jacks · [L867](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L867)
- [x] Overlapping incompatible holds · [L868](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L868) · [evidence](DEVELOPMENT_LOG.md#authoring-evidence)
- [ ] Unreadable pattern transitions · [L869](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L869)
- [ ] Unbalanced hand strain · [L870](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L870)
- [ ] Unintended difficulty spikes · [L871](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L871)
- [ ] Conflicting simultaneous inputs · [L872](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L872)
- [ ] Unfair randomized difficulty differences · [L873](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L873)

- [ ] Standardize ranked charts or validate equivalent variants rigorously. · [L875-L876](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L875-L876)
- [x] Store chart and generator versions, seed, modifiers and relevant configuration for replay verification. · [L878-L879](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L878-L879) · [evidence](DEVELOPMENT_LOG.md#authoring-evidence)

**Verify each beatmap editor capability in a real authoring workflow** · [L881](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L881)

- [x] Waveform visualization · [L883](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L883) · [evidence](DEVELOPMENT_LOG.md#authoring-evidence)
- [x] Musical grid · [L884](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L884) · [evidence](DEVELOPMENT_LOG.md#authoring-evidence)
- [ ] Tempo editing · [L885](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L885)
- [x] Timeline navigation · [L886](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L886) · [evidence](DEVELOPMENT_LOG.md#authoring-evidence)
- [ ] Instrument layer selection · [L887](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L887)
- [ ] Pattern painting · [L888](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L888)
- [ ] Pattern constraints · [L889](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L889)
- [ ] Weapon arrangement editing · [L890](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L890)
- [ ] Enemy attack editing · [L891](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L891)
- [ ] Difficulty analysis · [L892](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L892)
- [x] Finger strain visualization · [L893](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L893) · [evidence](DEVELOPMENT_LOG.md#authoring-evidence)
- [x] Instant playtesting · [L894](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L894) · [evidence](DEVELOPMENT_LOG.md#authoring-evidence)
- [x] Section looping · [L895](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L895) · [evidence](DEVELOPMENT_LOG.md#authoring-evidence)
- [x] Seed preview · [L896](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L896) · [evidence](DEVELOPMENT_LOG.md#authoring-evidence)
- [x] Automated validation · [L897](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L897) · [evidence](DEVELOPMENT_LOG.md#authoring-evidence)
- [ ] Version management · [L898](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L898)

- [ ] Confirm that the editor sustains high-quality production at library scale. · [L900-L901](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L900-L901)

## 12. Abilities and items

**Evidence needed** — For each ability and item, capture before, during and after states on multiple clients. Check costs, timing, hit and miss outcomes, expiry boundaries and interaction with holds.

**Related** · [§7](#07-the-rhythm-engine) · [§9](#09-blue-and-red-note-combat-system) · [§11](#11-quantum-notes-and-beatmapping) · [§16](#16-results-and-rewards) · [§21](#21-multiplayer-first) · [§22](#22-multiplayer-technical-architecture)

- [ ] Equip multiple rhythm-focused abilities and consumables. · [L907-L909](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L907-L909)

**Test the proposed default activation chords** · [L911](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L911)

- [x] Space + Z · [L913](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L913) · [evidence](DEVELOPMENT_LOG.md#keeper-arts)
- [x] Space + X · [L914](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L914) · [evidence](DEVELOPMENT_LOG.md#keeper-arts)
- [x] Space + Period · [L915](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L915) · [evidence](DEVELOPMENT_LOG.md#keeper-arts)
- [x] Space + Slash · [L916](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L916) · [evidence](DEVELOPMENT_LOG.md#keeper-arts)

- [ ] Fully remap controls and check conflicts across 4K–7K. · [L918-L919](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L918-L919)
- [ ] Charge SP for abilities. Allow ordinary loadout changes in hub cities for abilities and consumables. · [L921-L924](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L921-L924)
- [ ] Include straightforward benefits and significant tradeoffs rewarding skill. · [L926-L928](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L926-L928)

**Support every ability type** · [L930](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L930)

- [x] Offensive abilities · [L932](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L932) · [evidence](DEVELOPMENT_LOG.md#keeper-arts)
- [x] Defensive abilities · [L933](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L933) · [evidence](DEVELOPMENT_LOG.md#keeper-arts)
- [ ] Utility abilities · [L934](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L934)
- [ ] Support abilities · [L935](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L935)
- [ ] Cooperative abilities · [L936](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L936)
- [ ] Weapon-specific abilities · [L937](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L937)
- [ ] Passive abilities · [L938](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L938)
- [ ] Ultimate abilities · [L939](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L939)
- [ ] High-risk high-reward abilities · [L940](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L940)

- [ ] Add special ability notes or short musical challenges. · [L942-L943](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L942-L943)
- [ ] Normally apply damage and defense on an ability miss. Consume the item and enter defense on an item miss. · [L945-L949](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L945-L949)

### Initial ability concepts · [L951](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L951)

- [ ] Lightning Eye presents notes in sequence directly at the line for three seconds. Score reaction speed and accuracy separately while retaining shared timing. · [L953-L962](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L953-L962)
- [ ] Cold Fingers slows visual approach of defensive notes by 25% for ten seconds. Preserve hit times, order and legibility without collisions. · [L964-L972](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L964-L972)
- [x] Ghost Note shields initiative on the next miss within ten seconds while recording actual competitive accuracy. · [L974-L981](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L974-L981) · [evidence](DEVELOPMENT_LOG.md#keeper-arts)
- [ ] Hidden Cloak fades approaching notes over a region growing up to 500 combo. Reward maximum concealment with limited initiative protection. · [L983-L993](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L983-L993)
- [x] Overclock telegraphs temporary faster visual scrolling in exchange for increased damage. · [L995-L1000](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L995-L1000) · [evidence](DEVELOPMENT_LOG.md#keeper-arts)
- [ ] Resonance triggers a synchronized party attack after a difficult phrase. · [L1002-L1005](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1002-L1005)
- [ ] Fracture breaks armor through a difficult chord sequence. · [L1007-L1009](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1007-L1009)
- [ ] Temporal Slash substitutes a technical phrase with substantially greater offensive payoff. · [L1011-L1014](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1011-L1014)
- [ ] Aegis protects allies from part of a coming attack after a successful defensive sequence. · [L1016-L1019](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1016-L1019)
- [ ] Create many additional original abilities. · [L1021](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1021)

**Explore each source of ability mechanics** · [L1023](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1023)

- [ ] Pattern transformations · [L1025](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1025)
- [ ] Temporary additional lanes · [L1026](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1026)
- [ ] Mirrored sequences · [L1027](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1027)
- [ ] Precision challenges · [L1028](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1028)
- [ ] Long-note transformations · [L1029](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1029)
- [ ] Combo consumption · [L1030](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1030)
- [ ] Elemental effects · [L1031](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1031)
- [ ] Enemy debuffs · [L1032](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1032)
- [ ] Party synchronization · [L1033](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1033)
- [ ] Cooperative note sequences · [L1034](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1034)
- [ ] Resource management · [L1035](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1035)
- [ ] Sacrificing health for damage · [L1036](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1036)
- [ ] Converting defensive sequences into counterattacks · [L1037](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1037)

- [ ] Keep players synchronized. Restrict real speed changes or interruptions to shared musical mechanics or explicit separate challenges. · [L1039-L1044](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1039-L1044)
- [ ] Playtest every ability for readability, fairness, musicality, exploits and enjoyment. · [L1046-L1047](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1046-L1047)

## 13. Enemy encounters

**Evidence needed** — Match enemy IDs to unique composition records and tested charts. Profile difficulty and compare players with different strengths across the roster.

**Related** · [§10](#10-rhythm-patterns-and-weapon-identity) · [§11](#11-quantum-notes-and-beatmapping) · [§17](#17-skill-based-progression) · [§20](#20-the-codex) · [§28](#28-music-and-audio) · [§29](#29-content-scale)

- [ ] Pair each enemy with its own original song. Deliver at least 1,000 distinct compositions and corresponding enemies. · [L1053-L1056](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1053-L1056)

**Audit every enemy for** · [L1058](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1058)

- [ ] A unique identity · [L1060](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1060)
- [ ] Original visual design · [L1061](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1061)
- [ ] Original musical composition · [L1062](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1062)
- [ ] Distinct rhythmic characteristics · [L1063](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1063)
- [ ] Attack animations · [L1064](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1064)
- [ ] Defensive animations · [L1065](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1065)
- [ ] Combat behaviors · [L1066](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1066)
- [ ] Lore · [L1067](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1067)
- [ ] Habitat · [L1068](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1068)
- [ ] Difficulty rating · [L1069](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1069)
- [ ] Recommended hunter rank · [L1070](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1070)
- [ ] Weapon arrangements · [L1071](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1071)
- [ ] Loot · [L1072](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1072)
- [ ] Codex information · [L1073](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1073)
- [ ] Appropriate audio effects · [L1074](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1074)

- [ ] Increase musical and pattern challenge at higher levels. · [L1076](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1076)

**Evaluate difficulty along these dimensions** · [L1078](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1078)

- [ ] Pattern complexity · [L1080](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1080)
- [ ] Note density · [L1081](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1081)
- [ ] Sustained speed · [L1082](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1082)
- [ ] Technical demand · [L1083](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1083)
- [ ] Finger independence · [L1084](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1084)
- [ ] Chord complexity · [L1085](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1085)
- [ ] Long-note complexity · [L1086](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1086)
- [ ] Timing precision · [L1087](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1087)
- [ ] Stamina requirements · [L1088](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1088)
- [ ] Reading difficulty · [L1089](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1089)
- [ ] Enemy mechanics · [L1090](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1090)
- [ ] Additional lanes up to seven keys · [L1091](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1091)
- [ ] Multiple simultaneous musical layers · [L1092](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1092)

- [ ] Distinguish types of challenge beyond BPM and density. · [L1094-L1096](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1094-L1096)
- [ ] Compare low-density technical, speed and endurance, and sustained long-note independence encounters. · [L1098-L1103](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1098-L1103)
- [ ] Confirm players have different strengths and weaknesses against enemies. · [L1105-L1106](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1105-L1106)

## 14. Encounter initiation and qualifiers

**Evidence needed** — Compare detected and undetected starts, equal and unequal ranks, refusals, escapes and repeated encounters. Record player feedback and the qualifier decision.

**Related** · [§9](#09-blue-and-red-note-combat-system) · [§13](#13-enemy-encounters) · [§17](#17-skill-based-progression) · [§25](#25-travel-and-exploration)

- [ ] Reward undetected initiation through stealth and enemy awareness. Test the proposed 0.8× enemy damage. · [L1112-L1120](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1112-L1120)
- [ ] Prototype a short musical qualifier for unfamiliar or stronger opponents with preliminary parries, blocks, dodges and attacks. · [L1122-L1128](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1122-L1128)
- [ ] Let players gauge difficulty. Explore intelligent opponents refusing challenges and aggressive creatures attacking regardless. · [L1130-L1135](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1130-L1135)
- [ ] Allow escape attempts during qualifiers and scale them by enemy strength, hunter rank and abilities. · [L1137-L1140](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1137-L1140)
- [ ] Permit sufficiently overranked players to skip unnecessary qualifiers. · [L1142-L1143](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1142-L1143)
- [ ] Check repetition fatigue and choose the final design from playtest evidence. · [L1145-L1148](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1145-L1148)

## 15. Stamina, full combos and finishing blows

**Evidence needed** — Run outcome fixtures for early breaks, failed breaks, full combos, boss phases and party changes. Review the strongest finish in real time against the audio.

**Related** · [§8](#08-combat-presentation) · [§9](#09-blue-and-red-note-combat-system) · [§16](#16-results-and-rewards) · [§21](#21-multiplayer-first) · [§27](#27-massive-dungeons-and-raids)

- [ ] Track player survival separately from enemy stamina. · [L1154-L1155](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1154-L1155)
- [ ] Let the song determine encounter length and normally continue through an early stamina break. · [L1157-L1160](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1157-L1160)
- [ ] Unlock a spectacular finisher by exhausting stamina. Provide a reliable route to the strongest finish through a qualifying full combo. · [L1162-L1166](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1162-L1166)
- [ ] Retain FC terminology with Finishing Kill or an original alternative. · [L1168-L1169](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1168-L1169)
- [ ] Support multiple boss stamina bars. · [L1171](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1171)
- [ ] Scale stamina fairly for party size, mixed skill, late arrivals, disconnects and different arrangements. · [L1173-L1177](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1173-L1177)
- [ ] Allow enemies to escape if stamina remains at song end. Return meaningful results even then. · [L1179-L1182](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1179-L1182)

**Differentiate outcome tiers** · [L1184](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1184)

- [ ] Survival · [L1186](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1186)
- [ ] Song completion · [L1187](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1187)
- [ ] Enemy retreat · [L1188](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1188)
- [ ] Enemy defeat · [L1189](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1189)
- [ ] Stamina depletion · [L1190](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1190)
- [ ] Full combo · [L1191](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1191)
- [ ] Exceptional accuracy · [L1192](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1192)
- [ ] Perfect performance · [L1193](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1193)
- [ ] Special challenge completion · [L1194](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1194)

- [ ] Synchronize the strongest finishes to music and review visual impact and satisfaction. · [L1196-L1197](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1196-L1197)

## 16. Results and rewards

**Evidence needed** — Recompute result fields from replays and authoritative outcomes. Compare individual inventories and simulate strong players helping or undermining new teammates.

**Related** · [§11](#11-quantum-notes-and-beatmapping) · [§15](#15-stamina-full-combos-and-finishing-blows) · [§17](#17-skill-based-progression) · [§20](#20-the-codex) · [§23](#23-guilds-and-economy) · [§30](#30-user-interface)

- [ ] Present polished detailed post-combat results. · [L1203](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1203)

**Check each displayed field** · [L1205](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1205)

- [ ] Score · [L1207](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1207)
- [ ] Accuracy · [L1208](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1208)
- [ ] Grade · [L1209](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1209)
- [ ] Maximum combo · [L1210](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1210)
- [ ] Timing distribution · [L1211](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1211)
- [ ] Early and late hit distribution · [L1212](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1212)
- [ ] Misses · [L1213](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1213)
- [ ] Judgement counts · [L1214](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1214)
- [ ] Damage dealt · [L1215](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1215)
- [ ] Damage avoided · [L1216](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1216)
- [ ] Damage received · [L1217](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1217)
- [x] Ability performance · [L1218](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1218) · [evidence](DEVELOPMENT_LOG.md#keeper-arts)
- [ ] Weapon mastery · [L1219](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1219)
- [ ] Enemy stamina depleted · [L1220](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1220)
- [ ] Personal records · [L1221](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1221)
- [ ] Leaderboard changes · [L1222](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1222)
- [ ] Loot · [L1223](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1223)
- [ ] Codex progress · [L1224](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1224)
- [ ] Party contribution · [L1225](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1225)
- [ ] Skill improvement · [L1226](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1226)

- [ ] Award individual loot and better rewards for exceptional performance. · [L1228-L1231](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1228-L1231)
- [ ] Improve rewards on stamina depletion. · [L1233](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1233)
- [ ] Account for chart difficulty, arrangement, participation, support and assigned responsibilities in reward calculations. · [L1235-L1237](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1235-L1237)
- [ ] Eliminate incentives to exclude beginners or sabotage teammates. · [L1239-L1240](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1239-L1240)

## 17. Skill-based progression

**Evidence needed** — Replay progression histories for newcomers, easy-song grinders and experts. Audit rank challenges, uncertainty, key unlocks, practice and continued four-key mastery.

**Related** · [§7](#07-the-rhythm-engine) · [§10](#10-rhythm-patterns-and-weapon-identity) · [§13](#13-enemy-encounters) · [§18](#18-weapon-mastery-and-player-profiles) · [§24](#24-quests-and-living-world) · [§26](#26-pvp-and-competitive-gameplay)

- [ ] Make level reflect real ability. Prevent thousands of easy clears from outranking demonstrated high-difficulty skill. · [L1246-L1252](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1246-L1252)
- [ ] Research rhythm and competitive ratings and implement a performance-based system. · [L1254-L1257](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1254-L1257)

**Evaluate each rating input** · [L1259](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1259)

- [ ] Accuracy · [L1261](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1261)
- [ ] Chart difficulty · [L1262](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1262)
- [ ] Pattern complexity · [L1263](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1263)
- [ ] Speed · [L1264](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1264)
- [ ] Technical proficiency · [L1265](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1265)
- [ ] Consistency · [L1266](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1266)
- [ ] Endurance · [L1267](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1267)
- [ ] Long-note proficiency · [L1268](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1268)
- [ ] Chord proficiency · [L1269](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1269)
- [ ] Reading proficiency · [L1270](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1270)
- [ ] Key count · [L1271](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1271)
- [ ] Weapon-specific mastery · [L1272](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1272)
- [ ] Performance consistency across different encounters · [L1273](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1273)

- [ ] Separate skills where appropriate and derive ratings from performance history with statistical confidence. · [L1275-L1278](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1275-L1278)
- [ ] Distinguish mechanical skill, weapon mastery, character development and formal rank. · [L1280-L1281](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1280-L1281)
- [ ] Allow optional RPG experience while basing competitive standing and demanding mechanics on demonstrated skill. · [L1283-L1285](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1283-L1285)
- [ ] Span hunter ranks F− through SS+. Require meaningful advancement challenges at Hunter Taverns. · [L1287-L1294](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1287-L1294)

**Check higher-rank unlocks** · [L1296](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1296)

- [ ] Advanced weapon mechanics · [L1298](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1298)
- [ ] Additional key counts · [L1299](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1299)
- [ ] More complex abilities · [L1300](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1300)
- [ ] High-level regions · [L1301](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1301)
- [ ] Difficult dungeons · [L1302](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1302)
- [ ] Advanced quests · [L1303](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1303)
- [ ] Prestigious equipment · [L1304](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1304)
- [ ] Specialized combat disciplines · [L1305](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1305)

- [ ] Start at four keys and unlock five, six and seven gradually. Retain deep four-key mastery. · [L1307-L1311](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1307-L1311)
- [ ] Give extra keys mechanical roles and safe practice before high-stakes play. · [L1313-L1316](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1313-L1316)

## 18. Weapon mastery and player profiles

**Evidence needed** — Compare each profile to recorded performances and achievements. Review the radar chart and visible specialization, then test tradeoffs across mastery tiers.

**Related** · [§10](#10-rhythm-patterns-and-weapon-identity) · [§17](#17-skill-based-progression) · [§19](#19-armor-equipment-and-skill-trees) · [§26](#26-pvp-and-competitive-gameplay) · [§30](#30-user-interface)

- [ ] Provide detailed public profiles with an eight-axis radar chart. · [L1322-L1325](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1322-L1325)

**Evaluate the proposed skill dimensions** · [L1327](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1327)

- [ ] Speed · [L1329](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1329)
- [ ] Accuracy · [L1330](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1330)
- [ ] Stamina · [L1331](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1331)
- [ ] Reading · [L1332](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1332)
- [ ] Coordination · [L1333](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1333)
- [ ] Technical ability · [L1334](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1334)
- [ ] Chord proficiency · [L1335](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1335)
- [ ] Long-note proficiency · [L1336](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1336)

- [ ] Add weapon mastery charts and specialization profiles. · [L1338-L1339](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1338-L1339)
- [ ] Let mastery affect effective use of advanced weapons. Pair harder passives with higher potential rewards. · [L1341-L1345](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1341-L1345)
- [ ] Preserve real equipment choices instead of uniform numeric upgrades. · [L1347-L1349](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1347-L1349)

**Include each profile feature** · [L1351](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1351)

- [ ] Titles · [L1353](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1353)
- [ ] Achievements · [L1354](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1354)
- [ ] Rare accomplishments · [L1355](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1355)
- [ ] Personal records · [L1356](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1356)
- [ ] Rank history · [L1357](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1357)
- [ ] Favorite weapons · [L1358](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1358)
- [ ] Guild affiliation · [L1359](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1359)
- [ ] Raid accomplishments · [L1360](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1360)
- [ ] Enemy mastery · [L1361](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1361)
- [ ] Cosmetic customization · [L1362](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1362)
- [ ] Competitive statistics · [L1363](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1363)

- [ ] Make an experienced character and profile communicate their journey. · [L1365-L1366](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1365-L1366)

## 19. Armor, equipment and skill trees

**Evidence needed** — Replay first completions, repeats and reconnects to verify skill point conservation. Compare builds and respecialization at full codex scale and challenge top songs with weak timing.

**Related** · [§10](#10-rhythm-patterns-and-weapon-identity) · [§12](#12-abilities-and-items) · [§17](#17-skill-based-progression) · [§20](#20-the-codex) · [§23](#23-guilds-and-economy)

- [ ] Deliver a comprehensive equipment system. · [L1372](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1372)

**Evaluate armor effects** · [L1374](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1374)

- [ ] Health · [L1376](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1376)
- [ ] Defense · [L1377](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1377)
- [ ] SP · [L1378](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1378)
- [ ] SP regeneration · [L1379](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1379)
- [ ] Elemental resistance · [L1380](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1380)
- [ ] Status resistance · [L1381](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1381)
- [ ] Ability interactions · [L1382](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1382)
- [ ] Recovery mechanics · [L1383](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1383)
- [ ] Specialization bonuses · [L1384](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1384)

- [ ] Keep skill primary. Ensure even the strongest gear cannot trivialize the hardest songs for an unskilled player. · [L1386-L1389](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1386-L1389)
- [ ] Implement multiple skill tree pages with meaningful specialization. · [L1391](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1391)
- [ ] Award exactly one permanent point per unique first codex enemy completion and balance for the full roster. · [L1393-L1397](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1393-L1397)
- [ ] Support branching choices, advanced mechanics, tradeoffs, experimentation and reasonable respecialization. · [L1399-L1401](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1399-L1401)
- [ ] Avoid padding the tree with trivial percentage increases. · [L1403-L1404](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1403-L1404)

## 20. The codex

**Evidence needed** — Trace an entry from unknown through SS+ and full-book completion. Check reveal boundaries, artwork, point grants, unlocks, persistence and collector feedback.

**Related** · [§13](#13-enemy-encounters) · [§17](#17-skill-based-progression) · [§19](#19-armor-equipment-and-skill-trees) · [§30](#30-user-interface)

The [Bellhart plates](../../game/haven/codex.js) reveal a map at D, antler and hoof studies at C, the charge and its four-beat call at B, and the fare register at SS. Only SS+ reveals Nera’s sketch. [Mastery](../../game/haven/mastery.js) uses the highest personal grade earned. Repeat the threshold and presentation tests on every new entry.

- [ ] Give every player an illustrated collectible book covering all discoverable enemies. · [L1410-L1411](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1410-L1411)
- [x] Show undiscovered silhouettes, then identity and current performance rating after encounter. · [L1413-L1416](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1413-L1416) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)

**Unlock details with mastery** · [L1418](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1418)

- [x] Additional illustrations · [L1420](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1420) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [x] Biological information · [L1421](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1421) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [x] Behavior · [L1422](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1422) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [ ] Weaknesses · [L1423](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1423)
- [x] Habitat · [L1424](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1424) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [x] Musical information · [L1425](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1425) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [x] Historical records · [L1426](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1426) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [x] Hidden lore · [L1427](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1427) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [ ] Related quests · [L1428](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1428)
- [ ] Rare drops · [L1429](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1429)

- [x] Reserve deepest information for SS+. · [L1431](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1431) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [ ] Reward full completion with behind-the-scenes material, development artwork, concept art and meaningful mementos. · [L1433-L1435](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1433-L1435)
- [ ] Review the book as a desirable and enjoyable collectible. · [L1437-L1438](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1437-L1438)

## 21. Multiplayer first

**Evidence needed** — Test with independent players, including a four-person mixed-skill party. Compare consent, joining boundaries, arrangement assignments, shared timeline and participation across clients.

**Related** · [§10](#10-rhythm-patterns-and-weapon-identity) · [§11](#11-quantum-notes-and-beatmapping) · [§15](#15-stamina-full-combos-and-finishing-blows) · [§22](#22-multiplayer-technical-architecture) · [§23](#23-guilds-and-economy) · [§27](#27-massive-dungeons-and-raids)

- [ ] Design for multiplayer from the start. Let real players explore, socialize, travel, trade, fight and adventure together. · [L1444-L1449](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1444-L1449)

**Verify each shared-world capability** · [L1451](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1451)

The [local account checks](IDENTITY.md#verification) cover a passkey and persistent character on a development Worker. The room still uses a separate guest identity. [Presence and spectating](#dunlin-review) were verified with one partner on loopback. Party scale and production persistence remain open.

- [ ] Persistent player accounts · [L1453](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1453)
- [ ] Persistent characters · [L1454](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1454)
- [x] Shared world presence · [L1455](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1455) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [x] Player movement synchronization · [L1456](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1456) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [ ] Friends · [L1457](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1457)
- [ ] Direct messaging · [L1458](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1458)
- [ ] Local chat · [L1459](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1459)
- [ ] Party chat · [L1460](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1460)
- [ ] Guild chat · [L1461](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1461)
- [ ] Social emotes · [L1462](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1462)
- [ ] Trading · [L1463](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1463)
- [ ] Parties · [L1464](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1464)
- [ ] Guilds · [L1465](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1465)
- [ ] Matchmaking · [L1466](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1466)
- [x] Spectating · [L1467](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1467) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [ ] Cooperative encounters · [L1468](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1468)
- [ ] Public encounters · [L1469](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1469)
- [ ] Competitive encounters · [L1470](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1470)
- [ ] Large-scale raids · [L1471](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1471)

- [ ] Support ordinary parties of up to four and discovery of joinable fights. · [L1473-L1476](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1473-L1476)
- [ ] Obtain consent, state participation rules and join synchronously at musical boundaries. · [L1478-L1479](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1478-L1479)
- [x] Let different weapons, arrangements and appropriate key counts share a fight. · [L1481-L1483](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1481-L1483) · [evidence](DEVELOPMENT_LOG.md#the-center-bell)
- [ ] Give every player an individual arrangement on one shared timeline. · [L1485-L1487](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1485-L1487)
- [ ] Try percussion for hammers, sustained orchestral harmony for magic, fast ornamentation for daggers and melody for swords. · [L1489-L1495](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1489-L1495)
- [ ] Create an ensemble feel. Explore dynamic emphasis of each player’s musical layers. · [L1497-L1501](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1497-L1501)

**Evaluate and develop cooperative mechanics** · [L1503](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1503)

- [ ] Synchronized attacks · [L1505](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1505)
- [ ] Shared defensive sequences · [L1506](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1506)
- [ ] Cooperative finishers · [L1507](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1507)
- [ ] Musical call and response · [L1508](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1508)
- [ ] Alternating solos · [L1509](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1509)
- [ ] Party-wide crescendos · [L1510](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1510)
- [ ] Coordinated shield breaks · [L1511](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1511)
- [ ] Ally rescues · [L1512](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1512)
- [ ] Harmony bonuses · [L1513](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1513)
- [ ] Complementary weapon interactions · [L1514](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1514)

- [ ] Test enjoyment and meaningful mentorship across skill gaps while preserving beginner agency. · [L1516-L1519](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1516-L1519)

## 22. Multiplayer technical architecture

**Evidence needed** — Retain independent client and server traces, timing and reconnection comparisons, persistence and transaction tests, moderation examples, load parameters and observed limits.

**Related** · [§7](#07-the-rhythm-engine) · [§11](#11-quantum-notes-and-beatmapping) · [§21](#21-multiplayer-first) · [§23](#23-guilds-and-economy) · [§26](#26-pvp-and-competitive-gameplay) · [§27](#27-massive-dungeons-and-raids)

- [ ] Develop production-oriented authoritative multiplayer. · [L1525](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1525)

**Evaluate and verify the architecture against each need** · [L1527](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1527)

- [ ] Server-authoritative persistent state · [L1529](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1529)
- [ ] Local high-resolution rhythm input processing · [L1530](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1530)
- [ ] Synchronized encounter timelines · [L1531](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1531)
- [ ] Input timestamp validation · [L1532](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1532)
- [ ] Deterministic chart generation · [L1533](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1533)
- [ ] Replay verification · [L1534](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1534)
- [ ] Client-side visual prediction · [L1535](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1535)
- [ ] Reconciliation · [L1536](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1536)
- [ ] Interest management · [L1537](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1537)
- [ ] Regional server architecture · [L1538](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1538)
- [ ] Shared encounter instances · [L1539](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1539)
- [ ] Database persistence · [L1540](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1540)
- [ ] Reliable inventory transactions · [L1541](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1541)
- [ ] Reconnection handling · [L1542](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1542)

- [ ] Give immediate local hit feedback without waiting for the server. · [L1544-L1547](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1544-L1547)
- [ ] Validate competitive scores and consequential outcomes authoritatively. · [L1549-L1550](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1549-L1550)

**Demonstrate protections against** · [L1552](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1552)

- [ ] Invalid score submissions · [L1554](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1554)
- [ ] Impossible input sequences · [L1555](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1555)
- [ ] Modified chart data · [L1556](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1556)
- [ ] Replay manipulation · [L1557](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1557)
- [ ] Inventory duplication · [L1558](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1558)
- [ ] Invalid transactions · [L1559](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1559)
- [ ] Unauthorized state changes · [L1560](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1560)
- [ ] Desynchronization · [L1561](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1561)

- [ ] Analyze timing after each song using multiple forms of evidence. Account for expert players, accessible devices, hardware and unusual techniques. · [L1563-L1567](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1563-L1567)
- [ ] Never automatically ban on timing consistency alone. Provide transparent flagging, review and appeal. · [L1569-L1572](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1569-L1572)
- [ ] Run independent clients under latency, jitter, loss, bandwidth constraints, disconnections and reconnects. · [L1574-L1577](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1574-L1577)
- [ ] Publish only measured concurrency limits backed by appropriate load tests. · [L1579-L1582](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1579-L1582)

## 23. Guilds and economy

**Evidence needed** — Exercise guild roles and treasury permissions with separate accounts. Audit trading and reconnects, model sources and sinks over time and review incentives for abuse.

**Related** · [§16](#16-results-and-rewards) · [§19](#19-armor-equipment-and-skill-trees) · [§21](#21-multiplayer-first) · [§22](#22-multiplayer-technical-architecture) · [§24](#24-quests-and-living-world)

- [ ] Establish guilds in hub cities for a substantial gold cost. · [L1588-L1589](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1588-L1589)

**Verify guild functionality** · [L1591](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1591)

- [ ] Guild names · [L1593](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1593)
- [ ] Guild emblems · [L1594](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1594)
- [ ] Guild halls · [L1595](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1595)
- [ ] Guild ranks · [L1596](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1596)
- [ ] Permissions · [L1597](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1597)
- [ ] Guild banks · [L1598](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1598)
- [ ] Shared resources · [L1599](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1599)
- [ ] Guild quests · [L1600](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1600)
- [ ] Raid scheduling · [L1601](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1601)
- [ ] Guild progression · [L1602](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1602)
- [ ] Guild achievements · [L1603](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1603)
- [ ] Guild leaderboards · [L1604](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1604)
- [ ] Recruitment · [L1605](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1605)
- [ ] Guild alliances · [L1606](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1606)
- [ ] Guild events · [L1607](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1607)
- [ ] Guild facilities · [L1608](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1608)

- [ ] Explore optional guild housing, food, equipment, member support, infrastructure and resources. · [L1610-L1611](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1610-L1611)
- [ ] Investigate voluntary transparent taxes and treasury controls. Require economic and abuse analysis before considering automatic transfers of all quest income to leaders. · [L1613-L1617](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1613-L1617)

**Deliver a meaningful player economy** · [L1619](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1619)

- [ ] Direct trading · [L1621](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1621)
- [ ] Player markets · [L1622](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1622)
- [ ] Vendors · [L1623](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1623)
- [ ] Rare drops · [L1624](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1624)
- [ ] Resource gathering · [L1625](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1625)
- [ ] Equipment · [L1626](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1626)
- [ ] Consumables · [L1627](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1627)
- [ ] Gold sinks · [L1628](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1628)
- [ ] Cosmetic items · [L1629](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1629)
- [ ] Optional crafting · [L1630](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1630)
- [ ] Specialized professions where beneficial · [L1631](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1631)

- [ ] Model balance, inflation, scarcity, progression and long-term incentives. · [L1633-L1634](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1633-L1634)
- [ ] Exclude pay-to-win advantages. · [L1636](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1636)

## 24. Quests and living world

**Evidence needed** — Track NPC state across schedules and quest outcomes. Observe discovery without prompts, compare authored and dynamic paths and audit every major hub’s tavern.

**Related** · [§5](#05-world-structure) · [§6](#06-world-lore-and-story) · [§17](#17-skill-based-progression) · [§21](#21-multiplayer-first) · [§23](#23-guilds-and-economy) · [§25](#25-travel-and-exploration)

- [ ] Let nonessential NPCs develop situational quests that players discover naturally through behavior. · [L1642-L1647](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1642-L1647)

**Explore behavioral examples** · [L1649](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1649)

- [ ] A distressed parent searching for a missing child · [L1651](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1651)
- [ ] A merchant examining a damaged carriage · [L1652](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1652)
- [ ] A wounded adventurer stumbling into town · [L1653](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1653)
- [ ] A musician repeatedly struggling with a forgotten melody · [L1654](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1654)
- [ ] A frightened villager staring toward the forest · [L1655](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1655)
- [ ] An argument between guards · [L1656](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1656)
- [ ] A mysterious traveler observing an ancient monument · [L1657](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1657)

- [ ] Make opportunities discoverable by noticing the world. Simulate schedules, relationships, occupations, needs, places, memories and contextual behavior. · [L1659-L1662](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1659-L1662)
- [ ] Combine authored quests and constrained dynamic generation. · [L1664-L1665](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1664-L1665)
- [ ] Verify meaningful context, objectives, consequences and rewards. Avoid repetitive fetch assignments. · [L1667-L1670](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1667-L1670)
- [ ] Make a Hunter Tavern central to social life and progression in every major hub. · [L1672-L1676](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1672-L1676)

**Exercise tavern activities** · [L1678](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1678)

- [ ] Find quests · [L1680](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1680)
- [ ] Meet adventurers · [L1681](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1681)
- [ ] Form parties · [L1682](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1682)
- [ ] Recruit guild members · [L1683](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1683)
- [x] Attempt rank advancement · [L1684](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1684) · [evidence](DEVELOPMENT_LOG.md#the-knotted-oar-and-keeper-profiles)
- [ ] Review local dangers · [L1685](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1685)
- [ ] Accept bounties · [L1686](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1686)
- [ ] Learn about nearby discoveries · [L1687](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1687)
- [ ] Schedule expeditions · [L1688](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1688)
- [x] Discover rumors · [L1689](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1689) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [x] Access appropriate training facilities · [L1690](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1690) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)

- [ ] Give each tavern distinctive atmosphere, people, architecture, music and culture. · [L1692-L1693](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1692-L1693)

## 25. Travel and exploration

**Evidence needed** — Record first and repeat trips on different routes. Check costs, event outcomes and party continuity, and ask how distance and discovery felt.

**Related** · [§5](#05-world-structure) · [§13](#13-enemy-encounters) · [§21](#21-multiplayer-first) · [§24](#24-quests-and-living-world)

- [ ] Let players buy enjoyable carriage travel between appropriate cities. · [L1699-L1701](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1699-L1701)

**Explore possible route events** · [L1703](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1703)

- [ ] Ambushes · [L1705](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1705)
- [ ] Weather events · [L1706](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1706)
- [ ] Traveling merchants · [L1707](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1707)
- [ ] Injured adventurers · [L1708](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1708)
- [ ] Rare enemies · [L1709](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1709)
- [ ] Hidden discoveries · [L1710](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1710)
- [ ] Road closures · [L1711](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1711)
- [ ] Dynamic world events · [L1712](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1712)

- [ ] Preserve meaningful journeys on repeat visits without frustration. · [L1714](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1714)
- [ ] Evaluate mounts, boats, airships, magical and other region-specific transport. · [L1716-L1717](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1716-L1717)
- [ ] Convey distance, scale and discovery. · [L1719](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1719)

## 26. PvP and competitive gameplay

**Evidence needed** — Compare matched and unequal opponents across gear, skill and latency. Retain format trials, synchronized replays, verified results and leaderboard reconciliation.

**Related** · [§7](#07-the-rhythm-engine) · [§11](#11-quantum-notes-and-beatmapping) · [§17](#17-skill-based-progression) · [§21](#21-multiplayer-first) · [§22](#22-multiplayer-technical-architecture)

- [ ] Investigate and prototype multiple competitive rhythm combat formats. · [L1725-L1727](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1725-L1727)
- [ ] Duel pits arrangements of one song against each other. Accurate attacks create pressure and successful defense recovers initiative. · [L1729-L1735](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1729-L1735)
- [ ] Counterpoint alternates offensive and defensive phrases with bounded, fair effects on upcoming challenges. · [L1737-L1743](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1737-L1743)
- [ ] Ranked Performance uses standardized charts and rules with victory determined primarily by skill. · [L1745-L1749](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1745-L1749)
- [ ] Team Battles reward coordinated party performance, shared abilities and tactics. · [L1751-L1754](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1751-L1754)

**Deliver competitive systems** · [L1756](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1756)

- [ ] Matchmaking · [L1758](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1758)
- [ ] Skill-based ratings · [L1759](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1759)
- [ ] Casual matches · [L1760](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1760)
- [ ] Ranked matches · [L1761](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1761)
- [ ] Seasonal competitions · [L1762](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1762)
- [ ] Tournaments · [L1763](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1763)
- [ ] Spectating · [L1764](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1764)
- [ ] Replays · [L1765](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1765)
- [ ] Competitive rewards · [L1766](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1766)
- [ ] Anti-cheat verification · [L1767](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1767)

- [ ] Limit equipment advantages, unreadable attacks and latency bias. · [L1769-L1771](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1769-L1771)

**Verify leaderboards** · [L1773](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1773)

- [ ] Global ranking · [L1775](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1775)
- [ ] Country ranking · [L1776](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1776)
- [ ] Regional ranking · [L1777](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1777)
- [ ] Friends · [L1778](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1778)
- [ ] Guilds · [L1779](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1779)
- [ ] Individual enemies · [L1780](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1780)
- [ ] Weapon specialization · [L1781](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1781)
- [ ] Key counts · [L1782](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1782)
- [ ] Accuracy · [L1783](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1783)
- [ ] Full combos · [L1784](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1784)
- [ ] Raid accomplishments · [L1785](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1785)
- [ ] Seasonal performance · [L1786](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1786)

## 27. Massive dungeons and raids

**Evidence needed** — Record completed raids at progressively larger scales. Separate simulated connections, independent real clients and actual players. Include frame times, synchronization, failures and role feedback.

**Related** · [§8](#08-combat-presentation) · [§15](#15-stamina-full-combos-and-finishing-blows) · [§21](#21-multiplayer-first) · [§22](#22-multiplayer-technical-architecture) · [§28](#28-music-and-audio) · [§34](#34-quality-control)

- [ ] Build monumental dungeon boss encounters for hundreds of real simultaneous participants. · [L1792-L1796](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1792-L1796)
- [ ] Convey the scale of an entire community in one battle. · [L1798-L1801](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1798-L1801)

**Demonstrate raid mechanics** · [L1803](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1803)

- [ ] Multiple musical movements · [L1805](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1805)
- [ ] Distinct boss phases · [L1806](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1806)
- [ ] Separate player divisions · [L1807](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1807)
- [ ] Coordinated parties · [L1808](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1808)
- [ ] Different musical instrument groups · [L1809](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1809)
- [ ] Simultaneous objectives · [L1810](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1810)
- [ ] Destructible boss components · [L1811](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1811)
- [ ] Raid-wide defensive sections · [L1812](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1812)
- [ ] Shared stagger bars · [L1813](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1813)
- [ ] Environmental transformations · [L1814](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1814)
- [ ] Large-scale cooperative attacks · [L1815](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1815)
- [ ] Dramatic orchestral crescendos · [L1816](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1816)
- [ ] Coordinated finishing sequences · [L1817](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1817)

- [ ] Coordinate hundreds of players performing distinct parts of one orchestral work. · [L1819-L1820](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1819-L1820)
- [ ] Evaluate percussion breaking armor, strings sustaining barriers, brass opening attacks and players defending objectives or performing solos. · [L1822-L1829](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1822-L1829)
- [ ] Ensure each participant affects outcomes. · [L1831](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1831)
- [ ] Apply level of detail, interest management, animation aggregation, replication and effects prioritization. · [L1833-L1834](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1833-L1834)
- [ ] Preserve readability and timing under peak visual load. · [L1836-L1837](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1836-L1837)
- [ ] Verify smaller raids first. Scale through measured load tests toward hundreds. · [L1839-L1842](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1839-L1842)
- [ ] Report simulated participation separately from proven real-client concurrency. · [L1844-L1845](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1844-L1845)

## 28. Music and audio

**Evidence needed** — Review original theme sheets and rights records per track, audition transitions against gameplay and check beat clarity and levels under dense effects. Track the separate [soundtrack request](#soundtrack-request).

**Related** · [§3](#03-core-game-vision) · [§7](#07-the-rhythm-engine) · [§11](#11-quantum-notes-and-beatmapping) · [§13](#13-enemy-encounters) · [§21](#21-multiplayer-first) · [§27](#27-massive-dungeons-and-raids) · [§29](#29-content-scale)

- [ ] Establish a cohesive original orchestral fantasy identity. · [L1851-L1855](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1851-L1855)
- [ ] Write recognizable regional themes reflecting place, culture, history and emotion. Develop their motifs into distinct enemy compositions. · [L1857-L1861](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1857-L1861)

**Explore musical colors** · [L1863](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1863)

- [ ] Full orchestral arrangements · [L1865](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1865)
- [ ] Chamber ensembles · [L1866](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1866)
- [ ] Piano · [L1867](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1867)
- [ ] Strings · [L1868](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1868)
- [ ] Brass · [L1869](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1869)
- [ ] Woodwinds · [L1870](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1870)
- [ ] Choirs · [L1871](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1871)
- [ ] Traditional instruments · [L1872](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1872)
- [ ] Percussion · [L1873](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1873)
- [ ] Ethereal sound design · [L1874](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1874)
- [ ] Regionally distinct instrumentation · [L1875](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1875)
- [ ] Appropriate experimental combinations · [L1876](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1876)

- [ ] Review melody, harmony, dynamics, development and emotional contrast. · [L1878-L1879](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1878-L1879)
- [ ] Verify originality or appropriate authorization for every piece. · [L1881](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1881)
- [ ] Use Sound by default for original music alongside established project workflows. · [L1883-L1885](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1883-L1885)
- [ ] Retain composition metadata, ownership records, sources, available stems and version history. · [L1887-L1888](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1887-L1888)
- [ ] Exclude repeated low-quality placeholder tracks from finished content. · [L1890-L1891](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1890-L1891)

**Hear seamless transitions between states** · [L1893](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1893)

- [ ] Exploration · [L1895](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1895)
- [ ] Enemy awareness · [L1896](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1896)
- [ ] Qualifiers · [L1897](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1897)
- [ ] Combat · [L1898](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1898)
- [ ] Boss phases · [L1899](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1899)
- [ ] Victory · [L1900](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1900)
- [ ] Defeat · [L1901](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1901)
- [ ] Return to exploration · [L1902](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1902)

- [ ] Use tempo-aware, phrase-compatible transitions, synchronized stems and adaptive instrumentation where possible. · [L1904-L1905](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1904-L1905)
- [ ] Mix impacts, magic, defensive actions and interface sounds musically with the soundtrack. · [L1907-L1910](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1907-L1910)
- [ ] Preserve the cues players need for timing. · [L1912-L1913](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1912-L1913)
- [ ] Provide audio settings, dynamic range controls and independent channel levels. · [L1915-L1916](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1915-L1916)

## 29. Content scale

**Evidence needed** — Produce a deduplicated inventory by stable ID and status, with playthrough records, artistic approval and measured meaningful playtime. Review samples manually for filler.

**Related** · [§5](#05-world-structure) · [§11](#11-quantum-notes-and-beatmapping) · [§13](#13-enemy-encounters) · [§24](#24-quests-and-living-world) · [§27](#27-massive-dungeons-and-raids) · [§28](#28-music-and-audio) · [§32](#32-development-tools) · [§36](#36-definition-of-completion)

**Verify long-term production targets** · [L1922](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1922)

- [ ] 100 substantial explorable floors · [L1924](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1924)
- [ ] At least 1,000 distinct enemy songs · [L1925](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1925)
- [ ] At least 1,000 corresponding enemy identities · [L1926](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1926)
- [ ] Extensive weapon-specific arrangements · [L1927](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1927)
- [x] Multiple key counts · [L1928](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1928) · [evidence](DEVELOPMENT_LOG.md#the-center-bell)
- [ ] Hundreds of meaningful quests and storylines · [L1929](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1929)
- [ ] Extensive optional content · [L1930](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1930)
- [ ] Numerous kingdoms and civilizations · [L1931](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1931)
- [ ] Large-scale dungeons · [L1932](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1932)
- [ ] Massive multiplayer raids · [L1933](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1933)
- [ ] Extensive equipment progression · [L1934](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1934)
- [ ] Deep character specialization · [L1935](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1935)
- [ ] Competitive multiplayer · [L1936](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1936)
- [ ] Long-term community systems · [L1937](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1937)
- [ ] Substantial endgame content · [L1938](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1938)
- [ ] At least 1,000 hours of meaningful potential gameplay · [L1939](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1939)

- [ ] Treat all scale objectives as real targets. · [L1941](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1941)

**Exclude from completion counts** · [L1943](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1943)

- [ ] Recolored duplicate enemies · [L1945](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1945)
- [ ] Pitch-shifted duplicate songs · [L1946](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1946)
- [ ] Trivial tempo changes · [L1947](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1947)
- [ ] Hundreds of empty maps · [L1948](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1948)
- [ ] Automatically generated meaningless dialogue · [L1949](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1949)
- [ ] Repetitive filler quests · [L1950](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1950)
- [ ] Artificially inflated travel times · [L1951](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1951)
- [ ] Arbitrary grinding requirements · [L1952](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1952)
- [ ] Empty database entries · [L1953](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1953)
- [ ] Unfinished content templates · [L1954](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1954)
- [ ] Inaccessible content · [L1955](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1955)

- [ ] Enable efficient, scalable production without sacrificing quality. · [L1957-L1958](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1957-L1958)
- [ ] Constrain, inspect, test and artistically refine procedural output wherever used. · [L1960-L1964](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1960-L1964)

**Track each distinct production state** · [L1966](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1966)

- [ ] Planned content · [L1968](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1968)
- [ ] Generated drafts · [L1969](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1969)
- [ ] Implemented content · [L1970](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1970)
- [ ] Playable content · [L1971](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1971)
- [ ] Tested content · [L1972](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1972)
- [ ] Artistically approved content · [L1973](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1973)
- [ ] Release-ready content · [L1974](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1974)

- [ ] Count only finished content toward completion. · [L1976](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1976)

## 30. User interface

**Evidence needed** — Review native captures across displays and representative input devices. Time common tasks, verify layout persistence and inspect the most visually demanding battle.

**Related** · [§4](#04-art-direction) · [§7](#07-the-rhythm-engine) · [§8](#08-combat-presentation) · [§18](#18-weapon-mastery-and-player-profiles) · [§20](#20-the-codex) · [§31](#31-accessibility-and-onboarding)

- [ ] Create a distinctive fantasy interface consistent with the art direction. · [L1982-L1984](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1982-L1984)
- [ ] Explore typography, illustrated icons, subtle materials, transitions, restraint and visual hierarchy. · [L1986-L1988](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1986-L1988)

**Review each interface** · [L1990](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1990)

- [ ] Main menu · [L1992](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1992)
- [ ] World selection · [L1993](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1993)
- [ ] Character creation · [L1994](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1994)
- [x] Character customization · [L1995](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1995) · [evidence](DEVELOPMENT_LOG.md#drawing-the-cast)
- [ ] Inventory · [L1996](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1996)
- [ ] Equipment · [L1997](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1997)
- [ ] Skill trees · [L1998](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1998)
- [x] Player profiles · [L1999](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L1999) · [evidence](DEVELOPMENT_LOG.md#the-knotted-oar-and-keeper-profiles)
- [ ] Guilds · [L2000](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2000)
- [ ] Parties · [L2001](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2001)
- [ ] Friends · [L2002](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2002)
- [ ] Trading · [L2003](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2003)
- [ ] Marketplace · [L2004](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2004)
- [ ] Quests · [L2005](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2005)
- [ ] World map · [L2006](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2006)
- [ ] Codex · [L2007](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2007)
- [ ] Hunter ranking · [L2008](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2008)
- [ ] Matchmaking · [L2009](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2009)
- [ ] Leaderboards · [L2010](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2010)
- [ ] Combat · [L2011](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2011)
- [ ] Results · [L2012](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2012)
- [ ] Settings · [L2013](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2013)
- [ ] Accessibility · [L2014](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2014)
- [ ] Tutorials · [L2015](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2015)

- [ ] Check readability, responsiveness, consistency and navigation efficiency. · [L2017-L2018](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2017-L2018)
- [ ] Avoid generic dashboards, excessive cards, unnecessary gradients, default components and clutter. · [L2020-L2021](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2020-L2021)
- [ ] Keep rhythm play clean and offer extensive layout controls. · [L2023-L2025](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2023-L2025)

## 31. Accessibility and onboarding

**Evidence needed** — Observe new players through the first hour, record confusion and retries, and repeat with accessibility settings. Check competitive record eligibility under assistance.

**Related** · [§7](#07-the-rhythm-engine) · [§9](#09-blue-and-red-note-combat-system) · [§12](#12-abilities-and-items) · [§17](#17-skill-based-progression) · [§30](#30-user-interface)

- [ ] Teach first-time rhythm players through enjoyable gameplay and narrative. · [L2031-L2034](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2031-L2034)

**Introduce concepts gradually** · [L2036](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2036)

- [ ] Movement · [L2038](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2038)
- [ ] Exploration · [L2039](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2039)
- [ ] Basic rhythm · [L2040](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2040)
- [ ] Four-key controls · [L2041](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2041)
- [ ] Blue notes · [L2042](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2042)
- [ ] Red notes · [L2043](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2043)
- [ ] Dodging · [L2044](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2044)
- [ ] Long notes · [L2045](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2045)
- [ ] Abilities · [L2046](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2046)
- [ ] Weapon selection · [L2047](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2047)
- [ ] Parties · [L2048](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2048)
- [ ] Advanced patterns · [L2049](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2049)
- [ ] Additional keys · [L2050](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2050)

- [ ] Make the first hour compelling and the first enemy approachable, musically engaging and visually impressive. · [L2052-L2055](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2052-L2055)

**Verify accessible learning support** · [L2057](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2057)

- [x] Practice facilities · [L2059](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2059) · [evidence](DEVELOPMENT_LOG.md#four-hooks-and-the-field-atlas)
- [x] Adjustable approach speed · [L2060](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2060) · [evidence](RHYTHM_ENGINE.md)
- [x] Calibration assistance · [L2061](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2061) · [evidence](RHYTHM_ENGINE.md)
- [ ] Visual accessibility options · [L2062](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2062)
- [ ] Colorblind alternatives · [L2063](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2063)
- [ ] Reduced motion · [L2064](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2064)
- [ ] Photosensitivity options · [L2065](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2065)
- [ ] Remappable controls · [L2066](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2066)
- [x] Rhythm training exercises · [L2067](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2067) · [evidence](DEVELOPMENT_LOG.md#four-hooks-and-the-field-atlas)
- [x] Pattern-specific exercises · [L2068](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2068) · [evidence](DEVELOPMENT_LOG.md#four-hooks-and-the-field-atlas)
- [x] Failure feedback · [L2069](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2069) · [evidence](DEVELOPMENT_LOG.md#pattern-practice)
- [x] Recommended training · [L2070](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2070) · [evidence](DEVELOPMENT_LOG.md#pattern-practice)

- [ ] Offer assistance modes with appropriate separation from standardized competitive records. · [L2072-L2073](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2072-L2073)

## 32. Development tools

**Evidence needed** — For each proposed tool, document the production need and decision. Demonstrate adopted tools on real assets, include validation failures and compare effort or quality before and after.

**Related** · [§2](#02-coordination-and-specialized-agents) · [§4](#04-art-direction) · [§11](#11-quantum-notes-and-beatmapping) · [§22](#22-multiplayer-technical-architecture) · [§29](#29-content-scale) · [§34](#34-quality-control)

- [ ] Build internal tooling appropriate to the game’s scale. · [L2079-L2080](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2079-L2080)

**Evaluate each tool candidate** · [L2082](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2082)

- [ ] World editor · [L2084](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2084)
- [ ] Terrain editor · [L2085](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2085)
- [ ] Environment placement tools · [L2086](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2086)
- [ ] Lighting editor · [L2087](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2087)
- [ ] Shader preview scenes · [L2088](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2088)
- [ ] Character editor · [L2089](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2089)
- [ ] Sprite animation editor · [L2090](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2090)
- [ ] Combat choreography editor · [L2091](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2091)
- [ ] Particle editor · [L2092](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2092)
- [ ] Enemy editor · [L2093](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2093)
- [ ] Beatmap editor · [L2094](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2094)
- [ ] Musical timeline editor · [L2095](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2095)
- [ ] Quest editor · [L2096](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2096)
- [ ] Dialogue editor · [L2097](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2097)
- [ ] NPC schedule editor · [L2098](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2098)
- [ ] Loot table editor · [L2099](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2099)
- [ ] Ability editor · [L2100](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2100)
- [ ] Weapon editor · [L2101](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2101)
- [ ] Skill tree editor · [L2102](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2102)
- [ ] Economy simulator · [L2103](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2103)
- [ ] Difficulty analyzer · [L2104](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2104)
- [ ] Replay viewer · [L2105](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2105)
- [ ] Network simulator · [L2106](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2106)
- [ ] Multiplayer load tester · [L2107](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2107)
- [ ] Automated gameplay tester · [L2108](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2108)
- [ ] Content validation dashboard · [L2109](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2109)
- [ ] Screenshot regression tools · [L2110](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2110)

- [ ] Integrate with existing tooling where possible and prioritize material production or quality improvements. · [L2112-L2115](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2112-L2115)
- [ ] Make content data-driven, versioned, validated and maintainable. · [L2117](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2117)

## 33. Development phases

**Evidence needed** — Attach a reproducible playable build and measured review for each phase. Recheck preceding milestones after changes. Keep the full release criteria open until supported.

**Related** · [§2](#02-coordination-and-specialized-agents) · [§3](#03-core-game-vision) · [§29](#29-content-scale) · [§34](#34-quality-control) · [§35](#35-autonomy-and-persistence) · [§36](#36-definition-of-completion)

- [ ] Work iteratively in phase priority order and retain the entire scope. · [L2123-L2127](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2123-L2127)

### Phase 0 · Engine investigation · [L2129](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2129)

- [ ] Inspect the complete existing repository. · [L2131](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2131)

**Establish the baseline for** · [L2133](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2133)

- [ ] Engine architecture · [L2135](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2135)
- [ ] Existing worlds · [L2136](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2136)
- [ ] Rendering systems · [L2137](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2137)
- [ ] Asset formats · [L2138](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2138)
- [ ] Input handling · [L2139](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2139)
- [ ] Audio capabilities · [L2140](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2140)
- [ ] Multiplayer capabilities · [L2141](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2141)
- [ ] Existing development tools · [L2142](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2142)
- [ ] Build process · [L2143](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2143)
- [ ] Current technical limitations · [L2144](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2144)
- [ ] Current performance characteristics · [L2145](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2145)

- [ ] Run the existing game and capture a baseline. · [L2147-L2149](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2147-L2149)
- [ ] Identify necessary engine improvements. Establish the architecture, then create the world and begin implementation immediately. · [L2151-L2154](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2151-L2154)

### Phase 1 · The perfect combat experience · [L2156](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2156)

- [ ] Develop an exceptionally polished rhythm encounter. · [L2158](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2158)

**Verify each element in the same playable encounter** · [L2160](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2160)

- [ ] One beautiful combat environment · [L2162](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2162)
- [ ] One detailed player character · [L2163](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2163)
- [ ] One memorable enemy · [L2164](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2164)
- [ ] One excellent original composition · [L2165](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2165)
- [ ] A professional-quality beatmap · [L2166](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2166)
- [x] Four-key rhythm gameplay · [L2167](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2167) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [x] Blue and red notes · [L2168](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2168) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [ ] Responsive combat · [L2169](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2169)
- [ ] Exceptional animation · [L2170](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2170)
- [x] Impact effects · [L2171](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2171) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [ ] One polished finishing sequence · [L2172](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2172)
- [x] A results screen · [L2173](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2173) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [x] Timing calibration · [L2174](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2174) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [x] Replay verification · [L2175](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2175) · [evidence](DEVELOPMENT_LOG.md#combat-evidence)
- [x] Initial multiplayer synchronization · [L2176](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2176) · [evidence](DEVELOPMENT_LOG.md#duet-evidence)

- [ ] Iterate until the encounter conveys the appeal of long-term mastery. · [L2178-L2181](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2178-L2181)
- [ ] Test timing precision, input response, musicality, readability, spectacle and player enjoyment. · [L2183-L2184](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2183-L2184)

### Phase 2 · The visual and world quality standard · [L2186](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2186)

- [ ] Finish the first settlement and surrounding wilderness. · [L2188-L2189](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2188-L2189)

**Demonstrate together** · [L2191](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2191)

- [x] A detailed hub town · [L2193](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2193) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [x] A Hunter Tavern · [L2194](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2194) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [x] Multiple enterable buildings · [L2195](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2195) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [x] NPCs · [L2196](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2196) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [x] Dynamic lighting · [L2197](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2197) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [x] Environmental animations · [L2198](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2198) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [ ] Beautiful water · [L2199](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2199)
- [x] Roads · [L2200](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2200) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [x] Forests · [L2201](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2201) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [x] Elevation · [L2202](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2202) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [ ] Hidden locations · [L2203](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2203)
- [x] Weather · [L2204](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2204) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [x] Day and night · [L2205](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2205) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [ ] Ambient audio · [L2206](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2206)
- [x] Exploration music · [L2207](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2207) · [evidence](DEVELOPMENT_LOG.md#dunlin-evidence)
- [ ] Seamless encounters · [L2208](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2208)

- [ ] Test whether screenshots alone attract players and establish the environmental art standard. · [L2210-L2213](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2210-L2213)

### Phase 3 · Complete first region · [L2215](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2215)

**Deliver a playable region with** · [L2217](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2217)

- [ ] Multiple enemy compositions · [L2219](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2219)
- [ ] Distinct enemy behaviors · [L2220](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2220)
- [ ] Multiple weapon classes · [L2221](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2221)
- [ ] Quests · [L2222](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2222)
- [ ] Storytelling · [L2223](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2223)
- [ ] Character progression · [L2224](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2224)
- [ ] Equipment · [L2225](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2225)
- [ ] Hunter ranking · [L2226](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2226)
- [ ] Codex progression · [L2227](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2227)
- [ ] Cooperative multiplayer · [L2228](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2228)
- [ ] One substantial dungeon · [L2229](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2229)
- [ ] One extraordinary boss encounter · [L2230](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2230)

- [ ] Finish a polished beginning-to-end experience. · [L2232](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2232)

### Phase 4 · Multiplayer and social foundation · [L2234](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2234)

- [ ] Complete persistent accounts, shared world, parties, guilds, trading, social and competitive ranking systems and cooperative combat architecture. · [L2236-L2238](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2236-L2238)
- [ ] Test with multiple real clients. · [L2240](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2240)

### Phase 5 · Advanced gameplay · [L2242](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2242)

- [ ] Deliver advanced weapons, extra keys, more abilities, Quantum Notes, advanced enemies, PvP, deeper progression and complex bosses. · [L2244-L2246](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2244-L2246)

### Phase 6 · Content production · [L2248](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2248)

- [ ] Complete and refine the content production pipeline. · [L2250](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2250)
- [ ] Expand interconnected floors, kingdoms, compositions, enemies, quests, dungeons and narrative arcs while retaining quality. · [L2252-L2257](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2252-L2257)

### Phase 7 · Large-scale raids · [L2259](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2259)

- [ ] Verify increasingly large cooperative encounters and deliver the orchestral raid experience. · [L2261-L2264](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2261-L2264)

### Phase 8 · Complete world and endgame · [L2266](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2266)

- [ ] Complete world structure, main story, optional content, competitive and community systems, endgame progression and remaining content targets. · [L2268-L2270](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2268-L2270)

### Phase 9 · Release quality · [L2272](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2272)

**Conduct comprehensive checks** · [L2274](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2274)

- [ ] Gameplay testing · [L2276](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2276)
- [ ] Performance profiling · [L2277](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2277)
- [ ] Multiplayer testing · [L2278](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2278)
- [ ] Balance testing · [L2279](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2279)
- [ ] Accessibility testing · [L2280](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2280)
- [ ] Visual refinement · [L2281](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2281)
- [ ] Audio refinement · [L2282](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2282)
- [ ] Security review · [L2283](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2283)
- [ ] Save migration testing · [L2284](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2284)
- [ ] Content verification · [L2285](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2285)
- [ ] User experience testing · [L2286](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2286)
- [ ] Stability testing · [L2287](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2287)
- [ ] Regression testing · [L2288](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2288)

- [ ] Resolve outstanding issues and continue improvements until all acceptance criteria are met. · [L2290-L2293](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2290-L2293)

## 34. Quality control

**Evidence needed** — Record build, platform, scenario, expected and observed results, original artifacts, limitations, independent critique, fixes and reruns. Separate automated checks from human observations.

**Related** · [§2](#02-coordination-and-specialized-agents) · [§4](#04-art-direction) · [§7](#07-the-rhythm-engine) · [§22](#22-multiplayer-technical-architecture) · [§33](#33-development-phases) · [§36](#36-definition-of-completion) · [§37](#37-final-creative-direction)

- [ ] Repeatedly launch and play. Collect screenshots, frames, footage, input tests, performance traces, replay analysis and independent agent reviews. · [L2299-L2303](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2299-L2303)
- [ ] Treat a successful build as one verification step. · [L2305](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2305)

**Answer for every major feature** · [L2307](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2307)

- [ ] 1. Does it function correctly? · [L2309](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2309)
- [ ] 2. Is it enjoyable? · [L2310](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2310)
- [ ] 3. Is it responsive? · [L2311](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2311)
- [ ] 4. Is it visually impressive? · [L2312](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2312)
- [ ] 5. Is it understandable? · [L2313](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2313)
- [ ] 6. Is it musically coherent? · [L2314](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2314)
- [ ] 7. Does it fit the rest of the game? · [L2315](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2315)
- [ ] 8. Does it perform adequately? · [L2316](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2316)
- [ ] 9. Does it work in multiplayer? · [L2317](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2317)
- [ ] 10. Is it maintainable? · [L2318](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2318)
- [ ] 11. Could it be substantially better? · [L2319](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2319)
- [ ] 12. Would an experienced player consider it polished? · [L2320](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2320)

- [ ] Improve mediocre visuals, refine stiff motion and redesign empty environments. · [L2322-L2326](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2322-L2326)
- [ ] Expand repetitive choreography, improve uninspired music and refine mechanical beatmaps for musicality. · [L2328-L2332](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2328-L2332)
- [ ] Redesign generic interfaces and clarify confusing mechanics. · [L2334-L2336](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2334-L2336)
- [ ] Reconsider architectures that compromise quality regardless of prior investment. · [L2338-L2341](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2338-L2341)
- [ ] Measure objectively where possible. Profile the existing engine and target hardware before setting performance budgets. · [L2343-L2346](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2343-L2346)
- [ ] Track frame time, input latency, audio synchronization, memory, traffic, load times and server load. · [L2348-L2349](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2348-L2349)
- [ ] State what was tested honestly and require human feedback for claims about enjoyment. · [L2351-L2354](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2351-L2354)

## 35. Autonomy and persistence

**Evidence needed** — Keep key assumptions and authorization boundaries visible. Resume from the saved state and reproduce the last build and test results before reporting continuity.

**Related** · [§1](#01-development-philosophy) · [§2](#02-coordination-and-specialized-agents) · [§28](#28-music-and-audio) · [§33](#33-development-phases) · [§34](#34-quality-control) · [§36](#36-definition-of-completion)

- [ ] Make routine creative and technical choices independently, including naming, colors, balance and architecture. · [L2360-L2367](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2360-L2367)
- [ ] Record important assumptions and continue implementation. · [L2369-L2370](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2369-L2370)
- [ ] Prototype, evaluate and improve experimental mechanics. Preserve the central identity in original additions. · [L2372-L2377](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2372-L2377)
- [ ] Preserve user work. Obtain authorization for unrelated destructive changes, expenses, asset purchases, external publication, paid deployment or irreversible external changes. · [L2379-L2383](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2379-L2383)
- [ ] When resources are unavailable, validate local work, continue independent tasks and record genuine external dependencies. · [L2385-L2389](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2385-L2389)

**Before context or execution limits** · [L2391](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2391)

- [ ] Save development progress · [L2393](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2393)
- [ ] Update persistent documentation · [L2394](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2394)
- [ ] Record completed work · [L2395](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2395)
- [ ] Record outstanding issues · [L2396](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2396)
- [ ] Record exact next objectives · [L2397](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2397)
- [ ] Preserve reproducible build instructions · [L2398](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2398)
- [ ] Preserve test results · [L2399](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2399)
- [ ] Continue from the existing implementation when resumed · [L2400](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2400)

- [ ] Continue from existing work and avoid unnecessary rewrites. · [L2402-L2404](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2402-L2404)
- [ ] Keep implementation primary and limit time spent on future planning. · [L2406-L2409](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2406-L2409)

## 36. Definition of completion

**Evidence needed** — Review all linked sections against a release build. Reconcile test and content inventories, demonstrate the entire experience, list remaining dependencies and state limitations.

**Related** · [§1](#01-development-philosophy) · [§29](#29-content-scale) · [§33](#33-development-phases) · [§34](#34-quality-control) · [§35](#35-autonomy-and-persistence) · [§37](#37-final-creative-direction)

- [ ] Partial playability is an intermediate achievement. Reserve completion for the full game. · [L2415-L2416](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2415-L2416)

**Verify the release criteria** · [L2418](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2418)

- [ ] A fully integrated independent game world · [§3](#03-core-game-vision) · [§5](#05-world-structure) · [§33](#33-development-phases) · [L2420](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2420)
- [ ] Professional-quality visual presentation · [§4](#04-art-direction) · [§30](#30-user-interface) · [L2421](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2421)
- [ ] A precise competitive-grade rhythm engine · [§7](#07-the-rhythm-engine) · [L2422](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2422)
- [ ] Exceptional responsive combat choreography · [§8](#08-combat-presentation) · [L2423](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2423)
- [ ] Fully implemented offensive and defensive note mechanics · [§9](#09-blue-and-red-note-combat-system) · [L2424](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2424)
- [ ] Distinct weapon-specific rhythm gameplay · [§10](#10-rhythm-patterns-and-weapon-identity) · [§11](#11-quantum-notes-and-beatmapping) · [L2425](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2425)
- [ ] Functional 4K through 7K gameplay · [§7](#07-the-rhythm-engine) · [§17](#17-skill-based-progression) · [L2426](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2426)
- [ ] Deep skill-based progression · [§17](#17-skill-based-progression) · [§18](#18-weapon-mastery-and-player-profiles) · [L2427](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2427)
- [ ] A complete equipment and ability system · [§12](#12-abilities-and-items) · [§19](#19-armor-equipment-and-skill-trees) · [L2428](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2428)
- [ ] A functioning multiplayer architecture · [§22](#22-multiplayer-technical-architecture) · [L2429](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2429)
- [ ] Persistent characters · [§21](#21-multiplayer-first) · [§22](#22-multiplayer-technical-architecture) · [L2430](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2430)
- [ ] Cooperative parties · [§21](#21-multiplayer-first) · [L2431](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2431)
- [ ] Guilds · [§23](#23-guilds-and-economy) · [L2432](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2432)
- [ ] Trading · [§23](#23-guilds-and-economy) · [L2433](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2433)
- [ ] Competitive PvP · [§26](#26-pvp-and-competitive-gameplay) · [L2434](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2434)
- [ ] World and country leaderboards · [§26](#26-pvp-and-competitive-gameplay) · [L2435](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2435)
- [ ] Verified multiplayer synchronization · [§7](#07-the-rhythm-engine) · [§22](#22-multiplayer-technical-architecture) · [L2436](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2436)
- [ ] Large-scale tested raids · [§27](#27-massive-dungeons-and-raids) · [L2437](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2437)
- [ ] A fully developed 100-floor world · [§5](#05-world-structure) · [§29](#29-content-scale) · [L2438](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2438)
- [ ] At least 1,000 distinct completed enemy compositions · [§13](#13-enemy-encounters) · [§28](#28-music-and-audio) · [§29](#29-content-scale) · [L2439](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2439)
- [ ] A complete original narrative · [§6](#06-world-lore-and-story) · [L2440](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2440)
- [ ] Meaningful extensive quest content · [§24](#24-quests-and-living-world) · [L2441](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2441)
- [ ] A complete codex · [§20](#20-the-codex) · [L2442](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2442)
- [ ] A substantial endgame · [§6](#06-world-lore-and-story) · [§27](#27-massive-dungeons-and-raids) · [§29](#29-content-scale) · [L2443](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2443)
- [ ] Validated long-term gameplay depth · [§29](#29-content-scale) · [§37](#37-final-creative-direction) · [L2444](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2444)
- [ ] Complete settings and accessibility · [§30](#30-user-interface) · [§31](#31-accessibility-and-onboarding) · [L2445](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2445)
- [ ] High-quality original music and audio · [§28](#28-music-and-audio) · [L2446](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2446)
- [ ] Appropriate development and maintenance tools · [§32](#32-development-tools) · [L2447](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2447)
- [ ] Comprehensive stability and regression testing · [§34](#34-quality-control) · [L2448](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2448)
- [ ] Documented remaining external deployment dependencies · [§35](#35-autonomy-and-persistence) · [L2449](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2449)
- [ ] A consistently enjoyable and visually cohesive experience · [§4](#04-art-direction) · [§37](#37-final-creative-direction) · [L2450](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2450)

- [ ] Maintain a live checklist covering every requirement and report actual progress honestly. · [L2452-L2454](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2452-L2454)
- [ ] Clearly distinguish placeholders, simulations, documents and plans from finished production features. · [L2456-L2457](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2456-L2457)

## 37. Final creative direction

**Evidence needed** — Retain observations from players, spectators, returning players, friends and guilds, including evidence that contradicted expectations. Repeat reviews after refinement.

**Related** · [§3](#03-core-game-vision) · [§4](#04-art-direction) · [§6](#06-world-lore-and-story) · [§7](#07-the-rhythm-engine) · [§15](#15-stamina-full-combos-and-finishing-blows) · [§17](#17-skill-based-progression) · [§21](#21-multiplayer-first) · [§27](#27-massive-dungeons-and-raids) · [§28](#28-music-and-audio) · [§34](#34-quality-control)

- [ ] Prioritize extraordinary fun. · [L2463](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2463)
- [ ] See whether spectators want to learn after watching a skilled boss fight. · [L2465-L2466](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2465-L2466)
- [ ] Observe whether a new kingdom prompts players to pause and look around. · [L2468-L2469](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2468-L2469)
- [ ] Test enemy recognition by opening notes alone. · [L2471-L2472](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2471-L2472)
- [ ] Revisit a difficult enemy months later and distinguish improvement from equipment advantages. · [L2474-L2476](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2474-L2476)
- [ ] Ask players which weapon patterns became favorites and why. · [L2478-L2479](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2478-L2479)
- [ ] Observe guilds practicing together for weeks to clear a legendary raid. · [L2481-L2482](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2481-L2482)
- [ ] Check whether a first clear on an exceptionally difficult floor matters to the community. · [L2484-L2485](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2484-L2485)
- [ ] Observe mixed-skill friends enjoying exploration and combat together. · [L2487-L2488](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2487-L2488)
- [ ] Let players earn a breathtaking finishing attack at the end of an extremely hard song. · [L2490-L2492](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2490-L2492)
- [ ] Assess the world’s sense of magic. · [L2494](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2494)
- [ ] Ask whether combat feels exhilarating. · [L2496](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2496)
- [ ] Check whether music stays with players. · [L2498](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2498)
- [ ] Check whether progress feels earned. · [L2500](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2500)
- [ ] Ask about lasting multiplayer memories. · [L2502](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2502)
- [ ] Take time to think critically, experiment, playtest and refine to an exceptional standard. · [L2504-L2514](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2504-L2514)
- [ ] Inspect the engine, establish infrastructure and coordinate specialists to deliver the first extraordinary playable encounter. · [L2516-L2521](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2516-L2521)
- [ ] Sustain development toward the whole goal across subsequent milestones. · [L2523-L2524](../../RHYTHM_HAVEN_MASTER_SPEC.md?plain=1#L2523-L2524)
