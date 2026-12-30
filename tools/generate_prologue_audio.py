#!/usr/bin/env python3
"""
generate_prologue_audio.py — Synthesizes & Masters:
  1. All 7 Old Man Narrator clips for the Opening Prologue (`P00_DREAM_00.mp3`..`P00_DREAM_06.mp3`)
     using the canonical `en-US-ChristopherNeural` (-12%, -9Hz) + lantern-room EQ (-16 LUFS),
     and registers `P00_DREAM` inside `/var/www/html/soart/assets/audio/narration/manifest.json`.
  2. Bespoke 3-Movement Offline Orchestral Instrumental Score (`/var/www/html/soart/assets/audio/prologue_score.mp3`)
     mathematically locked to the exact measured timestamps of all 7 narrated beats:
       - Movement I  (Beats 0..2): Dark heartbeat, bowed cello drone, cold steel shimmer, blade strike impact
       - Movement II (Beats 3..4): Blinding Dawn D-major harp/felt-piano arpeggio bloom & gentle harbor swell
       - Movement III(Beats 5..6): Emotional solo maritime cello & piano motif + warm harbor bell fade-out
"""

import asyncio
import json
import math
import os
import subprocess
import tempfile
import wave
import numpy as np
import edge_tts

OUT_NARR = "/var/www/html/soart/assets/audio/narration"
OUT_SCORE = "/var/www/html/soart/assets/audio/prologue_score.mp3"
MANIFEST_PATH = os.path.join(OUT_NARR, "manifest.json")

VOICE = "en-US-ChristopherNeural"
RATE = "-12%"
PITCH = "-9Hz"

PROLOGUE_BEATS = [
    (
        "For centuries, he believed Death could never touch him—not while the stolen Key of SoarT burned against his ribs.",
        0.95,
    ),
    (
        "Then came the dream. Always the same cold stone. Always a towering white coat with no face beneath the collar.",
        0.95,
    ),
    (
        "An unfamiliar half-forged blade… and for the first time in an ageless life, the cold, unmistakable sting of Death.",
        1.75,  # Deliberate dramatic breath + fatal strike flash before blinding dawn cut!
    ),
    (
        "Dawn breaks over {{wakePort}}—turquoise swells, crying gulls, and warm sun across peaceful stone roofs.",
        0.95,
    ),
    (
        "Inside the Carybrl’s warm cabin, the Captain jolts upright in cold sweat—remembering no war, no faces, only the quiet certainty that Death has found his trail.",
        0.95,
    ),
    (
        "Refusing to wait in port for the dream to return, he logs Day One—setting sail beside his loyal Vice Captain toward the rumored End of the Sea, hoping the Guardian holds answers.",
        1.05,
    ),
    (
        "Sail quietly. Listen to the records. Read the margins… and remember what the sea tries to make you forget.",
        2.40,  # Graceful title-card resolve + letterbox open straight into View 1 Cabin!
    ),
]


def clean_for_speech(text: str) -> str:
    rep = {
        "{{wakePort}}": "the wake-up coast",
        "Carybrl": "Carey-brill",
        "SoarT": "Sort",
        "—": ", ",
        "…": "... ",
        "’": "'",
    }
    s = text.strip()
    for k, v in rep.items():
        s = s.replace(k, v)
    return s


def ffprobe_duration(path: str) -> float:
    out = subprocess.check_output([
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        path,
    ], text=True).strip()
    return float(out)


def master_voice(raw_mp3: str, final_mp3: str):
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
        "-i", raw_mp3, "-af", af,
        "-ac", "1", "-ar", "44100", "-b:a", "96k",
        final_mp3,
    ], check=True)


async def synth_all_voice():
    os.makedirs(OUT_NARR, exist_ok=True)
    durs = []
    with tempfile.TemporaryDirectory() as tmpdir:
        for idx, (cap, _) in enumerate(PROLOGUE_BEATS):
            fname = f"P00_DREAM_{idx:02d}.mp3"
            fpath = os.path.join(OUT_NARR, fname)
            if os.path.isfile(fpath) and os.path.getsize(fpath) > 2048:
                dur = ffprobe_duration(fpath)
                durs.append((fname, dur))
                print(f"  Cached {fname}: {dur:.2f}s")
                continue
            raw_path = os.path.join(tmpdir, f"raw_{idx}.mp3")
            last_err = None
            for attempt in range(5):
                try:
                    comm = edge_tts.Communicate(text=clean_for_speech(cap), voice=VOICE, rate=RATE, pitch=PITCH)
                    await comm.save(raw_path)
                    master_voice(raw_path, fpath)
                    if os.path.exists(raw_path):
                        os.remove(raw_path)
                    dur = ffprobe_duration(fpath)
                    durs.append((fname, dur))
                    print(f"  Voiced {fname}: {dur:.2f}s")
                    last_err = None
                    break
                except Exception as e:
                    last_err = e
                    await asyncio.sleep(1.5 * (attempt + 1))
            if last_err is not None:
                raise RuntimeError(f"Failed {fname}: {last_err}")
    return durs


# ── ORCHESTRAL INSTRUMENTAL SCORE SYNTHESIS (44.1kHz Stereo, Zero Harsh Buzz!) ──

SR = 44100


def add_stereo(buf_l, buf_r, start_s, sig, gain=1.0, pan=0.0):
    i0 = int(start_s * SR)
    if i0 >= len(buf_l):
        return
    n = min(len(sig), len(buf_l) - max(0, i0))
    if n <= 0:
        return
    s0 = max(0, -i0)
    d0 = max(0, i0)
    chunk = sig[s0:s0 + n] * gain
    gl = math.cos((pan + 1.0) * math.pi * 0.25)
    gr = math.sin((pan + 1.0) * math.pi * 0.25)
    buf_l[d0:d0 + n] += chunk * gl
    buf_r[d0:d0 + n] += chunk * gr


def synth_bowed_string(freq, dur, vib_hz=4.8, vib_depth=0.0055, attack=0.55, release=0.85, brightness=1.0):
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    vib = 1.0 + vib_depth * np.sin(2 * np.pi * vib_hz * t) * np.minimum(1.0, t / 0.6)
    phase = 2 * np.pi * freq * np.cumsum(vib) / SR
    # Warm acoustic cello/viola harmonic spectrum (rich fundamental + 2nd + 3rd + airy 4th/5th)
    sig = (
        1.00 * np.sin(phase)
        + 0.48 * brightness * np.sin(2.0 * phase + 0.15)
        + 0.24 * brightness * np.sin(3.0 * phase + 0.3)
        + 0.10 * brightness * np.sin(4.0 * phase)
        + 0.045 * brightness * np.sin(5.0 * phase)
    )
    env = np.ones(n, dtype=np.float64)
    a_n = max(1, min(n // 2, int(attack * SR)))
    r_n = max(1, min(n // 2, int(release * SR)))
    env[:a_n] = 0.5 - 0.5 * np.cos(np.pi * np.linspace(0, 1, a_n))
    env[-r_n:] = 0.5 + 0.5 * np.cos(np.pi * np.linspace(0, 1, r_n))
    return sig * env * 0.42


def synth_felt_piano(freq, dur, brightness=0.85):
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    # Soft wool-hammer felt piano: warm fast decay on upper partials, long mellow fundamental
    sig = (
        1.00 * np.sin(2 * np.pi * freq * t) * np.exp(-t * 0.75)
        + 0.36 * brightness * np.sin(2 * np.pi * freq * 2.001 * t) * np.exp(-t * 1.9)
        + 0.14 * brightness * np.sin(2 * np.pi * freq * 3.003 * t) * np.exp(-t * 3.5)
        + 0.05 * brightness * np.sin(2 * np.pi * freq * 4.006 * t) * np.exp(-t * 5.2)
    )
    atk = min(n, int(0.014 * SR))
    sig[:atk] *= np.linspace(0.0, 1.0, atk)
    rel = min(n, int(0.35 * SR))
    sig[-rel:] *= np.linspace(1.0, 0.0, rel)
    return sig * 0.48


def synth_heartbeat(t_dur=0.55, pitch=52.0):
    n = int(t_dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    f = pitch * np.exp(-t * 2.6) + 28.0
    ph = 2 * np.pi * np.cumsum(f) / SR
    env = np.exp(-t * 7.5) * np.minimum(1.0, t / 0.018)
    return np.sin(ph) * env


def synth_steel_shimmer(freq, dur):
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    sig = (
        0.55 * np.sin(2 * np.pi * freq * t) * np.exp(-t * 0.9)
        + 0.35 * np.sin(2 * np.pi * freq * 2.756 * t) * np.exp(-t * 1.6)
        + 0.22 * np.sin(2 * np.pi * freq * 5.404 * t) * np.exp(-t * 2.6)
    )
    atk = min(n, int(0.08 * SR))
    sig[:atk] *= np.linspace(0.0, 1.0, atk)
    return sig * 0.30


def synth_harbor_bell(freq, dur):
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    sig = (
        0.70 * np.sin(2 * np.pi * freq * t) * np.exp(-t * 0.65)
        + 0.35 * np.sin(2 * np.pi * freq * 2.0 * t) * np.exp(-t * 1.15)
        + 0.18 * np.sin(2 * np.pi * freq * 2.98 * t) * np.exp(-t * 1.9)
        + 0.08 * np.sin(2 * np.pi * freq * 4.02 * t) * np.exp(-t * 2.8)
    )
    atk = min(n, int(0.008 * SR))
    sig[:atk] *= np.linspace(0.0, 1.0, atk)
    return sig * 0.36


def render_prologue_score(frame_timings, total_dur):
    n_total = int((total_dur + 0.5) * SR)
    L = np.zeros(n_total, dtype=np.float64)
    R = np.zeros(n_total, dtype=np.float64)

    t_b0 = frame_timings[0]["startSec"]
    t_b1 = frame_timings[1]["startSec"]
    t_b2 = frame_timings[2]["startSec"]
    t_dawn = frame_timings[3]["startSec"]        # Exact blinding sunrise cut!
    t_cabin = frame_timings[4]["startSec"]
    t_sail = frame_timings[5]["startSec"]
    t_title = frame_timings[6]["startSec"]

    # ═══ MOVEMENT I: THE CAPTAIN'S NIGHTMARE (0 -> t_dawn) ═══
    m1_end = max(1.0, t_dawn - 0.18)

    # Deep D2 + A2 + uneasy Eb3 bowed dark cello drones
    add_stereo(L, R, 0.0, synth_bowed_string(73.42, m1_end, vib_hz=3.5, attack=1.6, release=0.35, brightness=0.85), 0.34, -0.25)
    add_stereo(L, R, 1.0, synth_bowed_string(110.0, max(1.0, m1_end - 1.0), vib_hz=4.0, attack=2.0, release=0.35, brightness=0.7), 0.22, 0.25)
    # Slow tragic cello motif in D minor during Beat 0 & 1
    nightmare_notes = [
        (t_b0 + 0.4, 293.66, 4.2, 0.20),  # D4
        (t_b0 + 4.4, 261.63, 3.8, 0.18),  # C4
        (t_b1 + 0.3, 233.08, 4.2, 0.22),  # Bb3
        (t_b1 + 4.5, 220.00, 4.0, 0.24),  # A3
        (t_b2 + 0.2, 311.13, max(1.8, m1_end - t_b2 - 0.2), 0.28),  # Tense Eb4 dissonance!
        (t_b2 + 1.4, 155.56, max(1.6, m1_end - t_b2 - 1.4), 0.22),  # Eb3 swell
    ]
    for ts, f, d, g in nightmare_notes:
        if ts < m1_end - 0.4:
            add_stereo(L, R, ts, synth_bowed_string(f, min(d, m1_end - ts), attack=0.65, release=0.45, brightness=0.9), g, -0.15)

    # Accelerating cinematic double-thump heartbeat through the Nightmare!
    hb_t = 0.6
    while hb_t < m1_end - 0.5:
        prog = hb_t / max(1.0, m1_end)
        interval = 1.65 - prog * 0.85  # Slows tense -> faster right before fatal blow!
        gain = 0.26 + prog * 0.34
        add_stereo(L, R, hb_t, synth_heartbeat(0.45, 52.0), gain, 0.0)
        add_stereo(L, R, hb_t + 0.22, synth_heartbeat(0.38, 46.0), gain * 0.68, 0.0)
        hb_t += interval

    # Cold metallic Blade of Justice shimmer & fatal strike sub-boom!
    add_stereo(L, R, t_b2 + 0.4, synth_steel_shimmer(659.25, 3.8), 0.22, 0.35)
    add_stereo(L, R, max(0.0, t_dawn - 0.55), synth_heartbeat(0.9, 64.0), 0.85, 0.0)

    # ═══ MOVEMENT II: BLINDING DAWN AT WAKE-UP COAST (t_dawn -> t_sail) ═══
    m2_dur = max(2.0, t_sail - t_dawn)
    # Warm shimmering D-major sunrise strings bed (D3, A3, F#4)
    add_stereo(L, R, t_dawn, synth_bowed_string(146.83, m2_dur + 2.5, attack=1.2, release=2.0, brightness=0.85), 0.26, -0.3)
    add_stereo(L, R, t_dawn + 0.2, synth_bowed_string(220.00, m2_dur + 2.2, attack=1.5, release=2.0, brightness=0.80), 0.22, 0.3)
    add_stereo(L, R, t_dawn + 0.6, synth_bowed_string(369.99, m2_dur + 1.8, attack=1.8, release=2.0, brightness=0.75), 0.16, 0.0)

    # Felt-piano / acoustic harp sunrise arpeggios cycling warmly through Dmaj7 -> Gmaj7 -> Bm7 -> A6
    chords_m2 = [
        [293.66, 369.99, 440.00, 554.37, 587.33, 440.00],  # Dmaj7
        [196.00, 293.66, 369.99, 493.88, 587.33, 392.00],  # Gmaj7
        [246.94, 369.99, 440.00, 493.88, 587.33, 440.00],  # Bm7
        [220.00, 329.63, 440.00, 554.37, 493.88, 329.63],  # A6
    ]
    arp_t = t_dawn + 0.12
    c_idx = 0
    while arp_t < t_sail - 0.3:
        chord = chords_m2[c_idx % len(chords_m2)]
        for k, f in enumerate(chord):
            nt = arp_t + k * 0.56
            if nt >= t_sail:
                break
            pan = -0.38 + (k / max(1, len(chord) - 1)) * 0.76
            add_stereo(L, R, nt, synth_felt_piano(f, 3.2, brightness=0.85), 0.22, pan)
        # Warm low bass piano root
        add_stereo(L, R, arp_t, synth_felt_piano(chord[0] * 0.5, 4.0, brightness=0.55), 0.22, -0.15)
        arp_t += len(chord) * 0.56
        c_idx += 1

    # Soft morning harbor bell at dawn + gentle cabin awakening piano chord
    add_stereo(L, R, t_dawn + 1.1, synth_harbor_bell(587.33, 4.8), 0.16, 0.45)
    add_stereo(L, R, t_cabin + 0.3, synth_felt_piano(293.66, 4.2, brightness=0.7), 0.26, 0.0)

    # ═══ MOVEMENT III: SETTING SAIL & TITLE RESOLVE (t_sail -> total_dur) ═══
    m3_dur = max(3.0, total_dur - t_sail)
    # Deep warm cello anchor chord (D2 + A2 + D3 -> G2 -> A2 -> D2)
    add_stereo(L, R, t_sail, synth_bowed_string(73.42, m3_dur * 0.48, attack=0.8, release=1.4, brightness=0.9), 0.30, -0.25)
    add_stereo(L, R, t_sail + m3_dur * 0.42, synth_bowed_string(98.00, m3_dur * 0.28, attack=0.8, release=1.4, brightness=0.9), 0.26, -0.2)
    add_stereo(L, R, t_sail + m3_dur * 0.65, synth_bowed_string(73.42, m3_dur * 0.36, attack=1.0, release=2.6, brightness=0.75), 0.28, 0.0)
    add_stereo(L, R, t_sail + m3_dur * 0.65, synth_bowed_string(220.00, m3_dur * 0.35, attack=1.2, release=2.6, brightness=0.70), 0.20, 0.28)
    add_stereo(L, R, t_sail + m3_dur * 0.65, synth_bowed_string(329.63, m3_dur * 0.34, attack=1.4, release=2.8, brightness=0.65), 0.15, -0.28)  # Dadd9!

    # Stirring solo maritime cello melody ("Theme of the Carybrl")
    melody = [
        (0.00, 293.66, 2.2),  # D4
        (2.05, 329.63, 1.5),  # E4
        (3.45, 369.99, 2.6),  # F#4
        (5.90, 440.00, 2.8),  # A4
        (8.50, 493.88, 2.1),  # B4
        (10.5, 440.00, 2.0),  # A4
        (12.4, 369.99, 2.4),  # F#4
        (14.7, 329.63, 2.2),  # E4
        (16.8, 293.66, 4.2),  # D4 resolve
    ]
    for off, f, d in melody:
        ts = t_sail + off
        if ts < total_dur - 1.2:
            add_stereo(L, R, ts, synth_bowed_string(f, min(d, total_dur - ts), vib_hz=5.2, attack=0.35, release=0.75, brightness=1.0), 0.25, 0.12)

    # Gentle piano accompaniment pulse through Movement III
    p_t = t_sail + 0.2
    p_step = 0
    sail_chords = [[293.66, 440.00, 587.33], [196.00, 392.00, 493.88], [220.00, 329.63, 554.37], [293.66, 369.99, 440.00]]
    while p_t < total_dur - 2.4:
        ch = sail_chords[p_step % len(sail_chords)]
        for k, f in enumerate(ch):
            add_stereo(L, R, p_t + k * 0.22, synth_felt_piano(f, 3.6, brightness=0.75), 0.16, -0.2 + k * 0.2)
        p_t += 2.8
        p_step += 1

    # Single warm departing brass harbor bell right on the Title Card reveal!
    add_stereo(L, R, t_title + 0.35, synth_harbor_bell(440.0, 5.5), 0.20, -0.35)

    # Soft organic ocean breeze / wave wash underneath Dawn & Setting Sail!
    rng = np.random.default_rng(42)
    sea_start = int(t_dawn * SR)
    sea_len = n_total - sea_start
    if sea_len > 0:
        white = rng.standard_normal(sea_len)
        # Smooth brown-ish ocean swell via moving average
        kernel = np.ones(180, dtype=np.float64) / 180.0
        surf = np.convolve(white, kernel, mode="same")
        t_sea = np.arange(sea_len, dtype=np.float64) / SR
        swell = 0.55 + 0.45 * np.sin(2 * np.pi * 0.14 * t_sea)
        fade_in = np.minimum(1.0, t_sea / 1.5)
        fade_out = np.minimum(1.0, np.maximum(0.0, (t_sea[-1] - t_sea) / 2.2))
        surf_sig = surf * swell * fade_in * fade_out * 0.24
        L[sea_start:] += surf_sig
        R[sea_start:] += np.roll(surf_sig, 900)

    # Soft final global fade-out & peak normalization
    tail_n = min(n_total, int(2.2 * SR))
    L[-tail_n:] *= np.linspace(1.0, 0.0, tail_n)
    R[-tail_n:] *= np.linspace(1.0, 0.0, tail_n)
    peak = max(1e-6, float(np.max(np.abs(L))), float(np.max(np.abs(R))))
    L = (L / peak) * 0.85
    R = (R / peak) * 0.85

    with tempfile.TemporaryDirectory() as tmpdir:
        wav_path = os.path.join(tmpdir, "score.wav")
        interleaved = np.empty(n_total * 2, dtype=np.int16)
        interleaved[0::2] = np.clip(L * 32767.0, -32767, 32767).astype(np.int16)
        interleaved[1::2] = np.clip(R * 32767.0, -32767, 32767).astype(np.int16)
        with wave.open(wav_path, "wb") as wf:
            wf.setnchannels(2)
            wf.setsampwidth(2)
            wf.setframerate(SR)
            wf.writeframes(interleaved.tobytes())

        # Master with lush warm hall reverb + gentle stereo width + -18.5 LUFS so it cradles the -16 LUFS narrator!
        af = (
            "highpass=f=28,"
            "lowpass=f=8800,"
            "aecho=0.80:0.86:45|90:0.28|0.18,"
            "loudnorm=I=-18.5:TP=-1.5:LRA=12"
        )
        subprocess.run([
            "ffmpeg", "-y", "-loglevel", "error",
            "-i", wav_path, "-af", af,
            "-ac", "2", "-ar", "44100", "-b:a", "160k",
            OUT_SCORE,
        ], check=True)
    score_dur = ffprobe_duration(OUT_SCORE)
    print(f"Mastered orchestral score -> {OUT_SCORE} ({score_dur:.2f}s, {os.path.getsize(OUT_SCORE)/1024:.1f} KB)")


async def main():
    print("1. Synthesizing 7 Old Man Narrator clips for Opening Prologue (P00_DREAM)...")
    durs = await synth_all_voice()

    cursor = 1.15  # Let dark heartbeat & cello swell open cleanly before the first word!
    frame_timings = []
    for idx, ((fname, dur), (_, breath)) in enumerate(zip(durs, PROLOGUE_BEATS)):
        start_s = cursor
        end_s = start_s + dur
        frame_timings.append({
            "frameIdx": idx,
            "file": fname,
            "startSec": round(start_s, 3),
            "endSec": round(end_s, 3),
            "durationSec": round(dur, 3),
        })
        cursor = end_s + breath

    total_dur = round(cursor + 0.4, 3)
    for ft in frame_timings:
        ft["startFrac"] = round(ft["startSec"] / total_dur, 4)
        ft["endFrac"] = round(ft["endSec"] / total_dur, 4)

    # Register P00_DREAM cleanly in narration/manifest.json without touching existing 47 orbs!
    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        manifest = json.load(f)
    manifest["orbs"]["P00_DREAM"] = {
        "totalDuration": total_dur,
        "scoreFile": "/soart/assets/audio/prologue_score.mp3",
        "frames": frame_timings,
    }
    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)

    print(f"2. Rendering 3-Movement Orchestral Instrumental Score ({total_dur:.2f}s)...")
    render_prologue_score(frame_timings, total_dur)
    print(f"DONE! P00_DREAM total duration = {total_dur:.2f}s (Dawn cut at {frame_timings[3]['startSec']:.2f}s)")


if __name__ == "__main__":
    asyncio.run(main())
