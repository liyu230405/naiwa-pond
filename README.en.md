# Naiwa Pond · 奶蛙池塘

An unofficial macOS add-on for a Codex desktop pet. Pat its head, tickle its belly, or feed it a strawberry. Leave it to its own devices and it might curl up with its knees tucked under its chin.

[Download the offline preview](https://github.com/liyu230405/naiwa-pond/releases/latest/download/naiwa-pond-preview.html) · [简体中文](README.md) · [Credits and licenses](CREDITS.md)

![Local preview with the mood gallery open](docs/preview.png)

## Try it first

Download and open the HTML file locally. The preview uses the nine emotion strips as stand-ins for basic poses. To try your own character sheet, choose **选本地图集** and select an authorized 1536 × 2288 V2 PNG or WebP. The image stays in your browser. The controls are in Chinese.

- **Head** — Tap to wave, then high-five the glowing palm. Three pats in six seconds make the frog shy. Hold for about 0.7 seconds to let it nap.
- **Belly** — Poke to laugh, or move back and forth to tickle. After five pokes in six seconds, it pouts. A head pat makes up for it.
- **Strawberry** — Click it or drag it to the frog. Three berries in two minutes trigger a belly rub.
- **Green leaf** — Open moods, hats, weather, status previews, scores and six mini-games. Choose **心情** for the gallery or **玩一局** to play. Shift-click keeps the normal desktop action.
- Idle moods start around 3, 12 and 30 minutes. Pending tasks can interrupt them. Each win earns 5 points. Every 30 points earns a level. No points are lost for taking a break.

## Optional desktop setup

The adapter targets the unmodified macOS script from [Dream Skin 1.5.26](https://github.com/Fei-Away/Codex-Dream-Skin/releases/tag/v1.5.26). The original setup used desktop build 26.1218.51550. Read [SECURITY.md](SECURITY.md) before relying on Dream Skin's local debugging connection. Other versions can change the overlay structure.

1. Use Node.js 22 or newer. Install Dream Skin separately. Select a compatible pet you are entitled to use. See the [original base pet](https://github.com/timerring/codex-pet-naiwa). Its sheet is not bundled.
2. Save your work and exit the themed client session. Clone this repository. Run the checks from its root.

```sh
git clone https://github.com/liyu230405/naiwa-pond.git
cd naiwa-pond
node tools/pond.mjs status
node tools/pond.mjs install --current
```

3. To write the local change, run `node tools/pond.mjs install --current --apply`. Start a fresh themed session and wake the frog. Without `--current`, the target defaults to `custom:naifrog`. The selected ID is used locally only.
4. To undo, exit the themed session and run `node tools/pond.mjs restore --apply`. Restart the theme. The backup is under `~/.codex/codex-dream-skin-studio/naiwa-pond-backup/`.

The tool checks the host file before writing. It refuses unknown revisions and never modifies the official application bundle. Keep local configurations and bound scripts private. Progress stays on the device and does not sync between the preview and the desktop.

## Development

Run `node tools/build.mjs` and `npm test`. The offline file appears at `dist/naiwa-pond-preview.html`. See [CONTRIBUTING.md](CONTRIBUTING.md) for browser tests.

Original code, documentation and SVG icons are [MIT-licensed](LICENSE). The character visuals and previews are AI-assisted fan artwork and are separate from the software license. See [CREDITS.md](CREDITS.md) for upstream attributions and rights boundaries.
