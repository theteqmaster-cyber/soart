<?php
/**
 * /soart/studio_api.php — Standalone 3D Asset Studio Scanner, Game Matcher & Live Override API
 *
 * Strictly scoped to /soart/assets/models/ (manifest.json, overrides.json, *.glb)
 * and read-only scans of /soart/assets/js/*.js & /soart/blender_scripts/*.py.
 * NEVER touches /soart/data/soart.db!
 */
require_once('/var/www/html/ci_guard.php');
if (session_status() === PHP_SESSION_ACTIVE) {
    session_write_close();
}

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

$soartDir    = __DIR__;
$modelsDir   = $soartDir . '/assets/models';
$jsDir       = $soartDir . '/assets/js';
$blenderDir  = $soartDir . '/blender_scripts';
$manifestPath  = $modelsDir . '/manifest.json';
$overridesPath = $modelsDir . '/overrides.json';

function readJsonFile(string $path, array $default = []): array {
    if (!is_readable($path)) return $default;
    $raw = @file_get_contents($path);
    if ($raw === false || trim($raw) === '') return $default;
    $dec = json_decode($raw, true);
    return is_array($dec) ? $dec : $default;
}

function writeJsonFile(string $path, array $data): bool {
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . "\n";
    return @file_put_contents($path, $json, LOCK_EX) !== false;
}

function classifyCategory(string $filename): string {
    if (str_starts_with($filename, 'carybrl_') || str_starts_with($filename, 'ship_')) return 'Ships';
    if (str_starts_with($filename, 'relic_')) return 'Cabin Relics';
    if (str_starts_with($filename, 'char_')) return 'Characters';
    if (str_starts_with($filename, 'npc_')) return 'NPC Packs';
    if (str_starts_with($filename, 'buildings_')) return 'Building Packs';
    if (str_starts_with($filename, 'landmark_')) return 'Landmarks';
    if (str_starts_with($filename, 'coast_')) return 'Coastline';
    if (str_starts_with($filename, 'wildlife_') || str_starts_with($filename, 'creature_')) return 'Creatures & Wildlife';
    return 'Props & Scenes';
}

function scanBlenderSources(string $blenderDir): array {
    $map = [];
    foreach (glob($blenderDir . '/*.py') ?: [] as $py) {
        $base = basename($py);
        $src = @file_get_contents($py);
        if ($src === false) continue;
        if (preg_match_all('/export_glb\(\s*["\']([a-zA-Z0-9_]+\.glb)["\']\s*\)/', $src, $m)) {
            foreach ($m[1] as $glb) {
                $map[$glb] = $base;
            }
        }
    }
    return $map;
}

function scanJsUsage(string $jsDir): array {
    $usage = []; // glb => ['files' => set, 'subModels' => set]
    foreach (glob($jsDir . '/*.js') ?: [] as $js) {
        $base = basename($js);
        if ($base === 'model_loader.js') continue;
        $src = @file_get_contents($js);
        if ($src === false) continue;

        if (preg_match_all('/["\']([a-zA-Z0-9_]+\.glb)["\']/', $src, $m)) {
            foreach (array_unique($m[1]) as $glb) {
                if (!isset($usage[$glb])) $usage[$glb] = ['files' => [], 'subModels' => []];
                $usage[$glb]['files'][$base] = true;
            }
        }
        // Also capture loadSubModel('pack.glb', 'Sub_Root') / _spawnSub('pack.glb', 'Sub_Root') / { file, sub } pairs!
        if (preg_match_all('/(?:loadSubModel|_spawnSub)\(\s*["\']([a-zA-Z0-9_]+\.glb)["\']\s*,\s*["\']([a-zA-Z0-9_]+)["\']/', $src, $sm, PREG_SET_ORDER)) {
            foreach ($sm as $row) {
                $glb = $row[1];
                $sub = $row[2];
                if (!isset($usage[$glb])) $usage[$glb] = ['files' => [], 'subModels' => []];
                $usage[$glb]['files'][$base] = true;
                $usage[$glb]['subModels'][$sub] = true;
            }
        }
        if (preg_match_all('/file:\s*["\']([a-zA-Z0-9_]+\.glb)["\']\s*,\s*sub:\s*["\']([a-zA-Z0-9_]+)["\']/', $src, $bm, PREG_SET_ORDER)) {
            foreach ($bm as $row) {
                $glb = $row[1];
                $sub = $row[2];
                if (!isset($usage[$glb])) $usage[$glb] = ['files' => [], 'subModels' => []];
                $usage[$glb]['files'][$base] = true;
                $usage[$glb]['subModels'][$sub] = true;
            }
        }
    }
    $out = [];
    foreach ($usage as $glb => $info) {
        $files = array_keys($info['files']);
        sort($files);
        $subs = array_keys($info['subModels']);
        sort($subs);
        $out[$glb] = ['files' => $files, 'subModels' => $subs];
    }
    return $out;
}

function buildScanPayload(
    string $modelsDir,
    string $jsDir,
    string $blenderDir,
    string $manifestPath,
    string $overridesPath,
    bool $persistHashes = true
): array {
    $manifest  = readJsonFile($manifestPath, ['version' => 1, 'overrides_rev' => 1, 'hashes' => [], 'reviews' => []]);
    $overrides = readJsonFile($overridesPath, ['version' => 1, 'models' => []]);
    if (!isset($manifest['hashes']) || !is_array($manifest['hashes'])) $manifest['hashes'] = [];
    if (!isset($manifest['reviews']) || !is_array($manifest['reviews'])) $manifest['reviews'] = [];
    if (!isset($overrides['models']) || !is_array($overrides['models'])) $overrides['models'] = [];

    $jsUsage   = scanJsUsage($jsDir);
    $blenderBy = scanBlenderSources($blenderDir);

    $diskFiles = [];
    foreach (glob($modelsDir . '/*.glb') ?: [] as $path) {
        $diskFiles[basename($path)] = $path;
    }
    ksort($diskFiles);

    $allNames = array_unique(array_merge(array_keys($diskFiles), array_keys($jsUsage)));
    sort($allNames);

    $hashesChanged = false;
    $models = [];
    $counts = ['total' => 0, 'plugged' => 0, 'edited' => 0, 'staged' => 0, 'missing' => 0, 'with_overrides' => 0];

    foreach ($allNames as $name) {
        $onDisk = isset($diskFiles[$name]);
        $usedInfo = $jsUsage[$name] ?? ['files' => [], 'subModels' => []];
        $isPlugged = count($usedInfo['files']) > 0;

        $sizeKb = 0.0;
        $mtime  = 0;
        $hash   = null;
        if ($onDisk) {
            $p = $diskFiles[$name];
            $sizeKb = round(((int)@filesize($p)) / 1024.0, 1);
            $mtime  = (int)@filemtime($p);
            $sha    = @sha1_file($p);
            $hash   = is_string($sha) ? substr($sha, 0, 10) : (string)$mtime;
            if (($manifest['hashes'][$name] ?? null) !== $hash) {
                $manifest['hashes'][$name] = $hash;
                $hashesChanged = true;
            }
        }

        // Check active overrides (either main model or any sub-model key `name#sub`)
        $activeOverrideKeys = [];
        foreach ($overrides['models'] as $oKey => $oVal) {
            if ($oKey === $name || str_starts_with($oKey, $name . '#')) {
                $activeOverrideKeys[] = $oKey;
            }
        }
        $hasOverride = count($activeOverrideKeys) > 0;
        if ($hasOverride) $counts['with_overrides']++;

        $rev = $manifest['reviews'][$name] ?? [];
        $approvedHash = $rev['approved_hash'] ?? null;
        $reviewStatus = $rev['status'] ?? 'approved';
        $note         = (string)($rev['note'] ?? '');
        $hashDirty    = $onDisk && $approvedHash !== null && $approvedHash !== $hash;
        $untrackedNew = $onDisk && $approvedHash === null;

        // Compute clear Matcher State
        if (!$onDisk) {
            $matchState = 'missing';
        } elseif (!$isPlugged) {
            $matchState = 'staged';
        } elseif ($hashDirty || $untrackedNew || $hasOverride || $reviewStatus === 'needs_tweak' || $reviewStatus === 'draft') {
            $matchState = 'edited';
        } else {
            $matchState = 'plugged';
        }

        $counts['total']++;
        $counts[$matchState]++;

        $models[] = [
            'name'           => $name,
            'category'       => classifyCategory($name),
            'on_disk'        => $onDisk,
            'plugged_in'     => $isPlugged,
            'match_state'    => $matchState,
            'size_kb'        => $sizeKb,
            'mtime'          => $mtime,
            'mtime_iso'      => $mtime > 0 ? gmdate('Y-m-d H:i', $mtime) . ' UTC' : null,
            'hash'           => $hash,
            'approved_hash'  => $approvedHash,
            'hash_changed'   => $hashDirty,
            'unreviewed_new' => $untrackedNew,
            'review_status'  => $reviewStatus,
            'note'           => $note,
            'used_in'        => $usedInfo['files'],
            'sub_models'     => $usedInfo['subModels'],
            'blender_script' => $blenderBy[$name] ?? null,
            'has_override'   => $hasOverride,
            'override_keys'  => $activeOverrideKeys,
        ];
    }

    if ($persistHashes && $hashesChanged) {
        $manifest['updated_at'] = gmdate('c');
        writeJsonFile($manifestPath, $manifest);
    }

    return [
        'ok'            => true,
        'overrides_rev' => (int)($manifest['overrides_rev'] ?? 1),
        'counts'        => $counts,
        'models'        => $models,
        'overrides'     => $overrides['models'],
    ];
}

function isValidOverrideKey(string $key): bool {
    return (bool)preg_match('/^[a-zA-Z0-9_]+\.glb(#[a-zA-Z0-9_]+)?$/', $key);
}

$action = (string)($_GET['action'] ?? $_POST['action'] ?? 'scan');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($action === 'scan') {
    echo json_encode(
        buildScanPayload($modelsDir, $jsDir, $blenderDir, $manifestPath, $overridesPath, true),
        JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE
    );
    exit;
}

$rawBody = file_get_contents('php://input');
$payload = is_string($rawBody) && $rawBody !== '' ? (json_decode($rawBody, true) ?: []) : $_POST;

if ($action === 'save_override' && $method === 'POST') {
    $key = (string)($payload['key'] ?? '');
    if (!isValidOverrideKey($key)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Invalid model key']);
        exit;
    }
    $ov = $payload['override'] ?? null;
    if (!is_array($ov)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Invalid override payload']);
        exit;
    }

    $clean = [
        'scale'       => isset($ov['scale']) ? max(0.1, min(5.0, round((float)$ov['scale'], 4))) : 1.0,
        'yOffset'     => isset($ov['yOffset']) ? max(-10.0, min(10.0, round((float)$ov['yOffset'], 4))) : 0.0,
        'yawDeg'      => isset($ov['yawDeg']) ? max(-180.0, min(180.0, round((float)$ov['yawDeg'], 2))) : 0.0,
        'flatShading' => isset($ov['flatShading']) ? (bool)$ov['flatShading'] : true,
        'materials'   => [],
        'updated_at'  => gmdate('c'),
    ];

    if (!empty($ov['materials']) && is_array($ov['materials'])) {
        foreach ($ov['materials'] as $matName => $props) {
            if (!is_string($matName) || $matName === '' || !is_array($props)) continue;
            $safeName = substr(preg_replace('/[^a-zA-Z0-9_.\- ]/', '', $matName), 0, 80);
            if ($safeName === '') continue;
            $mClean = [];
            if (isset($props['color']) && preg_match('/^#[0-9a-fA-F]{6}$/', (string)$props['color'])) {
                $mClean['color'] = strtolower((string)$props['color']);
            }
            if (isset($props['emissive']) && preg_match('/^#[0-9a-fA-F]{6}$/', (string)$props['emissive'])) {
                $mClean['emissive'] = strtolower((string)$props['emissive']);
            }
            if (isset($props['emissiveIntensity']) && is_numeric($props['emissiveIntensity'])) {
                $mClean['emissiveIntensity'] = max(0.0, min(10.0, round((float)$props['emissiveIntensity'], 3)));
            }
            if (isset($props['roughness']) && is_numeric($props['roughness'])) {
                $mClean['roughness'] = max(0.0, min(1.0, round((float)$props['roughness'], 3)));
            }
            if (isset($props['metalness']) && is_numeric($props['metalness'])) {
                $mClean['metalness'] = max(0.0, min(1.0, round((float)$props['metalness'], 3)));
            }
            if (!empty($mClean)) {
                $clean['materials'][$safeName] = $mClean;
            }
        }
    }

    $overrides = readJsonFile($overridesPath, ['version' => 1, 'models' => []]);
    if (!isset($overrides['models']) || !is_array($overrides['models'])) $overrides['models'] = [];
    $overrides['models'][$key] = $clean;
    $overrides['updated_at'] = gmdate('c');

    if (!writeJsonFile($overridesPath, $overrides)) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'Could not write overrides.json — check file permissions']);
        exit;
    }

    $manifest = readJsonFile($manifestPath, ['version' => 1, 'overrides_rev' => 1, 'hashes' => [], 'reviews' => []]);
    $manifest['overrides_rev'] = ((int)($manifest['overrides_rev'] ?? 1)) + 1;
    $manifest['updated_at'] = gmdate('c');
    writeJsonFile($manifestPath, $manifest);

    echo json_encode(
        buildScanPayload($modelsDir, $jsDir, $blenderDir, $manifestPath, $overridesPath, false),
        JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE
    );
    exit;
}

if ($action === 'reset_override' && $method === 'POST') {
    $key = (string)($payload['key'] ?? '');
    if (!isValidOverrideKey($key)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Invalid model key']);
        exit;
    }
    $overrides = readJsonFile($overridesPath, ['version' => 1, 'models' => []]);
    if (isset($overrides['models'][$key])) {
        unset($overrides['models'][$key]);
        $overrides['updated_at'] = gmdate('c');
        if (!writeJsonFile($overridesPath, $overrides)) {
            http_response_code(500);
            echo json_encode(['ok' => false, 'error' => 'Could not update overrides.json']);
            exit;
        }
        $manifest = readJsonFile($manifestPath, ['version' => 1, 'overrides_rev' => 1, 'hashes' => [], 'reviews' => []]);
        $manifest['overrides_rev'] = ((int)($manifest['overrides_rev'] ?? 1)) + 1;
        $manifest['updated_at'] = gmdate('c');
        writeJsonFile($manifestPath, $manifest);
    }

    echo json_encode(
        buildScanPayload($modelsDir, $jsDir, $blenderDir, $manifestPath, $overridesPath, false),
        JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE
    );
    exit;
}

if ($action === 'set_review' && $method === 'POST') {
    $name = (string)($payload['name'] ?? '');
    if (!preg_match('/^[a-zA-Z0-9_]+\.glb$/', $name)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Invalid filename']);
        exit;
    }
    $status = in_array($payload['status'] ?? '', ['approved', 'needs_tweak', 'draft'], true)
        ? (string)$payload['status']
        : 'approved';
    $note = substr(trim((string)($payload['note'] ?? '')), 0, 320);

    $manifest = readJsonFile($manifestPath, ['version' => 1, 'overrides_rev' => 1, 'hashes' => [], 'reviews' => []]);
    if (!isset($manifest['reviews']) || !is_array($manifest['reviews'])) $manifest['reviews'] = [];

    $diskPath = $modelsDir . '/' . $name;
    $curHash = is_readable($diskPath) ? substr((string)@sha1_file($diskPath), 0, 10) : null;
    $prevApproved = $manifest['reviews'][$name]['approved_hash'] ?? null;

    $manifest['reviews'][$name] = [
        'status'        => $status,
        'note'          => $note,
        'approved_hash' => $status === 'approved' ? ($curHash ?? $prevApproved) : $prevApproved,
        'updated_at'    => gmdate('c'),
    ];
    if ($curHash !== null) {
        $manifest['hashes'][$name] = $curHash;
    }
    $manifest['updated_at'] = gmdate('c');

    if (!writeJsonFile($manifestPath, $manifest)) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'Could not write manifest.json']);
        exit;
    }

    echo json_encode(
        buildScanPayload($modelsDir, $jsDir, $blenderDir, $manifestPath, $overridesPath, false),
        JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE
    );
    exit;
}

if ($action === 'approve_all' && $method === 'POST') {
    $manifest = readJsonFile($manifestPath, ['version' => 1, 'overrides_rev' => 1, 'hashes' => [], 'reviews' => []]);
    if (!isset($manifest['reviews']) || !is_array($manifest['reviews'])) $manifest['reviews'] = [];
    if (!isset($manifest['hashes']) || !is_array($manifest['hashes'])) $manifest['hashes'] = [];

    foreach (glob($modelsDir . '/*.glb') ?: [] as $path) {
        $name = basename($path);
        $hash = substr((string)@sha1_file($path), 0, 10);
        $manifest['hashes'][$name] = $hash;
        $prevNote = (string)($manifest['reviews'][$name]['note'] ?? '');
        $manifest['reviews'][$name] = [
            'status'        => 'approved',
            'note'          => $prevNote,
            'approved_hash' => $hash,
            'updated_at'    => gmdate('c'),
        ];
    }
    $manifest['updated_at'] = gmdate('c');
    if (!writeJsonFile($manifestPath, $manifest)) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'Could not write manifest.json']);
        exit;
    }

    echo json_encode(
        buildScanPayload($modelsDir, $jsDir, $blenderDir, $manifestPath, $overridesPath, false),
        JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE
    );
    exit;
}

http_response_code(400);
echo json_encode(['ok' => false, 'error' => 'Unknown action']);
