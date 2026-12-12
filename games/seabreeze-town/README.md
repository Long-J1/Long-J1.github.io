# Seabreeze Town — High-Quality Road Trip Update (V0.2)

A Chinese-language, single-player browser game that combines a cozy 2D shop-management loop with a scenic 3D coastal-driving mode.

## What is included

- **Shop mode:** buy stock, open the shop, earn Shell Coins, upgrade the store, and unlock resident orders.
- **Delivery mode:** accept a resident order, drive to the destination, pass route markers, and receive the delivery reward.
- **Free-drive mode:** click **海岸驾驶** in the top navigation when no delivery is active. This opens a looping island road with no timer or race objective.
- **One shared save:** shop cash, inventory, reputation, upgrades, completed orders, and quality selection are stored in `localStorage`.
- **Scenic driving improvements:** procedural terrain, textured asphalt, road markings, roadside reflectors, layered headlands, instanced trees, grass and flowers, detailed delivery van, animated ocean shader, sky gradient, sun glow, moving clouds, stars, day-to-dusk transition, weather presets (clear, cloudy, mist, rain), camera modes, cruise control, and MAX mode.
- **Simple settings:** Auto, Smooth, or High quality. Auto is the recommended starting point for mid-range laptops.

## Run locally

1. Extract this folder.
2. Double-click `RUN_LOCAL.bat` (Python 3 is required), or run `python -m http.server 8000` from this folder.
3. Open `http://localhost:8000` in a recent Chrome or Edge browser.

The 3D driving module loads Three.js r160 as an ES module from jsDelivr, so the browser needs an internet connection for the first load. The rest of the game is static and has no backend, login, API key, or database.

## Controls

- `W` / `Arrow Up`: accelerate
- `S` / `Arrow Down`: brake / reverse slowly
- `A` / `Arrow Left`: steer left
- `D` / `Arrow Right`: steer right
- `Space`: brake
- `C`: cycle camera (chase, wide, hood)
- `P`: toggle cruise control
- `F`: toggle MAX mode
- `R`: reset vehicle to the road
- `Esc`: return to the shop

The on-screen toolbar also provides camera, cruise, and MAX controls.

## GitHub Pages deployment

This is a static project. Copy the contents of this folder into a subdirectory of the existing Pages repository, for example `games/seabreeze-town/`. Preserve the relative paths:

```text
index.html
styles.css
src/app.js
src/state.js
src/drive.js
```

No Node build, server-side code, account system, or database is required. GitHub Pages can serve this folder as static files. If your Pages repository uses a custom base path or a strict Content Security Policy, verify that the relative paths and jsDelivr module request are allowed.

## Quality and compatibility

- `Auto`: balanced defaults, recommended for an RTX 3050 Laptop 4GB.
- `Smooth`: reduced pixel ratio and fewer environment instances; shadows disabled.
- `High`: higher pixel ratio, more foliage, more cloud instances, and shadows. It may reduce frame rate on 4GB GPUs; switch back to Auto if needed.
- The 3D module requires WebGL 2. Use a recent Chrome/Edge build with hardware acceleration enabled.

## Tests

Run the local logic and static checks with Node.js:

```bash
node --test tests/*.test.mjs
node tests/smoke.mjs
```

The included tests cover shop/save/ordering logic and verify that the core driving and presentation systems are present. They do not replace a real browser playtest of the 3D scene.

## Notes on the Bilibili reference

The Bilibili Toy page for **无尽公路 / Evening Breeze Road** publicly describes a relaxing endless road-trip experience with automatic cruise, a MAX mode, dynamic day/night and weather, varied landscapes, view controls, and original procedural radio audio. This project borrows only those high-level design ideas. It does **not** copy that game's source code, private assets, textures, models, or music. Its road, vehicle, sky, water, and scenery are independently implemented with procedural Three.js geometry and materials.

Reference: https://www.bilibili.com/toy/breezeroads/index.html
