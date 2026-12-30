# Qwirkle Scorekeeper

A mobile-first, dark matte-tile scorekeeper web app for Qwirkle game nights. Built with **Next.js (App Router)**, **TypeScript**, and **Tailwind CSS** — no backend required, all data persists locally in `localStorage` with versioned schema migration and JSON backup export/import.

## Features

- **Matte Tile Aesthetic**: Low-glare charcoal theme (`#121214` – `#1A1A1E`) with subtle wooden tile texture, the 6 classic Qwirkle colors as accents, and crisp SVG shapes (circle, diamond, square, clover, 4-point star, 8-point starburst).
- **Dynamic Ambient Glow**: The screen softly crossfades to the active player's color each turn while maintaining WCAG AA text contrast.
- **Players & Turn Order**: Starts with Eddie, Olivia, Ella, and Britni; supports 2–6 players. Add/remove players on start or mid-game, drag handles to reorder (pointer & keyboard `↑`/`↓` accessible), customize each player's color & shape, or tap a player's card to jump turns. Reordering mid-game keeps the active turn with the same player.
- **3-Zone Active Game Screen**:
  1. Always-visible scoreboard with shape avatars, non-truncating names, crown for the last game's winner, star for the current leader, `ROUND` counter, and next-up indicator.
  2. Scrollable turn log with inline editing (custom keypad modal — never triggers the native keyboard) and undo/delete per entry.
  3. Oversized calculator keypad (`0–9`, `C`, `⌫`, `+ ADD SCORE`) with live pending preview and quick actions (`+12 QWIRKLE!`, `SWAP`, `+ LINE` multi-line summing, `UNDO`, `+6 END`).
- **Stackable Qwirkle Celebrations**: Tap `+12 QWIRKLE!` to add 12 to pending points with Qwirkle-shape confetti, rainbow popup, glow pulse, and WebAudio fanfare — stack extra points or tap again for Double/Triple Qwirkle before submitting.
- **Synthesized WebAudio Sounds**: Cheerful fanfare, add-score chime, swap, undo, and win fanfare via pure WebAudio synthesis (no audio files) with a remembered mute toggle.
- **End Game & Podium**: Prompts who played the last tile (+6 bonus), shows a visual podium, game highlights, confetti shower, and one-tap **Rematch**.
- **Stats & History (`/stats`)**: Per-player games played, wins, win streak, average score, best game, best single turn, and total Qwirkles. Also supports logging past results manually and deleting entries with undo.
- **PWA & Offline-Ready**: Includes `manifest.webmanifest`, custom Qwirkle icons, and an offline-first service worker.
- **Versioned Storage & Backup**: Schema-versioned `localStorage` persistence plus Export/Import JSON backup from Settings.

## Running Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

To run checks and build for production:

```bash
npm run lint
npx tsc --noEmit
npm run build
npm start
```

## Deploying to Vercel

1. Push this repository to GitHub as `qwirkle-scorekeeper`.
2. Import the repository at [vercel.com/new](https://vercel.com/new).
3. Vercel automatically detects Next.js and deploys with zero extra configuration.

## Keyboard Shortcuts (Desktop)

- `0–9`: Enter digits
- `Backspace`: Remove last digit / staged item
- `C` / `Escape`: Clear pending points (or close open modal)
- `Enter`: Submit pending score
- `Q`: Stack `+12 QWIRKLE!`
- `S`: Log `SWAP` turn (when nothing is pending)
- `Ctrl/Cmd + Z`: Undo last pending action or submitted turn
