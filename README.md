# Shorts "Sebulan Tanpa Motor"

Shorts vertikal 1080x1920, durasi 87 detik. Gayanya karakter kartun 2D ber-outline di dunia kampung 3D (three.js di dalam Remotion), berbasis skill `cartoon-3d-short` (claude-animated-shorts, MIT) di `.claude/skills/`.

## Alur kerja
1. **Naskah:** `SCRIPT.md`. Teks narasi final ada di `tools/voice.py` (`LINES`), lengkap dengan tag ekspresi ElevenLabs `[excited]`, `[deadpan]`, dan lain-lain.
2. **Narasi:** jalankan `D:\PROJECT\video-tanpa-motor\.venv\Scripts\python.exe -I tools/voice.py`. Hasilnya ada di `public/voice/*.mp3` dan `src/videos/motor/voice.json` (frame per kata).
   - Narator: Liam. Anak: Jessica. Model `eleven_v4` dengan stability 0.3.
   - Key dibaca dari `D:\PROJECT\video-tanpa-motor\.env`.
   - Baris yang tidak berubah tidak dibuat ulang.
3. **Audio pendukung:** `...python.exe -I tools/sfx.py 90` membuat `public/sfx/` (musik latar, whoosh, pop, poof, mesin). Semuanya disintesis sendiri, jadi bebas royalti.
4. **Shot:** `src/videos/motor/story.ts`.
   - `SHOTS` dan `CAMS` dikunci ke kata lewat `W("b03", "teriak")`.
   - `KICKS` untuk guncangan kamera, `DOF` untuk blur latar, `XFADE` dan `FLASH_AT` untuk transisi.
5. **Dunia:** `world.ts` (lokasi + `stage()` per shot) dan `kampung.ts` (rumah limasan, ruko, jalan, gang, stasiun, kereta).
   - Rumah yang menghalangi kamera otomatis dibuang (sight lines).
6. **Karakter:** `toon.ts` (salinan template, ditambah hijab, helm ojol, peci, outfit Indonesia, motor, tagihan, piring) dan `cast.ts`.
   - Untuk cek tampilan karakter: komposisi `CastSheet`.
7. **Overlay:** `Motor.tsx` berisi subtitle per kata (kalimat kecil di atas sudah dihapus atas permintaan user), panel "8 dari 10", dan semua audio.
8. **Cek still:**
   ```
   COMP=MotorShort node scripts/bridge-stills.mjs out/motor/_cek/x_ 100,400 0.5
   ```
   Lalu gabungkan jadi lembar kontak:
   ```
   python -I tools/sheet.py out/motor/_cek/x_ 100,400 out/motor/_cek/sheet.jpg
   ```
9. **Render:**
   ```
   npx remotion render src/index.ts MotorShort out/motor/short.mp4 --gl=angle --concurrency=2 --crf=18
   ```
   Set `TEMP`/`TMP` ke `D:\remotion-tmp` sebelum render.

## Karakter "Warga Bantal" (3D khas)
- Lima karakter mainan 3D asli: Apri, Isti, Pak Hendar, Bu Endang, Adit. Kodenya di `src/videos/warga/`.
- Panduan gaya dan API ada di skill `.claude/skills/warga-bantal/`.
- Komposisi preview: `WargaLineup`, `WargaFaces`, `WargaTurn`, `WargaDemo`. Hasilnya di `out/warga/`.

## Serial "Kos Bu Endang" (Warga Bantal), sedang dikerjakan
- Konsep dan naskah episode 1 ada di `KOS-BU-ENDANG.md`.
- Tokoh baru: Dina dan Reza (`DINA`, `REZA` di `src/videos/warga/cast.ts`). Nama pemeran diganti 3 Des 2026 (lihat `KOS-BU-ENDANG.md`).
- Set halaman kos ada di `src/videos/kos/set.ts` (`buildKos()`).
- Dialog: jalankan `...python.exe -I tools/voice_kos.py`. Hasilnya di `public/voice/kos/` dan `src/videos/kos/voice.json`. Casting suara per tokoh ada di `VOICES`.
- **Episode 1 remake v3 (aktif):** komposisi `KosEp1V3` (`src/videos/kos/EpisodeV3.tsx`), naskah di `KOS-BU-ENDANG-S1.md`.
  - Suara: `...python.exe -I tools/voice_kos3.py`. Skrip ini memakai mesin dan cache `voice_kos2.py`; baris lama dipakai ulang, yang baru cuma `b02`, `b14`, `b15`. Hasilnya `src/videos/kos/voice3.json`, klip tetap di `public/voice/kos2/`.
  - Baru di v3: hook Apri menarik koper lalu "10 menit sebelumnya…" (hook memetakan frame ke adegan koper yang asli, jadi kameranya otomatis sama), papan dua sisi "DAFTAR NUNGGAK" / "SELAMAT DATANG" (`buildBoard()`, digambar di canvas), dan baris kedai Dina.
  - Render di GitHub Actions: `gh workflow run render.yml -f komposisi=KosEp1V3 -f potongan=5 -f nama_file=ep1_v3`, hasil diunduh ke `out/kos/ep1_v3.mp4`.
- **Episode 2 "Siapa Dia?" (selesai, 8 Des 2026):** komposisi `KosEp2` (`src/videos/kos/Episode2.tsx`), naskah di `KOS-BU-ENDANG-S1.md`, hasil video `out/kos/ep2.mp4` (63,7 detik, dirender di GitHub Actions).
  - Suara: `...python.exe -I tools/voice_kos_ep2.py` (id klip diawali `c`, hasil `src/videos/kos/voice_ep2.json`). Isti = Laura. Baris Adit (`c04`) diambil dari `public/voice/kos2/manual/adit_ep2.mp3` (rekaman web Tri Nugraha, hanya baris Ep 2); kalau file itu tidak ada, slotnya kosong dengan durasi perkiraan. Waktu per kata Adit diatur manual di `ADIT_SPLIT` (kosongkan kalau rekamannya diganti).
  - Baru di Ep 2: tampilan live Isti (`LiveUI`, kamera 3D = HP-nya, shot ditandai `live: true`), foto Reza dan Dina (`PhotoPost`: adegan foto dipasang jauh di luar set di `PHOTO`, overlay menyisakan jendela `WIN`), close-up dompet (`Wallet`, SVG).
  - Satu render 16 potongan memakan sekitar 150 menit kuota GitHub (dari 2.000 per bulan), jadi render setelah suara lengkap, bukan untuk pratinjau. Cek dulu lewat still.
- **Episode 3 "Traktiran Dua Puluh Ribu" (selesai, 8 Des 2026):** komposisi `KosEp3` (`src/videos/kos/Episode3.tsx`), naskah di `KOS-BU-ENDANG-S1.md`, hasil video `out/kos/ep3.mp4` (55,2 detik; render GitHub Actions 5 potongan = sekitar 22 menit).
- **Episode 5 "Token Listrik" (11 Des 2026, format baru: info + debat):** komposisi `KosEp5` (`src/videos/kos/Episode5.tsx`), 48,0 detik, naskah revisi di `KOS-BU-ENDANG-S1.md`. Suara: `tools/voice_kos_ep5.py` (id klip diawali `f`).
  - **Pemeran suara Indonesia (mulai Ep 5):** `v.pakai_pemeran_indo()` di `voice_kos2.py`. Voice library ElevenLabs lewat API (akun Pool `akuncreator`, paket Starter): Apri = Ipin, Dina = Citra, Bu Endang = Sekar, Reza = Rizky, Adit = Tri Nugraha (+4 semitone, tidak lagi ditempel manual di web). Dipilih pemilik channel dari klip audisi. Penuturnya Indonesia, jadi tiap baris memakai tag emosi dan kata serapan dieja biasa (ATURAN LOGAT hanya untuk suara premade Ep 1-4). Apri dipakai pada kecepatan aslinya (`WHO_SPEED`), tokoh lain 1,12x. Ep 1-4 tidak dibuat ulang; `voice_kos_ep4.py --varian indo` hanya percobaan.
  - Set: halaman kos malam, listrik mati. Satu `SpotLight` ("senter") menempel di samping kamera dan mengarah ke sasaran tiap shot (`torch`, `at`, `angle` di `RAW_SHOTS`); shot pembuka Bu Endang hanya diterangi HP di bawah dagunya (`torch: "under"`). Prop baru: kipas (stiker 45 W di bawah alasnya), laptop, meja + magic com (stiker WARM 50 W), papan "USUL NAMA WIFI: masih 0".
  - Overlay 2D: `Meter` (hook, meteran token 0,00 kWh), `Calc` (hitung listrik sebulan), `MagicCard`, `EndCard` "BAGI RATA atau SESUAI PEMAKAIAN?". Angka: tarif R-1 1.300 VA Rp1.444,70/kWh, dicek ulang 11 Des 2026 (tidak berubah di triwulan IV 2026).
- **Episode 6 "Saweran" (11 Des 2026, debat):** komposisi `KosEp6` (`src/videos/kos/Episode6.tsx`), 53,8 detik. Suara: `tools/voice_kos_ep6.py` (id klip diawali `g`). Isti memakai voice library Zulfa sebagai suara SEMENTARA (klip audisi `out/kos/_suara-coba/audisi_isti.mp3`: Zulfa, Aita, Zulsyifah); kalau pemilik channel memilih yang lain, ganti di `voice_kos_ep6.py` lalu pindahkan ke `PEMERAN_INDO`.
  - Dua waktu di satu set: SEKARANG di teras beratap (Apri dan Isti rebutan HP, Dina datang membawa handuk) dan SATU JAM SEBELUMNYA di halaman (`isFlash`). Tali jemuran (`buildLine`) membentang sepanjang x supaya bajunya menghadap kamera, dan Apri bekerja dari BELAKANG tali supaya wajahnya terlihat. Tali hanya dipasang saat kilas balik.
  - Baru: hujan 2D di atas render (`Rain`, melambat 4x saat gerak lambat lewat `slowT`), kilat (`bolt`), UI live (`Live`: lencana LIVE, penghitung saweran, komentar, ledakan "MAS DASTER"), kamera montase yang mengikuti Apri (`dyn` di `Shot`), SFX `hujan` (loop) dan `petir`.
- **Episode 7 "Modal Segelas Kopi" (11 Des 2026, info):** komposisi `KosEp7` (`src/videos/kos/Episode7.tsx`), 50,1 detik. Suara: `tools/voice_kos_ep7.py` (id klip diawali `h`), Dina dan Apri saja.
  - Set: halaman kos siang, meja latihan di antara tokoh dan kamera. Prop baru: gelas es kopi susu berlabel Rp12.000 (`mkGlass`, lapisan atasnya berubah warna saat es teh Apri tumpah), poster lomba di pagar (`posterTex`), celengan "KEDAI" (`mkPiggy`). Gelas dan celengan punya salinan di lengan kiri Dina untuk saat dipegang.
  - Overlay 2D: `Hook` ("Modalnya berapa?"), `List` (rincian modal, tokoh disembunyikan selama sisipan ini), `Profit` (Rp5.000 x 100 gelas, lalu biaya yang belum dihitung), `EndCard` "Es kopi susu di kotamu berapa?". Angka: total kira-kira Rp7.000 mengikuti studi kopi gerobakan (HPP kopi aren Rp6.791 sampai Rp7.092 per gelas, jurnal IRJE; dicek lewat pencarian 11 Des 2026, isi makalah tidak dibaca penuh). Pembagian per bahan hanya ilustrasi.
- **Episode 8 "Dituduh Maling" (12 Des 2026, pola cerita tuduhan):** komposisi `KosEp8`, 2 menit 34 detik. Narasi orang pertama Apri (`who: "narasi"`, mulut Apri tidak bergerak) plus dialog kunci. Tiga file: `src/videos/kos/Episode8Time.ts` (frame kunci), `Episode8UI.tsx` (layar HP, teks, subtitle, kartu tips), `Episode8.tsx` (daftar shot: tiap shot menyebut kamera, suasana `malam/siang/pagi/gelap/kamar`, pemeran, dan prop). Suara: `tools/voice_kos_ep8.py` (id klip diawali `j`). Trik yang diajarkan: Setelan → Izin aplikasi → SMS. Musik sengaja pelan supaya bisa ditimpa suara tren saat upload. Versi lama "Undangan Nikah" (info + debat, klip `i`) ada di commit `abe8765`.
- **Episode 9 "Seratus Gelas, Nol Rupiah" (13 Des 2026, pola cerita tuduhan):** komposisi `KosEp9`, 2 menit 40 detik. Empat file: `src/videos/kos/Episode9Time.ts` (frame kunci), `Episode9Set.ts` (gang lomba: tiga stan, papan skor, spanduk, gapura; warung malam; prop), `Episode9UI.tsx` (teks pembuka, layar HP, struk, stiker dikelupas, kartu tips; tanpa emoji supaya aman di mesin render), `Episode9.tsx` (daftar shot dengan suasana `sore/pagi/malam`). Suara: `tools/voice_kos_ep9.py` (id klip diawali `k`); tokoh baru Bang Dodi = suara Budi. Frame 0 dirancang supaya terbaca tanpa suara ("100 GELAS TERJUAL / UANG MASUK: Rp0", papan HABIS). Meja stan Dina berubah mengikuti waktu: pagi ada sepuluh menara gelas dan toples penuh, sore papan HABIS. Musik per babak dari `tools/sfx_kos.py`: `tegang` (tuduhan), `bgm` (pagi), `sedih` (Dina diam), `misteri` (penyelidikan), `menang` (terbongkar), `love` (amplop). Kode QR di layar adalah pola acak buatan (`qrBits`), bukan kode sungguhan. Trik yang diajarkan: baca nama penerima sebelum PIN; penjual tunggu notifikasi masuk.
- **Episode 10 "Udah Ada yang Bayar" (17 Des 2026, pola cerita tuduhan yang dibalik):** komposisi `KosEp10`, 2 menit 45 detik. File: `src/videos/kos/Episode10Time.ts`, `Episode10Set.ts` (koper, kamar Apri, kunci, tas belanja, buku kuitansi, papan tiga keadaan sampai dicap LUNAS), `Episode10UI.tsx` (teks pembuka, kuitansi layar penuh, layar live, kartu tips), `Episode10.tsx` (daftar shot di halaman kos `buildKos()`, suasana `pagi/siang/malam/kamar`, kilas balik hitam-putih lewat `bw`). Suara: `tools/voice_kos_ep10.py` (id klip diawali `l`), semua tokoh memakai suara yang sudah ada. Frame 0: "MAU BAYAR KOS Rp750.000 / DITOLAK". Tips: minta kuitansi (dari siapa, berapa, untuk apa, tanggal, tanda tangan). Versi kedua (17 Des 2026): baris 24 jadi "Apri. Minta maaf. Sekarang.", dan ekspresi lucu dipasang satu ketukan per lelucon.
- **Episode 11 "Lowongan dari Bandung" (17 Des 2026, pola cerita tuduhan, final Season 1):** komposisi `KosEp11`, 2 menit 45 detik, satu episode utuh (tidak dipecah). File: `src/videos/kos/Episode11Time.ts`, `Episode11Set.ts` (rantang, mesin kopi, gelas, kedai teras), `Episode11UI.tsx` (grup chat, chat "HRD", peta, layar panggilan, jam yang maju ke 21.00, kartu tips), `Episode11.tsx` (suasana `sore/pagi/malam/gelap`). Suara: `tools/voice_kos_ep11.py` (id klip diawali `m`); narasi baris 16 tidak dibuat supaya durasi aman; pegawai kedai = Velora dengan efek telepon dari `tools/efek_telepon.py`. Di layar: "Kopi Tanah Tinggi" nama karangan, alamat email disamarkan, nomor telepon tidak ditampilkan.
- **Season 2 Episode 1 "Speaker Ketawa Jam Dua" (18 Des 2026, pola cerita keanehan):** komposisi `KosS2Ep1`, 2 menit 50 detik. File berawalan `S2` supaya tidak menimpa Season 1: `src/videos/kos/S2Episode1Time.ts`, `S2Episode1Set.ts` (speaker Bluetooth, terpal penutup kedai, kamar Bu Endang dengan foto Emak), `S2Episode1UI.tsx` (teks pembuka, tulisan "HIHIHI" yang membesar dan tersendat, catatan di balik struk, panggilan video bisu, kartu tips), `S2Episode1.tsx` (suasana `dini/pagi/malam/kamar`; kedai teras dari `Episode11Set`). Suara: `tools/voice_kos_s2ep1.py` (id klip `s2a..`; baris 19 diredam "dari balik pintu"). Tawa bayi dan nenek = efek suara `public/sfx/kos/tawa_*.wav`, dibuat dari suara pemeran yang nadanya dinaikkan (tabel `TAWA` di `S2Episode1.tsx` mengatur kapan dan sekeras apa). Naskah: `KOS-BU-ENDANG-S2.md`.
- **Season 2 Episode 2 "Wajah di Tembok" (19 Des 2026):** komposisi `KosS2Ep2`, 2 menit 43 detik. Mulai episode ini bagian yang selalu sama dipindah ke dua modul bersama: `S2Engine.tsx` (lampu, kamera, pemeran, audio; episode cukup memberi daftar shot, suasana, dunia, dan tabel suara lewat `makeEpisode`) dan `S2UI.tsx` (teks pembuka, caption, label, subtitle, layar live, struk, jam, kartu tips). File episodenya: `S2Episode2Time.ts`, `S2Episode2Set.ts` (kamar Apri dengan noda wajah tiga tahap dan tetesan bening/merah, plastik berlakban, plester dibuka; balkon dengan pot anggrek, retakan, genangan), `S2Episode2UI.tsx` (tiga foto, tes plastik, jalan air), `S2Episode2.tsx`. Kamar bisa diambil dari dua arah: `belakang: false` menyembunyikan tembok bernoda untuk shot "dari tembok" ke wajah orang-orang. Suara: `tools/voice_kos_s2ep2.py` (id `s2b..`). `tools/ukur_gain.py` mengusulkan `LINE_GAIN` dari klip yang sudah jadi. `tools/root_index.py` mendaftarkan komposisi ke Root.tsx di index git tanpa membawa baris sesi lain.
- **Season 2 Episode 3 "Arwah di Live Isti" (19 Des 2026):** komposisi `KosS2Ep3`, 2 menit 43 detik, memakai `S2Engine.tsx` dan `S2UI.tsx`. File: `S2Episode3Time.ts`, `S2Episode3Set.ts` (kamar Isti dengan jendela yang bisa ditutup dan ring light; tembok luar dengan dua jendela bersebelahan, bantal Apri di kusen, dan awan debu 36 butir; papan "SEWA NAIK"; bantal dijemur bertanda TERSANGKA), `S2Episode3UI.tsx`, `S2Episode3.tsx`. Bola putihnya digambar 2D di atas gambar (`Orbs`, `OrbAwal`) karena memang debu di dekat lensa; satu bola yang "tidak ikut hanyut" adalah benda 3D di pundak Isti dan hanya muncul di shot `live: true` (terlihat lewat kamera saja). Tampilan live = kamera di posisi HP (`LIVE_CAM`) ditambah bingkai live dari `S2UI`. Suara: `tools/voice_kos_s2ep3.py` (id `s2c..`).
- **Season 2 dibuat ulang jadi horor sungguhan (19 Des 2026, malam):** sesudah versi pertama, pemilik channel meminta berturut-turut suasana lebih mencekam, ekspresi takut, adegan seram digelapkan, animasi yang tidak kaku, lalu "yg ep 3 bolanya ganti penampakan beneran aja" dan "remake ep 1-2 juga". Yang berubah:
  - **Ekspresi takut** di `src/videos/warga/face.ts` (`EXPRS_TAKUT`): `ngeri` (pupil mengecil, bayangan di dahi, mulut gemetar), `lirik` / `lirikKiri` (melirik tanpa menoleh), `teriak` (menjerit, mata terpejam). Lembar pembanding: `npx remotion still src/index.ts WargaFaces out.png --props='{"who":0,"takut":true}'`.
  - **Look gelap** per episode untuk babak sebelum terbongkar (`seram`/`ekor` di Ep 1, `kamarSeram`/`kamarEkor` di Ep 2, `liveSeram`/`kamarISeram`/`luarSeram` di Ep 3). `Look` di `S2Engine.tsx` punya dua pilihan baru: `goyang` (kamera genggam) dan `sorot` (satu lampu berjarak, supaya wajah terang tetapi tembok di belakangnya gelap; lampu arah menerangi semuanya sama rata).
  - **Lapisan gerak `hidup()`** di `S2Engine.tsx`, dipakai juga oleh Ep 1: napas dan pindah tumpuan, kepala dan tangan saat bicara, sentakan saat wajah berubah, gemetar untuk wajah takut, naik-turun saat tertawa, kamera yang bernapas. Ditambahkan di atas pose apa pun yang ditulis adegan.
  - **Penampakan** `src/videos/warga/penampakan.ts` (kelas `Penampakan`): tiga rancangan (`putih`, `emak`, `bayangan`), tiga raut (`kosong`, `senyum`, `jerit`), pose `toleh` / `tunjuk` / `tunduk` / `melayang`. Pemilik channel memilih `emak`. Lembar karakter: komposisi `PenampakanSheet` (`--props='{"mode":"wajah"}'` untuk wajah) dan `PenampakanLive`; dua komposisi itu hanya terdaftar di salinan kerja `Root.tsx`.
  - **Ep 3 ditulis ulang total: "Nenek di Belakang Isti"** (`S2Episode3*.ts(x)`, suara `tools/voice_kos_s2ep3.py`, 29 baris, 2 menit 50 detik). Tiap Isti live pukul 23.10 ada nenek berdiri di belakangnya, hanya terlihat lewat kamera; ternyata itu jam seorang pengintip naik bangku di luar jendela, dan nenek itu Emak yang berjaga. Aturan di kode: `emak` hanya boleh diisi pada shot `live: true`. Versi lama (bola putih = debu bantal) ada di git `e5f336d`.
  - **Ep 1 dan Ep 2: dialog tidak diubah**, Emak ditambahkan sebagai sosok yang hanya dilihat penonton (prop `emak` di tiap shot): di Ep 1 berdiri di teras saat Adit bilang "ketawanya dua" dan di pintu Bu Endang pada ekor; di Ep 2 di dekat tembok saat Apri tidur membelakanginya dan di belakang Bu Endang serta Adit pada ekor.
  - **Audio hasil render GitHub harus dicocokkan (temuan 19 Des 2026):** video Ep 1 hasil render 5 potongan punya letupan audio ±5 milidetik berskala penuh di detik 41,48 yang tidak ada di sumbernya (Ep 2 dan Ep 3 bersih). Langkah wajib sesudah mengunduh hasil GitHub: render audio saja di laptop (`npx remotion render src/index.ts <Komposisi> out/kos/<kode>_audio_v2.wav --codec=wav`, ±1,5 menit), bandingkan selubung kerasnya per 1/30 detik dengan audio di mp4, lalu pasang audio lokal itu ke gambar GitHub (`ffmpeg -i <mp4 GitHub> -i <wav> -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k`). Ketiga video final 19 Des memakai gambar GitHub dan audio lokal.
  - **Shot yang melihat balik dari arah tembok** (Ep 2 `REV`, `belakang: false`) butuh lampu wajah sendiri (`kamarSeramBalik`): tokoh menghadap tembok, jadi lampu utama ada di belakang mereka dan wajahnya jatuh gelap.
- **Suara suasana Season 2 (19 Des 2026):** pemilik channel menilai versi pertama S2 "kurang mencekam, sound effectnya terlalu ceria buat cerita horror". Sejak itu, sampai keanehannya terbongkar tidak ada bunyi komedi (pop, ding, boing, womp, tetot); gantinya palet seram dari `...python.exe -I -X utf8 tools/sfx_seram.py [nama ...]` (menulis ke `public/sfx/kos/`): alas `seram`, `cekam` (detak jantung), `selidik` (jam dan bas pelan), `kotakmusik`, `angin`, `lega`; sekali bunyi `jreng`, `dentum`, `gedor`, `gesek`, `hembus`, `balik`, `tik`, `lonceng`, `denting`, `bisik`, `tetes`, `detak`, `statik`, `turun`; tawa bergaung `tawa_bayi_gema` dan `tawa_nenek_gema`. Bunyi lama dari `sfx_kos.py` hanya kembali sesudah terbongkar, dan sedikit. Dengung dan hantaman sengaja diberi isi di 200–1.000 Hz karena speaker HP hampir tidak memutar di bawah 200 Hz. Mengganti suara tidak perlu render ulang gambar: `npx remotion render src/index.ts KosS2Ep1 out/kos/s2ep1_audio_seram.wav --codec=wav` (±1,5 menit), lalu gabung ke aliran video lama dengan `ffmpeg -c:v copy`. Versi bersuara lama disimpan di `out/kos/_lama/`.
- **Ekspresi lucu (17 Des 2026):** `src/videos/warga/face.ts` punya sepuluh ekspresi keras tambahan (`EXPRS_LUCU`: melotot, kosong, pusing, duit, ngamuk, mewek, sinis, ngakak, malu, cengo), digambar lebih besar dari ekspresi biasa dan tidak berkedip. Lembar contohnya: `npx remotion still src/index.ts WargaFaces out.jpg --props='{"who":0,"lucu":true}'`. Di hari yang sama arah alis dibetulkan: sebelumnya terbalik, jadi "sedih" beralis marah dan "kesal" beralis sayu di semua episode lama.
  - Set: depan teras, malam (lampu lebih redup dari Ep 3 dan 4, plus vinyet biru 2D). Ponsel Bu Endang menempel di lengan kiri dan diputar balik tiap frame supaya tetap tegak; centong tetap di tangan kanan.
  - Overlay 2D: `Hook` (layar chat generik, file "Undangan Pernikahan.apk", jempol menuju BUKA), `Apk` (ujung nama file dilingkari, gambar atau link lawan .apk), `Threat` (aplikasi terpasang, baca SMS kode bank, tabungan habis), `Steps` (tiga langkah), `Block` (nomor diblokir), `EndCard` "DIPOTONG atau TETAP BAYAR PENUH" dan ajakan mengirim video ke orang tua. Isi faktanya dari naskah; tidak dicek ulang ke sumber luar saat episode ini dibuat.
- **Episode 4 "Password WiFi" (animasi, suara, dan efek siap, 10 Des 2026):** komposisi `KosEp4` (`src/videos/kos/Episode4.tsx`), 89,0 detik. Kartu akhir = satu ajakan komentar, dibacakan bisikan Bu Endang (`e21`, satu-satunya baris bertag `[whispers]`) ("kasih nama WiFi buat nyindir Apri", yang paling lucu dipakai di Bagian 5), karena Ep 1-3 tanpa komentar. Suara: `tools/voice_kos_ep4.py` (di atas mesin `voice_kos2.py`), baris final ada di sana, bukan di naskah S1. Dua aturan penulisan yang ditetapkan dari telinga pemilik channel: **ATURAN LOGAT** (teks ke suara premade harus Indonesia murni: tanpa tag emosi Inggris, kata serapan dieja cara Indonesia seperti `pasword`/`waifai`, subtitle dikembalikan lewat `SUB_FIX`) dan **NASKAH LUWES** (kalimat seperti orang ngobrol, dengan partikel ya/lho/kok, bukan kalimat telegram). Tiga baris Adit dipotong dari rekaman web `public/voice/kos2/manual/semua_ep4.mp3`. Percobaan yang ditolak (voice changer dari satu suara, Gemini TTS, ejaan "Əndang") dicatat di komentar skrip. Efek suara: tiap adegan punya alas bunyi (musik, `jangkrik`, `burung`, `tegang`) dan aksen komedi (`tetot`, `womp`, `boing`, `kaching`, `notif`, `riser`, `dug`) dari `tools/sfx_kos.py`.
  - Suara: `...python.exe -I tools/voice_kos_ep3.py` (id klip diawali `d`, hasil `src/videos/kos/voice_ep3.json`, 55,1 detik). Tanpa Adit, jadi semua baris lewat Pool (Apri, Dina, Reza).
  - Set malam depan pagar = `buildStreet()` di file episode: set halaman `buildKos()` diputar 90 derajat dan dilihat dari luar pagar (koordinat jalan: tembok kos di z = -2, kamera di sisi +z), ditambah badan gedung, jalan, lampu jalan, bulan, gerobak nasi goreng dan penjual siluet. Bisa dipakai ulang untuk Ep 4 (kilas balik), 7, 10, 11.
  - Kalkulator HP (`Calc`, 2D): daftar `CALCS` berisi baris per tampilan (`at` = frame muncul, `strike` = dicoret). Dipakai tiga kali: hook, tagihan membengkak, dan 20.000 - 3.000.
  - Duduk di bangku pakai `SIT` (kaki 1.2 rad, bukan 1.45) supaya telapak sandal tidak menghadap lurus ke kamera. Tangan tokoh tidak sampai ke telinga kalau siku ditekuk: untuk menelepon, lengan diangkat hampir lurus ke atas (`ear` di `dina()`).
  - SFX baru: `tektek` (spatula di wajan) dari `tools/sfx_kos.py tektek`.
- **Episode 1 v2 (arsip, digantikan v3):** komposisi `KosEp1V2` (`src/videos/kos/EpisodeV2.tsx`), suara dari `...python.exe -I tools/voice_kos2.py` (hasil di `public/voice/kos2/` dan `src/videos/kos/voice2.json`), hasil video `out/kos/ep1_v2.mp4`. Suara Adit dari take web ElevenLabs (Tri Nugraha, v4) di `public/voice/kos2/manual/adit.mp3`; titik potongnya di `ADIT_SEGS` (kosongkan kalau rekamannya diganti).
  - Adit lewat Pool (7 Des 2026): `ADIT_ENGINE` di `voice_kos2.py`. `"manual"` (aktif) = rekaman Tri Nugraha +4 dari `manual/adit.mp3`. `"api"` = premade Liam lewat API/Pool, nada dinaikkan `ADIT_API_PITCH = 8` semitone; dicoba di ep1 v2 lalu **ditolak user ("pake liam ga cocok")**, hasilnya disimpan sebagai `out/kos/ep1_v2_adit_liam.mp4`. Voice library dan Voice Design ditolak lewat API di paket gratis, jadi baris Adit tiap episode dibuat manual di web ElevenLabs (semua baris Adit dalam satu teks, diberi jeda), disimpan ke `manual/adit.mp3`, lalu dipotong otomatis. Cadangan klip/timeline Tri ada di `out/kos/_suara-coba/cadangan_adit_lama/`.
  - Akun ElevenLabs: `voice.py`, `voice_kos.py`, `voice_kos2.py` lewat **ElevenLabs Pool** (`D:\Project 2\elevenlabs-pool`, http://localhost:8787) kalau Pool jalan, jadi kredit diambil dari akun mana pun yang masih ada sisa; kalau tidak, pakai key `../video-tanpa-motor/.env`. Logikanya di `../video-tanpa-motor/tools/el_pool.py` (`ELEVENLABS_POOL=off` untuk memaksa pakai key `.env`). `voice_design_kos.py` sengaja tetap pakai key `.env` langsung (desain + simpan voice harus di akun yang sama).
  - Suara = ElevenLabs (`ENGINE = "elevenlabs"`). VoiceStudio/OmniVoice dicoba 4–5 Des 2026 lalu ditolak user ("jelek banget"); aplikasi, model, skrip Colab dan semua file suaranya sudah dihapus. Cabang kode `ENGINE = "voicestudio"` di `voice_kos2.py` sudah tidak bisa dipakai (folder sumbernya tidak ada).
  - Render:
    ```
    npx remotion render KosEp1V2 out/kos/ep1_v2.mp4 --gl=angle
    ```
- **Episode 1 v1 (arsip):** komposisi `KosEp1` (`src/videos/kos/Episode.tsx`), hasilnya `out/kos/ep1.mp4`.
  - Semua timing diambil dari `voice.json`. Blocking tiap tokoh berupa fungsi frame (`apri()`, `endang()`, dan seterusnya).
  - `SHOTS` hanya mengatur kamera dan glow. `NAME_CARDS` untuk kartu nama, `SFX` untuk efek suara.
  - Musik dan SFX dibuat oleh `...python.exe -I tools/sfx_kos.py [nama ...]` dan disimpan di `public/sfx/kos/`. Tanpa argumen semua dibuat ulang; dengan nama (misalnya `srooot sting`) hanya yang disebut.
  - Render:
    ```
    npx remotion render src/index.ts KosEp1 out/kos/ep1.mp4 --gl=angle --concurrency=2 --crf=18
    ```
- Storyboard: komposisi `KosBoard`, dengan frame N = shot N. Hasilnya di `out/kos/_cek/ep1-v1/b*.jpg` dan `board.jpg` di folder yang sama.
- Membuat lembar kontak:
  ```
  COMP=KosBoard node scripts/bridge-stills.mjs out/kos/_cek/ep1-v1/b 0,1,2,3,4,5 1
  ```
  Lalu jalankan `tools/sheet.py` dengan Python venv video-tanpa-motor (PIL hanya terpasang di venv itu).

## Serial "Jarak Satu Meter" (anime 3D, ditunda)
- User menilai wajah anime prosedural "jelek, aneh". Kalau mau dilanjutkan, jalurnya VRoid Studio, ekspor `.vrm`, lalu `@pixiv/three-vrm`.
- Konsep ada di `JARAK-SATU-METER.md`, kodenya di `src/videos/jarak/`.
- Panduan gaya dan API ada di skill `.claude/skills/jarak-anime/`.
- Komposisi: `JarakKey`, `JarakDesign`, `JarakFaces`. Hasilnya di `out/jarak/`.

## Render di GitHub Actions (tanpa laptop)
- Repo private: https://github.com/reyhard45-cyber/shorts-tanpa-motor (dibuat 7 Des 2026). Workflow `.github/workflows/render.yml`, skrip `scripts/cloud-render.mjs`.
- Video dipecah jadi N potongan (default 5, maks 20; akun ini menjalankan sekitar 5 sekaligus, sisanya antre) yang dirender bersamaan di server GitHub (3D lewat CPU, `--gl=swangle`), lalu disambung jadi satu MP4 tanpa jeda audio.
- Sebelum render, perubahan harus di-commit dan di-push dulu (server merender isi repo, bukan isi laptop):
  ```
  git add -A; git commit -m "..."; git push
  gh workflow run render.yml -f komposisi=KosEp1V2 -f potongan=5 -f nama_file=ep1_v2
  gh run watch
  gh run download --name ep1_v2 --dir out/kos
  ```
  Atau dari web: tab Actions > "Render video" > Run workflow, lalu unduh hasilnya di bagian Artifacts (disimpan 7 hari).
- Render pertama 7 Des 2026 (KosEp1V2, 16 potongan): selesai dalam 49 menit dan memakan sekitar 160 menit kuota; hasilnya identik dengan render lokal.
- Kuota gratis repo private 2.000 menit per bulan. Satu render memakan kuota sekitar jumlah potongan × menit per potongan.
- Tes di laptop: `$env:MAX_FRAMES='60'; node scripts/cloud-render.mjs chunk KosEp1V2 0 2 D:\remotion-tmp\t` (ulang untuk indeks 1), lalu `node scripts/cloud-render.mjs combine D:\remotion-tmp\t out/tes.mp4`.

## Render di Google Colab (GPU)
- Satu perintah, merender **isi laptop apa adanya** (tidak perlu commit/push):
  ```
  node scripts/colab-render.mjs KosEp4 ep4
  ```
  Opsi: `--gpu L4|T4|A100` (bawaan L4, kalau penuh pindah ke T4), `--out kos/ep4.mp4`, `--crf 18`, `--frames 150` (tes cepat). Bisa juga dari Dashboard Konten, tahap Render → Colab GPU.
- Urutannya: nyalakan VM → upload `src`, `public`, skrip, `package*.json` (tanpa `node_modules`, `out`, `.env`) → pasang Node 22 + `npm ci` (±2 menit) → render `GL=angle-egl CHROME_MODE=chrome-for-testing` → unduh ke `out/` lewat file `.part` → VM **selalu** dimatikan, juga kalau gagal, Ctrl+C, atau lewat 90 menit.
- Tes 9 Des 2026, Ep 3 (1.653 frame) di L4: render 9m54s, gambar identik dengan render GitHub, file ±1,6x lebih besar. L4 = 2,73 unit/jam (±0,6 unit per episode), T4 = 1,32 unit/jam tapi hanya 2 CPU.
- Butuh Colab CLI yang sudah login (`pip install google-colab-cli`, lalu `colab usage` sekali). Di Windows tidak didukung resmi, tapi new/upload/exec/download/stop jalan.
- **Awas frame rusak:** render Ep 4 di Colab GPU (9 Des 2026) menghasilkan 39 dari 2.543 frame bergambar strip berulang (terlihat berkedip). Periksa setiap hasil render dengan `python -I -X utf8 tools/cek_kedip.py out/kos/epN.mp4`; kalau ada frame kedip, render ulang di GitHub Actions.

## Catatan
- Bundle Remotion menumpuk di `D:\remotion-tmp`. Hapus folder `remotion-webpack-bundle-*` di sana kalau proyek sudah selesai dan tidak ada render yang berjalan.
- Template asli (jembatan) ada di `src/videos/bridge/`. Engine-nya (tinta, lens blur, grade, shading, tekstur) diimpor langsung dari sana, jadi jangan dihapus.
- Hindari brand nyata: jaket ojol teal generik, "STASIUN KAMPUNG", kereta tanpa logo.

## Aturan folder `out/` (dirapikan 9 Des 2026)
- `out/kos/` paling atas hanya berisi video (`epN.mp4`), thumbnail (`epN.thumb.jpg`), dan `dialog_preview_*.mp3`. Jangan pindahkan atau ganti nama video: Dashboard Konten mengenali video dari path-nya, jadi status upload hilang kalau path berubah.
- Gambar cek/still/lembar kontak masuk ke `out/kos/_cek/<episode>/` (mis. `_cek/ep4/`), bukan ke `out/kos/` langsung.
- Suara percobaan, audisi, dan cadangan masuk ke `out/kos/_suara-coba/`.
- Daftar pemindahan 9 Des ada di `out/_pindahan-2026-12-09.csv` (kolom dari → ke) kalau perlu dikembalikan.
