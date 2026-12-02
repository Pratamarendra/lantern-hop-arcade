[![Lantern Hop Arcade — Make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Lantern Hop Arcade — Rank](https://make.fun/badge/best-arcade-game-20261201-2000/Pratamarendra/lantern-hop-arcade/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Lantern Hop Arcade — Reward](https://make.fun/badge/best-arcade-game-20261201-2000/Pratamarendra/lantern-hop-arcade/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# Lantern Hop Arcade

**Lantern Hop** adalah game arcade 2D orisinal: sebuah lentera kertas kecil
melompat di jalan malam yang hujan, gaya jalanan Seoul. Tangkap bintang
untuk skor, hindari genangan hujan, kejar kunang-kunang emas — dan
bertahanlah sampai fajar tiba.

Satu run berlangsung 120 detik dalam 8 wave yang makin cepat dan padat.
Tiap bintang yang ditangkap menaikkan combo (sampai x5), tiap genangan
yang terinjak memakan 1 dari 3 nyawa. Lompat ganda membantumu meraih
bintang yang tinggi — tapi jangan sampai mendarat di air.

## Cara main

- **SPASI / Panah Atas / Klik** — lompat. Tekan 2x untuk lompat ganda.
- **P** — jeda / lanjut.
- **R** — mulai lagi seketika, dari layar mana pun.
- **M** — bisu / bunyi.

Tangkap bintang (+10 × combo), tangkap kunang-kunang emas (+50),
lewati genangan dengan bersih. Bertahan 120 detik sampai fajar untuk menang.

## Yang ada di dalam game

- Jalan hujan Seoul di malam hari: langit gelap, bulan, gedung dengan
  jendela menyala dan papan neon, aspal basah yang memantulkan cahaya.
- Lentera kertas bercahaya dengan wajah, yang miring saat melompat dan
  berkedip saat habis terpercik air.
- Hujan deras, genangan dengan riak, bintang yang berputar dan
  kunang-kunang emas yang berdenyut.
- Efek suara sintetis WebAudio (tanpa file audio): lompatan, bintang,
  kunang-kunang, percikan, pergantian wave, kemenangan dan game over.
- HUD lengkap: skor di atas, nyawa di sudut kiri, nomor wave dan
  progress menuju fajar di sudut kanan, serta layar game over dengan
  skor akhir. Restart instan dengan R — tanpa loading, tanpa menu
  yang berbelit.

## Menjalankan

```sh
node serve.ts
```

Lalu buka <http://localhost:8901> di desktop Chrome. Game ini file
statis murni: tanpa build step, tanpa request network — semua script,
gambar dan suara dibuat oleh kode di dalam `game/`.

Mode screenshot deterministik tersedia lewat query string, misalnya
`?shot=play&seed=7` (lihat `shots.json`).

## Teknologi

- Canvas 2D + ES modules, tanpa library.
- `game/src/` terpisah per tugas: `config`, `random`, `input`,
  `sound`, `world`, `render`, `shots`, `main`.
- `main.ts` (Node 22, standard library saja) menyalin `game/` dan
  `screenshots/` ke `/output` dan menulis `dossier.json` dengan
  `vendor/makefun-game.ts` dari kit.

Dibuat untuk bounty [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000) di make.fun.
