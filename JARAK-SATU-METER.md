# Jarak Satu Meter: konsep serial

## Premis
Dua rumah petak di gang sempit. Jendela lantai duanya berhadapan, cuma berjarak satu meter.

- **Laras** (23) perawat shift malam, pulang tiap subuh.
- **Arga** (24) ilustrator lepas, begadang tiap malam.

Jam 5 pagi jadi satu-satunya waktu mereka sama-sama bangun. Mereka belum pernah ngobrol langsung, dan belum tahu nama masing-masing. Komunikasinya lewat **kertas gambar** yang diangkat ke jendela: Arga menggambar, Laras membalas dengan tulisan di layar HP.

**Kalimat pembuka (hook):** "Jendela kami cuma sejauh satu meter. Namanya? Belum tahu."

## Kenapa bikin betah
- **Pertanyaan besar yang belum terjawab:** kapan mereka akhirnya ketemu dan saling tahu nama? Pertanyaan ini yang bikin penonton menunggu episode berikutnya.
- **Ukuran pendek:** satu episode berisi satu pertukaran kertas, 45–75 detik. Ditutup dengan cliffhanger kecil.
- **Penonton ikut membaca:** isi kertas gambar langsung tampil di layar, jadi penonton merasa ikut terlibat. Kolom komentar bisa dipakai untuk usul isi kertas berikutnya.
- **Latar yang dekat dengan penonton:** gang sempit, jemuran, kabel semrawut, azan subuh, tukang sayur. Dekat dengan keseharian penonton Indonesia, tapi dibungkus gaya anime yang manis.

## Karakter
| | Laras | Arga |
|---|---|---|
| Penampilan | Rambut panjang cokelat, poni samping, jepit bunga kuning, scrub hijau tosca dan cardigan krem, ID card | Rambut hitam berantakan, flanel hijau dibiarkan terbuka di atas kaos putih, pensil di telinga, tahi lalat di bawah mata |
| Sifat | Kalem dan perhatian, tapi jahil | Kelihatan cool, aslinya canggung dan gampang salah tingkah |
| Kelemahan | Terlalu capek untuk berani bertindak duluan | Overthinking setiap kali mau mengangkat kertas |
| Ciri visual | Jepit bunga kuning | Kertas gambar dan pensil |

### Pemeran pendukung (pengganggu)
- **Bimo** (10), adik Laras. Suka merebut HP kakaknya dan membalas kertas Arga dengan jawaban ngawur.
- **Bu Romlah**, tetangga lantai bawah. Jemurannya selalu menutup jendela tepat di momen penting. Ini lelucon yang diulang di banyak episode.
- **Mas Kurir**, tukang paket yang selalu salah alamat. Bisa jadi jalan cerita untuk akhirnya ketemu.

## Ciri khas visual
1. **Garis "1 meter"** putus-putus di antara dua jendela, dengan penghitung hari: "Hari ke-12".
2. **Kertas gambar** sebagai pengganti teks dialog, dengan tulisan tangan dan coretan kecil.
3. **Cahaya subuh:** langit ungu, lalu pink, lalu jingga di ujung gang. Cahaya ini jadi penanda waktu setiap episode.
4. **Jemuran Bu Romlah** yang menghalangi momen penting.

## Busur cerita pertama (5 episode)
1. **"Pagi."** Arga tidak sengaja melihat Laras pulang subuh. Ia mengangkat kertas bertuliskan "pagi :)". Laras tidak membalas, lalu jendelanya ditutup. *Cliffhanger:* besoknya ada kertas tertempel di jendela Laras.
2. **"Balasan"** Laras membalas dengan gambar matahari jelek buatannya. Arga senang bukan main. Bimo ikut muncul.
3. **"Jemuran"** Tepat saat Arga mau menulis "nama kamu siapa?", jemuran Bu Romlah menutup jendela. Waktu jemurannya tersingkap, Laras sudah berangkat.
4. **"Salah Paham"** Bimo membalas pakai HP Laras: "kakakku udah punya pacar". Arga patah hati, dan jendelanya tertutup tiga hari.
5. **"Satu Meter"** Laras mengangkat kertas pertamanya sendiri: "itu adikku. namaku Laras." *Cliffhanger:* Arga mengangkat kertas berisi namanya, tapi listrik padam dan gang jadi gelap.

## Format teknis
- Video vertikal 1080x1920, durasi 45–75 detik.
- Karakter berupa anime 3D cel-shaded, dibuat langsung dengan kode di `src/videos/jarak/`.
- **Suara:** dialog sedikit saja. Kekuatannya ada di musik, suara sekitar (ayam, motor lewat, azan dari jauh), monolog batin singkat, dan teks di kertas. Pendekatan ini juga menghemat kuota ElevenLabs.
- **Komposisi yang dipakai:**
  - `JarakKey`: key visual.
  - `JarakDesign`: depan, 3/4, dan belakang.
  - `JarakFaces` dengan prop `who` 0 atau 1: lembar ekspresi.
