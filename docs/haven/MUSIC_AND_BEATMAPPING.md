# Rhythm Haven · Music and beatmapping

The campaign opens with *A Bell Beneath the Reeds*. Strings carry the lead over rock drums. A piano and brass bell answer in the quiet passage. Keep the bell audible under weapon effects and leave space around the sustained releases.

## Recordings and provenance

| Asset | Source | SHA-256 of local PCM master | Delivery |
| --- | --- | --- | --- |
| [A Bell Beneath the Reeds, recording 3](../../game/haven/music/bellhart.json) | Original Sound performance, two cuts and brass bell overdubs. Stereo, 48 kHz, 66 seconds. | `971ace3f9ec1be1996cbbb571d8b154ca2a551563b56a4453d4922573808e42c` | Vorbis quality 5. Use chart version 2. |
| [A Net Full of Stars, version 1](../../game/haven/music/windray.json) | Original instrumental from Sound. Stereo, 48 kHz, 79 seconds. | `7f88bd502d6043ca004540fada5661afb98d5cb01c5f26a35488d6a06f92c009` | One full mix, Vorbis quality 5 at −4.7 dB. No stems. |
| [When the River Held Its Breath, version 1](../../game/haven/music/dredger.json) | Original Sound instrumental for the Dredger. Stereo, 48 kHz, 129 seconds. | `49fbdc462094a054f69267075c6f029bd24d3f90467a9471ab19d6efa243766c` | One full mix, Vorbis quality 5 at 0 dB. No stems. |
| [All Hands, version 1](../../game/haven/music/oar.json) | Original Sound instrumental for Hob’s Hunter trial. Stereo, 48 kHz, 46 seconds. | `d5ad99d85dcfa59ade624ab41a8029d91e9a000052e3477278f3f005885d5eea` | One full mix, Vorbis quality 5 at −1.9 dB. Also serves the five-key rehearsal. |
| [Ferry bell, version 1](../../game/audio/haven.json) | Original isolated Sound effect. Stereo, 48 kHz, 8 seconds. | `35b6f9001d0585e722434780ce880348bbabcbc3cda926f7f800ea7ba4c17f98` | Trim from 0.355 s to 3.655 s, gain +5 dB, final 450 ms fade. |
| [Hob’s copper pans](../../game/audio/haven.json) | Original Sound effect, one wooden spoon strike on a copper pot, 5 s master. | `7aca6cda19e1c279575e7eab1a2c1287c00706c9039aa245105dc8a7a380cf02` | Trim 0.410–1.160 s, final 150 ms fade. Four playback rates from left to right, 0.73, 0.87, 1.095 and 1.30. A softer ring marks successful releases. |
| [The sounding vault](../../game/audio/haven.json) | Original isolated brass bell from Sound, 5 s master. | `d220937b313fd20af01b48a30a8b518695733763f8e48ca5c23f0399c6b3abdd` | Trim 0.249–1.749 s with a 350 ms fade. Play at 0.8, 1, 1.2 or 1.6 times the recorded rate. |
| [The Lantern Tide](../../game/audio/dunlin.json) | Original Sound composition, 88 s stereo master | `5449c2067e008533ae12f34b4960b6884009f61bf3207dfab652e78c130449bc` | 72.27 s exploration loop. Blend the first 5.44 s over 72.27–77.71 s with a quarter-sine fade out and a half-sine fade in. Vorbis quality 5, −3 dB. |
| [The Kilns at Wick End](../../game/audio/alder.json) | Original Sound chamber theme, 97 s master | `ae09dbe12e44741ef31217cf2728d63afd8aa92f4143f7b0b4a854591fc947dd` | 94 s exploration loop with a 3 s equal-power seam. The bell puzzle plays the ferry bell at 0.68×, 1× and 1.4×. |
| [A Sail for the Thimble](../../game/audio/latch.json) | Original Sound chamber theme, 103 s stereo master | `064061c9d69445d9fcbf4c3c3e1666bcc2bb250bd76f1c41bff8a939eb36cd74` | 100 s loop. Trim to 102.8 s, overlap the first and last 2.8 s with a quarter-sine crossfade, gain −2 dB. The sounding post lowers the music for three copper knocks at 0, 220 and 920 ms. |
| [The Weight of a Cup](../../game/audio/dry.json) | Original Sound chamber theme for the Dry Bell. Stereo, 48 kHz, 99 seconds. | `f9c3e4096a3a68e1fde7716d640f8a1b1db299a001d133f6d6207374fcac49ab` | 95 s exploration loop. Overlap the ends by four seconds with a quarter-sine crossfade, gain +9 dB, Vorbis quality 4. |
| Wind, surf, weapon and menu cues | Existing project sound library | Credits reside in [arena](../../game/audio/arena.json) and [UI](../../game/audio/ui.json) sample records | Mixer banks. A separate Haven foley session is still desirable. |

The source masters and matching continuation files are held locally in the ignored production directory `output/haven-source`. Check the hashes before editing. External collaborators have only the packaged mixes. Archive the masters in authorized project storage before release. These are generation records. No separate exclusive rights clearance has been obtained.

[Source prompts](music/source-prompts.json) preserve both takes. The [Bellhart edit](../../tools/haven/reed_mix.py) uses the new 66 s performance (source SHA-256 `2eaef304ee8529efd7fbfbdf3fd67f709cca51c9c5bf042e66cd9d9c542e5232`) and the sounding vault bell. The two edits remove repeated material and shorten the lead into the final chord. Keep the drum strokes at their recorded tempo. Edition 2 follows straight eighths from 12 ms and keeps the original fingerings. Brass bell overdubs mark the piano lifts and the final chord. Listen for the string lead at 8 s, piano at 24 s, staccato return at 32 s, full band at 40 s and piano reprise at 57 s. Integrated loudness is about −17.4 LUFS for this mix and −18.3 LUFS for the town loop.

### The Bellhart · A voice for the thumb

[The five-key score](../../game/haven/bellhartFive.js) assigns a separate center part to each weapon on the existing recording. On Tollgate, start with the bell at 1,512, 3,512, 5,512 and 7,512 ms. The thumb then passes through the fiddle’s mirrored answer. Sustain from 30,512 to 31,512 ms. When the opening melody returns, pick out the middle beat of each three-note group.

On Bellfounder, pair the thumb with the mallet accents. Change hands around that fixed pivot and finish on three keys. In Skimming, hear the bell between the horn attacks and leave room for the two hands to cross the tune. [The arrangement checks](../../server/haven-five-chart.test.js) hold the thumb’s entry times constant through every phrase variant and mirror. All attacks, releases and authored defenses retain the matching four-key times. The [catalog](../../game/haven/catalog.js) gives the standard Tollgate chart its own checksum, `32b1757d`.

### The Windray · A Net Full of Stars

[Crosswind](../../game/haven/windray.js) follows the Windray’s fiddle at 160 BPM. Four bars span six seconds. The dulcimer and flute pick out different lines against the hand drum. The final attack at 69,007 ms releases the net. All three parts share that instant. The decoded Vorbis stream and the master have the same alignment through all 70 one-second windows including this attack.

### The Dredger · When the River Held Its Breath

Sound task `audiogen_6b37c2f36e606f744735d44eaa4b9010` supplied `music-129s-07ec0e541f8a.wav`. The [catalog](../../game/haven/catalog.js) pins the master, Vorbis and score hashes. [Undertow](../../game/haven/dredger.js) v1 uses a 144 BPM grid in 4/4, 18 phrases and a first input at 1,675 ms. The chart checksum is `a3103deb`.

| Cue in ms | What the player follows |
| ---: | --- |
| 0 | A horn and drum call, then the answering guard at 6,675. |
| 13,336 | The string ostinato takes the pulse from the horn. |
| 46,669 | Cor anglais over the still water. Rehearse *Out of the deep* from the chain. |
| 60,025 | Two targets in this phrase, at 63,500 and 66,315. The sword sustains the bass swell between them. |
| 66,684 | The reed meets plucked bass. |
| 93,232 | The horns return over high strings. |
| 119,999 | The same closing chord for all three weapons. Leave the remaining 9,001 ms of the recording for the release and decay. |

The [transient audit](../../tools/haven/analyze_audio.py) compared 397 distinct sword targets to the strongest attack within ±90 ms. Of those, 328 landed within 10 ms. The median absolute separation was 0 ms and the 95th percentile was 74.2 ms. Check softer entrances, subdivisions and releases by ear before retiming them to a stronger nearby instrument. Human review of the phrasing and difficulty is open.

### The Hunter trial and the lift

[All Hands](../../game/haven/oar.js) starts with four plucks, then a fiddle at 120 BPM. The player follows the whistle’s sustained answers and the dulcimer’s short syncopated replies. The final chord lands early at 41,490 ms. The [transient audit](../../tools/haven/analyze_audio.py) placed all 91 distinct timings within 10 ms of the strongest attack in a 90 ms radius. Both parts keep the same timing. The brass bell takes selected accents and whistle holds in the five-key part. This trial contributes zero enemy songs.

The [public trial check](../../tools/haven/oarWalk.js) counted 93 copper strikes and releases in the four-key pass. The five-key rehearsal moved ten presses and two releases to the bell, leaving 81 on copper. Both performances lasted 46 seconds. The two parts share a recording.

The Dry Bell master is `music-99s-02b14a986b7d.wav` from Sound task `audiogen_6b37bd0e8ae1d148317ca966caff95ab`. On the [east ropes](../../game/haven/explore.js), pan the ship’s bell left, center and right at 0.66×, 0.92× and 1.32× speed. The mix drops for 1.6 seconds after each pull. Match the stamps by counting diamonds. The sequence has no timing window. The sun wheel answers a donation with three strikes, 302 ms apart. The [two-keeper walk](../../tools/haven/dryWalk.js) recorded the 95 s theme and the three descending and rising rope pitches on both clients.

### The spare beat

At the [Chain Drum](../../game/haven/drumQuest.js), carry the miller’s boarding call over the water with three copper strikes at 0, 1,000 and 1,500 ms. On the second beat the keeper hears the space Tavi once used to jump off the ferry. Repeat the same figure when Tavi ties the knots.

At the [ferry post](../../game/haven/explore.js), grant unlimited time to choose each tap or rest. A tap on the handline uses copper at 0.92×. The slate calls with a ship’s bell at 0.83×. A mistake drops to a soft 0.54× copper sound. After the final tap, leave 500 ms before the 1.17× ship’s bell answers from across the canal. Its three attacks pan back toward the listener. The [two-guest walk](../../tools/haven/quayWalk.js) follows both replies. These are short effects made from the original banks.

### Delivering the recordings

The [hosted build](../../shell/deferred.js) fetches each of four exploration loops and four performances as needed. The portable download keeps all eight in its HTML. Both paths use the same encoded mixes. Check the two builds together with [the streaming rehearsal](../../tools/haven/onlineStream.js) after changing an audio path.

## Familiar music

The subsequent direction is to feature familiar songs from osu! for most of the music. There are currently zero such tracks in the distributed content. Maintain a separate count from the 1,000 original enemy compositions. For each prospective published song record the title, recording, writer, performer, mapper, source, authorized uses, evidence of redistribution rights for both audio and map, territory, term and revocation requirements. No external catalog is mirrored or downloaded.

For private rehearsal choose **Import song** and supply an osu!mania `.osz`, or select the `.osu` and its local recording together. Supported charts have four through seven keys. Select the difficulty. Each player needs their own matching files to choose **Practice duet**. The relay receives one challenge response per client, timing dimensions and visual events. The files, labels, stable song identifier and input journal for that private rehearsal stay on the device. Solo play works without the matching feature. Use **Songbook** to search, favorite or deliberately remember a chart and recording in browser storage. Unsaved imports last until world exit. Replacing the importer during play may require another selection to enable future duets.

The [importer](../../game/haven/library.js) accepts ordinary unencrypted stored or deflated ZIPs. Limit selection to 256 MiB, 128 difficulties, 4 MiB per chart and 48 MiB per recording. Only file formats supported by the browser will decode. We ignore scripts, skins and storyboards. The official [osu! file specification](https://osu.ppy.sh/wiki/en/Client/File_formats/osu_%28file_format%29) describes the source format.

## Authoring

1. Keep the PCM timeline intact. Measure a 500 ms pulse from the 12 ms grid origin for the Bellhart. Run `python tools/haven/analyze_audio.py master.wav --pulse 500 --origin 12` with NumPy and SciPy, then review each proposed transient by ear. Run `python tools/haven/reed_mix.py` to reproduce the third recording and audit the decoded transients for all three weapon parts.
2. Use `npm run haven:editor`. Open [the local workbench](http://127.0.0.1:5219/). Search for a song, jump between phrases and loop a passage. See [editor workflow](../../tools/haven/editor/README.md) for JSON interchange. Save edits to disk before closing the browser.
3. Identify melody, drum, sustain and reply phrases. Map one audible layer before adding simultaneous inputs. Study the [mania mapping guide](https://osu.ppy.sh/wiki/en/Guides/osu%21mania_mapping_guide) for pattern vocabulary. The opening [Prelude](../../game/haven/bellhart.js) contains ten phrases. Its final two notes share the 55,012 ms accent.
4. Encode alternatives as whole phrases. [Quantum Notes](../../game/haven/quantum.js) selects an arrangement before play, retaining the generator version and seed. Validate finger strain, chord overlap and the opening note after each rest. The hammer foregrounds the drum. Daggers pick out treble movement. Arrangement counts never increase the song count.
5. Rehearse each passage at normal speed with both hands, verify assisted and standard play separately, check frame stalls, encode, replay and inspect. Have a rhythm player assess feel before artistic approval. The current chart has computational and visual review. Human difficulty and enjoyment checks remain open.
