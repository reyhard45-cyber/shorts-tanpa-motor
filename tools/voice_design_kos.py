"""Audisi Voice Design untuk pemeran Kos Bu Endang -> out/kos/audisi_v2/<tokoh>_<n>.mp3 + audisi.json

Usage:
  D:\\PROJECT\\video-tanpa-motor\\.venv\\Scripts\\python.exe -I tools/voice_design_kos.py [tokoh ...]
      membuat 3 pratinjau suara per tokoh (belum disimpan ke akun)
  D:\\PROJECT\\video-tanpa-motor\\.venv\\Scripts\\python.exe -I tools/voice_design_kos.py --save apri=2 dina=1 ...
      menyimpan pratinjau terpilih sebagai suara di akun ElevenLabs, lalu mencetak voice_id-nya

Key: ELEVENLABS_API_KEY dari ../video-tanpa-motor/.env (jangan dibuka/dicetak). Butuh izin voice_generation.
Semua tokoh dirancang sebagai penutur asli Indonesia (suara premade v1 dinilai kaku karena aslinya penutur Inggris).
"""
import base64
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "out" / "kos" / "audisi_v2"
META = OUT / "audisi.json"
MODEL = "eleven_ttv_v3"

CAST = {
    "apri": (
        "Young Indonesian man, 21, a broke college student from a small town living in a cheap boarding house in Jakarta. "
        "Native Indonesian speaker with a light Javanese accent and casual Jakarta slang. Friendly, easily flustered, "
        "comedic sitcom delivery, natural conversational pace, slightly fast.",
        "Sst! Jangan bilang Bu Endang, ya. Nanti Abang beliin es. Bu, kiriman dari kampung lagi di jalan, Bu. Sumpah! "
        "Oh, iya... aku tadi cuma ngecek rodanya.",
    ),
    "endang": (
        "Indonesian woman in her early fifties, a boarding-house landlady from West Java. Native Indonesian speaker with a "
        "noticeable Sundanese accent. Loud and sassy, stern and clipped when collecting rent, turns sweet and syrupy with "
        "favourites. Expressive comedic delivery, natural fast pace.",
        "Apri. Kos. Tiga bulan. Dari Agustus di jalan terus, dikirim pakai apa? Siput? Ya ampun, Neng Dina! Sini, sini atuh. "
        "Neng, itu siapa? Kasep pisan.",
    ),
    "dina": (
        "Young Indonesian woman, 22, a warm and gentle barista. Native Indonesian speaker with a natural Jakarta accent. "
        "Soft, friendly, a smile in her voice, relaxed and casual conversational tone, natural pace.",
        "Permisi, Bu Endang? Saya Dina, yang kemarin telepon. Nggak apa-apa, aku udah biasa angkat karung kopi. "
        "Tapi makasih, ya, udah mau bantu.",
    ),
    "reza": (
        "Young Indonesian man, 24, charming, good-natured and a little naive. Native Indonesian speaker with a standard "
        "Jakarta accent. Warm, bright, clear voice, relaxed friendly tone.",
        "Din! HP-mu ketinggalan di mobilku. Sekalian, Bu, ini kopi buat penghuni sini. Aku taruh di meja depan, ya. "
        "Jangan lupa diminum mumpung masih anget.",
    ),
    "adit": (
        "Indonesian boy, 9 years old, mischievous and loud. Native Indonesian speaker with a Jakarta neighbourhood kid "
        "accent. High-pitched child voice, cheeky, energetic and playful.",
        "Bang Apri mau ke mana? Kok jinjit-jinjit? Es apa? Bu Endang! Bang Apri kabur lagi! Siput! Hahaha! "
        "Bang Apri angkat galon aja minta tolong aku.",
    ),
}


def client():
    from dotenv import load_dotenv

    load_dotenv(r"D:/PROJECT/video-tanpa-motor/.env")
    from elevenlabs import ElevenLabs

    return ElevenLabs()


def audition(names):
    c = client()
    OUT.mkdir(parents=True, exist_ok=True)
    meta = json.loads(META.read_text(encoding="utf-8")) if META.exists() else {}
    for who in names:
        desc, text = CAST[who]
        r = c.text_to_voice.design(voice_description=desc, text=text, model_id=MODEL, output_format="mp3_44100_128")
        meta[who] = []
        for i, p in enumerate(r.previews, 1):
            (OUT / f"{who}_{i}.mp3").write_bytes(base64.b64decode(p.audio_base_64))
            meta[who].append({"n": i, "generated_voice_id": p.generated_voice_id, "dur": p.duration_secs})
        print(f"{who}: {len(r.previews)} pratinjau", flush=True)
        META.write_text(json.dumps(meta, indent=1), encoding="utf-8")


def save(picks):
    c = client()
    meta = json.loads(META.read_text(encoding="utf-8"))
    for pick in picks:
        who, n = pick.split("=")
        p = meta[who][int(n) - 1]
        v = c.text_to_voice.create(voice_name=f"KosBuEndang {who.capitalize()}", voice_description=CAST[who][0],
                                   generated_voice_id=p["generated_voice_id"])
        p["voice_id"] = v.voice_id
        print(f"{who}={n} -> voice_id {v.voice_id}")
    META.write_text(json.dumps(meta, indent=1), encoding="utf-8")


if __name__ == "__main__":
    args = sys.argv[1:]
    if args and args[0] == "--save":
        save(args[1:])
    else:
        audition(args or list(CAST))
