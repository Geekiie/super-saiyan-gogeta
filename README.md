# Super Saiyan Gogeta

[Play in your browser](https://geekiie.github.io/super-saiyan-gogeta/) · [Download the game](https://github.com/Geekiie/super-saiyan-gogeta/releases/download/play/Super-Saiyan-Gogeta.html)

A sparring courtyard for two friends. Fly, throw punches, fire ki blasts or aim opposing beams at each other to start a struggle. Each player starts with 100 HP. A knockout triggers a 3.5-second countdown, then a full-health respawn with a 1.5-second shield.

## Play together

1. Open the link or double-click the downloaded HTML file in desktop Chrome or Edge. Both players need internet access and WebGL 2.
2. Enter a name and select **Create lobby**. Press **Esc** to release the mouse. Use **Copy invite link** or click the six-character code to copy it.
3. Send your friend the link or code. The link opens the web game with the code filled in. In a downloaded copy, select **Join lobby** and enter the code. Click the courtyard to capture the mouse.

| Action | Keyboard and mouse | Standard controller |
| --- | --- | --- |
| Move and aim | WASD and mouse | Left and right sticks |
| Switch between first and third person | V | Left stick click (L3) |
| Lock onto your opponent or release | R | Right stick click (R3) |
| Pick a move | Hold Q and click, or 1–5 | Y / Triangle, D-pad, A / Cross |
| Punch or shoot ki blasts | Left mouse button | RT / R2 |
| Charge and fire a beam | Hold left click, release to fire | Hold RT / R2, release to fire |
| Toggle flight | F | B / Circle |
| Jump or rise | Space | A / Cross |
| Descend | C | X / Square |
| Sprint or boost | Shift | LT / L2 |
| Win a beam struggle | Alternate A and D | Alternate LB and RB / L1 and R1 |
| Open lobby controls | Esc | Start / Options |

The five moves in order are Punch, Ki Blast, Kamehameha, Galick Gun and Masenko. Each beam starts at level 1 and gains a level every half second. At 4.5 seconds you reach level 10, a massive beam with a three-metre hit radius. Hold as long as you like, then release to fire. Opening the move picker cancels a charge.

Lock-on follows your opponent gradually and slows while charging. Mouse or right-stick input overrides the assist. Once you fire, steer the beam yourself until it ends. The gold marker follows the other player and the white dot shows your aim.

Release opposing beams so they meet to start a struggle. Build a 12-tap lead or lead when five seconds run out.

Room codes are the only access check. Share yours privately. The lobby relay carries display names and movement. A separate battle relay handles flight, combat, health and screen sharing signals. If a connection drops, the lobby reserves that player's slot for up to 90 seconds.

## Share a hologram

Face an open space, press **Esc**, select **Share screen** and choose a window, tab or display in the browser picker. Both players can walk around the two-sided projection. It stays where you placed it. Select **Stop sharing** in the same menu to remove it. Each player can share independently.

Sharing sends video only, directly between browsers over WebRTC. Share only with a trusted friend. Choosing a single window helps keep notifications and other apps private. Restrictive networks can prevent a direct connection.

## Live updates

Pushes to `main` publish the game before tests run. When the new build is live on GitHub Pages, each player gets a corner notification on the next successful check, every eight seconds. Keep playing until you want the patch. Open the pause menu with **Esc** or **Start / Options**, then select **Update**. Each player can update independently.

The client compares SHA-256 hashes, downloads only changed game files, verifies their contents and prepares the new code before swapping views. The socket, room, position and camera direction stay with the same running session. Installed files persist in browser storage for that copy of the game. Keep the downloaded file in the same place and use the same browser profile. Settings includes a manual update check.

## Iterate locally

Use Node.js 22.19 or newer. Run `npm ci` and `npm run dev`. Open [localhost](http://127.0.0.1:5173/) in two browser windows. Edit `game/`, save, and select **Update** from the pause menu. The development server checks for changes every second and uses the public room service by default.

- `game/` contains the live code. Modules are self-contained ES modules. Reference siblings through `ctx.modules` and use `ctx.sources` for text assets. Keep shared state compatible across updates.
- `shell/` contains the persistent loader, Three.js renderer, networking, and update client. Changes to these or the embedded fonts ship in the next full download or fresh web visit. They never trigger a forced restart.
- `server/` contains two Cloudflare Workers. Run `npm run rooms` and `npx wrangler dev -c wrangler.battle.jsonc --port 8788` in separate terminals and open [local rooms](http://127.0.0.1:5173/?localRooms). Server changes require separate Worker deployments.
- `npm test` exercises the room service locally. `npm run build` produces a portable `dist/index.html` and the live file manifest.

The game uses Three.js, Bangers, Barlow and Barlow Condensed. Their license notices are embedded in the portable HTML.
