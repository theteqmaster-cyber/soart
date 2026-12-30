#!/usr/bin/env python3
"""
generate_narration.py — Complete Offline Old Man Narrator Voice Generator & Studio Mastering Pipeline
for SoarT: The Cursed Voyage (ALL 47 Story Orbs: F01..F14, I01..I02, R01..R14, S01..S04, E01..E04, F01_WAR..F09_WHY).

Uses Microsoft Neural Storytelling Voice (`en-US-ChristopherNeural`, deliberate calm novel pace
`-12%`, warm deep gravitas `-9Hz`) + FFmpeg analog lantern-room mastering (`-16 LUFS`).
Existing `.mp3` files on disk are preserved untouched and measured cleanly via `ffprobe`.
"""

import asyncio
import json
import os
import re
import subprocess
import tempfile
import edge_tts

LORE_JS = "/var/www/html/soart/assets/js/lore_data.js"
OUT_DIR = "/var/www/html/soart/assets/audio/narration"
VOICE = "en-US-ChristopherNeural"
RATE = "-12%"
PITCH = "-9Hz"

TARGET_ORBS = [
    # Act I: Forward Circle + Interlude (16)
    "F01", "F02", "F03", "F04", "F05", "F06", "F07", "F08",
    "F09", "F10", "F11", "F12", "F13", "F14", "I01", "I02",
    # Act II: Reverse Circle + 4 Old Man History Shards (18)
    "R01", "R02", "S01", "R03", "R04", "R05", "S02",
    "R06", "R07", "R08", "R09", "S03",
    "R10", "R11", "R12", "R13", "R14", "S04",
    # Act III: The Erased Sea to The End (4)
    "E01", "E02", "E03", "E04",
    # Act IV: Battle of The End, Beyond The End & Sunken Kingdom Climax (9)
    "F01_WAR", "F02_ID", "F03_GATE", "F04_SEER", "F05_DIVE",
    "F06_HOME", "F07_HALL", "F08_BLOW", "F09_WHY",
]


def extract_orb_frames():
    txt = open(LORE_JS, encoding="utf-8").read()
    result = {}
    for m in re.finditer(r"id:\s*'([A-Z0-9_]+)'[\s\S]*?frames:\s*\[([\s\S]*?)\]", txt):
        oid = m.group(1)
        if oid not in TARGET_ORBS:
            continue
        caps = re.findall(r"caption:\s*'([^']*)'", m.group(2))
        result[oid] = caps
    return result


def clean_for_speech(text: str) -> str:
    """Resolve lore template placeholders and stylized names for natural neural storytelling."""
    s = text.strip()
    # Replace dynamic cycle placeholders cleanly so no curly braces are ever spoken aloud!
    replacements = {
        "{{shrinePort}}": "the shrine port",
        "{{tradePort}}": "the trade port",
        "{{wakePort}}": "the wake-up coast",
        "{{govPort}}": "the white citadel port",
        "{{edgePort}}": "the border port",
        "{{victim1Name}}": "the fallen dockhand",
        "{{victim2Name}}": "the missing sailor",
        "{{crew0Name}}": "the young deckhand",
        "{{vcFull}}": "Cadryla",
        "{{vcFirst}}": "the Vice Captain",
        "Carybrl": "Carey-brill",
        "CARYBRL": "Carey-brill",
        "Thalori": "Tha-lore-ee",
        "Cadryla": "Cah-dry-lah",
        "Wanderyl": "Wander-ill",
        "SoarT": "Sort",
        "Vereth": "Vair-eth",
        "—": ", ",
        "“": '"',
        "”": '"',
        "’": "'",
    }
    for k, v in replacements.items():
        s = s.replace(k, v)
    s = re.sub(r"\{\{[^}]+\}\}", "", s)
    s = re.sub(r"\s+", " ", s)
    return s


def ffprobe_duration(path: str) -> float:
    out = subprocess.check_output([
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        path,
    ], text=True).strip()
    return float(out)


def master_clip(raw_mp3: str, final_mp3: str):
    af = (
        "highpass=f=70,"
        "equalizer=f=135:width_type=h:width=95:g=3.2,"
        "equalizer=f=3200:width_type=h:width=1400:g=-1.6,"
        "lowpass=f=9600,"
        "aecho=0.82:0.88:20:0.10,"
        "loudnorm=I=-16:TP=-1.5:LRA=11"
    )
    subprocess.run([
        "ffmpeg", "-y", "-loglevel", "error",
        "-i", raw_mp3,
        "-af", af,
        "-ac", "1", "-ar", "44100", "-b:a", "96k",
        final_mp3,
    ], check=True)


async def synth_one(text: str, out_mp3: str, tmpdir: str, sem: asyncio.Semaphore):
    if os.path.isfile(out_mp3) and os.path.getsize(out_mp3) > 1024:
        return ffprobe_duration(out_mp3)
    async with sem:
        raw_path = os.path.join(tmpdir, os.path.basename(out_mp3) + ".raw.mp3")
        last_err = None
        for attempt in range(3):
            try:
                comm = edge_tts.Communicate(
                    text=clean_for_speech(text),
                    voice=VOICE,
                    rate=RATE,
                    pitch=PITCH,
                )
                await comm.save(raw_path)
                master_clip(raw_path, out_mp3)
                if os.path.exists(raw_path):
                    os.remove(raw_path)
                return ffprobe_duration(out_mp3)
            except Exception as e:
                last_err = e
                await asyncio.sleep(1.2 * (attempt + 1))
        raise RuntimeError(f"Failed to synthesize {out_mp3}: {last_err}")


async def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    frames_map = extract_orb_frames()
    missing = [o for o in TARGET_ORBS if o not in frames_map]
    if missing:
        raise RuntimeError(f"Missing target orbs in lore_data.js: {missing}")

    sem = asyncio.Semaphore(5)
    tasks = []
    job_meta = []
    to_synth = 0

    with tempfile.TemporaryDirectory() as tmpdir:
        for oid in TARGET_ORBS:
            for idx, cap in enumerate(frames_map[oid]):
                if not cap.strip():
                    continue
                fname = f"{oid}_{idx:02d}.mp3"
                fpath = os.path.join(OUT_DIR, fname)
                if not (os.path.isfile(fpath) and os.path.getsize(fpath) > 1024):
                    to_synth += 1
                job_meta.append((oid, idx, fname, fpath, cap))
                tasks.append(synth_one(cap, fpath, tmpdir, sem))

        print(f"Total clips: {len(tasks)} | Reusing cached: {len(tasks)-to_synth} | Synthesizing new: {to_synth}")
        durations = await asyncio.gather(*tasks)

    dur_lookup = {}
    for (oid, idx, fname, _, _), dur in zip(job_meta, durations):
        dur_lookup[(oid, idx)] = (fname, dur)

    manifest = {
        "voice": VOICE,
        "rate": RATE,
        "pitch": PITCH,
        "orbs": {},
    }

    for oid in TARGET_ORBS:
        caps = frames_map[oid]
        cursor = 0.8
        frame_timings = []
        for idx, cap in enumerate(caps):
            if not cap.strip():
                lead_silence = 5.0
                frame_timings.append({
                    "frameIdx": idx,
                    "file": None,
                    "startSec": round(cursor, 3),
                    "endSec": round(cursor + lead_silence, 3),
                    "durationSec": lead_silence,
                })
                cursor += lead_silence
            else:
                fname, dur = dur_lookup[(oid, idx)]
                start_s = cursor
                end_s = start_s + dur
                frame_timings.append({
                    "frameIdx": idx,
                    "file": fname,
                    "startSec": round(start_s, 3),
                    "endSec": round(end_s, 3),
                    "durationSec": round(dur, 3),
                })
                breath = 0.85 if oid in ("I02", "S01", "S02", "S03", "S04", "E04", "F09_WHY") else 0.72
                cursor = end_s + breath

        total_dur = round(cursor + 1.15, 3)
        for ft in frame_timings:
            ft["startFrac"] = round(ft["startSec"] / total_dur, 4)
            ft["endFrac"] = round(ft["endSec"] / total_dur, 4)

        manifest["orbs"][oid] = {
            "totalDuration": total_dur,
            "frames": frame_timings,
        }

    manifest_path = os.path.join(OUT_DIR, "manifest.json")
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)

    total_bytes = sum(
        os.path.getsize(os.path.join(OUT_DIR, fn))
        for fn in os.listdir(OUT_DIR) if fn.endswith(".mp3")
    )
    print(f"DONE! {len(TARGET_ORBS)} orbs voiced ({len(job_meta)} total clips, {total_bytes/1024/1024:.2f} MB) + manifest.json")


if __name__ == "__main__":
    asyncio.run(main())
