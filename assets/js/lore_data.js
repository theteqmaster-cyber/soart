/**
 * lore_data.js — Canonical Story Bible, World Regions, 43 Orb Events,
 * 6 Old Man Forbidden History Narration Shards, and 14-Leaf Cursed Diary Templates
 * for SoarT: The Cursed Voyage.
 *
 * Strictly obeys all 8 Protected Unknowns (never reveals Captain's name/identity,
 * impossible awakening mechanics, final "Why?", Vice Captain's exile reason,
 * erased country/continent names, King vs Guardian might, the 2 unknown history events,
 * or the whereabouts of the other Keys).
 */

export const DAY_SECONDS = (window.SOART_BOOT && window.SOART_BOOT.daySeconds) || 288;
export const CYCLE_DAYS = 25.0;

/**
 * Opening Prologue: The Captain's Dream & Dawn at Wake-Up Coast (P00_DREAM)
 * Plays on fresh Day 0 start, "Start From the Beginning", or "Replay Opening Dream".
 * Strictly guards all 8 Protected Unknowns while hooking the player into the voyage.
 */
export const PROLOGUE_EVENT = {
  id: 'P00_DREAM',
  title: "The Captain's Dream",
  subtitle: 'Prologue — Dawn at {{wakePort}}',
  scoreFile: '/soart/assets/audio/prologue_score.mp3',
  duration: 64,
  frames: [
    { t: 0.00, caption: 'For centuries, he believed Death could never touch him—not while the stolen Key of SoarT burned against his ribs.' },
    { t: 0.14, caption: 'Then came the dream. Always the same cold stone. Always a towering white coat with no face beneath the collar.' },
    { t: 0.28, caption: 'An unfamiliar half-forged blade… and for the first time in an ageless life, the cold, unmistakable sting of Death.' },
    { t: 0.43, caption: 'Dawn breaks over {{wakePort}}—turquoise swells, crying gulls, and warm sun across peaceful stone roofs.' },
    { t: 0.56, caption: 'Inside the Carybrl’s warm cabin, the Captain jolts upright in cold sweat—remembering no war, no faces, only the quiet certainty that Death has found his trail.' },
    { t: 0.72, caption: 'Refusing to wait in port for the dream to return, he logs Day One—setting sail beside his loyal Vice Captain toward the rumored End of the Sea, hoping the Guardian holds answers.' },
    { t: 0.87, caption: 'Sail quietly. Listen to the records. Read the margins… and remember what the sea tries to make you forget.' },
  ],
};

/**
 * Determine region descriptor from current in-world day [0..25]
 */
export function getRegionForDay(day, submerged = false) {
  if (day < 1.0) {
    const sub = day < 0.25 ? '1A' : day < 0.5 ? '1B' : day < 0.75 ? '1C' : '1D';
    return {
      id: 'zone1', act: 1, zone: 1, reverse: false, submerged: false, subStretch: sub,
      name: 'Zone 1 — The Human Sea',
      paperStage: 'golden',
      skyTop: '#0d2642', skyMid: '#24668e', skyHorizon: '#e9b87a',
      nightTop: '#050b18', nightHorizon: '#162944',
      seaDeep: '#093a54', seaMid: '#0e607b', seaCrest: '#2a92a8',
      fogColor: 'rgba(220, 238, 245, 0.14)', fogDensity: 0.12,
      rainChance: 0.18, biolum: 0.0, ashUp: 0.0, mirrorSea: 0.0,
      audioZone: 'human',
    };
  }
  if (day < 2.0) {
    return {
      id: 'zone2', act: 1, zone: 2, reverse: false, submerged: false, subStretch: '2',
      name: 'Zone 2 — The Superstition Sea',
      paperStage: 'damp',
      skyTop: '#13162b', skyMid: '#372c4e', skyHorizon: '#8a5d6c',
      nightTop: '#070a14', nightHorizon: '#1b1d30',
      seaDeep: '#09242c', seaMid: '#0f3940', seaCrest: '#296369',
      fogColor: 'rgba(182, 195, 210, 0.28)', fogDensity: 0.36,
      rainChance: 0.42, biolum: 0.08, ashUp: 0.0, mirrorSea: 0.0,
      audioZone: 'superstition',
    };
  }
  if (day < 3.0) {
    return {
      id: 'zone3', act: 1, zone: 3, reverse: false, submerged: false, subStretch: '3',
      name: 'Zone 3 — The Cursed Sea',
      paperStage: 'damp',
      skyTop: '#0b0e18', skyMid: '#241b35', skyHorizon: '#6f4258',
      nightTop: '#03060c', nightHorizon: '#0e1d26',
      seaDeep: '#041417', seaMid: '#072224', seaCrest: '#174d4c',
      fogColor: 'rgba(110, 175, 175, 0.25)', fogDensity: 0.32,
      rainChance: 0.35, biolum: 0.85, ashUp: 0.0, mirrorSea: 0.25,
      audioZone: 'cursed',
    };
  }
  if (day < 4.0) {
    return {
      id: 'zone4', act: 1, zone: 4, reverse: false, submerged: false, subStretch: '4',
      name: "Zone 4 — The Captain's Sea",
      paperStage: 'ash',
      skyTop: '#2a303a', skyMid: '#5d6570', skyHorizon: '#cfd5dc',
      nightTop: '#12161e', nightHorizon: '#313844',
      seaDeep: '#333b46', seaMid: '#5a6472', seaCrest: '#9ea8b4',
      fogColor: 'rgba(225, 232, 240, 0.42)', fogDensity: 0.48,
      rainChance: 0.0, biolum: 0.0, ashUp: 0.85, mirrorSea: 0.9,
      audioZone: 'captain',
    };
  }
  if (day < 12.0) {
    // Act II: Reverse Circle (8 days: RZ4 4-6, RZ3 6-8, RZ2 8-10, RZ1 10-12)
    const rZone = day < 6.0 ? 4 : day < 8.0 ? 3 : day < 10.0 ? 2 : 1;
    return {
      id: `rzone${rZone}`, act: 2, zone: rZone, reverse: true, submerged: false, subStretch: `R${rZone}`,
      name: `Reverse Zone ${rZone}`,
      paperStage: 'soot',
      skyTop: rZone === 1 ? '#122230' : rZone === 2 ? '#1a1826' : rZone === 3 ? '#110d14' : '#24272d',
      skyMid: rZone === 1 ? '#2e4d5e' : rZone === 2 ? '#3b2b34' : rZone === 3 ? '#2c171c' : '#4a4e57',
      skyHorizon: rZone === 1 ? '#9da9b0' : rZone === 2 ? '#784c47' : rZone === 3 ? '#7c3329' : '#aeb4bc',
      nightTop: '#08090e', nightHorizon: '#1c181d',
      seaDeep: rZone === 1 ? '#0c2b3a' : '#0b151c',
      seaMid: rZone === 1 ? '#1a4757' : '#1b2730',
      seaCrest: rZone === 1 ? '#4d737f' : '#594a48',
      fogColor: 'rgba(185, 175, 172, 0.30)', fogDensity: 0.38,
      rainChance: 0.25, biolum: rZone === 3 ? 0.35 : 0.0, ashUp: rZone === 4 ? 0.55 : 0.2, mirrorSea: rZone === 4 ? 0.5 : 0.0,
      audioZone: 'reverse',
    };
  }
  if (day < 16.0) {
    return {
      id: 'erased', act: 3, zone: 5, reverse: false, submerged: false, subStretch: 'E',
      name: 'The Erased Sea',
      paperStage: 'soot',
      skyTop: '#0d1016', skyMid: '#242830', skyHorizon: '#565c66',
      nightTop: '#05060a', nightHorizon: '#161920',
      seaDeep: '#04060a', seaMid: '#0a0e16', seaCrest: '#222b38',
      fogColor: 'rgba(145, 155, 170, 0.42)', fogDensity: 0.52,
      rainChance: 0.15, biolum: 0.0, ashUp: 0.15, mirrorSea: 0.15,
      audioZone: 'erased',
    };
  }
  // Act IV: Beyond The End (16..20.4 Hidden Water surface; >=20.4 or submerged => Sunken Kingdom)
  const isUnder = submerged || day >= 20.6;
  if (!isUnder) {
    return {
      id: 'hidden_water', act: 4, zone: 6, reverse: false, submerged: false, subStretch: 'H',
      name: 'Hidden Water — Beyond The End',
      paperStage: 'soot',
      skyTop: '#0a1224', skyMid: '#24304a', skyHorizon: '#c5b084',
      nightTop: '#050914', nightHorizon: '#1c263b',
      seaDeep: '#051026', seaMid: '#0a1f44', seaCrest: '#2c4c7c',
      fogColor: 'rgba(205, 198, 176, 0.34)', fogDensity: 0.44,
      rainChance: 0.08, biolum: 0.25, ashUp: 0.0, mirrorSea: 0.72,
      audioZone: 'hidden',
    };
  }
  return {
    id: 'sunken_kingdom', act: 4, zone: 7, reverse: false, submerged: true, subStretch: 'U',
    name: 'The Sunken Kingdom — Infinity Sea',
    paperStage: 'cyan',
    skyTop: '#02121f', skyMid: '#05273e', skyHorizon: '#0b4b66',
    nightTop: '#020e1a', nightHorizon: '#083a52',
    seaDeep: '#020d16', seaMid: '#062638', seaCrest: '#28a9c4',
    fogColor: 'rgba(62, 195, 220, 0.22)', fogDensity: 0.36,
    rainChance: 0.0, biolum: 1.0, ashUp: 0.0, mirrorSea: 0.35,
    audioZone: 'underwater',
  };
}

/**
 * Helper to resolve {{vcFirst}}, {{wakePort}}, {{tradePort}}, {{victim0}}, {{crew0}} etc.
 */
export function interpolateLore(str, cast) {
  if (!str) return '';
  const p = (cast && cast.ports) || {};
  const v = (cast && cast.victims) || [];
  const c = (cast && cast.crew) || [];
  const vcFirst = (cast && cast.vc_first_name) || 'Thalen';
  const vcRole = (cast && cast.vc_borrowed_role) || 'harbor pilot';
  const firstWord = (s) => (s || '').split('—')[0].trim();
  return str
    .replace(/\{\{vcFirst\}\}/g, vcFirst)
    .replace(/\{\{vcFull\}\}/g, `${vcFirst} Cadryla`)
    .replace(/\{\{vcRole\}\}/g, vcRole)
    .replace(/\{\{wakePort\}\}/g, p.wake || 'Port Solis')
    .replace(/\{\{tradePort\}\}/g, p.trade || 'Maroon Wharf')
    .replace(/\{\{govPort\}\}/g, p.gov || 'Fort Alabaster')
    .replace(/\{\{edgePort\}\}/g, p.edge || 'Tide-Bell Point')
    .replace(/\{\{shrinePort\}\}/g, p.shrine || 'Weeping Mangrove')
    .replace(/\{\{victim0\}\}/g, v[0] || 'Tomas — blue wool scarf')
    .replace(/\{\{victim1\}\}/g, v[1] || 'Nadia — smelled of cloves')
    .replace(/\{\{victim1Name\}\}/g, firstWord(v[1] || 'Nadia'))
    .replace(/\{\{victim2\}\}/g, v[2] || 'Henrik — laughed softly at the gulls')
    .replace(/\{\{victim2Name\}\}/g, firstWord(v[2] || 'Henrik'))
    .replace(/\{\{victim3\}\}/g, v[3] || 'Amara — braided twine around her wrist')
    .replace(/\{\{crew0\}\}/g, c[0] || 'Pip — young runaway from the spice docks')
    .replace(/\{\{crew0Name\}\}/g, firstWord(c[0] || 'Pip'))
    .replace(/\{\{crew1\}\}/g, c[1] || 'Ansel — retired net-mender');
}

/**
 * Complete 43+ Orb Events & 6 Old Man Forbidden History Shards.
 * Shelf groups:
 *   - 'circle'  : 14 slots arranged in 4 rows (2, 3, 4, 5) — split into Shadow Twins during Act II
 *   - 'shadow'  : 14 Reverse twin orbs paired onto the corresponding circle slot (pairOf)
 *   - 'history' : History Tray beside the Compass (I01, I02 + 4 Reverse Shards S01..S04 + Vault E04)
 *   - 'deep'    : Lower Deep Rail (E01..E03 + F01..F09)
 */
export const ORB_EVENTS = [
  // ═══ ACT I: ZONE 1 (2 Orbs) ═══
  {
    id: 'F01', act: 1, zone: 1, slotGroup: 'circle', row: 0, col: 0,
    triggerDay: 0.34, color: '#f5b841', glow: '#fde68a',
    title: 'The Soul Borrowing',
    subtitle: 'Night — {{tradePort}} Alley',
    sceneType: 'soul_borrowing',
    artKey: 'orb_f01_soul',
    artShots: ['forward/orb_F01.jpg'],
    palette: ['#070b15', '#151c2e', '#d49a3a'],
    duration: 24,
    frames: [
      { t: 0.0, caption: 'Night falls over the quiet trade port. The Carybrl stays tethered to the dark pier.' },
      { t: 0.25, caption: 'For the first time, the camera follows the Vice Captain ashore—tall, sleek, and silent in true Thalori form.' },
      { t: 0.50, caption: 'In a quiet alley beside stacked salt crates, a sleeping dockhand rests. No cruelty—only a pale mark blooming across the forehead.' },
      { t: 0.74, caption: 'Breath shifts like lantern smoke. Shoulders narrow, coat settles, voice reshapes. He stares down at borrowed human hands in quiet sorrow.' },
      { t: 0.88, caption: 'Back inside the Cabin, the Captain dips his quill and writes one more name into the blank margin.' },
    ],
    diaryEcho: { leaf: 3, layer: 'echo', key: 'echo_F01', text: 'Docked past midnight at {{tradePort}}. He came back with a new face and salt-wet boots. Those who do not sacrifice get caught.' },
    diaryMargin: { leaf: 3, layer: 'margin', key: 'margin_F01', text: '{{victim1}}' },
  },
  {
    id: 'F02', act: 1, zone: 1, slotGroup: 'circle', row: 0, col: 1,
    triggerDay: 0.72, color: '#60a5fa', glow: '#bfdbfe',
    title: 'The World Government Warship',
    subtitle: 'Daylight — {{govPort}} Waters',
    sceneType: 'gov_warship',
    artKey: 'orb_f02_warship',
    artShots: ['forward/orb_F02.jpg'],
    palette: ['#0c1c30', '#1d3c5c', '#e2eef8'],
    duration: 24,
    frames: [
      { t: 0.0, caption: 'A spotless white World Government warship cuts through bright turquoise swells off the white citadel.' },
      { t: 0.24, caption: 'Beneath crisp banners, her captain addresses cheering soldiers: “We fight for peace. We keep the human seas safe.”' },
      { t: 0.50, caption: 'Inside his quarters, a private dispatch arrives. A wanted hull sighted through the haze. His voice drops cold: “In the name of the World Government—capture them.”' },
      { t: 0.74, caption: 'Cannons roar. White plumes erupt beside the Carybrl.' },
      { t: 0.88, caption: 'Aboard our deck, the Captain calmly turns the Record Player up while the Vice Captain swaps the pennant.' },
    ],
    diaryEcho: { leaf: 3, layer: 'echo', key: 'echo_F02', text: 'White hulls off {{govPort}}. Powder smoke smelled sweet in the afternoon sun. Swapped the pennant before the second salvo.' },
  },

  // ═══ ACT I: ZONE 2 (3 Orbs) ═══
  {
    id: 'F03', act: 1, zone: 2, slotGroup: 'circle', row: 1, col: 0,
    triggerDay: 1.24, color: '#f4e8c1', glow: '#fef3c7',
    title: 'The Bowing & Offering',
    subtitle: 'Foggy Shrine Pier — {{shrinePort}}',
    sceneType: 'shrine_offering',
    artShots: ['forward/orb_F03_a.jpg', 'forward/orb_F03_b.jpg'],
    palette: ['#0d1822', '#263442', '#e8c47a'],
    duration: 23,
    frames: [
      { t: 0.0, caption: 'Morning mist wraps the mangrove cliffs of the shrine coast. Wind chimes knock softly in the fog.' },
      { t: 0.28, caption: 'An elderly priest spots the Vice Captain’s shadow against the rail. She does not scream. Slowly, she kneels.' },
      { t: 0.56, caption: 'The entire pier bows with her, pushing a tiny lantern-lit wooden boat of flowers and fruit out toward the Carybrl.' },
      { t: 0.80, caption: 'Uncomfortable, the Vice Captain turns his face away. Silently, the Captain hauls the offering aboard.' },
    ],
    diaryEcho: { leaf: 4, layer: 'echo', key: 'echo_F03', text: 'They knelt in the fog at {{shrinePort}} and floated lanterns to the hull. Out here they remember what the white ports pretend to forget.' },
  },
  {
    id: 'F04', act: 1, zone: 2, slotGroup: 'circle', row: 1, col: 1,
    triggerDay: 1.58, color: '#5c85b8', glow: '#93c5fd',
    title: 'The Crewman Who Leaves',
    subtitle: 'Night Deck — Superstition Sea',
    sceneType: 'crew_leaves',
    artShots: ['forward/orb_F04.jpg'],
    palette: ['#060b16', '#16243b', '#7da2cc'],
    duration: 23,
    frames: [
      { t: 0.0, caption: 'Lantern light trembles on wet planks. The young deckhand cannot stop shaking.' },
      { t: 0.30, caption: 'He saw the Vice Captain’s shadow move wrong in the mist—heard the shrine bells answer from beneath the tide.' },
      { t: 0.58, caption: 'He begs to be set ashore at the next islet. The Captain nods without a word. The Vice Captain quietly sets food and coin inside the skiff.' },
      { t: 0.82, caption: 'Oars dip into dark emerald water until the small rowboat vanishes into mist. The deck feels heavier again.' },
    ],
    diaryEcho: { leaf: 4, layer: 'echo', key: 'echo_F04', text: '{{crew0Name}} took the skiff before dawn. Better to lose him to the mist than bury another soul at sea.' },
    diaryMargin: { leaf: 4, layer: 'margin', key: 'margin_F04', text: '{{crew0}}' },
  },
  {
    id: 'F05', act: 1, zone: 2, slotGroup: 'circle', row: 1, col: 2,
    triggerDay: 1.88, color: '#94a3b8', glow: '#cbd5e1',
    title: "The Spy's Letter",
    subtitle: 'Night Tavern Pier — {{shrinePort}}',
    sceneType: 'spy_letter',
    artShots: ['forward/orb_F05.jpg'],
    palette: ['#0a0d14', '#1e2430', '#94a3b8'],
    duration: 22,
    frames: [
      { t: 0.0, caption: 'Among the kneeling crowd on the pier, one man does not bow.' },
      { t: 0.32, caption: 'Clean hands. Beneath his damp wool cloak glints a pale World Government signet ring.' },
      { t: 0.62, caption: 'By a single tallow candle he seals a wax letter—bearing the Carybrl’s heading and the whisper of a mimic aboard.' },
      { t: 0.84, caption: 'A fast courier skiff slips quietly toward the Human Sea. No cannons. Only ink.' },
    ],
    diaryEcho: { leaf: 4, layer: 'echo', key: 'echo_F05', text: 'Felt eyes on us back at {{shrinePort}}—someone who did not bow when the bells rang.' },
  },

  // ═══ ACT I: ZONE 3 (4 Orbs — Vice Captain Focus) ═══
  {
    id: 'F06', act: 1, zone: 3, slotGroup: 'circle', row: 2, col: 0,
    triggerDay: 2.18, color: '#e2e8f0', glow: '#f8fafc',
    title: 'The Mask Village',
    subtitle: 'Dusk Island — Cursed Sea',
    sceneType: 'mask_village',
    artShots: ['forward/orb_F06_a.jpg', 'forward/orb_F06_b.jpg'],
    palette: ['#0b0a14', '#261d34', '#e2d8c8'],
    duration: 24,
    frames: [
      { t: 0.0, caption: 'Warm hearths glow inside a cliff village as dusk stains the Cursed Sea violet.' },
      { t: 0.28, caption: 'An iron bell tolls sunset. Laughter stops instantly—men, women, and children snatch carved wooden masks over their faces.' },
      { t: 0.56, caption: 'One fisherman reaches a heartbeat late. Beneath eclipse twilight, his features ripple and melt uncontrollably until his wife presses the cedar mask home.' },
      { t: 0.82, caption: 'Back aboard the Carybrl, the Vice Captain slowly touches his own borrowed cheek, silent.' },
    ],
    diaryEcho: { leaf: 5, layer: 'echo', key: 'echo_F06', text: 'Passed a village that puts on wooden faces at dusk. He watched from the rail and did not blink.' },
  },
  {
    id: 'F07', act: 1, zone: 3, slotGroup: 'circle', row: 2, col: 1,
    triggerDay: 2.44, color: '#c8a86b', glow: '#fde68a',
    title: 'The Sunken Clan Ruins',
    subtitle: 'Half-Submerged Temple — Cursed Sea',
    sceneType: 'sunken_ruins',
    artShots: ['forward/orb_F07_a.jpg', 'forward/orb_F07_b.jpg'],
    palette: ['#041317', '#0d2b30', '#d4b475'],
    duration: 24,
    frames: [
      { t: 0.0, caption: 'Colossal broken statues lean out of dark teal swells, half swallowed by salt.' },
      { t: 0.30, caption: 'Carved across a drowned stone threshold rests a familiar crest—the emblem of Clan Cadryla—lined with century-old offering bowls still brimming fresh.' },
      { t: 0.58, caption: 'At the bow, the Vice Captain’s forehead mark flares pale cyan in resonance. Beneath the tide, the stone door cracks open an inch, spilling ghostly light.' },
      { t: 0.84, caption: 'The Captain wrenches the helm hard away before the deep can answer.' },
    ],
    diaryEcho: { leaf: 5, layer: 'echo', key: 'echo_F07', text: 'Drowned stone carrying his mark. When the door stirred under the water, even the lantern flame turned blue.' },
  },
  {
    id: 'F08', act: 1, zone: 3, slotGroup: 'circle', row: 2, col: 2,
    triggerDay: 2.68, color: '#22c55e', glow: '#86efac',
    title: 'The Singing Sea Creature',
    subtitle: 'Night Fog Wall — Cursed Sea',
    sceneType: 'siren_song',
    artShots: ['forward/orb_F08.jpg'],
    palette: ['#031214', '#0b2f2d', '#34d399'],
    duration: 24,
    frames: [
      { t: 0.0, caption: 'A vertical wall of fog parts like a doorway. On a wet black spire sits a figure singing into the dark.' },
      { t: 0.30, caption: 'Inside the Cabin, the vinyl crackles and skips—her haunting voice pouring straight out of the brass horn instead of the record.' },
      { t: 0.58, caption: 'The Captain lifts the needle. At the rail, the Vice Captain answers with a single low, resonant Thalori note that vibrates the deck timber.' },
      { t: 0.82, caption: 'Her song shatters. Terrified, she plunges into the black—revealing an immense shadow gliding beneath the glowing surf.' },
    ],
    diaryEcho: { leaf: 5, layer: 'echo', key: 'echo_F08', text: 'Something sang through the record horn tonight. One word from him in his own tongue sent it fleeing into the abyss.' },
  },
  {
    id: 'F09', act: 1, zone: 3, slotGroup: 'circle', row: 2, col: 3,
    triggerDay: 2.90, color: '#38bdf8', glow: '#7dd3fc',
    title: 'The Eye Beneath the Hull',
    subtitle: 'Suspended Rain — Glass Sea',
    sceneType: 'giant_eye',
    artShots: ['forward/orb_F09_a.jpg', 'forward/orb_F09_b.jpg'],
    palette: ['#020810', '#071b26', '#38bdf8'],
    duration: 25,
    frames: [
      { t: 0.0, caption: 'Rain freezes mid-air like silver needles. The ocean turns utterly still, black as polished glass.' },
      { t: 0.28, caption: 'Inside the Cabin, the Special Compass spins violently—then locks straight onto the Vice Captain’s chest as blank diary pages flip on their own.' },
      { t: 0.56, caption: 'Beneath the keel, an ancient eye wider than the ship slowly opens in the abyss, studying who stands on deck.' },
      { t: 0.82, caption: 'After a breathless eternity, the lid shuts. Raindrops resume. They are not conquering this sea—they are being permitted through.' },
    ],
    diaryEcho: { leaf: 6, layer: 'echo', key: 'echo_F09', text: 'The rain stopped halfway to the planks. The compass refused north and pointed straight at him. Something beneath us let us pass.' },
  },

  // ═══ ACT I: ZONE 4 (5 Orbs — Captain Focus) ═══
  {
    id: 'F10', act: 1, zone: 4, slotGroup: 'circle', row: 3, col: 0,
    triggerDay: 3.14, color: '#eab308', glow: '#fef08a',
    title: 'Generations of Wanted Posters',
    subtitle: "Abandoned Port Wall — Captain's Sea",
    sceneType: 'wanted_posters',
    artShots: ['forward/orb_F10.jpg'],
    palette: ['#1a1e26', '#3a414c', '#d8c27a'],
    duration: 22,
    frames: [
      { t: 0.0, caption: 'Pale ash drifts upward across an empty silver pier that looks unsettlingly familiar.' },
      { t: 0.30, caption: 'Wind peels a weathered World Government poster from the brick: the Captain’s face, reward smudged, crime scratched away.' },
      { t: 0.60, caption: 'Beneath it sits an older sheet with another alias—and beneath that, parchment a century yellow. Every portrait wears the exact same unaging eyes.' },
      { t: 0.84, caption: 'Generations of hunters have grown old and died. He still stands at the rail.' },
    ],
    diaryEcho: { leaf: 6, layer: 'echo', key: 'echo_F10', text: 'Saw my own face plastered three layers deep on a dead pier. Different names. Same eyes.' },
  },
  {
    id: 'F11', act: 1, zone: 4, slotGroup: 'circle', row: 3, col: 1,
    triggerDay: 3.34, color: '#f1f5f9', glow: '#ffffff',
    title: 'Rejected by Land',
    subtitle: "Quiet Fruit Island — Captain's Sea",
    sceneType: 'gangplank_reject',
    artShots: ['forward/orb_F11.jpg'],
    palette: ['#1c242e', '#485563', '#e2e8f0'],
    duration: 22,
    frames: [
      { t: 0.0, caption: 'A quiet orchard island waits beside mirror-flat water. Fresh water gleams beneath pale trees.' },
      { t: 0.32, caption: 'The Vice Captain steps lightly onto dry gravel without effort.' },
      { t: 0.60, caption: 'The Captain sets one boot past the gangplank. An unseen wall snaps against his chest—the tide surges backward and shoves the entire Carybrl off the pier.' },
      { t: 0.84, caption: 'He catches the rigging and lets out a tired, crooked smile. Even empty earth refuses him.' },
    ],
    diaryEcho: { leaf: 6, layer: 'echo', key: 'echo_F11', text: 'Tried the gangplank again today. Do not know why I still test it. The sea shoved her back before my heel touched stone.' },
  },
  {
    id: 'F12', act: 1, zone: 4, slotGroup: 'circle', row: 3, col: 2,
    triggerDay: 3.55, color: '#9ca3af', glow: '#e5e7eb',
    title: 'The Crew Graveyard',
    subtitle: "Graveyard Island — Captain's Sea",
    sceneType: 'crew_graveyard',
    artShots: ['forward/orb_F12.jpg'],
    palette: ['#181c22', '#39404a', '#b8c0cc'],
    duration: 24,
    frames: [
      { t: 0.0, caption: 'Rows of salt-bleached wooden crosses climb a silent grey hill under white overcast skies.' },
      { t: 0.30, caption: 'The Vice Captain walks the rows alone, laying pale blossoms across names dated decades apart—every epitaph carved in the Captain’s handwriting.' },
      { t: 0.60, caption: 'At the edge of the hillside waits one freshly dug, empty grave. No name yet.' },
      { t: 0.84, caption: 'Far off the surf, the Captain watches silently through his brass spyglass from the deck he cannot leave.' },
    ],
    diaryEcho: { leaf: 7, layer: 'echo', key: 'echo_F12', text: 'Watched him lay flowers on the hill through the glass. There is still an empty cut in the turf at the far row.' },
    diaryMargin: { leaf: 7, layer: 'margin', key: 'margin_F12', text: '{{crew1}}' },
  },
  {
    id: 'F13', act: 1, zone: 4, slotGroup: 'circle', row: 3, col: 3,
    triggerDay: 3.76, color: '#ef4444', glow: '#fca5a5',
    title: 'The Dream Sharpens',
    subtitle: 'Night Cabin — Captain’s Sea',
    sceneType: 'dream_sharpens',
    artShots: ['forward/orb_F13.jpg'],
    palette: ['#0c0507', '#2b0b11', '#ef4444'],
    duration: 22,
    frames: [
      { t: 0.0, caption: 'Asleep over the open blank ledger, the lantern gutters low.' },
      { t: 0.28, caption: 'The nightmare hits sharper than Day 1: torchlit dry stone, a blinding white Admiral coat, a scarred steel blade, and the Vice Captain screaming.' },
      { t: 0.58, caption: 'Steel pierces his ribs. Cold silence rushes in. He jolts upright gasping for air.' },
      { t: 0.82, caption: 'In the Cabin doorway, the Vice Captain already stands watching in silence—as though he felt it too.' },
    ],
    diaryEcho: { leaf: 7, layer: 'echo', key: 'echo_F13', text: 'The dream came back clearer. Not on the ship—dry stone beneath my boots, torches, and that white coat.' },
    diarySketch: { leaf: 7, layer: 'sketch', key: 'sketch_blade', text: 'scarred_blade' },
  },
  {
    id: 'F14', act: 1, zone: 4, slotGroup: 'circle', row: 3, col: 4,
    triggerDay: 3.94, color: '#38bdf8', glow: '#bae6fd',
    title: 'Beginning Again',
    subtitle: 'White Fog Wall — Circle Complete',
    sceneType: 'circle_complete',
    artShots: ['forward/vista_z4_lighthouse.jpg', 'forward/vista_z1_village_b.jpg'],
    palette: ['#183044', '#387d9c', '#e6f5fa'],
    duration: 22,
    frames: [
      { t: 0.0, caption: 'A blinding wall of silver mist parts across the bowsprit.' },
      { t: 0.30, caption: 'In a single breath, grey ash vanishes into bright turquoise water, crying gulls, and warm harbor bells.' },
      { t: 0.60, caption: 'Dead ahead stands the exact striped lighthouse of the wake-up coast—seen from the far angle. The Special Compass completes a full quiet revolution.' },
      { t: 0.84, caption: 'All fourteen Circle Orbs glow on the shelf. Wanderyl is a circle—and the impossible Reverse lies ahead.' },
    ],
    diaryEcho: { leaf: 7, layer: 'echo', key: 'echo_F14', text: 'That lighthouse off {{wakePort}} again—only on the wrong side of the bow. We never sailed straight. Not once.' },
    diarySketch: { leaf: 7, layer: 'sketch', key: 'sketch_lighthouse', text: 'familiar_lighthouse' },
  },

  // ═══ INTERLUDE: THE UNDERGROUND HALLWAY (History Tray) ═══
  {
    id: 'I01', act: 1, zone: 4, slotGroup: 'history', row: 0, col: 0,
    triggerDay: 4.00, color: '#d4a656', glow: '#fde68a',
    title: 'Hall Beyond the Graveyard',
    subtitle: 'Underground Sanctuary — Silence',
    sceneType: 'hallway_mural',
    artKey: 'hallway_mural',
    artShots: ['forward/orb_I01_a.jpg', 'forward/orb_I01_b.jpg'],
    palette: ['#0a0b12', '#1d1c29', '#d4a656'],
    duration: 24,
    frames: [
      { t: 0.0, caption: '' }, // Pure silence & mystery for opening beats
      { t: 0.32, caption: 'Beyond the Crew Graveyard, cracked stone stairs descend beneath the earth into an abandoned church-like hall.' },
      { t: 0.62, caption: 'Only dripping water breaks the silence. Across the mural: two figures facing over tiny warring crowds—four Keys in one hand, an unfamiliar blade in the other, a brass Compass between them.' },
      { t: 0.84, caption: 'Carved into the stone beneath:  “To reverse is to learn what was.”' },
    ],
    diaryEcho: { leaf: 8, layer: 'echo', key: 'echo_I01', text: 'To reverse is to learn what was. The compass needle turned against the wind and refused to swing back.' },
  },
  {
    id: 'I02', act: 2, zone: 4, slotGroup: 'history', row: 0, col: 1,
    triggerDay: 4.04, color: '#c084fc', glow: '#e9d5ff',
    title: 'The Past, Alive',
    subtitle: 'Voice of the Old Man — Opening Fragment',
    sceneType: 'old_man_shard',
    artKey: 'hallway_mural',
    artShots: ['forward/orb_I02.jpg', 'hallway_mural.jpg'],
    palette: ['#090710', '#21152c', '#e6c687'],
    duration: 28,
    oldManAudio: 'oldman_0',
    frames: [
      { t: 0.0, caption: '“Here is the truth of the world. Man and sea lived in harmony—the world above, and the world below. There was one sea, and one land: Wonder World.”' },
      { t: 0.34, caption: '“Then an event happened. No record tells what it was. Conflict began. The two worlds became divided. Division became war.”' },
      { t: 0.68, caption: '“The people needed a leader, a king. The sea wanted theirs: one strong, one powerful—The First Guardian. The land wanted theirs: one who sought peace, one who sought fairness—The First Leader.”' },
      { t: 0.90, caption: 'War drums strike once in the dark. In the Cabin, the Reverse Compass flips—and all fourteen Circle Orbs darken and split down the middle.' },
    ],
  },

  // ═══ ACT II: REVERSE CIRCLE (14 Shadow Twins + 4 Old Man Shards) ═══
  // Reverse Zone 4 (Days 4–6: 2 Shadow Orbs + Shard 1)
  {
    id: 'R01', act: 2, zone: 4, slotGroup: 'shadow', pairOf: 'F12',
    triggerDay: 4.65, color: '#991b1b', glow: '#f87171',
    title: 'The Uprooted Graveyard',
    subtitle: 'Reverse Zone 4 — Shadow of the Graveyard',
    sceneType: 'reverse_graveyard',
    palette: ['#121318', '#2a2224', '#b91c1c'],
    duration: 21,
    frames: [
      { t: 0.0, caption: 'White uniforms swarm the grey hillside, ripping wooden crosses from the turf in search of clues.' },
      { t: 0.48, caption: 'Beside the overturned earth, the once-empty grave now carries a freshly carved name nobody aboard recognizes.' },
      { t: 0.80, caption: 'Even the quiet loneliness of the Captain’s Sea has been breached.' },
    ],
    diaryEcho: { leaf: 8, layer: 'echo', key: 'echo_R01', text: 'Soldiers tore up the hillside crosses. The empty cut had a stranger’s name carved on it.' },
  },
  {
    id: 'R02', act: 2, zone: 4, slotGroup: 'shadow', pairOf: 'F10',
    triggerDay: 5.45, color: '#b45309', glow: '#fbbf24',
    title: 'Beneath the Wanted Poster',
    subtitle: 'Reverse Zone 4 — Shadow of the Posters',
    sceneType: 'reverse_poster',
    palette: ['#14161c', '#332820', '#d97706'],
    duration: 21,
    frames: [
      { t: 0.0, caption: 'Cold reverse rain strips century-old wanted posters from the abandoned brick wall.' },
      { t: 0.48, caption: 'Underneath the flaking plaster emerges an older fresco: the exact two leaders from the Underground Hallway, standing side by side before the split.' },
      { t: 0.80, caption: 'History was not lost. It was plastered over.' },
    ],
    diaryEcho: { leaf: 8, layer: 'echo', key: 'echo_R02', text: 'Rain washed my posters off the brick—the two figures from the underground hall were painted right underneath.' },
  },
  {
    id: 'S01', act: 2, zone: 4, slotGroup: 'history', row: 0, col: 2,
    triggerDay: 5.95, color: '#d4a656', glow: '#fde68a',
    title: 'Ancient History — Shard I',
    subtitle: 'End of Reverse Zone 4 — Voice of the Old Man',
    sceneType: 'old_man_shard',
    artKey: 'hallway_mural',
    palette: ['#0b0a12', '#261e2a', '#e0b86b'],
    duration: 24,
    oldManAudio: 'oldman_1',
    frames: [
      { t: 0.0, caption: '“Then the conflict grew worse. Another event happened, and no one knows the truth of it.”' },
      { t: 0.42, caption: '“The sea accused The First Leader of dividing the land into four. The land accused the sea of creating the isolated Infinity Sea.”' },
      { t: 0.78, caption: '“Many people died. Many creatures died. Unrest worsened, and they went to war.”' },
    ],
  },

  // Reverse Zone 3 (Days 6–8: 3 Shadow Orbs + Shard 2)
  {
    id: 'R03', act: 2, zone: 3, slotGroup: 'shadow', pairOf: 'F06',
    triggerDay: 6.45, color: '#dc2626', glow: '#fb923c',
    title: 'The Burning Mask Village',
    subtitle: 'Reverse Zone 3 — Shadow of the Mask Village',
    sceneType: 'burning_masks',
    palette: ['#120808', '#3d1510', '#f97316'],
    duration: 22,
    frames: [
      { t: 0.0, caption: 'Dusk falls over World Government torches and drifting embers across the Mask Village.' },
      { t: 0.46, caption: 'A cornered villager throws his cracked cedar mask into the fire—letting his face twist unchecked as he charges the rifles instead of hiding.' },
      { t: 0.80, caption: 'Smoke stains the violet sky behind the stern.' },
    ],
    diaryEcho: { leaf: 9, layer: 'echo', key: 'echo_R03', text: 'The mask village was burning. Even the Cursed Sea is not deep enough to hide from their torches.' },
  },
  {
    id: 'R04', act: 2, zone: 3, slotGroup: 'shadow', pairOf: 'F07',
    triggerDay: 7.10, color: '#94a3b8', glow: '#e2e8f0',
    title: 'The Broken Temple',
    subtitle: 'Reverse Zone 3 — Shadow of the Sunken Ruins',
    sceneType: 'broken_temple',
    palette: ['#071014', '#1d2b30', '#cbd5e1'],
    duration: 22,
    frames: [
      { t: 0.0, caption: 'The drowned Cadryla temple doorway has been blasted wide open from outside.' },
      { t: 0.48, caption: 'Massive rusted World Government warship chains tangle across the shattered stone clan crest.' },
      { t: 0.80, caption: 'Someone inside the World Government knows every buried door of the Thalori.' },
    ],
    diaryEcho: { leaf: 9, layer: 'echo', key: 'echo_R04', text: 'Iron warship chains wrapped across the shattered Cadryla stone. Someone led them straight to it.' },
  },
  {
    id: 'R05', act: 2, zone: 3, slotGroup: 'shadow', pairOf: 'F08',
    triggerDay: 7.65, color: '#10b981', glow: '#6ee7b7',
    title: 'The Wounded Siren',
    subtitle: 'Reverse Zone 3 — Shadow of the Singing Creature',
    sceneType: 'wounded_siren',
    palette: ['#040d0f', '#152928', '#34d399'],
    duration: 22,
    frames: [
      { t: 0.0, caption: 'Dark ink bleeds down wet black stone where the sea creature clings to her spire.' },
      { t: 0.46, caption: 'In the Cabin, the vinyl runs backward—carrying her frantic, broken warning to the Vice Captain just as a colossal iron prow slices out of the fog.' },
      { t: 0.80, caption: 'Even the ancient guardians of the deep are fleeing.' },
    ],
    diaryEcho: { leaf: 9, layer: 'echo', key: 'echo_R05', text: 'The record played backward—her voice bleeding through the needle like a warning before the iron hull broke the mist.' },
  },
  {
    id: 'S02', act: 2, zone: 3, slotGroup: 'history', row: 0, col: 3,
    triggerDay: 7.95, color: '#d4a656', glow: '#fde68a',
    title: 'Ancient History — Shard II',
    subtitle: 'End of Reverse Zone 3 — Voice of the Old Man',
    sceneType: 'old_man_shard',
    artKey: 'hallway_mural',
    palette: ['#090b12', '#1f2336', '#e0b86b'],
    duration: 26,
    oldManAudio: 'oldman_2',
    frames: [
      { t: 0.0, caption: '“Then the Keys of SoarT were discovered on the land side. This changed all things.”' },
      { t: 0.34, caption: '“The wars had first been only theories, only words. The First Leader and The First Guardian both wanted peace—but when the Guardian learned the Keys were on the land side, it was seen as betrayal.”' },
      { t: 0.70, caption: '“The Thalori moved to the Infinity Sea and locked themselves beneath the water. They created the Path to the End. The land built The End—the great base—to keep all people away.”' },
    ],
  },

  // Reverse Zone 2 (Days 8–10: 4 Shadow Orbs + Shard 3)
  {
    id: 'R06', act: 2, zone: 2, slotGroup: 'shadow', pairOf: 'F03',
    triggerDay: 8.35, color: '#ef4444', glow: '#fca5a5',
    title: 'The Stomped Offering',
    subtitle: 'Reverse Zone 2 — Shadow of the Offering',
    sceneType: 'stomped_offering',
    palette: ['#100c12', '#2f1c20', '#ef4444'],
    duration: 21,
    frames: [
      { t: 0.0, caption: 'Boots storm the mangrove pier of {{shrinePort}}. Lantern offering boats splinter under iron heels.' },
      { t: 0.48, caption: 'Soldiers drag the elderly priest inland beneath cold searchlights. Along the wet planks, nobody dares bow anymore.' },
      { t: 0.80, caption: 'Only broken flower petals float past the Carybrl.' },
    ],
    diaryEcho: { leaf: 10, layer: 'echo', key: 'echo_R06', text: 'Smashed lanterns drifting out of {{shrinePort}}. Fear reached the shrines before we came back.' },
  },
  {
    id: 'R07', act: 2, zone: 2, slotGroup: 'shadow', pairOf: 'F01',
    triggerDay: 8.85, color: '#eab308', glow: '#fef08a',
    title: 'The Marked Body',
    subtitle: 'Reverse Zone 2 — Shadow of Soul Borrowing',
    sceneType: 'marked_body',
    palette: ['#0a0d12', '#202630', '#eab308'],
    duration: 22,
    frames: [
      { t: 0.0, caption: 'Inside a dim port morgue, World Government investigators draw back linen over {{victim1Name}}.' },
      { t: 0.46, caption: 'Across the pale brow lingers the unmistakable seared seal—One Without a Soul.' },
      { t: 0.80, caption: 'Their commander slams the steel table. They now hold forensic proof a Thalori mimic rides aboard the Carybrl.' },
    ],
    diaryEcho: { leaf: 10, layer: 'echo', key: 'echo_R07', text: 'One mark left too long. They know what walks beside me now.' },
  },
  {
    id: 'R08', act: 2, zone: 2, slotGroup: 'shadow', pairOf: 'F04',
    triggerDay: 9.30, color: '#64748b', glow: '#cbd5e1',
    title: 'The Interrogation',
    subtitle: 'Reverse Zone 2 — Shadow of the Crewman',
    sceneType: 'crew_interrogation',
    palette: ['#090c10', '#1e2530', '#94a3b8'],
    duration: 21,
    frames: [
      { t: 0.0, caption: 'A damp stone holding cell. {{crew0Name}}—whom the Captain mercifully let row away—sits bruised in iron chains.' },
      { t: 0.48, caption: 'Officers press him beneath harsh lantern light: the compass, the faces, the route into Reverse.' },
      { t: 0.80, caption: 'Even mercy leaves a trail across Wanderyl.' },
    ],
    diaryEcho: { leaf: 10, layer: 'echo', key: 'echo_R08', text: 'Hope {{crew0Name}} made it inland. I know better than to pray for luck on this sea.' },
  },
  {
    id: 'R09', act: 2, zone: 2, slotGroup: 'shadow', pairOf: 'F05',
    triggerDay: 9.72, color: '#f8fafc', glow: '#ffffff',
    title: "The Spy's Recipient",
    subtitle: 'Reverse Zone 2 — The White Coat',
    sceneType: 'admiral_receives',
    palette: ['#080a10', '#1c2230', '#f8fafc'],
    duration: 23,
    frames: [
      { t: 0.0, caption: 'Midnight on an iron pier. The courier from {{shrinePort}} bows low and offers the wax-sealed dispatch.' },
      { t: 0.45, caption: 'A towering silhouette steps into the mist—razor-clean white Admiral coat, collar high, face hidden entirely in shadow.' },
      { t: 0.78, caption: 'At his hip gleams the scarred metal hilt of The Blade of Justice. The nightmare from Day 1 is awake.' },
    ],
    diaryEcho: { leaf: 10, layer: 'echo', key: 'echo_R09', text: 'The white coat from the dream is no ghost. It is already out on the water.' },
  },
  {
    id: 'S03', act: 2, zone: 2, slotGroup: 'history', row: 0, col: 4,
    triggerDay: 9.96, color: '#d4a656', glow: '#fde68a',
    title: 'Ancient History — Shard III',
    subtitle: 'End of Reverse Zone 2 — Voice of the Old Man',
    sceneType: 'old_man_shard',
    artKey: 'hallway_mural',
    palette: ['#0d090a', '#2b181a', '#e0b86b'],
    duration: 28,
    oldManAudio: 'oldman_3',
    frames: [
      { t: 0.0, caption: '“In great sadness, The First Leader broke one Key of SoarT. He sent one key to the underwater world. The whereabouts of the two remaining keys are unknown.”' },
      { t: 0.36, caption: '“The First Leader was framed by his own inner court. When he learned the truth, he snapped and ordered the mass killing of those who betrayed him. The Three Pillars—three Admirals—rose in good faith against him and killed him.”' },
      { t: 0.72, caption: '“The people were confused. War was inevitable. So they blamed the Guardian, burned all books and records, covered up everything, and forged the World Government’s righteous image.”' },
    ],
  },

  // Reverse Zone 1 (Days 10–12: 5 Shadow Orbs + Shard 4)
  {
    id: 'R10', act: 2, zone: 1, slotGroup: 'shadow', pairOf: 'F09',
    triggerDay: 10.30, color: '#cbd5e1', glow: '#f8fafc',
    title: 'The Forehead Checkpoints',
    subtitle: 'Reverse Zone 1 — Martial Law at {{tradePort}}',
    sceneType: 'checkpoints',
    palette: ['#0e151d', '#293542', '#e2e8f0'],
    duration: 21,
    frames: [
      { t: 0.0, caption: 'The bright spice piers of {{tradePort}} are walled behind timber barricades and harsh white lamps.' },
      { t: 0.48, caption: 'Sailors stand in silent lines having their foreheads inspected beneath wanted sketches of the Captain and a faceless figure.' },
      { t: 0.80, caption: 'The warm human world of Day 1 is unrecognizable.' },
    ],
    diaryEcho: { leaf: 11, layer: 'echo', key: 'echo_R10', text: 'Barricades on {{tradePort}}. Lamps checking every forehead on the jetty. No more quiet ports.' },
  },
  {
    id: 'R11', act: 2, zone: 1, slotGroup: 'shadow', pairOf: 'F11',
    triggerDay: 10.68, color: '#f97316', glow: '#fed7aa',
    title: 'Exposed in Daylight',
    subtitle: 'Reverse Zone 1 — Disguise Slips',
    sceneType: 'exposed_daylight',
    palette: ['#18161a', '#3d2820', '#fb923c'],
    duration: 22,
    frames: [
      { t: 0.0, caption: 'Sunlit alleyway. A harbor guard matches the Vice Captain’s borrowed face straight to a missing-person poster.' },
      { t: 0.48, caption: 'Alarm bells erupt. Cornered in open daylight, his disguise flickers away into sleek Thalori shadow as he fights his way back to the gangplank.' },
      { t: 0.80, caption: 'Hiding among human ports is over forever.' },
    ],
    diaryEcho: { leaf: 11, layer: 'echo', key: 'echo_R11', text: 'They saw through him in open sun. Cut the mooring lines under bellfire. We are done with human ports.' },
    diaryMargin: { leaf: 11, layer: 'margin', key: 'margin_R11', text: '{{victim2}}' },
  },
  {
    id: 'R12', act: 2, zone: 1, slotGroup: 'shadow', pairOf: 'F02',
    triggerDay: 11.05, color: '#dc2626', glow: '#fca5a5',
    title: 'The Obsessed Captain',
    subtitle: 'Reverse Zone 1 — No Capture, Sink Them',
    sceneType: 'obsessed_captain',
    palette: ['#10090b', '#2e1418', '#dc2626'],
    duration: 21,
    frames: [
      { t: 0.0, caption: 'The spotless warship captain from Day 1 sits hollow-eyed in a scorched, map-strewn cabin.' },
      { t: 0.48, caption: 'His fingers crack a fresh crimson wax seal from the Admiral. Four words only: “No capture. Sink them.”' },
      { t: 0.80, caption: 'Every pretense of peace has burned away.' },
    ],
    diaryEcho: { leaf: 11, layer: 'echo', key: 'echo_R12', text: 'They stopped signaling surrender. Only red lanterns on the horizon now.' },
  },
  {
    id: 'R13', act: 2, zone: 1, slotGroup: 'shadow', pairOf: 'F13',
    triggerDay: 11.42, color: '#ef4444', glow: '#fbbf24',
    title: 'First Blood at Sea',
    subtitle: 'Reverse Zone 1 — Open Naval War',
    sceneType: 'first_blood',
    palette: ['#121820', '#38221e', '#f59e0b'],
    duration: 22,
    frames: [
      { t: 0.0, caption: 'Cornered in broad turquoise daylight with nowhere left to turn, the Carybrl swings broadside.' },
      { t: 0.48, caption: 'Slow glowing cannon arcs slice across the surf. Black smoke stains the noon sky as a patrol cutter burns.' },
      { t: 0.80, caption: 'The quiet flight has become open war.' },
    ],
    diaryEcho: { leaf: 11, layer: 'echo', key: 'echo_R13', text: 'We fired back today. Soot on the ledger corner. No turning back to what we were.' },
  },
  {
    id: 'R14', act: 2, zone: 1, slotGroup: 'shadow', pairOf: 'F14',
    triggerDay: 11.78, color: '#38bdf8', glow: '#e0f2fe',
    title: 'Two Compasses Lock',
    subtitle: 'Evacuated Lighthouse — Path to Center Opens',
    sceneType: 'two_compasses',
    palette: ['#0a1220', '#1d324c', '#7dd3fc'],
    duration: 23,
    frames: [
      { t: 0.0, caption: 'The Carybrl drives past the dark, evacuated lighthouse of {{wakePort}}. The Reverse Circle closes.' },
      { t: 0.44, caption: 'On the Cabin desk, the Reverse Compass snaps dead straight toward the forbidden center of Wanderyl.' },
      { t: 0.78, caption: 'Miles astern aboard The Peacekeeper, a gloved hand raises the second Special Compass—locked onto the exact same line.' },
    ],
    diaryEcho: { leaf: 11, layer: 'echo', key: 'echo_R14', text: 'The needle locked straight into the black water. Behind us in the mist, white flares rose—someone else has a compass.' },
  },
  {
    id: 'S04', act: 2, zone: 1, slotGroup: 'history', row: 0, col: 5,
    triggerDay: 11.97, color: '#d4a656', glow: '#fde68a',
    title: 'Ancient History — Shard IV',
    subtitle: 'End of Reverse Circle — Voice of the Old Man',
    sceneType: 'old_man_shard',
    artKey: 'hallway_mural',
    palette: ['#090c14', '#1f2133', '#e0b86b'],
    duration: 26,
    oldManAudio: 'oldman_4',
    frames: [
      { t: 0.0, caption: '“The sea was a military country. For their leader to abandon war was taboo. So they too covered it up.”' },
      { t: 0.36, caption: '“The First Guardian never made it back to his country—he was killed along the way. The Three Wardens—three Generals—did this to defend their pride.”' },
      { t: 0.72, caption: '“During his last stand, the Guardian’s weapon shattered; a shard was reforged into The Righteous Sword. They changed the records—and blamed the land.”' },
    ],
  },

  // ═══ ACT III: THE ERASED SEA TO THE END (Days 12–16 | 4 Deep Orbs + Final Shard) ═══
  {
    id: 'E01', act: 3, zone: 5, slotGroup: 'deep', row: 0, col: 0,
    triggerDay: 12.90, color: '#94a3b8', glow: '#cbd5e1',
    title: 'The Graveyard of Explorers',
    subtitle: 'The Erased Sea — Drifting Wreckage',
    sceneType: 'explorer_wrecks',
    palette: ['#05070c', '#141923', '#94a3b8'],
    duration: 22,
    frames: [
      { t: 0.0, caption: 'Zero islands. Zero gulls. Half-sunk wooden wrecks from three centuries drift across ink-black water.' },
      { t: 0.46, caption: 'Inside a drowned wheelhouse, a skeleton clutches a hand-drawn circular map with the center scratched open—pinned to the chart table by a clean World Government iron spear.' },
      { t: 0.80, caption: 'A single iron bell buoy tolls in the grey twilight.' },
    ],
    diaryEcho: { leaf: 12, layer: 'echo', key: 'echo_E01', text: 'Sailed through a graveyard of broken hulls. One chart pinned with a clean white iron spear. Now I know why no one came back.' },
  },
  {
    id: 'E02', act: 3, zone: 5, slotGroup: 'deep', row: 0, col: 1,
    triggerDay: 14.10, color: '#e2e8f0', glow: '#ffffff',
    title: 'The Scarred Hilt',
    subtitle: 'Aboard The Peacekeeper',
    sceneType: 'scarred_hilt',
    palette: ['#070a12', '#1c2432', '#f1f5f9'],
    duration: 22,
    frames: [
      { t: 0.0, caption: 'Silent, immaculate decks aboard the pursuing flagship, The Peacekeeper.' },
      { t: 0.46, caption: 'White signal flares arc into the fog. The Admiral rests his gloved palm over the hilt of The Blade of Justice.' },
      { t: 0.80, caption: 'Close against the steel: the Cadryla clan crest, deliberately gouged and scarred deep into the metal.' },
    ],
    diaryEcho: { leaf: 12, layer: 'echo', key: 'echo_E02', text: 'Flares behind us every watch. He walks the deck in his true form now—no more disguises left to wear.' },
  },
  {
    id: 'E03', act: 3, zone: 5, slotGroup: 'deep', row: 0, col: 2,
    triggerDay: 15.20, color: '#ef4444', glow: '#fca5a5',
    title: 'The Iron Horizon',
    subtitle: 'Arrival at The End',
    sceneType: 'the_end_fortress',
    artKey: 'the_end_fortress',
    palette: ['#06080e', '#1a202c', '#f8fafc'],
    duration: 24,
    frames: [
      { t: 0.0, caption: 'Out of unchanging grey twilight rises an impossible wall of riveted black iron, sealing the horizon from sea floor to clouds.' },
      { t: 0.46, caption: 'The End—the fortress modern history calls the boundary of the world. Searchlights comb the black surf across rows of fortress cannons.' },
      { t: 0.80, caption: 'The Carybrl holds her course straight toward the dam.' },
    ],
    diaryEcho: { leaf: 12, layer: 'echo', key: 'echo_E03', text: 'An iron wall stretching across the entire horizon. They really built a dam to hide the center of the world.' },
  },
  {
    id: 'E04', act: 3, zone: 5, slotGroup: 'history', row: 0, col: 6,
    triggerDay: 15.92, color: '#fbbf24', glow: '#fef08a',
    title: 'The Vault of Unburned History',
    subtitle: 'Beneath The End — Final Old Man Shard',
    sceneType: 'vault_history',
    artKey: 'hallway_mural',
    palette: ['#07070d', '#1c1824', '#fbbf24'],
    duration: 30,
    oldManAudio: 'oldman_5',
    onCompleteAudio: 'searchlight_cut',
    frames: [
      { t: 0.0, caption: 'Deep beneath The End lies the locked vault where the World Government hid every book it claimed to burn. A stone relief shows masked Cadryla figures transferring pale light from an armored corpse into a fresh vessel.' },
      { t: 0.30, caption: '“The rest of the country needed a Guardian—someone to believe in. So a family with the power to mimic a body—the Cadryla clan—was used.”' },
      { t: 0.60, caption: '“Each year they transferred the Guardian’s soul from one body to another: the soul of a dead man. The people saw the face, the familiar body, and no one questioned anything.”' },
      { t: 0.84, caption: '“And so the world began. The rest, from the books, they called Ancient History.”' },
      { t: 0.94, caption: 'SHARP CUT — A blinding white searchlight snaps straight across the Carybrl’s bow. The Record Player scratches dead silent.' },
    ],
    diaryEcho: { leaf: 12, layer: 'echo', key: 'echo_E04', text: 'Searchlight pinned the bow. The needle dragged across the vinyl and stopped. No more history—only the wall ahead.' },
  },

  // ═══ ACT IV: BEYOND THE END & SUNKEN KINGDOM (Days 16–25 | 9 Deep Orbs) ═══
  {
    id: 'F01_WAR', act: 4, zone: 6, slotGroup: 'deep', row: 0, col: 3,
    triggerDay: 16.40, color: '#dc2626', glow: '#fca5a5',
    title: 'The Battle of The End',
    subtitle: 'The False Final War — Fortress Siege',
    sceneType: 'battle_the_end',
    artKey: 'the_end_fortress',
    palette: ['#0a0608', '#331214', '#f97316'],
    duration: 26,
    setsScarring: 2,
    frames: [
      { t: 0.0, caption: 'The fortress unleashes its entire fleet under a formidable World Government Vice Admiral. Slow glowing cannon arcs slice through black fog.' },
      { t: 0.34, caption: 'Massive iron chains erupt from white surf to snare the hull. Beneath the waterline, the Vice Captain tears forged steel links apart in true Thalori might.' },
      { t: 0.68, caption: 'Through splintered rails and scorched canvas, the Captain holds the helm unblinking. The fortress flagship breaks; the Vice Admiral falls.' },
      { t: 0.88, caption: 'Smoking and bruised, the Carybrl breaks through the iron barricade into forbidden glass-indigo water—feeling as though they survived the final war.' },
    ],
    diaryEcho: { leaf: 13, layer: 'echo', key: 'echo_WAR', text: 'Sails scorched, starboard rail splintered, half the fortress behind us in smoke. We broke through The End.' },
  },
  {
    id: 'F02_ID', act: 4, zone: 6, slotGroup: 'deep', row: 0, col: 4,
    triggerDay: 17.50, color: '#60a5fa', glow: '#bfdbfe',
    title: 'Carybrl Identified',
    subtitle: 'Fortress Ruins — Urgent Dispatch',
    sceneType: 'carybrl_alert',
    palette: ['#090f1a', '#1d2b40', '#93c5fd'],
    duration: 21,
    frames: [
      { t: 0.0, caption: 'Smoke curls over the broken ramparts of The End as surviving officers inspect scorched wreckage.' },
      { t: 0.48, caption: 'A painted merchant cloth burned off the stern—exposing carved timber beneath: CARYBRL.' },
      { t: 0.80, caption: 'An urgent white signal shoots straight to the higher-ups: the wanted vessel has breached Beyond The End.' },
    ],
  },
  {
    id: 'F03_GATE', act: 4, zone: 6, slotGroup: 'deep', row: 0, col: 5,
    triggerDay: 18.70, color: '#06b6d4', glow: '#67e8f9',
    title: 'Blocked by the Underwater Gate',
    subtitle: 'Glass-Indigo Abyss',
    sceneType: 'blocked_gate',
    palette: ['#030d1c', '#0b2a4a', '#22d3ee'],
    duration: 23,
    frames: [
      { t: 0.0, caption: 'Beneath glass-clear indigo water gleams a colossal sunken stone archway carved with the Cadryla crest.' },
      { t: 0.45, caption: 'Violent upward swells heave the Carybrl backward. Force cannot open the Gate to the Infinity Sea.' },
      { t: 0.80, caption: 'Centuries of borrowed souls have worn away his own true name—and the Captain’s diary stares back completely blank.' },
    ],
    diaryEcho: { leaf: 13, layer: 'echo', key: 'echo_GATE', text: 'Found the Gate deep below the keel. The water threw us back. Even he cannot remember the surname anymore—and my book is blank.' },
  },
  {
    id: 'F04_SEER', act: 4, zone: 6, slotGroup: 'deep', row: 0, col: 6,
    triggerDay: 19.80, color: '#f59e0b', glow: '#fde68a',
    title: 'The Pale Drift & The Vereth Seer',
    subtitle: 'Moving Island — The Silent Cabin',
    sceneType: 'vereth_seer',
    artKey: 'pale_drift_seer',
    palette: ['#090e1c', '#20263b', '#f5b841'],
    duration: 28,
    unravelsKnot: true,
    frames: [
      { t: 0.0, caption: 'Pale mist shifts—and the horizon moves. The Pale Drift, an unanchored island hung with warm amber lanterns, glides silently alongside the hull.' },
      { t: 0.28, caption: 'A lone hooded Vereth Seer boards and sits across from the Captain in a dead-quiet Cabin, opening the blank ledger.' },
      { t: 0.54, caption: 'For one chilling heartbeat, the Seer pauses—lifting hooded eyes straight toward the empty corner where YOU sit watching.' },
      { t: 0.76, caption: 'A finger touches the dark Overwritten Knot. Overlapping strokes peel away like smoke, leaving the original ink bare:  “{{vcFull}}.”' },
      { t: 0.90, caption: 'In the doorway, the Vice Captain freezes, his silhouette flickering at being remembered. The Seer departs; the island dissolves into mist.' },
    ],
    diaryEcho: { leaf: 13, layer: 'echo', key: 'echo_SEER', text: 'The hooded Vereth touched the dark page and spoke his name aloud: {{vcFull}}. He froze in the doorway like a ghost called home.' },
  },
  {
    id: 'F05_DIVE', act: 4, zone: 7, slotGroup: 'deep', row: 0, col: 7,
    triggerDay: 20.60, color: '#22d3ee', glow: '#a5f3fc',
    title: 'The Dive Beneath the Sea',
    subtitle: 'The Underwater Gate Opens',
    sceneType: 'underwater_dive',
    palette: ['#02101d', '#06334c', '#38bdf8'],
    duration: 24,
    setsSubmerged: true,
    frames: [
      { t: 0.0, caption: 'Back above the sunken archway, the Vice Captain steps to the figurehead in true Thalori form and speaks one word into the deep: “Cadryla.”' },
      { t: 0.42, caption: 'The ocean vibrates. Cyan light splits the colossal stone Gate wide open.' },
      { t: 0.74, caption: 'Water curls smoothly over deck and masts like a sealing membrane. Silver bubbles rush past the Cabin glass as the Record Player drops into a warm muffled hum.' },
    ],
    diaryEcho: { leaf: 14, layer: 'echo', key: 'echo_DIVE', text: 'He spoke Cadryla into the deep. Water closed softly over the masts. We are sailing beneath the sea.' },
  },
  {
    id: 'F06_HOME', act: 4, zone: 7, slotGroup: 'deep', row: 0, col: 8,
    triggerDay: 21.85, color: '#38bdf8', glow: '#7dd3fc',
    title: 'The Ruined Warrior Country',
    subtitle: 'Sunken Kingdom — The Reverse Curse',
    sceneType: 'sunken_homeland',
    artKey: 'guardian_hall_key',
    palette: ['#03111c', '#0b2c40', '#67e8f9'],
    duration: 25,
    frames: [
      { t: 0.0, caption: 'Beneath a liquid-glass ceiling lit by cyan bioluminescent snow rise colossal warrior citadels—breathable air and dry stone halls forged by ancient Thalori Gifts.' },
      { t: 0.36, caption: 'All of it lies shattered into silent silt and broken spears. Long before the Carybrl arrived, the Admiral—his own brother—came through the Gate, divided the warriors, killed their father, and laid the homeland to ruin.' },
      { t: 0.74, caption: 'Stepping off the gangplank, the Captain braces for rejection—and stops in shock. Under the Reverse Curse, his boots meet solid dry stone for the first time in centuries.' },
    ],
    diaryEcho: { leaf: 14, layer: 'echo', key: 'echo_HOME', text: 'My boots touched dry stone. No wave pushed me back. His entire country lies in dust. We are walking to the Hall.' },
  },
  {
    id: 'F07_HALL', act: 4, zone: 7, slotGroup: 'deep', row: 0, col: 9,
    triggerDay: 23.10, color: '#f59e0b', glow: '#fca5a5',
    title: "The Guardian's Hall & Ambush",
    subtitle: 'Sunken Sanctum — No Salvation',
    sceneType: 'guardian_ambush',
    artKey: 'guardian_hall_key',
    palette: ['#080d18', '#2a1822', '#f59e0b'],
    duration: 24,
    frames: [
      { t: 0.0, caption: 'Dry hearth-fire burns inside the monumental Guardian’s Hall. The throne sits empty—the mimic Guardian is already dead.' },
      { t: 0.44, caption: 'Before either man can draw breath, white World Government troops flood the colonnade—waiting as though expecting their exact arrival.' },
      { t: 0.78, caption: 'Out of the ruined shadows, battered remnants of the Vice Captain’s warrior clan surge forward to stand beside him.' },
    ],
    diaryEcho: { leaf: 14, layer: 'echo', key: 'echo_HALL', text: 'There is no Guardian. Only an empty throne, torchlight, and white coats waiting in the arches.' },
  },
  {
    id: 'F08_BLOW', act: 4, zone: 7, slotGroup: 'deep', row: 0, col: 10,
    triggerDay: 24.30, color: '#dc2626', glow: '#fecaca',
    title: 'The Giant Key & The Fatal Blow',
    subtitle: "Guardian's Hall Climax",
    sceneType: 'giant_key_blow',
    artKey: 'guardian_hall_key',
    palette: ['#0a0508', '#3d0c12', '#ef4444'],
    duration: 26,
    frames: [
      { t: 0.0, caption: 'Across the torchlit stone floor, the Vice Captain clashes fiercely with his brother, the Admiral.' },
      { t: 0.34, caption: 'The Admiral drives The Blade of Justice straight toward the Vice Captain’s heart. Without hesitating, the Captain throws himself into the path.' },
      { t: 0.64, caption: 'In that exact split second, his eyes catch the colossal rear wall of the Hall: a giant painted Key—identical in every ridge to the Key of SoarT against his ribs.' },
      { t: 0.86, caption: 'Everything clicks in his mind at the exact instant the half-forged blade cuts through him—and Death finally claims him.' },
    ],
  },
  {
    id: 'F09_WHY', act: 4, zone: 7, slotGroup: 'deep', row: 0, col: 11,
    triggerDay: 24.96, color: '#f8fafc', glow: '#ef4444',
    title: "The Borrowed Face & The Unanswered 'Why?'",
    subtitle: "Guardian's Hall Aftermath",
    sceneType: 'final_why',
    artKey: 'guardian_hall_key',
    palette: ['#06060a', '#240b10', '#f8fafc'],
    duration: 28,
    triggersReset: true,
    frames: [
      { t: 0.0, caption: 'Consumed by grief and fury, the Vice Captain seizes his brother’s soul—taking on the Admiral’s face, voice, and spotless white coat—and kills him.' },
      { t: 0.32, caption: 'Heavy silence settles over the stone floor. Impossibly, the Captain gasps and wakes back up from death.' },
      { t: 0.60, caption: 'Blinking through haze, he watches the Admiral draw the Key of SoarT from his chest and raise the blade to finish him off.' },
      { t: 0.84, caption: 'Centuries beside one ally leave no disguise unbroken. Looking into the Admiral’s eyes, he knows instantly it is his own Vice Captain—staring up in sheer disbelief with one unspoken word:  “Why?”' },
    ],
  },
];

/**
 * Quiet Drift Notes & Progressive Diary Entries unlocked gently as days pass
 * across the fixed 14-leaf leather ledger.
 */
export const DRIFT_DIARY_SCHEDULE = [
  // Zone 1 — The Human Sea (Fresh Vereth ink roughly every ~25-30 minutes of sailing!)
  { day: 0.08, leaf: 1, layer: 'drift', key: 'drift_1a_0', text: 'Warm sea breeze through the stern glass. The lantern chain ticks softly against the oak beam. Hard to believe how calm the water looks at sunrise.' },
  { day: 0.15, leaf: 1, layer: 'drift', key: 'drift_1a', text: 'Turquoise swell and drying nets along {{wakePort}}. Gulls following the wake. Almost forgot what quiet sunlight felt like.' },
  { day: 0.24, leaf: 1, layer: 'drift', key: 'drift_1a_2', text: 'A pod of dolphins crossed the bowsprit before noon. He stood at the rail watching them without blinking until they vanished.' },
  { day: 0.44, leaf: 3, layer: 'drift', key: 'drift_1b_0', text: 'Timber cranes and striped awnings crowding the wharf. Heard merchants arguing over cloves and salt—normal voices sound strange after open sea.' },
  { day: 0.55, leaf: 3, layer: 'drift', key: 'drift_1b', text: 'Spice smoke drifting off {{tradePort}}. {{crew0Name}} signed on before high tide—still humming from the market.' },
  { day: 0.66, leaf: 3, layer: 'drift', key: 'drift_1c_0', text: 'Signal arms clacking on white stone hills off {{govPort}}. Kept the sails trimmed low and stayed seaward of their chain booms.' },
  { day: 0.80, leaf: 3, layer: 'drift', key: 'drift_1d_0', text: 'Passed an old fisherman drifting in an oarless cove. Raised a hand to him—he did not wave back. Just watched our flag pass.' },
  { day: 0.88, leaf: 3, layer: 'drift', key: 'drift_1d', text: 'Last white lighthouse behind the stern. Water turning greener past {{edgePort}}. Compass needle shifted a hair.' },

  // Zone 2 — The Superstition Sea
  { day: 1.10, leaf: 4, layer: 'drift', key: 'drift_2_0', text: 'Fog banks skimming just above the troughs. Somewhere inside the mist a bronze bell keeps tolling without wind.' },
  { day: 1.40, leaf: 4, layer: 'drift', key: 'drift_2a', text: 'Whispering rain on the Cabin beams all afternoon. The record sounds warmer when the glass streaks.' },
  { day: 1.72, leaf: 4, layer: 'drift', key: 'drift_2_2', text: 'Paper lanterns floated past the starboard hull for an hour tonight—tiny glowing boats carrying fruit and charms meant for whatever lives below.' },
  { day: 1.94, leaf: 4, layer: 'drift', key: 'drift_2_3', text: 'The air smells of wet cedar and smoke. {{crew1}} tied three knots into his coat sleeve and muttered a blessing before turning in.' },

  // Zone 3 — The Cursed Sea
  { day: 2.08, leaf: 5, layer: 'drift', key: 'drift_3a', text: 'Daylight feels thin as an eclipse. Wake glows pale green after midnight—shapes underneath too big to be whales.' },
  { day: 2.30, leaf: 5, layer: 'drift', key: 'drift_3_1', text: 'Passed a cliff cottage with bright hearth-fire spilling out an open door and chimney smoke rising—yet not a soul walked the porch.' },
  { day: 2.55, leaf: 5, layer: 'drift', key: 'drift_3b', text: 'Saw his reflection in the glass-calm swell today. It did not wear the face he wore on deck.' },
  { day: 2.78, leaf: 5, layer: 'drift', key: 'drift_3_2', text: 'Cyan motes drifted upward off the waves like drowned stars. Even the Gramophone needle slowed half a beat until the shadow passed.' },
  { day: 2.95, leaf: 6, layer: 'drift', key: 'drift_3_3', text: 'Sailed clean through a curtain of rain frozen solid in the dark. The drops hung past our faces like glass beads and never touched the planks.' },

  // Zone 4 — The Captain's Sea
  { day: 3.05, leaf: 6, layer: 'drift', key: 'drift_4a', text: 'Silver water, pale sun, ash drifting upward instead of falling. Could swear we sailed past this headland a hundred years ago.' },
  { day: 3.24, leaf: 6, layer: 'drift', key: 'drift_4_1', text: 'Broken windmill on the grey bluff—identical to the spinning stone tower off {{wakePort}}, only bleached dead white and missing half its ribs.' },
  { day: 3.45, leaf: 6, layer: 'drift', key: 'drift_4b', text: 'Why are all the ports empty? Why does the record keep humming songs {{crew1}} used to whistle?' },
  { day: 3.66, leaf: 7, layer: 'drift', key: 'drift_4_2', text: 'Passed an empty skiff drifting without oars on mirror water. No gulls. No tide sound. Only the creak of our own timber.' },
  { day: 3.86, leaf: 7, layer: 'drift', key: 'drift_4_3', text: 'A towering wall of white mist stands dead ahead across the bow. Something striped and familiar is glowing faintly behind the fog.' },

  // Reverse Circle & Acts III–IV
  { day: 4.30, leaf: 8, layer: 'drift', key: 'drift_r4', text: 'Sailing against the impossible current. Every headland passes on the wrong rail. Wind fights the canvas.' },
  { day: 6.20, leaf: 9, layer: 'drift', key: 'drift_r3', text: 'Smoke on the Cursed Sea. The ink feels sharper tonight, soaking soot from the lantern glass.' },
  { day: 8.15, leaf: 10, layer: 'drift', key: 'drift_r2', text: 'No wind chimes from {{shrinePort}}. Only fog horns and cold iron shadows.' },
  { day: 10.15, leaf: 11, layer: 'drift', key: 'drift_r1', text: 'Back in turquoise waters—only every beach is walled with steel and lamps. They are hunting in daylight.' },
  { day: 12.30, leaf: 12, layer: 'drift', key: 'drift_e1', text: 'Ink-black straight sea. No birds. No land. He dropped every disguise today and stood at the bow as himself.' },
  { day: 16.90, leaf: 13, layer: 'drift', key: 'drift_h1', text: 'Glass-indigo water beyond the broken dam. Sails black with powder burns. Still moving.' },
  { day: 21.10, leaf: 14, layer: 'drift', key: 'drift_u1', text: 'Cyan light across the paper. Everything is strangely quiet beneath the sea ceiling. My hand stopped shaking.' },
];

export const VINYL_RECORDS = [
  { id: 0, name: 'Lo-Fi Drift', mode: 'lofi' },
  { id: 1, name: 'Muted Cabin Piano', mode: 'piano' },
  { id: 2, name: 'Salt & Shanty Drone', mode: 'shanty' },
  { id: 3, name: 'Night Rain Vinyl', mode: 'rain_vinyl' },
  { id: 4, name: 'MSpot Sea Vault', mode: 'mspot' },
];

/**
 * ── WANDERYL NARRATIVE PACING GRAMMAR (Shared 1-to-1 by 3D World & Option A Wall Map!) ──
 * Splits each 2.5-hour in-world day into ~100 organic Macro Passages (~90s each) across 7 spatial
 * compositions (Grand Coastline, Port Headland, Island Archipelago, Open Ocean, Harbor Channel,
 * Gov Sea Base / Zone Chokepoint, and Zone Border Threshold) with anti-repeat & breather rules!
 */
export const PASSAGE_ORDER = [
  'GRAND_COASTLINE',
  'ISLAND_ARCHIPELAGO',
  'OPEN_OCEAN',
  'HARBOR_CHANNEL',
  'GOV_SEA_BASE',
  'PORT_HEADLAND',
  'ZONE_BORDER',
];

const LAND_HEAVY_PASSAGES = new Set(['GRAND_COASTLINE', 'PORT_HEADLAND', 'HARBOR_CHANNEL', 'GOV_SEA_BASE']);

function _passageHash(n, seed) {
  let a = (Math.imul(n + 1, 0x9e3779b1) ^ Math.imul(seed + 7, 0x85ebca6b)) >>> 0;
  a = Math.imul(a ^ (a >>> 15), 0x2c1b3c6d) >>> 0;
  a = Math.imul(a ^ (a >>> 12), 0x297a2d39) >>> 0;
  return ((a ^ (a >>> 15)) >>> 0) / 4294967296;
}

function _weightsForRegion(reg) {
  if (reg.zone === 1) {
    if (reg.subStretch === '1A') return [['GRAND_COASTLINE', 42], ['ISLAND_ARCHIPELAGO', 24], ['OPEN_OCEAN', 18], ['HARBOR_CHANNEL', 10], ['PORT_HEADLAND', 6]];
    if (reg.subStretch === '1B') return [['GRAND_COASTLINE', 28], ['HARBOR_CHANNEL', 28], ['ISLAND_ARCHIPELAGO', 20], ['OPEN_OCEAN', 12], ['PORT_HEADLAND', 6], ['GOV_SEA_BASE', 6]];
    if (reg.subStretch === '1C') return [['GOV_SEA_BASE', 36], ['GRAND_COASTLINE', 24], ['HARBOR_CHANNEL', 14], ['OPEN_OCEAN', 12], ['ISLAND_ARCHIPELAGO', 8], ['PORT_HEADLAND', 6]];
    return [['ISLAND_ARCHIPELAGO', 28], ['OPEN_OCEAN', 24], ['GRAND_COASTLINE', 22], ['HARBOR_CHANNEL', 12], ['GOV_SEA_BASE', 8], ['PORT_HEADLAND', 6]];
  }
  if (reg.zone === 2) {
    return [['GRAND_COASTLINE', 30], ['HARBOR_CHANNEL', 24], ['ISLAND_ARCHIPELAGO', 18], ['OPEN_OCEAN', 14], ['GOV_SEA_BASE', 8], ['PORT_HEADLAND', 6]];
  }
  if (reg.zone === 3) {
    return [['GRAND_COASTLINE', 26], ['ISLAND_ARCHIPELAGO', 22], ['OPEN_OCEAN', 22], ['GOV_SEA_BASE', 14], ['HARBOR_CHANNEL', 10], ['PORT_HEADLAND', 6]];
  }
  return [['OPEN_OCEAN', 30], ['GRAND_COASTLINE', 24], ['ISLAND_ARCHIPELAGO', 20], ['HARBOR_CHANNEL', 14], ['GOV_SEA_BASE', 6], ['PORT_HEADLAND', 6]];
}

export function getPassageLabel(id, zone = 1) {
  if (id === 'GRAND_COASTLINE') return zone === 4 ? 'Bleached Mainland Shore' : zone === 3 ? 'Dark Basalt Coast' : zone === 2 ? 'Misty Shore' : 'Sweeping Mainland Shore';
  if (id === 'PORT_HEADLAND') return 'Port-Side Headland';
  if (id === 'ISLAND_ARCHIPELAGO') return zone === 2 ? 'Mangrove Islets' : zone === 3 ? 'Drifting Cursed Islets' : zone === 4 ? 'Silent Islet Chain' : 'Small Island Chain';
  if (id === 'OPEN_OCEAN') return zone === 4 ? 'Mirror-Still Open Sea' : zone === 3 ? 'Abyssal Open Water' : 'Open Ocean Crossing';
  if (id === 'HARBOR_CHANNEL') return zone === 2 ? 'Lantern Shrine Wharf' : zone === 3 ? 'Drowned Colonnade Docks' : zone === 4 ? 'Abandoned Ghost Port' : 'Docking Port Channel';
  if (id === 'GOV_SEA_BASE') return zone === 2 ? 'Torii Shrine Narrows' : zone === 3 ? 'Cadryla Obelisk Strait' : zone === 4 ? 'Silent Echo Channel' : 'Government Sea Base';
  return 'Sea Border Threshold';
}

export function getPassageForDay(day, cycleNumber = 1, devOverrideIdx = -1) {
  const safeDay = Math.max(0, Number.isFinite(day) ? day : 0);
  const reg = getRegionForDay(safeDay, safeDay >= 20.6);
  const SLOTS_PER_DAY = 6; // 48s per Macro Passage on the 2-hour (288s/day) full voyage loop!

  // Explicit ?dev=1 manual cycle preview
  if (devOverrideIdx >= 0) {
    const forced = PASSAGE_ORDER[devOverrideIdx % PASSAGE_ORDER.length];
    return {
      id: forced,
      index: Math.floor(safeDay * SLOTS_PER_DAY),
      label: getPassageLabel(forced, reg.zone || 1),
      zone: reg.zone || 1,
      subStretch: reg.subStretch || '',
      ensembleSeed: (cycleNumber * 131 + devOverrideIdx * 37) >>> 0,
      progressInPassage: (safeDay * SLOTS_PER_DAY) % 1,
    };
  }

  // Act III Erased Sea & Act IV Beyond The End / Sunken Kingdom open/abyssal lanes
  if (reg.id === 'erased' || reg.id === 'hidden_water' || reg.submerged) {
    let deepLabel = 'The Erased Sea';
    if (reg.submerged) deepLabel = safeDay >= 23.0 ? 'The Guardian Approach' : 'Sunken Warrior Country';
    else if (reg.id === 'hidden_water') deepLabel = (safeDay >= 19.2 && safeDay <= 20.4) ? 'Pale Drift Shoals' : 'Hidden Water — Beyond The End';
    else if (safeDay >= 14.5) deepLabel = 'Approach to The End';
    return {
      id: 'OPEN_OCEAN',
      index: Math.floor(safeDay * SLOTS_PER_DAY),
      label: deepLabel,
      zone: reg.zone || 5,
      subStretch: reg.subStretch || '',
      ensembleSeed: (cycleNumber * 97 + Math.floor(safeDay * SLOTS_PER_DAY)) >>> 0,
      progressInPassage: (safeDay * SLOTS_PER_DAY) % 1,
    };
  }

  const slotIdx = Math.floor(safeDay * SLOTS_PER_DAY); // ~48s per passage
  const winStart = Math.max(0, slotIdx - 8);
  let prev = '';
  let landRun = 0;
  let chosen = 'GRAND_COASTLINE';

  for (let i = winStart; i <= slotIdx; i++) {
    const dAt = (i + 0.5) / SLOTS_PER_DAY;
    const rAt = getRegionForDay(dAt, false);
    const mod1 = dAt % 1;
    const nearBorder =
      (dAt >= 0.85 && dAt < 4.0 && (mod1 >= 0.88 || mod1 <= 0.06)) ||
      (dAt >= 3.72 && dAt < 4.0) ||
      (dAt >= 11.72 && dAt < 12.0);

    if (nearBorder) {
      chosen = 'ZONE_BORDER';
      landRun = 0;
    } else if (i === 0) {
      chosen = 'GRAND_COASTLINE';
      landRun = 1;
    } else if (landRun >= 3) {
      chosen = _passageHash(i, cycleNumber) < 0.55 ? 'OPEN_OCEAN' : 'ISLAND_ARCHIPELAGO';
      landRun = 0;
    } else {
      const table = _weightsForRegion(rAt).filter(([k]) => k !== prev);
      const totalW = table.reduce((acc, [, w]) => acc + w, 0);
      let roll = _passageHash(i, cycleNumber) * totalW;
      chosen = table[0][0];
      for (const [k, w] of table) {
        roll -= w;
        if (roll <= 0) { chosen = k; break; }
      }
      landRun = LAND_HEAVY_PASSAGES.has(chosen) ? landRun + 1 : 0;
    }
    prev = chosen;
  }

  return {
    id: chosen,
    index: slotIdx,
    label: getPassageLabel(chosen, reg.zone || 1),
    zone: reg.zone || 1,
    subStretch: reg.subStretch || '',
    ensembleSeed: (cycleNumber * 7919 + slotIdx * 263) >>> 0,
    progressInPassage: (safeDay * SLOTS_PER_DAY) % 1,
  };
}
