<?php
/**
 * /soart/api.php — Persistent SQLite Backend for SoarT: The Cursed Voyage.
 *
 * Handles:
 *  - GET  ?action=state        : Load canonical voyage state, procedural cycle cast, orb states, diary entries.
 *  - POST ?action=sync         : Atomic heartbeat / sendBeacon auto-pause / orb & diary unlock persistence.
 *  - POST ?action=reset_cycle  : Wake-Up Coast Hard-Cut Reset (increments loop, wipes orbs & diary 100%, shifts names).
 */
require_once('/var/www/html/ci_guard.php');
if (session_status() === PHP_SESSION_ACTIVE) {
    session_write_close();
}

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

/**
 * Lightweight native Linux hardware vitals endpoint for the Cabin's Cursed Staff relic.
 * Reads world-readable /sys & /proc telemetry directly (zero sudo, zero SQLite locks, < 1ms).
 */
if (($_GET['action'] ?? '') === 'vitals') {
    $readInt = static function (string $path): ?int {
        $v = @file_get_contents($path);
        if ($v === false) return null;
        $t = trim($v);
        return is_numeric($t) ? (int)$t : null;
    };

    $readCpuTicks = static function (): ?array {
        $stat = @file_get_contents('/proc/stat');
        if ($stat === false || !preg_match('/^cpu\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)/m', $stat, $m)) {
            return null;
        }
        $idle = (int)$m[4] + (int)$m[5];
        $total = (int)$m[1] + (int)$m[2] + (int)$m[3] + $idle + (int)$m[6] + (int)$m[7];
        return ['idle' => $idle, 'total' => $total];
    };

    // Detect primary Intel/DRM card sysfs directory cleanly
    $gpuCard = null;
    foreach (glob('/sys/class/drm/card[0-9]') ?: [] as $cand) {
        if (is_readable($cand . '/gt_act_freq_mhz') || is_readable($cand . '/gt/gt0/rc6_residency_ms')) {
            $gpuCard = $cand;
            break;
        }
    }

    $rc6Path = $gpuCard ? ($gpuCard . '/gt/gt0/rc6_residency_ms') : null;
    $rc6Start = ($rc6Path && is_readable($rc6Path)) ? $readInt($rc6Path) : null;
    $cpuStart = $readCpuTicks();
    $tsStartMs = hrtime(true) / 1e6;

    $gpuBusyPct = null;
    $cpuBusyPct = null;
    // On initial Staff open (?init=1), take a quick 110ms hardware delta so first reading is immediately live!
    if (isset($_GET['init']) && $_GET['init'] === '1') {
        usleep(110000);
        $tsEndMs = hrtime(true) / 1e6;
        $dtMs = max(1.0, $tsEndMs - $tsStartMs);
        if ($rc6Start !== null) {
            $rc6End = $readInt($rc6Path);
            if ($rc6End !== null && $rc6End >= $rc6Start) {
                $gpuBusyPct = round(max(0.0, min(100.0, 100.0 * (1.0 - (($rc6End - $rc6Start) / $dtMs)))), 1);
                $rc6Start = $rc6End;
                $tsStartMs = $tsEndMs;
            }
        }
        if ($cpuStart !== null) {
            $cpuEnd = $readCpuTicks();
            if ($cpuEnd !== null && $cpuEnd['total'] > $cpuStart['total']) {
                $dTot = $cpuEnd['total'] - $cpuStart['total'];
                $dIdle = $cpuEnd['idle'] - $cpuStart['idle'];
                $cpuBusyPct = round(max(0.0, min(100.0, 100.0 * (1.0 - ($dIdle / $dTot)))), 1);
                $cpuStart = $cpuEnd;
            }
        }
    }

    $gpuActMhz = $gpuCard ? $readInt($gpuCard . '/gt_act_freq_mhz') : null;
    $gpuMaxMhz = $gpuCard ? $readInt($gpuCard . '/gt_max_freq_mhz') : null;
    $gpuMinMhz = $gpuCard ? $readInt($gpuCard . '/gt_min_freq_mhz') : null;

    // Fallback GPU % estimate from active frequency ratio if RC6 counter is absent
    if ($gpuBusyPct === null && $gpuActMhz !== null && $gpuMaxMhz !== null && $gpuMaxMhz > ($gpuMinMhz ?? 0)) {
        $minF = $gpuMinMhz ?? 300;
        $gpuBusyPct = round(max(0.0, min(100.0, (($gpuActMhz - $minF) / max(1, $gpuMaxMhz - $minF)) * 100.0)), 1);
    }

    // Package Temperature (°C): prefer x86_pkg_temp -> coretemp hwmon -> thermal_zone0
    $tempC = null;
    $tempSource = 'pkg';
    foreach (glob('/sys/class/thermal/thermal_zone*') ?: [] as $tz) {
        $type = trim((string)@file_get_contents($tz . '/type'));
        if ($type === 'x86_pkg_temp') {
            $raw = $readInt($tz . '/temp');
            if ($raw !== null && $raw > 0) {
                $tempC = round($raw / 1000.0, 1);
                $tempSource = 'x86_pkg';
                break;
            }
        }
    }
    if ($tempC === null) {
        foreach (glob('/sys/class/hwmon/hwmon*') ?: [] as $hw) {
            if (trim((string)@file_get_contents($hw . '/name')) === 'coretemp') {
                $raw = $readInt($hw . '/temp1_input');
                if ($raw !== null && $raw > 0) {
                    $tempC = round($raw / 1000.0, 1);
                    $tempSource = 'coretemp';
                    break;
                }
            }
        }
    }
    if ($tempC === null) {
        $raw = $readInt('/sys/class/thermal/thermal_zone0/temp');
        if ($raw !== null && $raw > 0) {
            $tempC = round($raw / 1000.0, 1);
            $tempSource = 'acpitz';
        }
    }

    // System RAM (/proc/meminfo)
    $memTotalKb = 0;
    $memAvailKb = 0;
    $meminfo = @file_get_contents('/proc/meminfo');
    if ($meminfo !== false) {
        if (preg_match('/MemTotal:\s+(\d+)\s+kB/', $meminfo, $m)) $memTotalKb = (int)$m[1];
        if (preg_match('/MemAvailable:\s+(\d+)\s+kB/', $meminfo, $m)) $memAvailKb = (int)$m[1];
    }
    $memUsedKb = max(0, $memTotalKb - $memAvailKb);
    $ramTotalGb = $memTotalKb > 0 ? round($memTotalKb / 1048576.0, 2) : 0.0;
    $ramUsedGb  = $memTotalKb > 0 ? round($memUsedKb / 1048576.0, 2) : 0.0;
    $ramPct     = $memTotalKb > 0 ? round(($memUsedKb / $memTotalKb) * 100.0, 1) : 0.0;
    $loadAvg    = function_exists('sys_getloadavg') ? sys_getloadavg() : [0.0];

    echo json_encode([
        'ok'          => true,
        'ts_ms'       => round($tsStartMs, 2),
        'gpu'         => [
            'busy_pct' => $gpuBusyPct,
            'act_mhz'  => $gpuActMhz,
            'max_mhz'  => $gpuMaxMhz,
            'min_mhz'  => $gpuMinMhz,
            'rc6_ms'   => $rc6Start,
        ],
        'temp'        => [
            'celsius'  => $tempC,
            'source'   => $tempSource,
        ],
        'ram'         => [
            'used_gb'  => $ramUsedGb,
            'total_gb' => $ramTotalGb,
            'pct'      => $ramPct,
        ],
        'cpu'         => [
            'busy_pct' => $cpuBusyPct,
            'idle'     => $cpuStart['idle'] ?? null,
            'total'    => $cpuStart['total'] ?? null,
            'load1'    => round((float)($loadAvg[0] ?? 0.0), 2),
        ],
    ], JSON_UNESCAPED_SLASHES);
    exit;
}

const SOART_DAY_SECONDS   = 288.0;    // 4m 48s per in-world day (2.00 active hours = 25-day full loop)
const SOART_CYCLE_DAYS    = 25.0;
const SOART_CYCLE_SECONDS = 7200.0;   // 2.00 active hours per full 25-day story loop

$dataDir = __DIR__ . '/data';
if (!is_dir($dataDir)) {
    @mkdir($dataDir, 0775, true);
}
$dbPath = $dataDir . '/soart.db';

try {
    $pdo = new PDO('sqlite:' . $dbPath, null, null, [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_TIMEOUT            => 5,
    ]);
    $pdo->exec('PRAGMA journal_mode = WAL;');
    $pdo->exec('PRAGMA synchronous = NORMAL;');
    $pdo->exec('PRAGMA foreign_keys = ON;');
    initSchema($pdo);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Database unavailable']);
    exit;
}

/**
 * Create tables idempotently.
 */
function initSchema(PDO $pdo): void {
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS voyage_state (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            cycle_number INTEGER NOT NULL DEFAULT 1,
            cycle_seed TEXT NOT NULL,
            active_seconds REAL NOT NULL DEFAULT 0.0,
            thread_tipped INTEGER NOT NULL DEFAULT 0,
            active_view INTEGER NOT NULL DEFAULT 1,
            active_record INTEGER NOT NULL DEFAULT 0,
            knot_unraveled INTEGER NOT NULL DEFAULT 0,
            submerged INTEGER NOT NULL DEFAULT 0,
            ship_scarring INTEGER NOT NULL DEFAULT 0,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS cycle_cast (
            cycle_number INTEGER PRIMARY KEY,
            vc_first_name TEXT NOT NULL,
            vc_borrowed_role TEXT NOT NULL,
            ports_json TEXT NOT NULL,
            victims_json TEXT NOT NULL,
            crew_json TEXT NOT NULL,
            palette_shift REAL NOT NULL DEFAULT 0.0
        );

        CREATE TABLE IF NOT EXISTS orb_states (
            orb_id TEXT PRIMARY KEY,
            status TEXT NOT NULL DEFAULT 'locked',
            unlocked_at REAL,
            watched_at REAL,
            watch_count INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS diary_entries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            leaf_index INTEGER NOT NULL,
            layer_type TEXT NOT NULL,
            entry_key TEXT UNIQUE NOT NULL,
            content_text TEXT NOT NULL,
            unlocked_at_day REAL NOT NULL
        );

        CREATE TABLE IF NOT EXISTS cycle_telemetry (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            cycle_number INTEGER NOT NULL,
            event_type TEXT NOT NULL,
            active_day REAL NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS schema_meta (
            meta_key TEXT PRIMARY KEY,
            meta_val TEXT NOT NULL
        );
    ");

    // One-time atomic zero-loss migration from 9000s/day (62.5h loop) to 288s/day (2.00h loop).
    // Preserves exact fractional day, cycle_number, watched orbs, and all diary entries!
    $chk = $pdo->prepare("SELECT meta_val FROM schema_meta WHERE meta_key = 'time_scale_288_migrated'");
    $chk->execute();
    if (!$chk->fetch()) {
        $row = $pdo->query("SELECT active_seconds FROM voyage_state WHERE id = 1")->fetch();
        if ($row && (float)$row['active_seconds'] > 0.0) {
            $oldSec = (float)$row['active_seconds'];
            $newSec = min(SOART_CYCLE_SECONDS, $oldSec * (SOART_DAY_SECONDS / 9000.0));
            $upd = $pdo->prepare("UPDATE voyage_state SET active_seconds = ?, updated_at = ? WHERE id = 1");
            $upd->execute([$newSec, gmdate('c')]);
        }
        $ins = $pdo->prepare("INSERT OR REPLACE INTO schema_meta (meta_key, meta_val) VALUES ('time_scale_288_migrated', ?)");
        $ins->execute([gmdate('c')]);
    }
}

/**
 * Deterministic seeded PRNG (xorshift32) for consistent per-cycle procedural cast.
 */
function seededPick(array $pool, int &$seed, array $exclude = []): string {
    $filtered = array_values(array_diff($pool, $exclude));
    if (empty($filtered)) {
        $filtered = $pool;
    }
    $seed ^= ($seed << 13) & 0x7FFFFFFF;
    $seed ^= ($seed >> 17) & 0x7FFFFFFF;
    $seed ^= ($seed << 5) & 0x7FFFFFFF;
    $idx = abs($seed) % count($filtered);
    return $filtered[$idx];
}

/**
 * Generate a rich, canonical procedural cast for a given cycle_number.
 * Guarantees Loop N never reuses Loop N-1's Vice Captain first name, Day 1 victim, or Wake-Up port.
 */
function generateCycleCast(PDO $pdo, int $cycleNumber, string $seedStr): array {
    $prev = null;
    if ($cycleNumber > 1) {
        $st = $pdo->prepare("SELECT * FROM cycle_cast WHERE cycle_number = ?");
        $st->execute([$cycleNumber - 1]);
        $prev = $st->fetch() ?: null;
    }

    $seed = crc32($seedStr . '|soart|' . $cycleNumber) & 0x7FFFFFFF;
    if ($seed === 0) $seed = 1337 + $cycleNumber * 7919;

    // Vice Captain shifting first names — surname is ALWAYS canonical 'Cadryla'
    $vcFirstPool = [
        'Thalen', 'Orin', 'Soren', 'Kaelen', 'Maren', 'Veylan',
        'Caelum', 'Darian', 'Toren', 'Nolan', 'Evander', 'Lucian',
        'Aurel', 'Corvin', 'Bram', 'Ronan', 'Elias', 'Cassian'
    ];
    $prevVcFirst = $prev ? [$prev['vc_first_name']] : [];
    $vcFirst = seededPick($vcFirstPool, $seed, $prevVcFirst);

    $vcRoles = [
        'dockside quartermaster', 'salt-barge navigator', 'quiet harbor pilot',
        'merchant tally-clerk', 'coastal rope-mender', 'ferryman in grey wool'
    ];
    $vcRole = seededPick($vcRoles, $seed, $prev ? [$prev['vc_borrowed_role']] : []);

    // Multi-cultural Zone 1 ports across the 4 coastal stretches (Mediterranean, Caribbean, West African, Asian)
    $wakePorts  = ['Port Solis', 'Vela Cove', 'Kallisto Pier', 'Ochre Bay', 'Santorino Reach', 'Pelagios Quay'];
    $tradePorts = ['Maroon Wharf', 'Bramwell Keys', 'Saffron Jetty', 'Calypso Landing', 'Cinder Market', 'Rumwater Dock'];
    $govPorts   = ['Fort Alabaster', 'Bastion White', 'Citadel Quay', 'Meridian Harbor', 'Warden Pier', 'Crown Breakwater'];
    $edgePorts  = ['Tide-Bell Point', 'Kuroshio Pier', 'Lantern Spit', 'Haze-End Dock', 'Salt-Shrine Jetty', 'Oar-Rest Haven'];
    $shrinePorts= ['Weeping Mangrove', 'Tide-Offer Wharf', 'Bells-of-Silt', 'Low-Water Market', 'Driftwood Shrine', 'Mist-Cliffs Pier'];

    $prevPorts = $prev ? (json_decode($prev['ports_json'], true) ?: []) : [];
    $ports = [
        'wake'   => seededPick($wakePorts, $seed, isset($prevPorts['wake']) ? [$prevPorts['wake']] : []),
        'trade'  => seededPick($tradePorts, $seed, isset($prevPorts['trade']) ? [$prevPorts['trade']] : []),
        'gov'    => seededPick($govPorts, $seed, isset($prevPorts['gov']) ? [$prevPorts['gov']] : []),
        'edge'   => seededPick($edgePorts, $seed, isset($prevPorts['edge']) ? [$prevPorts['edge']] : []),
        'shrine' => seededPick($shrinePorts, $seed, isset($prevPorts['shrine']) ? [$prevPorts['shrine']] : []),
    ];

    // Margin of Names — sacrificed port hosts (name + tiny unforgettable human detail)
    $victimPool = [
        'Tomas — blue wool scarf, hummed while stacking salt crates',
        'Nadia — smelled of cloves, kept a brass coin in her left palm',
        'Henrik — missing two knuckles, laughed softly at the gulls',
        'Amara — braided twine around her wrist, sang to the tide',
        'Joren — cracked spectacles, left a half-eaten fig on the bollard',
        'Mei-Lin — red ribbon on her satchel, counted lanterns aloud',
        'Mateo — whistled an old dockyard tune before falling asleep',
        'Sifa — carved tiny wooden boats while waiting for the ferry',
        'Bastian — oil-stained cuffs, spoke kindly to stray pier dogs',
        'Yara — copper earring, tucked wild rosemary behind her ear',
        'Kofi — chalk dust on his coat, hummed low through the mist',
        'Eleni — silver thimble on her thumb, smelled of warm bread'
    ];
    $prevVictims = $prev ? (json_decode($prev['victims_json'], true) ?: []) : [];
    $victims = [];
    $usedV = $prevVictims ? [$prevVictims[0]] : [];
    for ($i = 0; $i < 5; $i++) {
        $pick = seededPick($victimPool, $seed, $usedV);
        $victims[] = $pick;
        $usedV[] = $pick;
    }

    // Passing mortal crewmen (board in Zone 1, break in Zone 2 or buried in Zone 4)
    $crewPool = [
        'Pip — young runaway from the spice docks, scared of deep water',
        'Ansel — retired net-mender who wanted to see past the horizon once',
        'Tariq — quiet apprentice cartographer sketching clouds',
        'Klara — former lighthouse keeper who swore the stars moved',
        'Oba — carpenter with warm hands and a battered harmonica',
        'Lukas — stowaway who stayed for the music from the Cabin'
    ];
    $prevCrew = $prev ? (json_decode($prev['crew_json'], true) ?: []) : [];
    $crew = [];
    $usedC = $prevCrew ? [$prevCrew[0]] : [];
    for ($i = 0; $i < 3; $i++) {
        $pick = seededPick($crewPool, $seed, $usedC);
        $crew[] = $pick;
        $usedC[] = $pick;
    }

    // Subtle visual shift for Loop 2+ (wake-up pier sails & knot ink weave seed)
    $paletteShift = (($cycleNumber - 1) * 0.37) - floor(($cycleNumber - 1) * 0.37);

    $stmt = $pdo->prepare("
        INSERT OR REPLACE INTO cycle_cast
            (cycle_number, vc_first_name, vc_borrowed_role, ports_json, victims_json, crew_json, palette_shift)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ");
    $stmt->execute([
        $cycleNumber,
        $vcFirst,
        $vcRole,
        json_encode($ports, JSON_UNESCAPED_UNICODE),
        json_encode($victims, JSON_UNESCAPED_UNICODE),
        json_encode($crew, JSON_UNESCAPED_UNICODE),
        $paletteShift,
    ]);

    return [
        'cycle_number'     => $cycleNumber,
        'vc_first_name'    => $vcFirst,
        'vc_surname'       => 'Cadryla',
        'vc_borrowed_role' => $vcRole,
        'ports'            => $ports,
        'victims'          => $victims,
        'crew'             => $crew,
        'palette_shift'    => $paletteShift,
    ];
}

/**
 * Seed initial Day 1 diary opening entries (identical Day 1 nightmare + Loop-specific Margin victim + Knot).
 */
function seedDayOneDiary(PDO $pdo, array $cast): void {
    $wakePort = $cast['ports']['wake'] ?? 'Port Solis';
    $victim0  = $cast['victims'][0] ?? 'Tomas — blue wool scarf, hummed while stacking salt crates';
    $entries  = [
        [
            'leaf_index' => 1,
            'layer_type' => 'drift',
            'entry_key'  => 'day1_dawn',
            'content_text' => "Dawn off {$wakePort}. Woke sweating at the desk. White coat. A blade I have never seen, and the cold sting of Death. The Key still sits warm against my ribs, yet I felt it end. Forward is safer than waiting.",
            'unlocked_at_day' => 0.0,
        ],
        [
            'leaf_index' => 1,
            'layer_type' => 'sketch',
            'entry_key'  => 'sketch_admiral_coat',
            'content_text' => 'admiral_silhouette',
            'unlocked_at_day' => 0.0,
        ],
        [
            'leaf_index' => 1,
            'layer_type' => 'margin',
            'entry_key'  => 'margin_prev_port',
            'content_text' => $victim0,
            'unlocked_at_day' => 0.0,
        ],
        [
            'leaf_index' => 2,
            'layer_type' => 'knot',
            'entry_key'  => 'overwritten_knot',
            'content_text' => ($cast['vc_first_name'] ?? 'Thalen') . ' Cadryla',
            'unlocked_at_day' => 0.0,
        ],
    ];

    $stmt = $pdo->prepare("
        INSERT OR IGNORE INTO diary_entries (leaf_index, layer_type, entry_key, content_text, unlocked_at_day)
        VALUES (?, ?, ?, ?, ?)
    ");
    foreach ($entries as $e) {
        $stmt->execute([$e['leaf_index'], $e['layer_type'], $e['entry_key'], $e['content_text'], $e['unlocked_at_day']]);
    }
}

/**
 * Ensure row id=1 exists and return full hydrated state bundle.
 */
function loadFullSnapshot(PDO $pdo): array {
    $st = $pdo->query("SELECT * FROM voyage_state WHERE id = 1");
    $state = $st->fetch();

    if (!$state) {
        $seed = bin2hex(random_bytes(8));
        $now  = gmdate('c');
        $pdo->prepare("
            INSERT INTO voyage_state
                (id, cycle_number, cycle_seed, active_seconds, thread_tipped, active_view, active_record, knot_unraveled, submerged, ship_scarring, updated_at)
            VALUES (1, 1, ?, 0.0, 0, 1, 0, 0, 0, 0, ?)
        ")->execute([$seed, $now]);
        $cast = generateCycleCast($pdo, 1, $seed);
        seedDayOneDiary($pdo, $cast);
        $pdo->prepare("INSERT INTO cycle_telemetry (cycle_number, event_type, active_day, created_at) VALUES (1, 'voyage_begun', 0.0, ?)")->execute([$now]);
        $state = $pdo->query("SELECT * FROM voyage_state WHERE id = 1")->fetch();
    } else {
        $cst = $pdo->prepare("SELECT * FROM cycle_cast WHERE cycle_number = ?");
        $cst->execute([(int)$state['cycle_number']]);
        $rawCast = $cst->fetch();
        if (!$rawCast) {
            $cast = generateCycleCast($pdo, (int)$state['cycle_number'], (string)$state['cycle_seed']);
        } else {
            $cast = [
                'cycle_number'     => (int)$rawCast['cycle_number'],
                'vc_first_name'    => $rawCast['vc_first_name'],
                'vc_surname'       => 'Cadryla',
                'vc_borrowed_role' => $rawCast['vc_borrowed_role'],
                'ports'            => json_decode($rawCast['ports_json'], true) ?: [],
                'victims'          => json_decode($rawCast['victims_json'], true) ?: [],
                'crew'             => json_decode($rawCast['crew_json'], true) ?: [],
                'palette_shift'    => (float)$rawCast['palette_shift'],
            ];
        }
        // Guarantee Day 1 entries exist
        $cnt = (int)$pdo->query("SELECT COUNT(*) FROM diary_entries")->fetchColumn();
        if ($cnt === 0) {
            seedDayOneDiary($pdo, $cast);
        }
    }

    $activeSec = (float)$state['active_seconds'];
    $day = round($activeSec / SOART_DAY_SECONDS, 4);

    // Self-healing guard: strip any impossible future dev-test orbs/echoes (never touches real sailed progress!)
    $canonicalTriggers = [
        'F01' => 0.34, 'F02' => 0.72, 'F03' => 1.24, 'F04' => 1.58, 'F05' => 1.88,
        'F06' => 2.18, 'F07' => 2.44, 'F08' => 2.68, 'F09' => 2.90, 'F10' => 3.14,
        'F11' => 3.34, 'F12' => 3.55, 'F13' => 3.76, 'F14' => 3.94,
        'I01' => 4.00, 'I02' => 4.04,
        'R01' => 4.65, 'R02' => 5.45, 'S01' => 5.95, 'R03' => 6.45, 'R04' => 7.10,
        'R05' => 7.65, 'S02' => 7.95, 'R06' => 8.35, 'R07' => 8.85, 'R08' => 9.30,
        'R09' => 9.72, 'S03' => 9.96, 'R10' => 10.30, 'R11' => 10.68, 'R12' => 11.05,
        'R13' => 11.42, 'R14' => 11.78, 'S04' => 11.97,
        'E01' => 12.90, 'E02' => 14.10, 'E03' => 15.20, 'E04' => 15.92,
        'F01_WAR' => 16.35, 'F02_GATE' => 17.55, 'F03_DRIFT' => 18.70, 'F04_SEER' => 19.82,
        'F05_DIVE' => 20.60, 'F06_RUINS' => 21.75, 'F07_HALL' => 23.10, 'F08_BLOW' => 24.40, 'F09_WHY' => 24.92,
    ];
    $staleOrbs = [];
    foreach ($pdo->query("SELECT orb_id FROM orb_states")->fetchAll() as $r) {
        $oid = $r['orb_id'];
        if (isset($canonicalTriggers[$oid]) && ($day + 0.02) < $canonicalTriggers[$oid]) {
            $staleOrbs[] = $oid;
        }
    }
    if (!empty($staleOrbs)) {
        $delO = $pdo->prepare("DELETE FROM orb_states WHERE orb_id = ?");
        $delE = $pdo->prepare("DELETE FROM diary_entries WHERE entry_key = ?");
        foreach ($staleOrbs as $oid) {
            $delO->execute([$oid]);
            $delE->execute(["echo_{$oid}"]);
            $delE->execute(["margin_{$oid}"]);
            if ($oid === 'F13') $delE->execute(['sketch_blade']);
            if ($oid === 'F14') $delE->execute(['sketch_lighthouse']);
        }
    }

    $orbs = [];
    foreach ($pdo->query("SELECT orb_id, status, unlocked_at, watched_at, watch_count FROM orb_states")->fetchAll() as $r) {
        $orbs[$r['orb_id']] = [
            'status'      => $r['status'],
            'unlocked_at' => $r['unlocked_at'] !== null ? (float)$r['unlocked_at'] : null,
            'watched_at'  => $r['watched_at'] !== null ? (float)$r['watched_at'] : null,
            'watch_count' => (int)$r['watch_count'],
        ];
    }

    $diary = $pdo->query("SELECT leaf_index, layer_type, entry_key, content_text, unlocked_at_day FROM diary_entries ORDER BY leaf_index ASC, id ASC")->fetchAll();
    foreach ($diary as &$d) {
        $d['leaf_index']      = (int)$d['leaf_index'];
        $d['unlocked_at_day'] = (float)$d['unlocked_at_day'];
    }
    unset($d);

    return [
        'ok' => true,
        'state' => [
            'cycle_number'   => (int)$state['cycle_number'],
            'cycle_seed'     => $state['cycle_seed'],
            'active_seconds' => $activeSec,
            'day'            => $day,
            'thread_tipped'  => ((int)$state['thread_tipped']) === 1,
            'active_view'    => (int)$state['active_view'],
            'active_record'  => (int)$state['active_record'],
            'knot_unraveled' => ((int)$state['knot_unraveled']) === 1,
            'submerged'      => ((int)$state['submerged']) === 1,
            'ship_scarring'  => (int)$state['ship_scarring'],
            'updated_at'     => $state['updated_at'],
        ],
        'cast'  => $cast,
        'orbs'  => $orbs,
        'diary' => $diary,
    ];
}

// ── Route Request ──
$action = (string)($_GET['action'] ?? $_POST['action'] ?? 'state');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($action === 'state') {
    echo json_encode(loadFullSnapshot($pdo), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

$rawBody = file_get_contents('php://input');
$payload = is_string($rawBody) && $rawBody !== '' ? (json_decode($rawBody, true) ?: []) : $_POST;

if ($action === 'sync' && $method === 'POST') {
    $snap  = loadFullSnapshot($pdo);
    $cur   = $snap['state'];
    $now   = gmdate('c');

    $forceDev = !empty($payload['force_dev']);
    $newSec   = isset($payload['active_seconds']) ? (float)$payload['active_seconds'] : $cur['active_seconds'];
    $newSec   = max(0.0, min(SOART_CYCLE_SECONDS, $newSec));
    // Protect against stale tab overwriting forward progress unless dev jump requested
    if (!$forceDev && $newSec < $cur['active_seconds']) {
        $newSec = $cur['active_seconds'];
    }

    $threadTipped  = isset($payload['thread_tipped']) ? ((bool)$payload['thread_tipped'] ? 1 : 0) : ($cur['thread_tipped'] ? 1 : 0);
    $activeView    = isset($payload['active_view']) ? max(1, min(4, (int)$payload['active_view'])) : $cur['active_view'];
    $activeRecord  = isset($payload['active_record']) ? max(0, min(4, (int)$payload['active_record'])) : $cur['active_record'];
    $knotUnraveled = isset($payload['knot_unraveled']) ? ((bool)$payload['knot_unraveled'] ? 1 : 0) : ($cur['knot_unraveled'] ? 1 : 0);
    $submerged     = isset($payload['submerged']) ? ((bool)$payload['submerged'] ? 1 : 0) : ($cur['submerged'] ? 1 : 0);
    $shipScarring  = isset($payload['ship_scarring']) ? max(0, min(2, (int)$payload['ship_scarring'])) : $cur['ship_scarring'];

    $pdo->beginTransaction();
    try {
        $pdo->prepare("
            UPDATE voyage_state
               SET active_seconds = ?,
                   thread_tipped  = ?,
                   active_view    = ?,
                   active_record  = ?,
                   knot_unraveled = ?,
                   submerged      = ?,
                   ship_scarring  = ?,
                   updated_at     = ?
             WHERE id = 1
        ")->execute([$newSec, $threadTipped, $activeView, $activeRecord, $knotUnraveled, $submerged, $shipScarring, $now]);

        // Dev jump rewind cleanup if requested explicitly
        if ($forceDev && !empty($payload['clear_future'])) {
            $curDay = $newSec / SOART_DAY_SECONDS;
            $pdo->prepare("DELETE FROM diary_entries WHERE unlocked_at_day > ?")->execute([$curDay]);
            $pdo->prepare("DELETE FROM orb_states WHERE unlocked_at > ?")->execute([$curDay]);
        }

        // Persist orb unlocks / watches
        if (!empty($payload['orbs']) && is_array($payload['orbs'])) {
            $selOrb = $pdo->prepare("SELECT status, unlocked_at, watched_at, watch_count FROM orb_states WHERE orb_id = ?");
            $upOrb  = $pdo->prepare("
                INSERT INTO orb_states (orb_id, status, unlocked_at, watched_at, watch_count)
                VALUES (?, ?, ?, ?, ?)
                ON CONFLICT(orb_id) DO UPDATE SET
                    status = excluded.status,
                    unlocked_at = COALESCE(orb_states.unlocked_at, excluded.unlocked_at),
                    watched_at = COALESCE(excluded.watched_at, orb_states.watched_at),
                    watch_count = MAX(orb_states.watch_count, excluded.watch_count)
            ");
            foreach ($payload['orbs'] as $orbId => $info) {
                if (!is_string($orbId) || !preg_match('/^[A-Z0-9_-]{2,16}$/', $orbId) || !is_array($info)) {
                    continue;
                }
                $status = in_array($info['status'] ?? '', ['locked', 'pulsing', 'watched'], true) ? $info['status'] : 'pulsing';
                $selOrb->execute([$orbId]);
                $existing = $selOrb->fetch();
                // Never downgrade a watched orb back to pulsing unless dev forced
                if ($existing && $existing['status'] === 'watched' && $status === 'pulsing' && !$forceDev) {
                    $status = 'watched';
                }
                $unlockedAt = isset($info['unlocked_at']) ? (float)$info['unlocked_at'] : ($newSec / SOART_DAY_SECONDS);
                $watchedAt  = isset($info['watched_at']) ? (float)$info['watched_at'] : ($status === 'watched' ? ($newSec / SOART_DAY_SECONDS) : null);
                $watchCount = isset($info['watch_count']) ? (int)$info['watch_count'] : ($status === 'watched' ? 1 : 0);
                $upOrb->execute([$orbId, $status, $unlockedAt, $watchedAt, $watchCount]);
            }
        }

        // Persist diary entries
        if (!empty($payload['diary']) && is_array($payload['diary'])) {
            $insDiary = $pdo->prepare("
                INSERT OR IGNORE INTO diary_entries (leaf_index, layer_type, entry_key, content_text, unlocked_at_day)
                VALUES (?, ?, ?, ?, ?)
            ");
            foreach ($payload['diary'] as $entry) {
                if (!is_array($entry) || empty($entry['entry_key']) || empty($entry['content_text'])) continue;
                $leaf  = max(1, min(14, (int)($entry['leaf_index'] ?? 1)));
                $layer = in_array($entry['layer_type'] ?? '', ['drift', 'margin', 'echo', 'sketch', 'knot'], true) ? $entry['layer_type'] : 'drift';
                $key   = substr((string)$entry['entry_key'], 0, 64);
                $text  = substr((string)$entry['content_text'], 0, 600);
                $uDay  = (float)($entry['unlocked_at_day'] ?? ($newSec / SOART_DAY_SECONDS));
                $insDiary->execute([$leaf, $layer, $key, $text, $uDay]);
            }
        }

        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'Sync failed']);
        exit;
    }

    echo json_encode(loadFullSnapshot($pdo), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

if ($action === 'reset_cycle' && $method === 'POST') {
    $snap    = loadFullSnapshot($pdo);
    $nextNum = ((int)$snap['state']['cycle_number']) + 1;
    $newSeed = bin2hex(random_bytes(8));
    $now     = gmdate('c');

    $pdo->beginTransaction();
    try {
        // Log completion quietly for future SF27 archive
        $pdo->prepare("INSERT INTO cycle_telemetry (cycle_number, event_type, active_day, created_at) VALUES (?, 'cycle_reset', ?, ?)")
            ->execute([(int)$snap['state']['cycle_number'], (float)$snap['state']['day'], $now]);

        // Wipe Orb Shelf AND Cursed Diary 100% clean (the tale that it never resets is a World Government myth)
        $pdo->exec("DELETE FROM orb_states");
        $pdo->exec("DELETE FROM diary_entries");

        $pdo->prepare("
            UPDATE voyage_state
               SET cycle_number   = ?,
                   cycle_seed     = ?,
                   active_seconds = 0.0,
                   thread_tipped  = 0,
                   active_view    = 1,
                   knot_unraveled = 0,
                   submerged      = 0,
                   ship_scarring  = 0,
                   updated_at     = ?
             WHERE id = 1
        ")->execute([$nextNum, $newSeed, $now]);

        $newCast = generateCycleCast($pdo, $nextNum, $newSeed);
        seedDayOneDiary($pdo, $newCast);

        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'Cycle reset failed']);
        exit;
    }

    echo json_encode(loadFullSnapshot($pdo), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/**
 * Explicit "Start From the Beginning" from the Entry Gate:
 * Resets cleanly to Loop 1 • Day 0 (active_view = 1 Cabin) so the user experiences
 * the Opening Prologue ("The Captain's Dream") and fresh voyage from the very start.
 */
if ($action === 'new_voyage' && $method === 'POST') {
    $snap    = loadFullSnapshot($pdo);
    $newSeed = bin2hex(random_bytes(8));
    $now     = gmdate('c');

    $pdo->beginTransaction();
    try {
        $pdo->prepare("INSERT INTO cycle_telemetry (cycle_number, event_type, active_day, created_at) VALUES (?, 'new_voyage', ?, ?)")
            ->execute([(int)$snap['state']['cycle_number'], (float)$snap['state']['day'], $now]);

        $pdo->exec("DELETE FROM orb_states");
        $pdo->exec("DELETE FROM diary_entries");
        $pdo->exec("DELETE FROM cycle_cast");

        $pdo->prepare("
            UPDATE voyage_state
               SET cycle_number   = 1,
                   cycle_seed     = ?,
                   active_seconds = 0.0,
                   thread_tipped  = 0,
                   active_view    = 1,
                   active_record  = 0,
                   knot_unraveled = 0,
                   submerged      = 0,
                   ship_scarring  = 0,
                   updated_at     = ?
             WHERE id = 1
        ")->execute([$newSeed, $now]);

        $newCast = generateCycleCast($pdo, 1, $newSeed);
        seedDayOneDiary($pdo, $newCast);

        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'New voyage reset failed']);
        exit;
    }

    echo json_encode(loadFullSnapshot($pdo), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

http_response_code(400);
echo json_encode(['ok' => false, 'error' => 'Unknown action']);
