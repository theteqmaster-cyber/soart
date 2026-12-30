# SoarT — 3D Web Adventure Engine & Procedural Blender Art Studio

Interactive Three.js WebGL adventure game engine paired with a full procedural Blender Python asset pipeline and live web studio editor.

## Architecture
- **WebGL / Three.js Engine (`assets/js/`):** Custom ocean shader (`ocean_gl.js`), 3D ship/world/cinema renderers (`scene3d_ship.js`, `scene3d_world.js`, `scene3d_cinema.js`, `orb_cinema.js`), cabin/diary/map UI renderers, procedural audio (`audio_engine.js`), and lore system (`lore_data.js`).
- **Procedural Blender Asset Pipeline (`blender_scripts/`):** 13 deterministic Blender Python builders (`build_batch1_ship.py` through `build_batch10_buildings.py`, `build_cursed_staff.py`, `stitch_sheet.py`, `studio_kit.py`).
- **Live Asset & Narration Studio (`studio.html`, `studio_api.php`, `tools/`):** Visual QA studio, sprite matting, forward-cycle packing, and narration synthesis tools.
- **Game Server (`index.php`, `api.php`):** State persistence and Gateway hosting entrypoint.

> Heavy raw art/audio/GLB packs are gitignored — run the Blender pipeline scripts in `blender_scripts/` (documented in `ART_PIPELINE.md`) to regenerate models locally.

---

*Built by **Mphathisi Ndlovu** (`Teqmaster` / `Mphatic`) under **M.P.A.S** · [mphathisi.com](https://mphathisi.com) · [iDevMight29K](https://idevmight29k.vercel.app) · [@theteqmaster-cyber](https://github.com/theteqmaster-cyber)*
