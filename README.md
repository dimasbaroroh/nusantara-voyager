# NUSANTARA VOYAGER — Make the best space exploration game

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/dimasbaroroh/nusantara-voyager/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/dimasbaroroh/nusantara-voyager/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

**Bounty:** [make.fun — "Make the best space exploration game"](https://make.fun/bounty/best-space-exploration-game-20261204-1200), $175, 50 places paid.
**Deadline:** Mon 7 Dec 2026, 12:00 UTC = **19:00 WIB, 7 Dec 2026**.
**Status:** playable game built; not submitted (submission needs the maker's
make.fun account / wallet — that step is Dimas's, not done here).

## The game

Tahun 2147. Kapal survei **Garuda-1** memasuki sistem bintang fiktif
**Nusantara**. Survei keempat planet — dinamai dari kepulauan Indonesia —
kumpulkan sumber dayanya, dan pulang sebelum bahan bakar habis.

| Planet | Sumber daya |
|---|---|
| Jawa Prime | Rempah |
| Borneo-9 | Kristal |
| Sumatra Drift (bercincin) | Helium-3 |
| Papua Deep | Bijih Langka |

Ada juga bintang **Surya Nusantara** (panas — jauhi!), **Stasiun Merdeka**
(isi bahan bakar + perbaiki lambung), sabuk asteroid, dan tabung bahan
bakar mengambang.

## How to play locally

```bash
cd makefun-space-game
python3 -m http.server 8080 --directory game
# buka http://localhost:8080 di desktop Chrome
# atau: buka langsung game/index.html
```

Atau bangun salinan `out/` lewat entry program:

```bash
node --experimental-strip-types main.ts   # Node 22+; di sini Node 24
# lalu buka out/index.html
```

## Controls

- **WASD / ←↑↓→** — terbang (dorong ke arah itu)
- **Shift** — dorong cepat (boros bahan bakar)
- **Klik mouse** pada planet / stasiun — kunci target (garis + jarak + panah tepi layar)
- **E** — survei lebih cepat saat di dalam cincin orbit putus-putus
- **P / Esc** — jeda (H = bantuan), **M** — suara, **R** — mulai dari awal

Survei terjadi otomatis kalau kapal melayang pelan di dalam cincin orbit
planet; tahan E untuk mempercepat. Isi bahan bakar di Stasiun Merdeka atau
ambil tabung kuning.

- **Menang:** survei ke-4 planet → layar "MISI SELESAI" (waktu, kargo, lambung).
- **Kalah:** bahan bakar habis, atau lambung 0% (tabrakan asteroid / panas bintang / mendarat keras).

HUD menampilkan: bahan bakar, lambung, kecepatan, arah (heading), waktu,
kargo per sumber daya, planet disurvei 0/4, peta mini sistem, dan log misi.
Suara memakai WebAudio saja (tanpa file eksternal).

## Screenshots

`screenshots/` berisi render asli dari kode game ini, diambil dengan
headless Chrome (lihat `screenshots/README.md` untuk perintahnya).
Untuk mengambil ulang di Chrome desktop: buka game, mainkan / gunakan
parameter demo, lalu tangkap layar:

- `index.html` — layar mulai
- `index.html?start=1&near=jawa` — terbang dekat Jawa Prime
- `index.html?start=1&near=borneo&surveyed=2` — dekat Borneo-9, 2 planet sudah disurvei
- `index.html?start=1&near=sumatra&surveyed=3` — dekat Sumatra Drift

Parameter `?start=1`, `?near=<jawa|borneo|sumatra|papua|station>`,
`?surveyed=<0-4>` hanya menempatkan kapal di keadaan permainan yang nyata —
bukan gambar palsu.

## Files

```
main.ts            entry program (Node 22, stdlib only): game/ -> out/
game/index.html    halaman game
game/style.css     tampilan HUD + layar
game/game.js       seluruh logika game (Canvas 2D + WebAudio, tanpa CDN)
screenshots/       4 tangkapan layar asli dari game
```

Semua aset digambar dengan Canvas 2D / CSS — tidak ada gambar, font, atau
skrip eksternal, tidak ada request jaringan. Nama, seni, dan suara asli,
bukan tiruan game komersial.
