# Rhythm Haven head sprites

Each file in `art/` describes a character on a native 32 × 32 pixel grid.
The compiler keeps the exact palette and pixel positions. It writes a horizontal
indexed PNG with transparent index zero, a matching GPL palette of opaque
swatches, and the game's combined data. It decodes each new sheet with Sharp
and checks every pixel against the source before publishing any files.

## Edit a head in Aseprite

Run the commands from the repository root after installing the project dependencies.
Use a separate export folder so a rebuild cannot overwrite your edits.

1. Run `node tools/haven/pixels/press.js --out output/heads`.
2. Open `output/heads/art/haven/heads/tavi.png` in Aseprite or another
   pixel editor. Set the grid to 32 × 32 with no spacing. Use a one-pixel
   pencil and eraser at full opacity. The PNG includes its own palette.
3. Keep the same canvas size and frame positions. Save a transparent PNG
   at 100% scale. If you work in layers, keep the layered original separately.
4. Run `node tools/haven/pixels/press.js --import tavi --out output/heads`.
   For a separate PNG, use `--import tavi --png path/to/edited.png`.
   The import reads the sheet and replaces only the named JS source if
   the art changed. This expands any helper functions into full pixel rows
   and replaces comments, so keep a copy if you need those. Review the diff.
5. Run `node tools/haven/pixels/press.js` to rebuild `art/haven/heads/*.png`,
   `art/haven/heads/*.gpl` and `game/haven/heads.json`. Save the source and
   generated files together. Import any outstanding sheet edits before rebuilding.

The importer accepts indexed and RGBA PNGs. It rejects partial opacity,
missing transparency, resized canvases, empty frames and unknown colors.
Errors use zero-based pixel coordinates within the named frame. Add
`--allow-new` to the import command only when you intend to add swatches.
New colors take unused alphanumeric symbols. Unchanged pixels retain
their original symbols even if two swatches share a color.

## Edit the source directly

Name the file `art/<role>.js` and default-export `{ palette, frames }`.
Each palette entry maps a single printable, non-space ASCII character
to an opaque `#rrggbb` color. Reserve `.` for transparency. Each frame
is an array of 32 strings, each 32 characters long. The shared attachment
point is (16, 20) from the upper left. Keep this anchor fixed through turns
and blinks to avoid a bobbing head.

The sheet runs left to right in the order below. Omitted optional frames
take no space. Each alternate is a complete drawing.

| Required | Optional |
| --- | --- |
| `front`, `quarter`, `side`, `turn`, `back` | `blinkFront`, `blinkQuarter`, `blinkSide`, `braced` |

`braced` is the side view in combat. Add or remove frames in the JS source
before exporting a fresh sheet. The PNG itself has no frame labels.

## Verify

- `node tools/haven/pixels/proof.js review` draws the source cels, eight walking directions and the three combat guards. Compare the four hairstyles on `turn.png` and `guards.png` under `output/playwright/haven/ink/review`. The `-zoom` copies use integer nearest-neighbor scaling.
- `node --test server/haven-poses.test.js server/haven-guard.test.js` checks the traveling sprites, face palettes, collar contact and weapon clearance in the preview.

- `node tools/haven/pixels/press.js --preview output/heads.png` creates a 4× contact sheet for inspection without rebuilding the game data. Rows follow the printed role list. Empty columns mark absent optional frames.
- `node tools/haven/pixels/press.js --check` verifies the source and reports missing or stale exports without writing.
- `node --test server/haven-pixels.test.js` exercises indexed export, RGBA import, validation and rebuild in an isolated directory.
