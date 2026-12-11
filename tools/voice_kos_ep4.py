"""Dialog "Kos Bu Endang" Ep 4 "Password WiFi" (naskah di KOS-BU-ENDANG-S1.md)
-> src/videos/kos/voice_ep4.json + out/kos/dialog_preview_ep4.mp3. Klip suara di public/voice/kos2/ (id diawali "e").

Usage: D:\\PROJECT\\video-tanpa-motor\\.venv\\Scripts\\python.exe -I tools/voice_kos_ep4.py [--dry-run] [--redo e06] [--no-check]

Memakai mesin voice_kos2.py (cache, percepatan, timeline).
Adit (e08, e10, e11b) = rekaman web Tri Nugraha di public/voice/kos2/manual/adit_ep4.mp3 (tiga baris, satu per paragraf).
Selama file itu belum ada, slotnya kosong dengan durasi perkiraan supaya timeline tetap bisa disusun.

SUARA APRI (catatan 9 Des 2026): Ep 3 dinilai user "aneh, kaku banget", patokannya Ep 1. Hasil ukur klip mentah:
Ep 1 median nada 104-147 Hz, Ep 3 176-271 Hz. Pemicunya tag akting berbahasa Inggris. Sejak ATURAN LOGAT (lihat di
atas v.LINES) semua tag Inggris dibuang; nada tiap baris Apri tetap diukur (check_apri) dan baris di atas APRI_F0_MAX
dibuat ulang sampai EXTRA_TAKES kali, take terendah yang dipakai. Baris teriakan (APRI_LOUD) dikecualikan.
"""
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import voice_kos2 as v

v.JSON_OUT = v.ROOT / "src" / "videos" / "kos" / "voice_ep4.json"
v.PREVIEW = v.ROOT / "out" / "kos" / "dialog_preview_ep4.mp3"
v.ADIT_ENGINE = "manual"
v.ADIT_SRC = v.OUT_DIR / "manual" / "adit_ep4.mp3"
v.ADIT_SEGS = []       # potong otomatis dari jeda hening (tiga baris)
v.TAIL_S = 1.5         # sisa kartu akhir sesudah bisikan Bu Endang (e21)
v.LINE_SPEED = {}
v.LINE_GAIN = {"e21": 9}   # bisikan: dikeraskan supaya terdengar di atas sting kartu akhir

# ATURAN LOGAT (ditetapkan 9 Des 2026 dari telinga user): suara premade jadi berlogat Inggris begitu teks yang dikirim
# memuat bahasa Inggris. User menilai baris polos berbahasa Indonesia ("Endang cantik.", "Bu Endang kirim ke aku
# semalam.") logatnya SUDAH BENAR, sedangkan "[mutters] Password lama." dan "[cheerfully] Mau password WiFi?" jadi Inggris.
# Maka untuk semua tokoh yang dibuat lewat API:
#   1. tanpa tag berbahasa Inggris ([sighs], [whispers], ...). Emosi dibawa tanda baca, huruf besar, dan kata seru Indonesia.
#   2. kata serapan Inggris dieja cara Indonesia (FONETIK); subtitle dikembalikan ke ejaan biasa lewat v.SUB_FIX.
#   3. take yang sudah disetujui user (e05b, e06, e12b) tidak dibuat ulang.
# Adit tidak terkena aturan ini: suaranya (Tri Nugraha) memang penutur Indonesia, tag tetap dipakai di web.
v.SUB_FIX = {"Pasword": "Password", "pasword": "password", "waifai?": "WiFi?", "waifai": "WiFi", "waifai,": "WiFi,"}

# NASKAH LUWES (permintaan user 9 Des 2026: "naskahnya dibuat lebih manusia bahasanya", contoh "Suka Dina?" ->
# "Suka sama Dina? Nggak lah"): kalimat ditulis seperti orang ngobrol (partikel ya/lho/kok/deh, kata depan tidak
# dibuang), tetap Indonesia murni sesuai ATURAN LOGAT. Kata yang dipakai animasi (W(...) di Episode4.tsx) jangan hilang:
# e02 Nggak/Gila, e06 Endang, e09 Nih, e13 bayar/tiga, e14 pasword, e16 Bagus/Ibu/ganti, e18 kamarmu/Udah, e20 ganteng.
# (id, tokoh, jeda_sebelum_detik, teks)
v.LINES = [
    # hook: daftar WiFi di layar HP, "APRI BAYAR KOS WOY"
    ("e01", "apri", 0.90, "Papan nunggak aja belum cukup? Sekarang waifai juga?"),
    # "Semalam...": kilas balik di bangku depan pagar
    ("e02", "apri", 1.20, "Suka sama Dina? Nggak lah. Gila apa."),
    ("e03", "reza", 0.45, "Oh... sayang banget."),
    # Reza pergi, lampu mobilnya menyapu. Apri sendirian.
    ("e04", "apri", 1.90, "Lho... sayang kenapa?"),
    # pagi di halaman kos, HP diangkat tinggi
    ("e05", "apri", 1.10, "Coba pasword yang lama."),
    ("e05b", "apri", 0.40, "Endang cantik."),          # dibuat dengan pembuka "Bu Endang." yang dipotong (PRIMED)
    ("e06", "apri", 0.90, "Endang cantik pisan."),    # potongan klip uji yang disetujui user
    ("e07", "apri", 0.90, "Yah... dirayu juga nggak mempan."),
    # Adit di tangga sambil ngemil
    ("e08", "adit", 0.50, "Bang Apri nyari password, ya?"),
    ("e09", "apri", 0.35, "Kamu tahu, ya? Nih, Abang kasih seribu."),
    ("e10", "adit", 0.50, "Nggak tahu. Aku juga nggak dikasih. Katanya kebanyakan main game."),
    ("e11a", "apri", 0.40, "Ya udah, balikin seribunya."),
    ("e11b", "adit", 0.25, "Nggak bisa. Udah masuk celengan."),
    # Dina turun
    ("e12", "dina", 0.70, "Apri, mau pasword waifai, nggak?"),
    ("e12b", "dina", 0.30, "Bu Endang kirim ke aku semalam."),
    ("e13", "dina", 0.60, "Apri... bayar... kos... tiga... bulan."),
    ("e13b", "dina", 0.45, "Oh."),
    ("e14", "apri", 0.50, "Itu... pasword motivasi. Biar aku semangat bayarnya."),
    ("e15", "dina", 0.50, "Semangat, ya, Apri."),
    # srooot. "Tersambung". Bu Endang keluar dengan centong dan HP
    ("e16", "endang", 2.70, "Udah nyambung, Apri? Bagus. Sekarang Ibu ganti lagi, ya."),
    # "Terputus", nama baru: HARI INI ATAU PINDAH
    ("e17", "apri", 1.60, "BU!"),
    ("e18", "endang", 0.50, "Ibu serius, lho, Apri. Kalau akhir bulan belum lunas, kamarmu Ibu kasih ke orang lain. Udah ada yang nanya, kok."),
    ("e19", "apri", 0.35, "Siapa, Bu?"),
    ("e20", "endang", 0.70, "Yang ganteng itu, lho."),
    # kartu akhir (permintaan user 10 Des: "pake suara bisik bu endang juga"): Bu Endang berbisik mengajak penonton memberi
    # nama WiFi. Satu-satunya baris bertag Inggris: tanpa [whispers] suaranya tidak berbisik, dan bisikan Bu Endang di Ep 1
    # ("[whispers] Neng... itu siapa?") dibuat dengan cara yang sama. Tidak bersubtitle (kartunya sudah berisi tulisan).
    ("e21", "endang", 1.30, "[whispers] Sst... bantuin Ibu, dong. Nama waifai berikutnya apa, ya? Tulis di komen."),
]

# ---------- baris dengan pembuka yang dipotong ----------
PRIMER = "Bu Endang. "
PRIMED = {"e05b", "e06"}


def line_hash(who, text):
    import hashlib

    vid, stab = v.VOICES[who]
    return hashlib.sha1(f"{v.MODEL}|{vid}|{stab}|{text}".encode()).hexdigest()[:12]


def simpan_potongan(lid, who, text, src, ch, st, en):
    """potong PRIMER dari rekaman `src` (alignment karakter ch/st/en) -> RAW/<lid>.mp3 + entri cache untuk teks `text`"""
    s_ = "".join(ch)
    assert s_.startswith(PRIMER), s_
    i = len(PRIMER)
    cut = max(en[i - 3] + 0.05, st[i] - 0.15)   # di dalam jeda sesudah "Bu Endang."
    v.RAW.mkdir(parents=True, exist_ok=True)
    v.ffmpeg("-loglevel", "error", "-y", "-ss", f"{cut:.3f}", "-i", str(src), "-b:a", "128k", str(v.RAW / f"{lid}.mp3"))
    words = v.words_from_alignment(ch[i:], [t - cut for t in st[i:]], [t - cut for t in en[i:]])
    cache = json.loads(v.CACHE.read_text(encoding="utf-8")) if v.CACHE.exists() else {}
    cache[lid] = {"hash": line_hash(who, text), "dur": v.duration(v.RAW / f"{lid}.mp3"), "words": words}
    v.CACHE.write_text(json.dumps(cache, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{lid}: pembuka dipotong di {cut:.2f}s  {' '.join(w['w'] for w in words)}", flush=True)


def ensure_primed():
    cache = json.loads(v.CACHE.read_text(encoding="utf-8")) if v.CACHE.exists() else {}
    todo = [(lid, who, text) for lid, who, _, text in v.LINES
            if lid in PRIMED and (cache.get(lid, {}).get("hash") != line_hash(who, text) or not (v.RAW / f"{lid}.mp3").exists())]
    if not todo or "--dry-run" in sys.argv:
        if todo:
            print("baris berpembuka yang akan dibuat:", ", ".join(t[0] for t in todo))
        return
    import base64
    import runpy

    from dotenv import load_dotenv

    load_dotenv(r"D:/PROJECT/video-tanpa-motor/.env")
    from elevenlabs import VoiceSettings

    client = runpy.run_path(r"D:/PROJECT/video-tanpa-motor/tools/el_pool.py")["make_client"]()
    for lid, who, text in todo:
        vid, stab = v.VOICES[who]
        r = client.text_to_speech.convert_with_timestamps(
            voice_id=vid, text=PRIMER + text, model_id=v.MODEL, language_code="id", output_format="mp3_44100_128",
            voice_settings=VoiceSettings(stability=stab, similarity_boost=0.75))
        full = v.RAW / f"_{lid}_utuh.mp3"
        v.RAW.mkdir(parents=True, exist_ok=True)
        full.write_bytes(base64.b64decode(r.audio_base_64))
        al = r.alignment
        simpan_potongan(lid, who, text, full, list(al.characters), list(al.character_start_times_seconds), list(al.character_end_times_seconds))


# ---------- varian percobaan ----------
# Tiap varian menulis ke folder sendiri di out/kos/_suara-coba/ supaya klip utama (public/voice/kos2) tidak tersentuh.
# Yang sudah dicoba dan DITOLAK user: ejaan "Əndang" (salah: Endang itu e taling, a seperti "father") dan tag
# "[Indonesian accent]" di depan tiap baris.
#   --varian tagid = aturan logat di atas + tag emosi BERBAHASA INDONESIA (TAG_ID), untuk menguji apakah emosi bisa
#                    ditambah tanpa menarik logat ke Inggris. Baris yang tidak ada di TAG_ID memakai klip utama.
TAG_ID = {
    "e01": "[menghela napas]", "e02": "[meremehkan]", "e03": "[kecewa]", "e04": "[bingung]", "e05": "[bergumam]",
    "e07": "[menghela napas]", "e09": "[berbisik]", "e11a": "[datar]", "e12": "[ceria]", "e13": "[membaca pelan-pelan]",
    "e13b": "[canggung]", "e14": "[gugup]", "e15": "[lembut]", "e16": "[puas]", "e17": "[teriak kesal]",
    "e18": "[serius]", "e19": "[gugup]", "e20": "[menggoda]",
}
#   --varian sts   = "semua lewat web": user men-generate SEMUA baris di web dengan suara Adit (Tri Nugraha, penutur
#                    Indonesia; teksnya out/kos/ep4_teks_web.txt), lalu tiap baris tokoh lain diubah warna suaranya
#                    lewat voice changer (speech-to-speech) ke suara premade tokoh itu. Logat dan irama ikut rekaman.
#                    Baris Adit dipotong langsung dari rekaman yang sama (+4 semitone seperti biasa).
#   --varian indo  = PEMERAN INDONESIA (11 Des 2026). User berlangganan Starter di akun Pool "akuncreator", jadi voice
#                    library bisa dipakai lewat API. Dari klip audisi (out/kos/_suara-coba/audisi_<tokoh>.mp3: suara
#                    sekarang lalu 3 kandidat) user memilih: Apri 3, Dina 2, Bu Endang 1, Reza 3. Adit tetap Tri Nugraha,
#                    sekarang lewat API (+4 semitone) dan tidak lagi ditempel manual di web. Semua penutur Indonesia,
#                    jadi ATURAN LOGAT tidak berlaku di varian ini: tag emosi dipakai lagi dan "password WiFi" dieja
#                    biasa (TEKS_INDO), persis cara klip audisi dibuat. Stability 0.5 seperti audisi.
# pemerannya: v.PEMERAN_INDO dan v.ADIT_INDO di voice_kos2.py (dipakai sebagai bawaan mulai Ep 5)
TEKS_INDO = {
    "e01": "[exasperated] Papan nunggak aja belum cukup? Sekarang WiFi juga?",
    "e02": "[scoffs] Suka sama Dina? Nggak lah. Gila apa.",
    "e03": "[disappointed] Oh... sayang banget.",
    "e04": "[confused] Lho... sayang kenapa?",
    "e05": "[mutters] Coba password yang lama.",
    "e05b": "Endang cantik.",
    "e06": "[pleading] Endang cantik pisan.",
    "e07": "[sighs] Yah... dirayu juga nggak mempan.",
    "e08": "[curious] Bang Apri nyari password, ya?",
    "e09": "[hopeful] Kamu tahu, ya? Nih, Abang kasih seribu.",
    "e10": "[casually] Nggak tahu. Aku juga nggak dikasih. Katanya kebanyakan main game.",
    "e11a": "[deadpan] Ya udah, balikin seribunya.",
    "e11b": "[smug] Nggak bisa. Udah masuk celengan.",
    "e12": "[cheerfully] Apri, mau password WiFi, nggak?",
    "e12b": "Bu Endang kirim ke aku semalam.",
    "e13": "[reading slowly] Apri... bayar... kos... tiga... bulan.",
    "e13b": "[awkward] Oh.",
    "e14": "[nervous] Itu... password motivasi. Biar aku semangat bayarnya.",
    "e15": "[gently] Semangat, ya, Apri.",
    "e16": "[smug] Udah nyambung, Apri? Bagus. Sekarang Ibu ganti lagi, ya.",
    "e17": "[shouts] BU!",
    "e18": "[serious] Ibu serius, lho, Apri. Kalau akhir bulan belum lunas, kamarmu Ibu kasih ke orang lain. Udah ada yang nanya, kok.",
    "e19": "[nervous] Siapa, Bu?",
    "e20": "[teasing] Yang ganteng itu, lho.",
    "e21": "[whispers] Sst... bantuin Ibu, dong. Nama WiFi berikutnya apa, ya? Tulis di komen.",
}
VARIAN = sys.argv[sys.argv.index("--varian") + 1] if "--varian" in sys.argv else None

# rekaman web semua baris (9 Des 2026) dan potongan tiap baris, urut seperti v.LINES. Jeda antarparagraf hampir sama
# pendeknya dengan jeda antarkalimat (0,2-0,45 s), jadi batas baris ditetapkan dari perkiraan durasi + kemiripan bunyi
# ("Endang cantik." adalah awalan "Endang cantik pisan."), bukan dari jeda saja. Forced alignment / speech-to-text
# ditolak API (key tanpa izinnya).
SEMUA_SRC = v.OUT_DIR / "manual" / "semua_ep4.mp3"
SEMUA_SEGS = [
    (0.00, 2.31), (2.67, 5.32), (5.66, 7.29), (7.64, 9.48), (9.84, 11.87), (12.32, 13.05), (13.35, 14.79), (15.11, 17.11),
    (17.48, 18.73), (19.08, 21.10), (21.43, 24.90), (25.13, 26.05), (26.28, 28.31), (28.52, 29.51), (29.72, 31.23),
    (31.47, 34.80), (35.15, 35.45), (35.85, 38.43), (38.68, 39.58), (39.99, 42.67), (42.91, 43.38), (43.59, 48.37),
    (48.60, 49.10), (49.34, 50.47),
]
STS_MODEL = "eleven_multilingual_sts_v2"
if SEMUA_SRC.exists():   # tiga baris Adit diambil dari rekaman web itu (teks Adit tidak berubah)
    v.ADIT_SRC = SEMUA_SRC
    v.ADIT_SEGS = [t for l, t in zip(v.LINES, SEMUA_SEGS) if l[1] == "adit"]


def buat_sts():
    """potong rekaman web per baris, ubah baris non-Adit ke suara tokohnya -> RAW/<id>.mp3 + cache"""
    assert len(SEMUA_SEGS) == len(v.LINES), (len(SEMUA_SEGS), len(v.LINES))
    seg = {l[0]: t for l, t in zip(v.LINES, SEMUA_SEGS)}
    v.ADIT_SRC = SEMUA_SRC
    v.ADIT_SEGS = [seg[lid] for lid, who, _, _ in v.LINES if who == "adit"]
    potong = v.OUT_DIR / "sumber"
    potong.mkdir(parents=True, exist_ok=True)
    cache = json.loads(v.CACHE.read_text(encoding="utf-8")) if v.CACHE.exists() else {}
    redo = set(sys.argv[sys.argv.index("--redo") + 1].split(",")) if "--redo" in sys.argv else set()
    todo = [(lid, who, text) for lid, who, _, text in v.LINES
            if who != "adit" and (lid in redo or not (v.RAW / f"{lid}.mp3").exists() or cache.get(lid, {}).get("hash") != line_hash(who, text))]
    print(f"voice changer: {len(todo)} baris, {sum(seg[l][1] - seg[l][0] for l, _, _ in todo):.1f} detik audio")
    if not todo or "--dry-run" in sys.argv:
        return
    import runpy

    from dotenv import load_dotenv

    load_dotenv(r"D:/PROJECT/video-tanpa-motor/.env")
    client = runpy.run_path(r"D:/PROJECT/video-tanpa-motor/tools/el_pool.py")["make_client"]()
    for lid, who, text in todo:
        t0, t1 = max(0.0, seg[lid][0] - 0.06), seg[lid][1] + 0.12
        src = potong / f"{lid}.mp3"
        v.ffmpeg("-loglevel", "error", "-y", "-ss", f"{t0}", "-to", f"{t1}", "-i", str(SEMUA_SRC), "-b:a", "160k", str(src))
        with open(src, "rb") as f:
            data = b"".join(client.speech_to_speech.convert(voice_id=v.VOICES[who][0], audio=(src.name, f, "audio/mpeg"),
                                                            model_id=STS_MODEL, output_format="mp3_44100_128"))
        (v.RAW / f"{lid}.mp3").write_bytes(data)
        dur = v.duration(v.RAW / f"{lid}.mp3")
        cache[lid] = {"hash": line_hash(who, text), "dur": dur, "words": v.spread_words(text, 0.04, dur - 0.08)}
        v.CACHE.write_text(json.dumps(cache, ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"{lid} ({who}): {dur:.2f}s  {text}", flush=True)


def pakai_varian(nama):
    import shutil

    utama_raw, utama_cache = v.RAW, v.CACHE
    v.OUT_DIR = v.ROOT / "out" / "kos" / "_suara-coba" / f"ep4_{nama}"
    v.RAW = v.OUT_DIR / "raw"
    v.CACHE = v.OUT_DIR / "cache.json"
    v.JSON_OUT = v.OUT_DIR / f"voice_ep4_{nama}.json"
    v.PREVIEW = v.ROOT / "out" / "kos" / "_suara-coba" / f"dialog_ep4_{nama}.mp3"
    v.RAW.mkdir(parents=True, exist_ok=True)
    if nama == "indo":   # pemeran lain semua: tidak ada klip utama yang bisa dipakai ulang, tidak ada baris berpembuka
        v.pakai_pemeran_indo()
        PRIMED.clear()
        assert set(TEKS_INDO) == {l[0] for l in v.LINES}
        v.LINES = [(lid, who, gap, TEKS_INDO[lid]) for lid, who, gap, _ in v.LINES]
        return
    if nama != "sts" and not v.CACHE.exists():   # bibit: klip utama, supaya baris yang teksnya sama tidak memotong kredit lagi
        utama = json.loads(utama_cache.read_text(encoding="utf-8"))
        bibit = {}
        for lid, who, _, _ in v.LINES:
            if lid in utama and (utama_raw / f"{lid}.mp3").exists():
                shutil.copyfile(utama_raw / f"{lid}.mp3", v.RAW / f"{lid}.mp3")
                bibit[lid] = {k: val for k, val in utama[lid].items() if k != "proc"}
        v.CACHE.write_text(json.dumps(bibit, ensure_ascii=False, indent=1), encoding="utf-8")
    baru = []
    for lid, who, gap, text in v.LINES:
        if nama == "tagid" and lid in TAG_ID:
            text = f"{TAG_ID[lid]} {text}"
        baru.append((lid, who, gap, text))
    v.LINES = baru


# ---------- cek nada Apri ----------
APRI_F0_MAX = 165        # Hz, median bagian bersuara (Ep 1: 104-147; Ep 3 yang dinilai kaku: 176-271)
APRI_LOUD = {"e17"}      # teriakan: boleh tinggi
EXTRA_TAKES = 2


def f0_median(path):
    import numpy as np

    x, sr = v.load_pcm(path, 16000)
    hop, win, f = 160, 640, []
    lo, hi = sr // 350, sr // 75
    for i in range(0, len(x) - win, hop):
        s = x[i:i + win]
        if float(np.sqrt((s ** 2).mean())) < 0.02:
            continue
        s = s - s.mean()
        ac = np.correlate(s, s, "full")[win - 1:]
        k = lo + int(np.argmax(ac[lo:hi]))
        if ac[k] / (ac[0] + 1e-9) > 0.45:
            f.append(sr / k)
    return float(np.median(f)) if len(f) > 5 else 0.0


def check_apri():
    ids = [lid for lid, who, _, text in v.LINES if who == "apri" and not text.startswith("=") and lid not in APRI_LOUD]
    kunci = set(PRIMED)   # baris berpembuka tidak boleh di-take ulang lewat mesin (pembukanya hilang): cukup dilaporkan
    best = {}   # id -> (f0, raw bytes, cache entry) dari take terendah yang pernah ada
    argv0 = sys.argv[:1]
    for rnd in range(EXTRA_TAKES + 1):
        cache = json.loads(v.CACHE.read_text(encoding="utf-8"))
        high = []
        for lid in ids:
            raw = v.RAW / f"{lid}.mp3"
            f0 = f0_median(raw)
            if lid not in best or f0 < best[lid][0]:
                entry = {k: val for k, val in cache[lid].items() if k != "proc"}
                best[lid] = (f0, raw.read_bytes(), entry)
            if f0 > APRI_F0_MAX and lid not in kunci:
                high.append(lid)
            print(f"  nada {lid}: {f0:5.0f} Hz{'  <-- ketinggian' if f0 > APRI_F0_MAX else ''}")
        if not high or rnd == EXTRA_TAKES:
            break
        print(f"take ulang {rnd + 1}/{EXTRA_TAKES}: {','.join(high)}")
        sys.argv = argv0 + ["--redo", ",".join(high)]
        v.main()
    # pakai take terendah untuk tiap baris, lalu susun ulang klip + timeline
    cache = json.loads(v.CACHE.read_text(encoding="utf-8"))
    changed = False
    for lid, (f0, data, entry) in best.items():
        raw = v.RAW / f"{lid}.mp3"
        if raw.read_bytes() != data:
            raw.write_bytes(data)
            cache[lid] = entry
            changed = True
    v.CACHE.write_text(json.dumps(cache, ensure_ascii=False, indent=1), encoding="utf-8")
    sys.argv = argv0
    if changed:
        v.main()
    print("nada Apri dipakai: " + ", ".join(f"{lid} {best[lid][0]:.0f}" for lid in ids))


if __name__ == "__main__":
    if VARIAN:
        pakai_varian(VARIAN)
        i = sys.argv.index("--varian")
        del sys.argv[i:i + 2]
    if VARIAN == "sts":
        buat_sts()
    ensure_primed()
    if VARIAN == "sts" and "--redo" in sys.argv:   # --redo sudah dipakai buat_sts; mesin tidak boleh membuat ulang lewat TTS
        i = sys.argv.index("--redo")
        del sys.argv[i:i + 2]
    v.main()
    if "--dry-run" not in sys.argv and "--no-check" not in sys.argv:
        check_apri()
    elif "--dry-run" not in sys.argv:   # tanpa take ulang: cukup laporkan nadanya
        print("nada Apri: " + ", ".join(f"{lid} {f0_median(v.RAW / (lid + '.mp3')):.0f}" for lid, who, _, _ in v.LINES if who == "apri"))
