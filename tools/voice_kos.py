"""Dialog "Kos Bu Endang" Bagian 1 via ElevenLabs -> public/voice/kos/<id>.mp3 + src/videos/kos/voice.json

Usage: D:\\PROJECT\\video-tanpa-motor\\.venv\\Scripts\\python.exe -I tools/voice_kos.py [--dry-run]

Key: ELEVENLABS_API_KEY dibaca dari ../video-tanpa-motor/.env (jangan dibuka/dicetak).
Paket gratis -> hanya suara premade. Baris yang tidak berubah tidak dibuat ulang (cache hash).
voice.json: {fps, total, lines: [{id, who, start, end, file, words: [{f, e, w}]}]}  (frame global, 30 fps)
"""
import base64
import hashlib
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from voice import words_from_alignment  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "voice" / "kos"
JSON_OUT = ROOT / "src" / "videos" / "kos" / "voice.json"
CACHE = ROOT / "tools" / "voice_kos_cache.json"
FPS = 30
MODEL = "eleven_v4"

# casting (premade voices). stability per tokoh: lebih rendah = lebih ekspresif
VOICES = {
    "apri": ("bIHbv24MWmeRgasZH58o", 0.30),   # Will: cowok muda santai, cocok buat mahasiswa bokek yang gampang salting
    "endang": ("pFZP5JQG7iQjIQuC4Bku", 0.30),  # Lily: "velvety actress", paling luwes dari galak ke manis
    "dina": ("EXAVITQu4vr4xnSDxMaL", 0.40),  # Sarah: lembut dan sopan
    "isti": ("FGY2WhTYpPnrIDTdsKH5", 0.30),   # Laura: muda, ceria, quirky (anak konten)
    "reza": ("iP95p4xoKVk53GoZ742B", 0.35),   # Chris: charming, down-to-earth -> cowok glowing yang polos
    "adit": ("cgSgspJ2msm6clMCkdW9", 0.30),  # (tidak dipakai lagi: Jessica terdengar cewek, Adit pakai rekaman manual di bawah)
}

# Adit = "Tri Nugraha Ramadhani" (Voice Library). Paket gratis tidak boleh memakai suara library lewat API,
# jadi user generate di web ElevenLabs -> public/voice/kos/manual/tri_full.mp3 (satu rekaman, 6 potongan suara).
# Tiap baris = potongan [t0, t1] detik dari rekaman itu, nadanya dinaikkan ADIT_PITCH semitone biar kedengaran bocil.
MANUAL_SRC = ROOT / "public" / "voice" / "kos" / "manual" / "tri_full.mp3"
ADIT_PITCH = 4
MANUAL = {
    "k01": (0.00, 6.45, "Hari ini Bang Ucup jatuh cinta. Dan jatuhnya... beneran! Hehe."),
    "k11": (6.45, 8.20, "Tuh kan, aku bilang juga apa."),
}

# (id, tokoh, jeda_sebelum_detik, teks)  -- jeda panjang = ruang untuk aksi tanpa dialog
LINES = [
    ("k01", "adit", 0.20, "[mischievously] Hari ini Bang Ucup jatuh cinta. [whispers] Dan jatuhnya... beneran."),
    ("k02", "endang", 0.60, "[shouting] Pri! Uang kos bulan ini mana?"),
    ("k03", "apri", 0.25, "[nervous] Besok, Bu. Sumpah... besok."),
    ("k04", "endang", 0.25, "[annoyed] Besokmu itu udah tiga minggu!"),
    # pagar berderit -> Mode Glowing: Dina masuk slow-mo, Apri terpesona
    ("k05", "isti", 3.20, "[excited] Bentar, bentar... aku live dulu!"),
    ("k06", "dina", 0.35, "[softly] Permisi... kamar yang di atas masih kosong?"),
    ("k07", "endang", 0.25, "[sweetly] Ada dong, Neng! Sini, sini..."),
    ("k08", "apri", 0.50, "[nervous] H-hai. Aku Apri. Aku... tinggal di sini."),
    # tersandung ember, terbang, byur
    ("k09", "dina", 1.90, "[concerned] Eh, kamu nggak apa-apa?"),
    ("k10", "apri", 0.35, "[dreamy] Nggak apa-apa... [sighs] kayaknya aku jatuh cinta."),
    ("k11", "adit", 0.30, "[laughs] Tuh kan. Beneran."),
    ("k12", "endang", 0.20, "[shouting] APRI! Ember saya!"),
    # cliffhanger: Mode Glowing lagi, tapi yang masuk Reza. Dina tersenyum lebar, es teh Apri surut.
    ("k13", "reza", 1.80, "[cheerfully] Din! Kok pergi nggak bilang-bilang?"),
    ("k14", "apri", 2.30, "[sad] [whispers] Itu... siapa?"),
]
TAIL_S = 3.2  # kartu "BAGIAN 2" setelah baris terakhir


def ffmpeg(*args):
    import subprocess
    exe = "npx.cmd" if sys.platform == "win32" else "npx"
    return subprocess.run([exe, "remotion", "ffmpeg", "-hide_banner", *args], cwd=ROOT, capture_output=True, text=True, check=True)


def manual_line(lid, t0, t1, text, h):
    """potong rekaman manual, naikkan nada, lalu kira-kira timing kata dari potongan suara (tanpa API)."""
    import re
    r = 2 ** (ADIT_PITCH / 12)
    out = OUT_DIR / f"{lid}.mp3"
    ffmpeg("-loglevel", "error", "-y", "-ss", f"{t0}", "-to", f"{t1}", "-i", str(MANUAL_SRC),
           "-af", f"asetrate=44100*{r},aresample=44100,atempo={1 / r}", "-b:a", "160k", str(out))
    info = ffmpeg("-i", str(out), "-af", "silencedetect=noise=-35dB:d=0.2", "-f", "null", "-").stderr
    m = re.search(r"Duration: (\d+):(\d+):([\d.]+)", info)
    dur = int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", info)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", info)]
    # voiced segments = complement of the silences
    segs, cur = [], 0.0
    for a, b in zip(starts, ends + [dur] * (len(starts) - len(ends))):
        if a - cur > 0.05:
            segs.append((cur, a))
        cur = b
    if dur - cur > 0.05:
        segs.append((cur, dur))
    # phrases (split after . , ! ? or ...) <-> voiced segments; merge the closest segments / shortest phrases until counts match
    phrases = [ph.split() for ph in re.split(r"(?<=[.,!?])\s+", text.strip()) if ph.strip()]
    while len(segs) > len(phrases):
        k = min(range(len(segs) - 1), key=lambda i: segs[i + 1][0] - segs[i][1])
        segs[k:k + 2] = [(segs[k][0], segs[k + 1][1])]
    while len(phrases) > len(segs):
        k = min(range(len(phrases) - 1), key=lambda i: len(phrases[i]) + len(phrases[i + 1]))
        phrases[k:k + 2] = [phrases[k] + phrases[k + 1]]
    words = []
    for (sa, sb), ph in zip(segs, phrases):
        wts = [len(re.sub(r"[^\w]", "", t)) + 1 for t in ph]
        pos = sa
        for t, wgt in zip(ph, wts):
            e_ = pos + (sb - sa) * wgt / sum(wts)
            words.append({"t": round(pos, 3), "e": round(e_, 3), "w": t})
            pos = e_
    return {"hash": h, "dur": dur, "words": words}


def main():
    dry = "--dry-run" in sys.argv
    cache = json.loads(CACHE.read_text(encoding="utf-8")) if CACHE.exists() else {}
    for lid, (t0, t1, text) in MANUAL.items():
        h = hashlib.sha1(f"manual|{MANUAL_SRC.stat().st_mtime}|{t0}|{t1}|{ADIT_PITCH}|{text}".encode()).hexdigest()[:12]
        if cache.get(lid, {}).get("hash") != h or not (OUT_DIR / f"{lid}.mp3").exists():
            if not dry:
                cache[lid] = manual_line(lid, t0, t1, text, h)
                CACHE.write_text(json.dumps(cache, ensure_ascii=False, indent=1), encoding="utf-8")
                print(f"{lid} (manual, +{ADIT_PITCH}): {cache[lid]['dur']:.2f}s")
    todo = []
    for lid, who, _, text in LINES:
        if lid in MANUAL:
            continue
        vid, stab = VOICES[who]
        h = hashlib.sha1(f"{MODEL}|{vid}|{stab}|{text}".encode()).hexdigest()[:12]
        if cache.get(lid, {}).get("hash") != h or not (OUT_DIR / f"{lid}.mp3").exists():
            todo.append((lid, vid, stab, text, h))
    print(f"baris baru: {len(todo)}  karakter: {sum(len(t) for _, _, _, t, _ in todo)}")
    if dry:
        return
    if todo:
        from dotenv import load_dotenv

        load_dotenv(r"D:/PROJECT/video-tanpa-motor/.env")
        import runpy

        from elevenlabs import VoiceSettings

        # Lewat ElevenLabs Pool (gabungan semua akun) kalau jalan; kalau tidak, pakai key .env.
        client = runpy.run_path(r"D:/PROJECT/video-tanpa-motor/tools/el_pool.py")["make_client"]()
        OUT_DIR.mkdir(parents=True, exist_ok=True)
        for lid, vid, stab, text, h in todo:
            r = client.text_to_speech.convert_with_timestamps(
                voice_id=vid, text=text, model_id=MODEL, language_code="id", output_format="mp3_44100_128",
                voice_settings=VoiceSettings(stability=stab, similarity_boost=0.75),
            )
            audio = base64.b64decode(r.audio_base_64)
            (OUT_DIR / f"{lid}.mp3").write_bytes(audio)
            al = r.normalized_alignment or r.alignment
            words = words_from_alignment(al.characters, al.character_start_times_seconds, al.character_end_times_seconds)
            dur = max(len(audio) * 8 / 128000, al.character_end_times_seconds[-1] + 0.1)
            cache[lid] = {"hash": h, "dur": dur, "words": words}
            CACHE.write_text(json.dumps(cache, ensure_ascii=False, indent=1), encoding="utf-8")
            print(f"{lid}: {dur:.2f}s  {' '.join(w['w'] for w in words)}", flush=True)

    t = 0.0
    lines = []
    for lid, who, gap, text in LINES:
        c = cache[lid]
        t += gap
        lines.append({
            "id": lid, "who": who, "start": round(t * FPS), "end": round((t + c["dur"]) * FPS), "file": f"voice/kos/{lid}.mp3",
            "words": [{"f": round((t + w["t"]) * FPS), "e": round((t + w["e"]) * FPS), "w": w["w"]} for w in c["words"]],
        })
        t += c["dur"]
    total = round((t + TAIL_S) * FPS)
    JSON_OUT.parent.mkdir(parents=True, exist_ok=True)
    JSON_OUT.write_text(json.dumps({"fps": FPS, "total": total, "lines": lines}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"total {total} frame = {total / FPS:.1f}s")


if __name__ == "__main__":
    main()
