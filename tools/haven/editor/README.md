# Rhythm Haven score editor

Run `node tools/haven/editor/serve.js` from the repository root after installing its normal dependencies. Open [the local editor](http://127.0.0.1:5219/). Set `EDITOR_PORT` before launch to choose another port. The server binds to the local machine and serves an explicit list of read-only assets. The editor runs independently of the game lobby.

## Choose a score

The editor starts in Dunlin. Choose **Open** to see all bundled scores. The gold edge marks your current source. Filter by title, enemy, area or key count. For example, type **chain 4K** and press **Enter** to open the sole match.

| Score | Enemy | Tempo | Phrases | Longsword | Hammer | Daggers |
| --- | --- | --- | --- | --- | --- | --- |
| A Bell Beneath the Reeds | The Bellhart in Dunlin | 120 BPM | 10 | Prelude | Anvil | Quickstep |
| A Net Full of Stars | The Windray in Latch | 160 BPM | 12 | Crosswind | Breakwater | Spindrift |
| When the River Held Its Breath | The Dredger at the Chain Drum | 144 BPM | 18 | Undertow | Pile Driver | Riptide |

The Knotted Oar offers two fixed parts of **All Hands**. Choose **First watch** for the four-key Hunter trial or **Brass bell** for the five-key rehearsal. Both use the same 120 BPM recording. You can edit and playtest either part. Quantum Notes is available only on campaign songs. Editor runs never award rank.

The editor checks each original score and recording against the [campaign catalog](../../../game/haven/catalog.js) or [trial list](trials.js). Switching scores resets the playhead, phrase loop, selection, undo history and weapon preview. If you have unsaved edits, cancel the switch and export first. A failed load keeps your current score open. In **Arrange**, **Restore original score** reopens the selected part's authored chart. If a catalog update adds songs, export your work before restarting the editor server and refreshing the page.

## First pass

1. Select **Brass on the wind**. The two waveforms show the whole song and the visible interval. The overview marks the visible window with vertical lines.
2. Press **L** and **Space** to loop this phrase. Enable the bell button to hear note heads and releases. Use 0.75× to inspect an attack. Audition speed also changes pitch.
3. Click a note to edit its exact position, release, lane, instrument or combat role. Drag the note to move it. Right click to erase. Press **A** for attack or **G** for guard, then click an empty lane to add a note. Drag across empty space for a hold. Pick a chord, staircase or trill brush to paint a pattern. **Alt** bypasses grid snapping.
4. Click a detailed waveform to seek. Wheel over the grid to pan. Use **+** or **−** to zoom. Drag across the upper waveform for a custom loop. **[** and **]** move the in and out points. **Page Up** and **Page Down** move the cursor and loop bounds to the previous or next phrase. The phrase list follows the cursor during playback. Arrow keys step along the current grid. **1** through **7** insert notes at the cursor.
5. Visit **Inspector** to split and name a phrase or add a tempo point at the cursor. Each timing point sets its own beat length and beats per bar. The underlying recording and previously placed notes retain their original times. Instrument selection highlights notes by annotation and tags new notes. The editor plays the mixed recording.
6. Click **Peak inputs/s** to zoom to the busiest second. Click a finger bar to find that lane's highest strain. The bars count presses. Fine lines along each lane show relative load per second from the game's analyzer, including releases. Difficulty warnings are review prompts. The judge rejects intersecting notes in a lane.
7. **Playtest** opens the game's rhythm lanes and timing engine with a lead-in. When looping, the trial covers that region once and finishes any hold it starts. Otherwise it starts at the cursor. **Esc** exits. The trial uses default keyboard bindings and does not submit scores.
8. In **Arrange**, choose 4–7 lanes, a new version, and the score's metadata. Changing lane count preserves existing placements. Move notes out of lanes before removing those lanes. Each weapon arrangement starts from the current encounter's original four-key chart. Select a weapon and seed, then **Generate** or **Next seed**. After hand edits the previous seed moves to `sourceVariant`. Reopening the draft restores the original weapon and seed controls while keeping your hand edits in place.
9. Use **Ctrl Z** and **Ctrl Y** for undo and redo. **Ctrl S** or **Export JSON** downloads a snapshot to the browser. Export before closing. History is held in memory. Use a new chart version when timing or gameplay changes. The editor does not modify the live game or the original chart.

## Local material

**Open** accepts a score JSON with its matching audio, a local osu!mania `.osz` archive, an `.osu` file paired with its recording, or an audio file for a blank score. Campaign and trial exports reopen against the corresponding bundled recording, even after a title or chart version edit. Supplying your own audio marks the draft local and disables campaign arrangements. Choose a difficulty after opening a multi-chart archive. Supported recording formats depend on the browser decoder. Keep recordings under 48 MiB and 30 minutes, and charts under 50,000 notes. The editor currently assumes quarter-note beat units and 10–1,000 BPM.

Local inputs are read by the browser. No upload endpoint exists. Exports include chart metadata, timings and local identifiers. They exclude the recording. Keep private practice data and its original recording outside the published game. Use only material you are authorized to edit. Review the recording, composition, beatmap and attribution permissions separately before distribution. A local import, export or validator result conveys no usage rights.

## Validate or compile a snapshot

Use the validator on an exported file. It checks the editor schema, Quantum Notes analysis and the runtime judge. The report includes the gameplay checksum, timing load, hand balance, note counts and review warnings.

```sh
node tools/haven/editor/compile.js my-score.json
node tools/haven/editor/compile.js my-score.json --strict
node tools/haven/editor/compile.js my-score.json --module output/my-score.mjs
node --test server/haven-editor.test.js tools/haven/editor/dredger.test.js
```

`--strict` fails if review warnings remain. `--module` creates a new self-contained JavaScript file exporting `chart` and refuses to overwrite existing files. The output directory must exist. It never copies audio or changes the world registry. Use an approved module alongside its separately reviewed recording and account for versioned replays before adding it to the runtime.

Set `HAVEN_BROWSER_EDITOR=1` when running the Node tests to check switching, playback, playtesting, unsaved edits, recovery from invalid audio and JSON round trips in Chrome. Captures go to `output/playwright/haven/editor/`.

## Current boundaries

The editor focuses on one arrangement at a time. Each campaign encounter has three seeded weapon arrangements. New songs need their own authored variants and constraints. Instrument tags describe musical layers without isolating stems. The playtest covers rhythm input and scoring, without multiplayer, ranked approval, or battle animation. A successful validation cannot establish musical quality, comfortable fingerings or equivalent competitive difficulty.
