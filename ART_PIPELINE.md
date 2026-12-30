# SoarT: The Cursed Voyage — Real-Time 3D Blender & Three.js Production Playbook

> Living architecture reference documenting our **Blender 4.2.9 LTS Low-Poly Flat-Shaded Asset Pipeline** (`51` custom `.glb` models across 11 scripts) + **Offline Three.js r160 Real-Time 3D Engine** (`scene3d_world.js`, `scene3d_ship.js`, `scene3d_cinema.js`, `staff_overlay.js`).

---

## 1. Locked Aesthetic & Technical Rules
- **Style:** Clean low-poly faceted flat shading (`Shade Flat` in Blender + `flatShading: true` in Three.js), warm oak/brass/parchment palette matching the user's Cabin, Bow, and Stern 3D concepts — zero static slideshows, zero cartoon outlines, zero noisy textures.
- **Coordinate Standard:** Model in Blender `Z-up`, Front = `+Y` (`1 unit = 1m`). `export_scene.gltf(..., export_yup=True)` converts `+Y → -Z` (Three.js forward) and `+Z → +Y` (up).
- **Named Animation Pivots:** Every animated component (`Lantern_Ceiling_L/R`, `Helm_Wheel`, `Needle_Pivot`, `Hourglass_Pivot`, `Vinyl_Platter`, `Vinyl_Label`, `Torso`, `Head`, `Arm_L/R`, `Wing_L/R`, `Tail_Pivot`, `Oar_L/R`, `Door_L/R`, `Eyelid_Top/Bot`, `Pupil_Pivot`, `Poster_Layer_1/2/3`, `Gangplank_Pivot`, `Sail_Fore/Main/Mizzen`, `Flag_Pennant`) is exported as an Empty/Node preserved cleanly by `GLTFLoader`.

---

## 2. Reproducible Blender 4.2.9 LTS Scripts (`/var/www/html/soart/blender_scripts/`)
Run any script headless to tweak & re-export `.glb` models into `/var/www/html/soart/assets/models/`:
- `studio_kit.py` — Shared locked palette, flat-shaded `bmesh` helpers, lantern builder, glTF exporter & Cycles studio previewer.
- `build_batch1_ship.py` — `carybrl_cabin_interior.glb`, `carybrl_bow_deck.glb`, `carybrl_stern_deck.glb`, `carybrl_ship_full.glb`.
- `build_batch2_relics.py` — 5 Cabin Relics + Brass Lantern & Spyglass (`7` GLBs).
- `build_batch3_characters.py` — Articulated Captain, Vice Captain (Human + Thalori), NPC, WG Marine & White Admiral, Seagull, Siren/Leviathan, Abyssal Eye (`8` GLBs).
- `build_batch4_z1_z2.py` — WG Warship, Wake-Up Lighthouse, Trade Pier, Zone 2 Shrine Pier + Offering Boat, Sea Monoliths + Market Raft, Hollow Rowboat Skiff, Spy's Wax Letter Desk (`7` GLBs).
- `build_batch5_z3_z4.py` — Mask Village + Cedar Mask, Sunken Cadryla Ruins, Zone 3 Wonders (Breathing Turtle Isle, Floating Waterfall, Siren Spire), Abandoned Wanted Poster Wall, Fruit Island + Gangplank, Crew Graveyard + Empty Grave, Blade of Justice + Torch (`7` GLBs).
- `build_batch6_hallway.py` — `scene_underground_hallway.glb` (Vaulted Stone Sanctuary + Two-Leaders Mural & 4 Keys of SoarT).
- `build_batch7_bonus.py` — `wildlife_dolphin.glb`, `landmark_z1_gov_fortress.glb`, `landmark_z3_upside_trees.glb`.
- `build_batch8_npcs.py` — `npc_crew_deckhands.glb`, `npc_z1_coastal_folk.glb`, `npc_z2_shrine_and_spy.glb`, `npc_z3_mask_villagers.glb`, `ship_merchant_schooner.glb` (`5` GLBs).
- `build_batch9_coastline.py` — `coast_cliff_bay.glb`, `coast_beach_terrace.glb`, `coast_headland_arch.glb`, `coast_distant_mountains.glb` (`4` GLBs — continuous modular shoreline + mountain ridge).
- `build_batch10_buildings.py` — `buildings_z1_human.glb` (`B01`–`B12`), `buildings_z2_superstition.glb` (`B13`–`B19`), `buildings_z3_cursed.glb` (`B20`–`B25`), `buildings_z4_captain.glb` (`B26`–`B30`) (`4` GLBs = `30` story-linked architectural buildings!).

---

## 3. Real-Time Three.js r160 Runtime (`/var/www/html/soart/assets/js/`)
- `assets/vendor/three.module.js`, `GLTFLoader.js`, `BufferGeometryUtils.js` — 100% offline local Three.js r160.
- `model_loader.js` — Shared glTF cache, flat-shaded cloner, `loadSubModel()` pack extractor, per-model SHA-1 auto cache-busting (`manifest.json`), and live lookdev override injector (`overrides.json`).
- `studio.html` & `studio_api.php` — Standalone 3D Asset Studio & Game Matcher (`http://localhost/soart/studio.html`): render-on-demand 30 FPS / 0 FPS idle turntable, disk-vs-JS usage tracker (`LIVE` / `EDITED` / `STAGED` / `MISSING`), Forward `-Z` & pivot diagnostics, and live Material/Scale/Y-Offset/Yaw overrides with 1-click Reset to Original GLB.
- `scene3d_world.js` — **The 5-Layer Wanderyl Coastline Streamer & 26 Forward Scenery Details**: Live non-indexed vertex-colored faceted ocean (`66×66` grid), circadian sky dome shader, orbiting sun/oversized Zone 3 moon, stars, low-poly clouds, Zone 1 rainbow, eclipse aurora veils, vertical fog walls + looming Day `3.78→3.98` phantom Wake-Up Lighthouse silhouette, 3D rain / localized Zone 3 frozen-rain pocket, Zone 4 rising silver ash currents, organic multi-layer feathered V-wake & delicate water-hugged spray wisps, 8 articulated seagulls (w/ random diving swoops), 3 bow-crossing leaping dolphins, rare distant whale spouts, Zone 1 merchant/fishing traffic, Zone 2 floating prayer-lantern flotillas, deterministic 6-Beat coastline + distant mountains populated with all **30 story-linked buildings** mathematically grounded via `sampleTileElevation()` + solid stone retaining plinths + pooled hearth chimney smoke, and No-Repeat Hero Landmark Cooldown Deck (`maxActive = 1`, `cooldown >= 6`) interleaved with 9 sculpted Minor Sea Features (buoys, breaking reefs, chain booms, torii gates, ward poles, Cadryla monoliths, inverted waterfalls, wreck ribs).
- `scene3d_ship.js` — 4 live Camera Views, hull heave/roll/pitch synced to waves, organic wind gusts, spring-damped pendulum lantern physics, flickering PointLights (pale cyan in Zone 3), dedicated View 4 ocean-bounce side hull fill light, 3D raycast interaction on all **6 Cabin relics** (Diary, Compass, Hourglass, Gramophone, Magic Orb Shelf, and pinned left-wall **Wanderyl Chart** + clickable `DAY X/25` log), physically tipping Hourglass, spinning MSpot magenta vinyl, autonomous 5-station Captain Cabin walks (moves freely even in Stasis!), autonomous 4-station Vice Captain Bow walks, Poisson fish-bite rod tugs & Zone 2 uneasy glances for Runaway Deckhand, and View 4 waist pacing.
- `map_renderer.js` — Fullscreen diegetic aged parchment **Sea Chart of Wanderyl** opened from the Cabin left wall, tracking exact live ship position around the Circular Ring (`Days 0→4` Forward Ring), crimson dotted sailed track, unlocked Orb brass pins, spoiler-safe Fog of War for Reverse / Erased / Sunken Seas, right-hand Voyage Cartouche, and crimson wax close seal.
- `scene3d_cinema.js` — Elevated multi-shot 3D Orb Cinema Director for all **16 Forward & Interlude films** (`F01`–`F14`, `I01`–`I02`) backed by **65 mastered offline Old Man Narrator `.mp3` clips**: 3–4 real camera cuts per Orb, instant secondary Cabin/Deck/WG Quarters cut sets (`±65m`), 3-ship World Government Armada (`F02`), animated cinema ocean swells, volumetric light shafts, live Thalori→Human morph swap, cannon smoke & splash geysers, Thalori acoustic shockwaves, frozen-then-resuming 3D rain, `CanvasTexture` peeling Wanted Posters, land-rejection barrier pushback, Cabin-to-Nightmare flash cuts, puddle ripples, and moving Mural spotlights.
- `diary_renderer.js` — High-contrast 14-leaf Cursed Diary (enriched with **22 Forward Drift entries** + Orb echoes/margins) with staggered Vereth ghost-ink reveal, swaying lantern sheen, stitched spine, authentic layered Overwritten Knot, and multi-stroke fountain-ink sketches (`admiral_silhouette`, `scarred_blade`, `familiar_lighthouse`, `hallway_mural_glyph`).
- `engine.js` — Master loop uniting Layer 0 Three.js 3D + Layer 1 transparent 2D overlays (Diary, Wall Map, Compass, Magic Orb Shelf) + SQLite persistence (`api.php`) + Web Audio (`audio_engine.js` w/ `-8.5 dB` narration ducking) + 100% read-only sandboxed `?dev=1` testing bar.

---

## 4. Phase 2 Expansion Path (Reverse Circle + Act III–IV)
When ready for Reverse (`Days 4–12`), The Erased Sea (`Days 12–16`), and The Sunken Kingdom (`Days 16–25`), add `build_batch8_reverse_act34.py` (burned Mask Village, blasted Cadryla chains, The End iron dam fortress, Pale Drift moving island, Sunken Underwater Gate & Guardian's Hall) using the exact same `studio_kit.py` + `scene3d_cinema.js` staging pattern!

---

## Living World, Ship & Serious-Adventure Character Mega-Upgrade (Dec 2026)

1. **Anatomical Lofted Characters (`build_batch3_characters.py` + `build_batch8_npcs.py` + `studio_kit.py`):**
   - Replaced blocky disconnected limbs with continuous multi-ring lofted anatomy (`_add_loft()`), sloped shoulders/trapezius, sculpted jaw/brow/eyes, zero floating joint gaps, weathered coats/vests/scarves/belts, deep sculpted ocean-indigo True Thalori (`#2B4162`) with cyan runes, and multi-fold draped White Admiral cloak — keeping 100% of canonical Three.js pivot names (`Torso`, `Head`, `Arm_L/R`, `Forearm_L/R`, `Leg_L/R`).
   - All 51 `.glb` hashes refreshed & approved in `assets/models/manifest.json` (`studio_api.php` tracks both `WG_Marine_Root` & `WG_Admiral_Root`).
2. **Lived-In *Carybrl* Decks (`build_batch1_ship.py`):**
   - View 1 Cabin: Sea rug, oak desk chair, ironbound sea chest, chart scroll, clickable `Anchor_CabinMug` & `Anchor_DeskLantern`.
   - View 2 Bow: Foredeck belfry + swinging brass Ship's Bell (`Bow_Bell_Pivot`), twin warm brass rail lanterns (`Bow_Lantern_L/R`), mounted spyglass (`Anchor_BowSpyglass`), barrels/crate & Runaway's `Anchor_FishBucket`.
   - View 3 Stern: Aft flagstaff (`Stern_Flag_Pivot`), hardtack `Anchor_CrumbTin`, water cask, coiled mooring line, clickable `Anchor_SternCompass`, `Anchor_GullPerch`, and real articulated **Stern Helmsman** (`Net-Mender` Z1–Z3 → `Captain` Z4).
   - View 4 Side: Lashed mid-deck rowboat skiff, waist lanterns, barrels & glowing stern gallery windows.
3. **Option A Two-Phase Wall Map (`map_renderer.js` + `scene3d_ship.js`):**
   - `Days 0.0–3.99`: Hand-inked **Linear Mariner's Strip Chart** (1-to-1 synced with `getPassageForDay()`, blank *Uncharted Waters* ahead, drifting compass bearings — zero Day-4 circle spoiler).
   - `Day 4.0+`: Transforms into canonical **4-Arc Wanderyl Ring (`Z1`–`Z4`) around Hollow Forbidden Sea Center** (no central continent), with Act III–IV plunging **straight INWARD** into the dark center.
4. **7-Passage Macro World Director (`lore_data.js` + `scene3d_world.js`):**
   - Deterministic `getPassageForDay()` across `GRAND_COASTLINE`, `PORT_HEADLAND` (left-side mirrored shore), `ISLAND_ARCHIPELAGO` (bilateral sculpted islets), `OPEN_OCEAN`, `HARBOR_CHANNEL`, `GOV_SEA_BASE`, and `ZONE_BORDER` + seamless headland handoff, tightened coastal plinths, prow-cut View 4 foam, and `?dev=1` `Passage` cycle button.
5. **Natural Multi-Joint Crew & 17 Tactile Zero-HUD Deck Actions (`scene3d_ship.js` + `engine.js` + `audio_engine.js`):**
   - Multi-joint `Forearm_L/R` flexion & station poses (Captain quill writing/window gaze/map tracing, VC brow-shade scan, Runaway active rod reeling, Stern Helmsman wheel grip).
   - Zero-HUD tactile interactions across Views 1–4 including Bow Optical Spyglass (`FOV 54° → 24°` + antique brass reticle), leaping silver fish into bucket, Stern gull feeding & rail perch, and View 4 ocean ripple/bioluminescence/dolphin coax + scroll-wheel zoom.
