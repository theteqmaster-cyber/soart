#!/usr/bin/env python3
"""
generate_narration.py — Offline Old Man Narrator Voice Generator & Studio Mastering Pipeline
for SoarT: The Cursed Voyage (All 16 Forward & Interlude Orb Events: F01..F14, I01, I02).

Uses Microsoft Neural Storytelling Voice (`en-US-ChristopherNeural`, deliberate calm novel pace
`-12%`, warm deep gravitas `-9Hz`) + FFmpeg analog lantern-room mastering (low-mid warmth,
gentle de-harshing, smooth high-end analog roll-off, subtle intimate room reflection, `-16 LUFS`
normalization) saved 100% OFFLINE as lightweight `.mp3` clips + exact `manifest.json` timing!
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
    "F01", "F02", "F03", "F04", "F05", "F06", "F07", "F08",
    "F09", "F10", "F11", "F12", "F13", "F14", "I01", "I02",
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
    # Make literary dashes & ship/clan names pronounce super naturally for the neural storyteller!
    s = text.strip()
    s = s.replace("Carybrl", "Carey-brill")
    s = s.replace("Thalori", "Tha-lore-ee")
    s = s.replace("Cadryla", "Cah-dry-lah")
    s = s.replace("Wanderyl", "Wander-ill")
    s = s.replace("—", ", ")
    s = s.replace("“", '"').replace("”", '"').replace("’", "'")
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
    # Warm weathered Old Man lantern-side studio mastering chain (natural, intimate, zero robotic harshness!)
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
    async with sem:
        raw_path = os.path.join(tmpdir, os.path.basename(out_mp3) + ".raw.mp3")
        comm = edge_tts.Communicate(text=clean_for_speech(text), voice=VOICE, rate=RATE, pitch=PITCH)
        await comm.save(raw_path)
        master_clip(raw_path, out_mp3)
        os.remove(raw_path)
        return ffprobe_duration(out_mp3)


async def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    frames_map = extract_orb_frames()
    missing = [o for o in TARGET_ORBS if o not in frames_map]
    if missing:
        raise RuntimeError(f"Missing target orbs in lore_data.js: {missing}")

    sem = asyncio.Semaphore(4)
    tasks = []
    job_meta = []

    with tempfile.TemporaryDirectory() as tmpdir:
        for oid in TARGET_ORBS:
            for idx, cap in enumerate(frames_map[oid]):
                if not cap.strip():
                    continue
                fname = f"{oid}_{idx:02d}.mp3"
                fpath = os.path.join(OUT_DIR, fname)
                job_meta.append((oid, idx, fname, fpath, cap))
                tasks.append(synth_one(cap, fpath, tmpdir, sem))

        print(f"Generating & mastering {len(tasks)} Old Man Narrator clips ({VOICE}, {RATE}, {PITCH})...")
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
        # Lead-in pause: gentle 0.8s atmospheric open (or eerie 4.8s pure silence for I01 stair descent!)
        cursor = 0.8
        frame_timings = []
        for idx, cap in enumerate(caps):
            if not cap.strip():
                # I01 Opening Silence Beat (pure atmospheric stair descent before voice enters!)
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
                # Natural storyteller breath pause between beats
                breath = 0.85 if oid == "I02" else 0.72
                cursor = end_s + breath

        # Quiet dramatic hold at the very end so final shot breathes before letterbox closes!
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
    print(f"DONE! Saved {len(job_meta)} mastered offline .mp3 clips ({total_bytes/1024/1024:.2f} MB) + manifest.json")
    for oid in TARGET_ORBS:
        o = manifest["orbs"][oid]
        print(f"  {oid}: {o['totalDuration']:.1f}s ({len(o['frames'])} beats)")


if __name__ == "__main__":
    asyncio.run(main())
