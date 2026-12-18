"""Masukkan baris komposisi baru ke src/Root.tsx DI INDEX git saja (bukan di file kerja).

File kerja Root.tsx memuat baris Banner milik sesi lain yang sengaja belum di-commit, jadi `git add src/Root.tsx`
akan ikut membawanya. Skrip ini mengambil versi HEAD, menyisipkan import dan <Composition> sesudah baris jangkar,
lalu menaruh hasilnya di index.

Usage: python -I -X utf8 tools/root_index.py <jangkar: KosS2Ep1> <baru: KosS2Ep2> <konstanta frame> <modul>
"""
import pathlib
import subprocess
import sys

jangkar, baru, frames, modul = sys.argv[1:5]
head = subprocess.run(["git", "show", "HEAD:src/Root.tsx"], capture_output=True, check=True).stdout.decode("utf-8")
if f'id="{baru}"' in head:
    sys.exit(f"{baru} sudah ada di HEAD")
nl = "\r\n" if "\r\n" in head else "\n"
baris = head.split(nl)
i = [n for n, b in enumerate(baris) if b.startswith("import ") and f" {jangkar}}}" in b]
c = [n for n, b in enumerate(baris) if f'<Composition id="{jangkar}"' in b]
assert len(i) == 1 and len(c) == 1, (i, c)
baris.insert(c[0] + 1, f'      <Composition id="{baru}" component={{{baru}}} durationInFrames={{{frames}}} fps={{30}} width={{1080}} height={{1920}} />')
baris.insert(i[0] + 1, f"import {{{frames}, {baru}}} from './videos/kos/{modul}';")
tmp = pathlib.Path("out/_root_index.tsx"); tmp.write_bytes(nl.join(baris).encode("utf-8"))
h = subprocess.run(["git", "hash-object", "-w", "--no-filters", str(tmp)], capture_output=True, check=True, text=True).stdout.strip()
subprocess.run(["git", "update-index", "--cacheinfo", f"100644,{h},src/Root.tsx"], check=True)
tmp.unlink()
print("Root.tsx di index:", h[:10])
