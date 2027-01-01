# Strike and Guard

Each PNG has a transparent background and seven visible indexed swatches.
Use a 48 × 24 grid. The rows are gem, bar and circle. From left to right
the glyphs use 5, 7, 9 and 13 pixels. The first column is for exceptionally
narrow fields.

Edit the character grids in [highway.js](../../../game/haven/highway.js).
Each character represents one pixel. A period is transparent. The signs
use ink `i` and the six shades `b m c l h w` run from shadow to glint.
The player's chosen color is `c`. Each gem and bar stores its left edge.
The renderer repeats the last index across the center and mirrors the edge
on the right. The central symbol always keeps its square grid.

Run `node tools/haven/pixels/notes.js` to export both sheets. The game
uses the grids directly so custom colors and lane widths work in the editor,
preview and battle without waiting for an image download. PNG edits alone
will be overwritten by the next export.

Run `node --test server/haven-note-pixels.test.js` to verify both PNGs
against the source. Run `node tools/haven/notesViews.js` to exercise the
renderer in Chrome. Add `--before 147fb98` to capture the earlier field
in its own directory for comparison. Both sets of frames and measurements
go under `output/playwright/haven/notes/`.
