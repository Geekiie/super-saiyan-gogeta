# Super Saiyan Gogeta

[Play in your browser](https://geekiie.github.io/super-saiyan-gogeta/) · [Download the game](https://github.com/Geekiie/super-saiyan-gogeta/releases/download/play/Super-Saiyan-Gogeta.html)

A first-person courtyard for two friends. This first build has movement and a shared lobby. There’s no combat yet.

## Play together

1. Open the link or double-click the downloaded HTML file in desktop Chrome or Edge. Both players need internet access and WebGL 2.
2. Enter a name and select **Create lobby**. Press **Esc** to release the mouse. Use **Copy invite link** or click the six-character code to copy it.
3. Send your friend the link or code. The link opens the web game with the code filled in. In a downloaded copy, select **Join lobby** and enter the code. Click the courtyard to capture the mouse.

| Input | Action |
| --- | --- |
| Mouse and WASD | Look and move |
| Space | Jump |
| Shift | Sprint |
| Esc | Release the mouse to copy the code, change settings or leave |
| U | Install an available update while playing |

Room codes are the only access check. Share yours privately. The relay carries display names and movement. If a connection drops, it reserves that player's slot for up to 90 seconds.

## Live updates

Every push to `main` triggers tests and publishes the game through GitHub Actions. When the new build is live on GitHub Pages, each player gets an **Update** prompt within the next successful check, every eight seconds. Press **U** or use the button. Each player can update independently.

The client compares SHA-256 hashes, downloads only changed game files, verifies their contents and prepares the new code before swapping views. The socket, room, position and camera direction stay with the same running session. Installed files persist in browser storage for that copy of the game. Keep the downloaded file in the same place and use the same browser profile. Settings includes a manual update check.

## Iterate locally

Use Node.js 22.19 or newer. Run `npm ci` and `npm run dev`. Open [localhost](http://127.0.0.1:5173/) in two browser windows. Edit `game/`, save, and press **U** when prompted. The development server checks for changes every second and uses the public room service by default.

- `game/` contains the live code. Modules are self-contained ES modules. Reference siblings through `ctx.modules` and use `ctx.sources` for text assets. Keep shared state compatible across updates.
- `shell/` contains the persistent loader, Three.js renderer, networking, and update client. Changes to these or the embedded fonts ship in the next full download or fresh web visit. They never trigger a forced restart.
- `server/` is the separate Cloudflare Worker. To run it locally use `npm run rooms` in another terminal and open [local rooms](http://127.0.0.1:5173/?localRooms). Server changes require a separate Worker deployment.
- `npm test` exercises the room service locally. `npm run build` produces a portable `dist/index.html` and the live file manifest.

The game uses Three.js, Bangers, Barlow and Barlow Condensed. Their license notices are embedded in the portable HTML.
