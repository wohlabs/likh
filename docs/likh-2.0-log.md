# likh 2.0 — work log

Every change made for the likh 2.0 redesign, newest at the bottom.
Branches: `feature/ui` (redesign, UI only), `main` (production, never pushed to directly).
Times are US Eastern.

---

## 2026-12-16

### Branch set up
- Created `feature/ui` from `main` (at `4a4809c`) and pushed it to GitHub.
- Agreed rules: no `server/` changes on `feature/ui`; never run `deploy:prod` or `eas update` from it; server fixes go on separate branches off `main`.
- Plan written: mock mode → design tokens → components → navigation → screens one by one → dependency upgrade last.

### Mock mode (see the app without the server)
- Added `client/mocks/` (`fixtures.ts`, `handlers.ts`, `install.ts`): an in-memory fake of every API endpoint (login, library, notes, screenshots, lists, search, AI recap, OCR). AniList calls still go to the real public AniList API.
- `client/services/AxiosInstance.tsx`: loads the mocks only when `EXPO_PUBLIC_MOCK=1` and in development.
- `client/package.json`: added `npm run mock`; lint now covers `mocks/`.
- Fixed two mock bugs found while testing (URLs with an existing `?`, editing a note's images).
- Verified in a headless browser: log in, library, manga page, search, lists all work with no server.

### Component gallery
- Added `client/app/dev/gallery.tsx` (`/dev/gallery`, development only): colors, type, buttons, badges, search bar, cards, light/dark toggle.

## 2026-12-17

### Landing page redesign (`/`)
Iterated with Ria from an inspiration screenshot (bold, dark, sticker style). Decisions, in order:
- Bold dark design with a yellow accent; text wordmark "likh." instead of the logo.
- Font: Outfit (Instrument Serif and Bricolage Grotesque were tried and rejected). Everything lowercase.
- Removed the typing box and the "i have an account" button.
- "Panels" renamed to "screenshots"; OCR wording made accurate ("text detected").
- Fixed the scrolling strip leaving a gap on wide screens; added faded edges.
- Recolored "how likh works"; white call-to-action buttons; more visible "log in"; lighter body text.
- Equal-height step cards; example manga changed to Spy x Family with a bigger poster.
- Fixed buttons showing dark gray for people using the Dark Reader extension (`client/app/+html.tsx` with `darkreader-lock`).
- Applied six content/layout recommendations ("do all"): app preview in the hero, AniList mention, clearer step copy, etc.
- Removed "free to use." — likh will not stay free.
- Font package `@expo-google-fonts/outfit` added; loaded in `client/app/_layout.tsx`. Dot-grid backgrounds added to `client/global.css`.

### A/B comparison
- Split the landing page into `client/components/landing/LandingA.tsx` (previous design) and `LandingB.tsx` (current). `/` shows B; `/?v=a` shows A in development only.
- Added `client/app/dev/compare.tsx` (`/dev/compare`): both side by side at desktop (1280px) or phone (390px) width.
- Fixed the compare frames being cut off halfway (flex shrink).

### Privacy policy (draft)
- Added `client/app/privacy.tsx` (`/privacy`), linked from the landing footer. Written from what the code actually stores and shares.
- Still needs: a contact email and the server host's name (placeholders at the top of the file), and a full read-through before launch.

### Security bug found (server, live users)
- While researching the privacy policy: `GET` and `DELETE /notes/:id` had no login check; `PATCH /notes/:id` and the tag routes didn't check ownership; PATCH could delete other users' screenshots.

### Commits on `feature/ui` (pushed)
- `1d4e00c` Add mock API mode and dev component gallery
- `4bb1a26` Redesign landing page for likh 2.0, with A/B compare
- `c9d210f` Add draft privacy policy page
- Kept `package-lock.json` to just the 7 lines for Outfit (npm had stripped unrelated Linux build markers).
- Left the inspiration screenshot uncommitted.

### Security fix on `fix/notes-auth` (from `main`)
- `6c69aec` Require login and ownership on single-note routes (`server/src/routes/notes.ts` only).
- Tested against a throwaway in-memory database with two users: 24/24 checks pass with the fix; the same checks fail 9/24 on `main`.
- Pushed and opened PR #72 into `main`: https://github.com/wohlabs/likh/pull/72
- **To do (Ria):** merge PR #72, deploy the server, confirm `JWT_SECRET` is set in production. Then merge `main` into `feature/ui`.

### Back on `feature/ui`
- Created this log (`docs/likh-2.0-log.md`).
- Reviewed which routes still need the redesign (see "Next" below).

---

## Next
Pick the A/B landing winner, then redesign the app screens (Library first).
