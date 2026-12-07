"""Narasi Shorts via ElevenLabs -> public/voice/<id>.mp3 + src/videos/motor/voice.json

Usage: D:\\PROJECT\\video-tanpa-motor\\.venv\\Scripts\\python.exe -I tools/voice.py [--dry-run]

Key: ELEVENLABS_API_KEY dibaca dari ../video-tanpa-motor/.env (jangan dibuka/dicetak).
voice.json: {fps, total, lines: [{id, start, end, file, text, words: [{f, e, w}]}]}  (frame global, 30 fps)
Tag ekspresi [..] dibuang dari kata/subtitle. Baris yang tidak berubah tidak dibuat ulang (cache hash).
"""
import base64
import hashlib
import json
import os
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "public" / "voice"
JSON_OUT = ROOT / "src" / "videos" / "motor" / "voice.json"
CACHE = ROOT / "tools" / "voice_cache.json"
FPS = 30

NARRATOR = "TX3LPaxmHKxFdv7VOQHJ"  # Liam
KID = "cgSgspJ2msm6clMCkdW9"  # Jessica (premade, young & playful; library voices need a paid plan)
MODEL = "eleven_v4"

# (id, voice, gap_before_s, text)
LINES = [
    ("b01", NARRATOR, 0.25, "[mysterious] Suatu subuh, seratus empat puluh lima juta motor di Indonesia... [pause] hilang. [deadpan] Barengan."),
    ("b02", NARRATOR, 0.55, "Pak Darto, ojek online di Bekasi, baru sadar... waktu helmnya sudah di kepala."),
    ("b03", NARRATOR, 0.30, "[excited] Motornya nggak ada di teras! Dia teriak. Tetangganya ikut teriak. [shouting] Satu gang teriak!"),
    ("b04", NARRATOR, 0.35, "Jam enam pagi, stasiun penuh... kayak mau lebaran."),
    ("b05", NARRATOR, 0.35, "[proud] Tapi Pak Darto pantang menyerah. Ada order masuk. Dia jemput penumpangnya... [deadpan] jalan kaki. Penumpangnya juga jalan kaki. Di belakang dia."),
    ("b06", NARRATOR, 0.30, "[sighs] Hari ketiga, betisnya pensiun duluan."),
    ("b07", NARRATOR, 0.35, "Untungnya, langit jadi lebih biru. [deadpan] Sialnya, cicilan motornya tetap datang... tanggal sepuluh."),
    ("b08", NARRATOR, 0.35, "Soalnya, delapan dari sepuluh keluarga di Indonesia punya motor. Motor itu kayak sendok: nggak ada yang mikirin, sampai semuanya hilang... [laughs] dan satu negara makan pakai tangan."),
    ("b09", NARRATOR, 0.45, "[warmly] Sebulan jalan kaki, Pak Darto jadi kenal semua tetangganya. Dan anaknya... yang biasanya cuma lihat punggung bapaknya dari jok belakang."),
    ("b10", NARRATOR, 0.45, "Hari ketiga puluh satu, motornya balik. Pak Darto nyalain mesin. Anaknya nanya:"),
    ("b11", KID, 0.30, "Pak... besok jalan kaki lagi, boleh?"),
    ("b12", NARRATOR, 0.55, "[softly] Pak Darto... matiin mesinnya."),
]
TAIL_S = 2.2


def words_from_alignment(chars, starts, ends):
    """chars -> words; drops [tags] and punctuation-only tokens."""
    text = "".join(chars)
    out = []
    for m in re.finditer(r"\S+", text):
        tok = m.group(0)
        if tok.startswith("[") or tok.endswith("]"):
            continue
        clean = re.sub(r"^[^\w]+|[^\w]+$", "", tok)
        if not clean:
            continue
        s, e = starts[m.start()], ends[m.end() - 1]
        out.append({"t": s, "e": e, "w": tok.strip("\"“”")})
    return out


def main():
    dry = "--dry-run" in sys.argv
    cache = json.loads(CACHE.read_text(encoding="utf-8")) if CACHE.exists() else {}
    todo = []
    for lid, voice, _, text in LINES:
        h = hashlib.sha1(f"{MODEL}|{voice}|0.3|{text}".encode()).hexdigest()[:12]
        if cache.get(lid, {}).get("hash") != h or not (OUT_DIR / f"{lid}.mp3").exists():
            todo.append((lid, voice, text, h))
    print(f"baris baru: {len(todo)}  karakter: {sum(len(t) for _, _, t, _ in todo)}")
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
        for lid, voice, text, h in todo:
            r = client.text_to_speech.convert_with_timestamps(
                voice_id=voice, text=text, model_id=MODEL, language_code="id", output_format="mp3_44100_128",
                voice_settings=VoiceSettings(stability=0.3, similarity_boost=0.75),
            )
            audio = base64.b64decode(r.audio_base_64)
            (OUT_DIR / f"{lid}.mp3").write_bytes(audio)
            al = r.normalized_alignment or r.alignment
            words = words_from_alignment(al.characters, al.character_start_times_seconds, al.character_end_times_seconds)
            dur = max(len(audio) * 8 / 128000, al.character_end_times_seconds[-1] + 0.1)
            cache[lid] = {"hash": h, "dur": dur, "words": words}
            CACHE.write_text(json.dumps(cache, ensure_ascii=False, indent=1), encoding="utf-8")
            print(f"{lid}: {dur:.2f}s  {' '.join(w['w'] for w in words)}", flush=True)

    # sequential layout -> global frames
    t = 0.0
    lines = []
    for lid, voice, gap, text in LINES:
        c = cache[lid]
        t += gap
        start = round(t * FPS)
        lines.append({
            "id": lid, "start": start, "end": round((t + c["dur"]) * FPS), "file": f"voice/{lid}.mp3", "kid": voice == KID,
            "words": [{"f": round((t + w["t"]) * FPS), "e": round((t + w["e"]) * FPS), "w": w["w"]} for w in c["words"]],
        })
        t += c["dur"]
    total = round((t + TAIL_S) * FPS)
    JSON_OUT.parent.mkdir(parents=True, exist_ok=True)
    JSON_OUT.write_text(json.dumps({"fps": FPS, "total": total, "lines": lines}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"total {total} frame = {total / FPS:.1f}s")


if __name__ == "__main__":
    main()
