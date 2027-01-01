# Rhythm Haven · Music and beatmapping

The campaign opens with *A Bell Beneath the Reeds*. Its handbell answers a dry drum. The same bell falls onto the paving when the player cuts the ferry chain. Keep the attack of the bell audible under the weapon sound. A clean gap before a release matters as much as an accent on a strike.

## Recordings and provenance

| Asset | Source | SHA-256 of local PCM master | Delivery |
| --- | --- | --- | --- |
| [A Bell Beneath the Reeds, version 1](../../game/haven/music/bellhart.json) | Original instrumental generated for this production with Sound. Stereo, 48 kHz, 66 seconds. | `369c597ddac12a27ef3452d71043abab220d28f70477c00cdf54ea526ec04ad9` | One full mix, Vorbis quality 5. No stems. |
| [A Net Full of Stars, version 1](../../game/haven/music/windray.json) | Original instrumental from Sound. Stereo, 48 kHz, 79 seconds. | `7f88bd502d6043ca004540fada5661afb98d5cb01c5f26a35488d6a06f92c009` | One full mix, Vorbis quality 5 at −4.7 dB. No stems. |
| [All Hands, version 1](../../game/haven/music/oar.json) | Original Sound instrumental for Hob’s Hunter trial. Stereo, 48 kHz, 46 seconds. | `d5ad99d85dcfa59ade624ab41a8029d91e9a000052e3477278f3f005885d5eea` | One full mix, Vorbis quality 5 at −1.9 dB. Also serves the five-key rehearsal. |
| [Ferry bell, version 1](../../game/audio/haven.json) | Original isolated Sound effect. Stereo, 48 kHz, 8 seconds. | `35b6f9001d0585e722434780ce880348bbabcbc3cda926f7f800ea7ba4c17f98` | Trim from 0.355 s to 3.655 s, gain +5 dB, final 450 ms fade. |
| [Hob’s copper pans](../../game/audio/haven.json) | Original Sound effect, one wooden spoon strike on a copper pot, 5 s master. | `7aca6cda19e1c279575e7eab1a2c1287c00706c9039aa245105dc8a7a380cf02` | Trim 0.410–1.160 s, final 150 ms fade. Four playback rates from left to right, 0.73, 0.87, 1.095 and 1.30. A softer ring marks successful releases. |
| [The sounding vault](../../game/audio/haven.json) | Original isolated brass bell from Sound, 5 s master. | `d220937b313fd20af01b48a30a8b518695733763f8e48ca5c23f0399c6b3abdd` | Trim 0.249–1.749 s with a 350 ms fade. Play at 0.8, 1, 1.2 or 1.6 times the recorded rate. |
| [Paper Boats at Dunlin](../../game/audio/dunlin.json) | Original Sound chamber theme, 91 s master | `91364edf072c71e66966c2d3d658bd0df8d7afe11c33f305673189415b20cc88` | 87 s exploration loop. Lower gain indoors and through dialogue. |
| [The Kilns at Wick End](../../game/audio/alder.json) | Original Sound chamber theme, 97 s master | `ae09dbe12e44741ef31217cf2728d63afd8aa92f4143f7b0b4a854591fc947dd` | 94 s exploration loop with a 3 s equal-power seam. The bell puzzle plays the ferry bell at 0.68×, 1× and 1.4×. |
| [A Sail for the Thimble](../../game/audio/latch.json) | Original Sound chamber theme, 103 s stereo master | `064061c9d69445d9fcbf4c3c3e1666bcc2bb250bd76f1c41bff8a939eb36cd74` | 100 s loop. Trim to 102.8 s, overlap the first and last 2.8 s with a quarter-sine crossfade, gain −2 dB. The sounding post lowers the music for three copper knocks at 0, 220 and 920 ms. |
| Wind, surf, weapon and menu cues | Existing project sound library | Credits reside in [arena](../../game/audio/arena.json) and [UI](../../game/audio/ui.json) sample records | Mixer banks. A separate Haven foley session is still desirable. |

The source masters and matching continuation files are held locally in the ignored production directory `output/haven-source`. Check the hashes before editing. External collaborators have only the packaged mixes. Archive the masters in authorized project storage before release. These are generation records. No separate exclusive rights clearance has been obtained.

[Source prompts](music/source-prompts.json) describe intentions. Measure the delivered performance directly. In the Bellhart score the last orchestral chord occurs around second 55, considerably earlier than requested in the prompt. The quiet tail permits a finishing stroke and a transition into results.

[Crosswind](../../game/haven/windray.js) follows the Windray’s fiddle at 160 BPM. Four bars span six seconds. The dulcimer and flute pick out different lines against the hand drum. The final attack at 69,007 ms releases the net. All three parts share that instant. The decoded Vorbis stream and the master have the same alignment through all 70 one-second windows including this attack.

[All Hands](../../game/haven/oar.js) starts with four plucks, then a fiddle at 120 BPM. The player follows the whistle’s sustained answers and the dulcimer’s short syncopated replies. The final chord lands early at 41,490 ms. The [transient audit](../../tools/haven/analyze_audio.py) placed all 91 distinct timings within 10 ms of the strongest attack in a 90 ms radius. Both parts keep the same timing. The brass bell takes selected accents and whistle holds in the five-key part. This trial contributes zero enemy songs.

## Familiar music

The subsequent direction is to feature familiar songs from osu! for most of the music. There are currently zero such tracks in the distributed content. Maintain a separate count from the 1,000 original enemy compositions. For each prospective published song record the title, recording, writer, performer, mapper, source, authorized uses, evidence of redistribution rights for both audio and map, territory, term and revocation requirements. No external catalog is mirrored or downloaded.

For private rehearsal choose **Import song** and supply an osu!mania `.osz`, or select the `.osu` and its local recording together. Supported charts have four through seven keys. Select the difficulty. Each player needs their own matching files to choose **Practice duet**. The relay receives one challenge response per client, timing dimensions and visual events. The files, labels, stable song identifier and input journal for that private rehearsal stay on the device. Solo play works without the matching feature. Use **Songbook** to search, favorite or deliberately remember a chart and recording in browser storage. Unsaved imports last until world exit. Replacing the importer during play may require another selection to enable future duets.

The [importer](../../game/haven/library.js) accepts ordinary unencrypted stored or deflated ZIPs. Limit selection to 256 MiB, 128 difficulties, 4 MiB per chart and 48 MiB per recording. Only file formats supported by the browser will decode. We ignore scripts, skins and storyboards. The official [osu! file specification](https://osu.ppy.sh/wiki/en/Client/File_formats/osu_%28file_format%29) describes the source format.

## Authoring

1. Keep the PCM timeline intact. Measure a 500 ms pulse from the 12 ms grid origin for this song. Run `python tools/haven/analyze_audio.py master.wav --pulse 500 --origin 12` with NumPy and SciPy, then review each proposed transient by ear. Re-encoding this recording produced zero sample lag in 59 one-second analysis windows.
2. Use `npm run haven:editor`. Open [the local workbench](http://127.0.0.1:5219/). See [editor workflow](../../tools/haven/editor/README.md) for JSON interchange. Save edits to disk before closing the browser.
3. Identify melody, drum, sustain and reply phrases. Map one audible layer before adding simultaneous inputs. Study the [mania mapping guide](https://osu.ppy.sh/wiki/en/Guides/osu%21mania_mapping_guide) for pattern vocabulary. The opening [Prelude](../../game/haven/bellhart.js) contains ten phrases. Its final two notes share the 55,034 ms accent.
4. Encode alternatives as whole phrases. [Quantum Notes](../../game/haven/quantum.js) selects an arrangement before play, retaining the generator version and seed. Validate finger strain, chord overlap and the opening note after each rest. The hammer foregrounds the drum. Daggers pick out treble movement. Arrangement counts never increase the song count.
5. Rehearse each passage at normal speed with both hands, verify assisted and standard play separately, check frame stalls, encode, replay and inspect. Have a rhythm player assess feel before artistic approval. The current chart has computational and visual review. Human difficulty and enjoyment checks remain open.
