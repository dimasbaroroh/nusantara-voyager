# Screenshots — NUSANTARA VOYAGER

Real renders of the game's own code (Canvas 2D, headless Chromium), 1280×720.
No generated images, no mockups.

| File | What it shows |
|---|---|
| `01-start-screen.png` | Start screen: title, story, planets, controls |
| `02-jawa-prime.png` | Gameplay: ship at Jawa Prime, survey progress bar, HUD, minimap, mission log |
| `03-borneo-surveyed.png` | Borneo-9 surveyed ✓, cargo 12 Rempah + 10 Kristal, 2/4 planets |
| `04-sumatra-surveyed.png` | Ringed Sumatra Drift surveyed ✓, 3/4 planets, 14 Helium-3 in cargo |

## How they were captured

```bash
cd makefun-space-game/game
python3 -m http.server 8321
CH=~/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
"$CH" --headless --disable-gpu --no-sandbox --disable-dev-shm-usage \
  --window-size=1280,720 --hide-scrollbars --virtual-time-budget=5000 \
  --screenshot=../screenshots/01-start-screen.png "http://127.0.0.1:8321/index.html"
"$CH" --headless --disable-gpu --no-sandbox --disable-dev-shm-usage \
  --window-size=1280,720 --hide-scrollbars --virtual-time-budget=5000 \
  --screenshot=../screenshots/02-jawa-prime.png "http://127.0.0.1:8321/index.html?start=1&near=jawa"
# ... same pattern with ?start=1&near=borneo&surveyed=2 and ?start=1&near=sumatra&surveyed=3
```

The `?start=1`, `?near=<planet>`, `?surveyed=<n>` URL parameters are
built into `game.js` (demo hooks): they auto-start the game and place the
ship in a real game state near a planet. Nothing is staged outside the game.

To capture fresh ones in desktop Chrome instead: open the game, play, and
use Chrome's screenshot / your OS capture at 1280×720.
