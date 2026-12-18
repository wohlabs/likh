# likh 2.0 — work log

Every change made for the likh 2.0 redesign, newest at the bottom.
Branches: `feature/ui-landing-auth-404` (this first redesign batch, UI only; called `feature/ui` until 2026-12-17), `main` (production, never pushed to directly).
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

### Committed the log
- `80d2c03` Add likh 2.0 work log (pushed to `feature/ui`).

### Log in, sign up, 404 redesign
- New `client/components/brand.tsx`: shared palette, Outfit type helper, wordmark, yellow highlight, pill button (with loading/disabled). The landing page still has its own copy until the A/B winner is picked.
- New `client/components/auth/AuthForm.tsx`: one form for both modes, matching the landing page (dark, dot grid, yellow highlight heading).
  - Log in: "welcome back." Sign up: "start your journal." with "no email needed".
  - Log in / sign up toggle; switching keeps the typed username. Both old addresses still work (`/app/users/login`, `/app/users/register`).
  - Show/hide password; Enter moves from username to password, then submits; typed text keeps its case.
  - Sign up shows the server's password rules live as chips that tick off.
  - Clear inline errors (empty fields, password rules, server errors); button shows a spinner while waiting.
  - Sign up now logs you straight in and opens the library (before: sent you back to the login page).
- `client/app/app/users/login.tsx` and `register.tsx` now just render the shared form.
- `client/app/+not-found.tsx`: "this page skipped a chapter." with a button home (or to the library when logged in). The old 404 image is no longer used (file kept).
- Checked in a headless browser at 1280px and 390px: empty-field error, toggle keeps username, sign up → lands in `/app`. Lint clean; no new type errors.
- Not committed yet.

### Log in / sign up, round 2: step-by-step card with animations
Based on Ria's inspiration screenshots (centered card, one step at a time). Kept likh's look (wordmark, Outfit, lowercase, white buttons, yellow accent); left out what the server can't do yet (email, Google, passkeys, password reset).
- Flow: step 1 username → "continue" → step 2 password, with the username locked and a "change" link back.
- Log in ↔ sign up now switch in place: the two routes became one, `client/app/app/users/[mode].tsx` (`/app/users/login` and `/app/users/register` still work; the address updates without reloading). Typed username, password and step are kept.
- Animations (Reanimated, respect "reduce motion"): steps slide in from the right (forward) or left (back); the card resizes smoothly; heading and subtitle fade between modes; focus ring fades to yellow; errors slide in and shake the card; password rule chips pop and turn yellow as they're met.
- Errors with a one-tap fix: no such user → "sign up instead"; username taken → "log in instead"; wrong password → "that password doesn't match."
- Cursor jumps to the password box after "continue", and back to username after "change".
- Footer links to the privacy policy ("by creating an account, you agree to the privacy policy" on sign up).
- `client/components/brand.tsx`: wordmark can be centered; buttons get a proper accessibility label.
- Mock mode now returns the real server's errors for test names: username `nobody` (not found), password `wrong`, sign up as `taken` (`client/mocks/handlers.ts`).
- Checked in a headless browser: every path above, card height animating 260→356px, no console errors, desktop and phone. Lint clean, no new type errors.
- Not committed yet.

### Log in / sign up comparison
- `/dev/compare` now has a page switch (landing · log in · sign up) next to the desktop/phone switch, and shows 2–3 versions side by side.
- Log in and sign up show three versions: original (as on `main`), round 1 (bold "welcome back."), round 2 (current step-by-step card).
- Old versions kept as development-only copies: `client/components/auth/previous/AuthOriginal.tsx`, `AuthBold.tsx`, served by `client/app/dev/auth/[version].tsx`. Delete them once a design is picked.
- `AuthForm` got a `preview` option so the comparison doesn't jump to the library when logged in.
- Waiting on Ria's description of how log in / sign up should look.

### Log in / sign up, round 3: headings back, password checklist
- Ria's call: bring back the round 1 headings in the round 2 card. Log in: "welcome / back." Sign up: "start your / journal." (yellow highlight, centered, fades when switching).
- Subtitles shortened to match ("pick up where you left off." / "pick a username. no email needed.").
- Password rules: pills replaced by a two-column checklist with shorter labels (8+ characters, uppercase letter, lowercase letter, number, symbol (like ! or @), no spaces). Each circle fills with a yellow check and pops when met; text brightens.
- When every rule is met, the list folds into one line: "password looks good." It opens again if a rule breaks.
- `brand.tsx`: `Highlight` can be centered.
- Checked at 1280px and 390px, no console errors; lint and type-check clean. Not committed yet.

### 404 page: six versions to compare
- Ria asked for funnier, better 404 options. Added `client/components/notfound/NotFoundVariants.tsx` with six versions sharing one layout (wordmark, dot grid, "back to home" / "open your library" button, staggered fade-in):
  - A · current: "this page skipped a chapter."
  - B · hiatus: pulsing "status: hiatus" badge, "the author says it'll be back. they always say that.", "last update 404 days ago".
  - C · plot hole: a tilted journal note (ch. 404, #plot-hole #unresolved) that springs in, "plot hole detected."
  - D · comic strip: three panels ("you clicked a link." → "…" → a "404!!" sound effect that pops in), "this page got cut from the anime adaptation."
  - E · untranslated: "ページが / 見つかりません" with a TL note: "it says 'page not found.' we checked twice."
  - F · spoiler: a redacted bar, tap to reveal "…the page never existed."
- `client/app/+not-found.tsx` shows the chosen version (A for now). Previews at `/dev/404/<version>`; `/dev/compare` has a 404 tab.
- Restarted the dev server so new routes register. Checked all six at 1280px and 390px; no console errors; real missing pages still return 404. Not committed yet.

### 404 page: Ria's combined version
- New version ("new"), now the real 404: A's big gray "404" + C's "plot hole / detected." heading + one merged line: "sorry, we know it hurts. the link might be broken, or the page you're looking for never existed. we've noted it." Button and wordmark kept; C's note card left out.
- Removed versions B (hiatus), D (comic strip) and E (untranslated).
- Kept A, C and F only for comparison, plus a development-only copy of main's 404 (`client/components/notfound/previous/NotFoundOriginal.tsx`, with the old illustration).
- `/dev/compare` 404 tab now shows: main · A · C · F · new.
- Checked: a real missing page returns 404 and shows the new version; removed previews redirect home; no console errors. Not committed yet.

### 404 page: final
- Ria picked A: big gray "404" + "this page skipped / a chapter." with the line "sorry, we know it hurts. the link might be broken or the page you're looking for never existed."
- Lives directly in `client/app/+not-found.tsx` (staggered fade-up; "open your library" when logged in, "back to home" otherwise).
- Deleted the other versions, main's copy and the preview route (`client/components/notfound/`, `client/app/dev/404/`) and removed the 404 tab from `/dev/compare`.
- Checked at 1280px and 390px: real missing pages return 404 and show it; no console errors; lint and type-check clean. Not committed yet.

### Log in / sign up and 404 finalized, committed
- Ria marked log in, sign up and 404 as final. Removed the log in / sign up comparison: deleted `client/components/auth/previous/` and `client/app/dev/auth/`, removed the tabs from `/dev/compare` (landing A/B only now), removed `AuthForm`'s preview-only option.
- New rule from Ria: commit messages are always all lowercase.
- Committed and pushed to `feature/ui` (see git log for hashes): log in / sign up redesign, 404 redesign, compare page + this log.

### Fix: likh logo on log in / sign up goes home
- Bug (Ria): clicking the likh wordmark on log in or sign up did nothing. `router.navigate("/")` from inside the `/app` section was ignored.
- Fix: the wordmark now uses `router.dismissTo("/")` in `AuthForm.tsx` and `+not-found.tsx`: goes back to the landing page if it's already in the history, otherwise opens it (no duplicate pages left behind).
- Checked: direct visit to log in, sign up, sign up on the password step, log in reached from the landing page, and the 404 page all land on the landing page; no console errors. Not committed yet.

### Landing B: elements brought back from A
- Ria asked to bring three pieces of version A into B (the current landing page):
  - "read it. write it. / never lose it." heading inside the "how likh works" panel, under the sticker label.
  - "if you read it, / you can write about it." statement right after the "how likh works" panel…
  - …directly above A's four tilted feature cards (notes, screenshots, recaps, lists): fanned on wide screens, 2×2 on phones.
- Order now: hero + app preview → how likh works → statement + cards → scrolling strips → final call to action → footer.
- `client/components/landing/LandingB.tsx` only (cards' pink/blue/beige added to its palette). Checked at 1280px and 390px, no console errors. Not committed yet.

### Landing B: statement + cards moved up
- Ria: moved "if you read it, you can write about it." and the four feature cards above "how likh works".
- Order now: hero + app preview → statement + cards → how likh works ("read it. write it. never lose it.") → scrolling strips → final call to action → footer.
- Spacing adjusted so the gaps stay even. Checked at 1280px and 390px, no console errors. Not committed yet.

### Committed logo fix and landing changes
- Committed and pushed to `feature/ui`: the logo fix and the landing B changes (see git log). `client/env.production` and `server/env` (not created by Claude) left out of every commit.

### Landing page finalized (B)
- Ria picked B. Deleted `client/components/landing/LandingA.tsx` and the compare page (`client/app/dev/compare.tsx`); `?v=a` no longer does anything.
- Renamed `LandingB.tsx` → `client/components/landing/Landing.tsx`; `client/app/index.tsx` just renders it.
- Checked `/` and `/?v=a` both show the landing page with the app preview and cards; no console errors. Not committed yet.

### Landing footer simplified
- Explained to Ria: the header/footer/button differences seen in the A/B comparison came from being logged in (mock login remembered in the browser), not from the designs. Logged-in visitors see "open library" / "open your library"; new visitors see "log in", "get started", "start your journal". Kept that behavior.
- Footer now: wordmark, "© 2026 likh · made with 💛 by woh labs" (the device's own 💛 emoji, swapped in for an Ionicons heart at Ria's request), and a single "privacy" link for everyone. Replaced "made for people who read manga" and the log in / sign up / open library links.
- Checked logged out, logged in, and on a phone; privacy link opens `/privacy`; no console errors. Not committed yet.

### Committed landing finalization (with a slip)
- A `git add` failed partway, so `79e9f34` ("update work log") went out with the landing A / compare page deletions and the rename but without the code using them, which briefly left `feature/ui` on GitHub with a homepage importing deleted files.
- Fixed right away with `7367c85` ("keep landing b as the only landing page"): `app/index.tsx`, `brand.tsx` and the new footer. Not force-pushed, so history keeps both commits. Env files left out.

### Branch renamed, PR opened
- Renamed `feature/ui` → `feature/ui-landing-auth-404` (local and GitHub; old remote branch deleted) so the name matches what's on it: landing page, log in / sign up, 404 (plus mock mode, dev gallery and the draft privacy page).
- Opened a PR into `main` (see GitHub). Merging does not deploy anything; the web app only goes live with `deploy:prod`.
- Remaining screens (navigation, library, manga page, note editor, search, lists, settings) will go on a new branch.

## 2026-12-17 (later): new branch `feature/ui-nav-library`

### Branch
- Created `feature/ui-nav-library` from `feature/ui-landing-auth-404` (so it has the brand pieces) and pushed it. For: navigation + Library.

### Running with real data
- Ria added env files. Only variable names were inspected, never values.
  - `server/env` → renamed to `server/.env` (the name the server reads; git-ignored). Has PORT=3000, MONGODB_URI (Atlas cluster "aninote", likely production), PASSWORD_SECRET, JWT_SECRET, GEMINI_API_KEY.
  - `client/env.production` is an exact copy of the committed `client/.env.production`; left alone.
  - In development the app falls back to `http://localhost:3000`, which matches the server, so no client env change was needed.
- Installed server dependencies (`npm ci` in `server/`).
- Started the real server (`npm run dev` in `server/`): loaded 5 settings, "MongoDB connected", `GET /` → "hello world", protected routes → 401 without login.
- Started the app normally (`npx expo start --web`, not mock mode). Read-only check: log in as a username that doesn't exist → real server answered 400 and the new form showed "there's no account called … sign up instead". No account was created; nothing written.
- Caution: the local server uses the production database and `main`'s server code (which still has the notes security bug until PR #72). Anything created, edited or deleted locally changes real data.

### Re-tested PR #72 (notes security fix)
- Re-ran the 24-check test against a throwaway in-memory database (no real settings or data involved): `fix/notes-auth` (6c69aec) 24/24 passed; `main` (4a4809c) 15/24 (anyone can read or delete a note without logging in, other users can tag/edit it, editing can delete other users' screenshots).
- Temporary copy and test database removed afterwards; the real server on port 3000 was untouched.

### AniList fix on its own branch `fix/anilist-invalid-token` (server, off `main`)
- Symptom: manga pages showed "unknown title", no cover, and "add to library" even with notes. Server log: `AniList request failed: Bad Request`.
- Cause: AniList now answers **400 "Invalid token"** whenever a request carries a bad token. That covers expired ones (AniList tokens last 1 year), plus the text "undefined" or an empty value the app sometimes sends. Before, AniList ignored a bad token on public data. Tested directly: the same query works without a token and fails with `Bearer undefined`.
- Fix (server only, 4 files, in a separate worktree `../likh-anilist-fix` so this branch is untouched):
  - `Utility.ts`: never send "", "undefined" or "null" as a token. Read AniList's error message instead of just "Bad Request". Raise a clear `AnilistInvalidTokenError` for dead tokens.
  - `routes/manga.ts`: if AniList rejects the token, ask again without it (manga details are public). If AniList fails while a saved copy exists, serve the saved copy instead of an error.
  - `routes/custom_lists.ts`: a failed AniList favorite sync no longer crashes the request (it used to hang); the favorite is still saved in likh.
  - `routes/media_entry.ts`: same for reading status. A dead token counts as "not linked", so a local entry is never deleted because AniList couldn't be read.
- Tested against a throwaway in-memory database (no real data): manga with token "", "undefined", "null" and a fake expired token → 200 with title and cover. Throwaway user with a dead AniList token: favorite → 200 and saved, status save/read → 200. Type check passes, no new lint errors.
- Noticed, not changed: saving a reading status for a manga not yet in the library always stores "PLANNING" unless AniList answers (already in `main`).
- `main` now includes PR #72 (notes security fix merged).
- Committed (`8a9f957`), pushed `fix/anilist-invalid-token`, opened PR #77 into `main`. The server must be redeployed on Render after merging.

## 2026-12-17 (later): merges + navigation and library redesign

### Merges
- Committed the pending log notes on `feature/ui-nav-library` (`e6b58c1`).
- Merged `fix/anilist-invalid-token` into `feature/ui-nav-library` (`75c53d7`). ChauLe19 had already merged PR #77 into `main`.
- Merged PR #73 (`feature/ui-landing-auth-404`) into `main` (`687b4d4`, lowercase message). Nothing deploys from that alone; the web app goes live only with `deploy:prod`. The privacy page placeholders (`CONTACT_EMAIL`, `SERVER_HOST`) are still empty.
- `feature/ui-nav-library` already contained everything from the landing branch, so that merge had nothing to bring in. Merged `main` back in (`bbb5ffc`) and pushed.
- Git's default merge messages were amended to lowercase before pushing.

### Navigation (`components/nav/AppNav.tsx`, `app/app/_layout.tsx`)
- The old header (logo, bookmarks icon, theme toggle, user menu) is replaced by:
  - **wide screens (≥ 768px):** a slim left sidebar with the wordmark, library and search, plus "you" (avatar, name, "account & settings") pinned to the bottom.
  - **phones:** a bottom tab bar (library · search · you); the active tab gets a yellow pill. It is hidden in the note editor.
- Manga pages and lists count as "library", so library stays highlighted there.
- Old screens that still need a back button (manga page, note editor, list pages) get a minimal dark header with a back arrow until they're redesigned.
- The sleeping server no longer blocks the whole app: a slim yellow banner says "waking up the server…". The library and you pages wait on their own (skeletons); older screens show a "the server is waking up" panel while the nav stays usable.
- The AniList sign-in redirect and the log-in guard are unchanged.

### Library (`app/app/index.tsx`, `components/library/`)
- Header: "library." with counts, a "filter by title" field, and "add manga" (goes to search; a round + button on phones).
- Chips: all · favorites · each of your lists · + new list (this replaces the separate lists page; the old page is still reachable through "edit list" when a list chip is selected).
- Cover grid: titles under the covers (no gradient), the column count follows the width, skeletons while loading.
- Each cover has a heart (favorite) and ⋯ (lists sheet). On hover-capable screens they appear on hover; on touch screens they're always shown; a long press also opens the sheet.
- Lists sheet: favorites + every list as checkboxes, and "new list with this manga". It is a bottom sheet on phones and a centered card on wide screens. Changes show straight away and are then saved.
- Empty states for an empty library, no favorites, an empty list, no filter matches, and a load failure (with try again).
- Lists now also fetch covers of manga that are only in a list (e.g. AniList favorites), so those show under their chip.

### You (`app/app/settings/index.tsx`, `components/nav/AccountPanel.tsx`)
- "you." page: an account card (name, link AniList / linked, theme, log out), which takes over from the old header menu, plus the "show adult content" switch with an inline "saved." instead of a popup.

### Checked
- Tested with fake data on a separate port (8082) at 1280px and 390px: library, favorites chip, lists sheet (toggle, create list, new chip), title filter, you page, and the manga page in the shell. No page errors. Type check and lint are clean for all new and changed files.
- Bug found and fixed while testing: the cover buttons sat inside the cover link, so clicks did nothing on web. They're now separate from the link (also better for screen readers).
- The real-data copy on 8081 still calls the local server on port 3000.
- Committed (`d93360c`) and pushed to `feature/ui-nav-library`.

### Navigation + library: version B to compare
- Brainstormed and built a second version, behind a dev-only switch (`?ui=b`, kept per tab or frame in `window.name`; production always gets A):
  - **Navigation B** (`components/nav/AppNavB.tsx`): wide screens get a slim top bar (wordmark, a library | search capsule, your name + avatar for "you") instead of the sidebar, so covers get the whole width. Phones get a floating capsule tab bar; only the active tab shows its label.
  - **Library B** (`components/library/LibraryB.tsx`): "hi ria." greeting, then shelves you scroll sideways (favorites, each list, everything) with "see all", plus a dashed "new shelf" button. A view switch offers shelves | grid | list. The list view is compact rows with the lists each manga is in, a heart and ⋯. Empty shelves say how to fill them.
- Library data moved into a shared hook (`components/library/useLibrary.ts`) used by both versions; version A moved to `components/library/LibraryA.tsx` unchanged in look.
- Brought back `/dev/compare` (dev only), now set up for nav + library: A on the left, B on the right, with desktop and phone switches.
- Checked with fake data at 1280px and 390px: shelves, grid and list views, and B stays on after opening a manga. No page errors; lint and types clean for the changed files.
- Committed and pushed to `feature/ui-nav-library`.

### Navigation + library: Ria's mix becomes version B
- From Ria's screenshots: B's top bar, a "wiwi's library." header (the user's name) with A's count line, a "find in library" field (filter icon), the view switch, and A's yellow "add manga".
- View switch order is now gallery | shelves | list. Gallery is the default and is A's layout (chips with counts + "new list", "edit list" for a list, one cover grid). Shelves is B's sideways rows. List is the compact rows. Typing a search on shelves shows the matching covers as a gallery.
- This is now the only version on the branch: removed the sidebar / bottom tab bar version, the `?ui` switch and the separate A/B library files (still in git history). Everything is in `components/library/Library.tsx` and `components/nav/AppNav.tsx` (top bar + floating capsule on phones). The You page got bottom space for the floating bar.
- `/dev/compare` now shows **A = what's on `main` today** next to **B = this branch**. Main runs from a separate copy, `../likh-main` (detached at `origin/main`, own `npm ci`), on port 8083 against the same local server. It's another origin, so you log in once inside its frame.
- Checked with fake data at 1280px and 390px: gallery, shelves, list, search from shelves. No page errors; lint and types clean for changed files. Main's copy loads (200).
- Committed and pushed to `feature/ui-nav-library`.

### Smooth tab switching + one box for find and add
- **Tab animations** (`components/nav/AppNav.tsx`), all skipped when the device asks for reduced motion:
  - phone capsule: the yellow fades across, and the label unfolds on the new tab while it folds closed on the old one (the two icon colours crossfade);
  - wide top bar: the white pill slides between library and search;
  - the page eases in (quick fade + small lift) when you move between library, search and you; not on log in / sign up.
- **Bug fixed:** every tab tap added a new page to the stack (search → library left two libraries open). Library is now always the bottom page (tabs go back to it), search and you replace each other, and Back from either returns to the library.
- **+ / "add manga" and search were the same thing** (both just opened search). Removed the separate button. The "find in library" box now does both: it filters your library as you type, offers "search all manga for 'x'" under the matches, and when nothing matches says "not in your library." with a yellow "search all manga for 'x'" button. Both open search with the manga category and your words filled in. The search tab stays for notes and lists.
- Fixed: on phones the ✕ that clears the find box spilled outside it.
- Checked with fake data: animation frames captured mid-switch on phone and wide, the find box both ways, the stack after tab switches, and Back. No page errors; lint and types clean for changed files.
- Committed and pushed to `feature/ui-nav-library`.

### Desktop: search bar in the top bar, with live results
- Looked at how search works on `main`: the library had a floating search bar (`AdvancedSearchModal`) that, on Enter, called `GET /search?query=` (up to 2 manga flagged "in library", 2 of your notes, 2 of your lists) and showed them in a panel with + add and "show more" into the search page.
- The library | search capsule in the desktop top bar is replaced by that search, made live (`components/nav/GlobalSearch.tsx`):
  - results drop down as you type (after a 300ms pause, from 2 letters; answers to older queries are ignored);
  - manga with a yellow "add" (or "in library"), your notes (manga · chapters, snippet), your lists (count); each group has "see all", and Enter / "see all results" opens the full search page with the words filled in;
  - `/` or ⌘K / Ctrl+K jumps to the bar; Esc or a click outside closes it;
  - adding a manga reloads any open library straight away (`notifyLibraryChanged` in `useLibrary.ts`).
- The wordmark is the way back to the library on desktop. Phones keep the floating capsule (library · search · you).
- Checked with fake data at 1280px: typing, add (library went 8 → 9 behind the panel), notes results, `/`, Esc, Enter. No page errors; lint and types clean for changed files.
- Committed and pushed to `feature/ui-nav-library`.

### One search everywhere (find in library removed)
- Ria asked why "find in library" should stay on phones; the honest answer was it only covered for phone search not being redesigned yet. Agreed instead: one live search on every screen size, and no separate library box.
- `components/nav/Search.tsx` (replaces `GlobalSearch.tsx`):
  - **in your library** comes first, matched on the spot from your own manga (from the first letter, no server);
  - then **manga** (server; ones already shown above aren't repeated; yellow "add" or "in library"), **your notes** and **your lists**, each with "see all"; "see all results" / Enter opens the full search page;
  - **desktop:** the bar in the top bar, results drop down; `/` or ⌘K focuses it, Esc / click outside closes;
  - **phones:** the search tab opens it full screen (keyboard up straight away, "cancel" to close); the capsule shows search as active while it's open.
- New placeholder: "find a manga, note or list" (was "search manga, notes, lists…").
- Library data is now loaded once and shared (`LibraryProvider` in `useLibrary.ts`, wrapped around the app in `app/app/_layout.tsx`), so the search and the library page don't each fetch it; adding a manga from search updates both. It's cleared on log out.
- Library page: removed the "find in library" box and the "search all manga" row; the view switch now sits on the title row at every size.
- Fixed while testing: the desktop bar was squashed to a thin strip.
- Checked with fake data at 1280px and 390px: one letter (library only), full results, add, sheet opens focused, tapping a result closes the sheet and opens the manga. No page errors; lint and types clean for changed files.
- Committed and pushed to `feature/ui-nav-library`.

### Server crash when adding a manga (fix on `fix/add-manga-crash`, off `main`)
- "Why is the server taking so long to boot?" — it wasn't booting, it had crashed. Adding a manga for an account whose AniList token has expired made the AniList call fail, and the route didn't `await` the work (`res.json(addMangaToLibrary(...))`), so the error escaped and Node shut the server down. Creating a note goes through the same function outside any error handling, so it crashed too. The app's banner was waiting for a server that was gone.
- This also happens on the live server: any such user adding a manga or writing a note takes it down for everyone until Render restarts it.
- Fix (server only, separate copy `../likh-add-fix`, branch `fix/add-manga-crash` off `main`):
  - `routes/users.ts`: AniList sync while adding a manga is now optional — if AniList refuses, the manga is still added in likh; the route awaits it, so any other failure returns an error instead of crashing.
  - `routes/notes.ts`: creating a note handles a failure there with an error response instead of crashing.
  - `routes/anilist.ts`: a stored token that can't be read (e.g. the text "undefined") no longer makes the library list fail (it returned 404 = empty library).
- Tested against a throwaway database: user with a dead AniList token → add manga 200, new note 200, library 200 (also with token "undefined"), server still up afterwards. Type check passes; no new lint errors (11 existing kinds unchanged).
- Restarted the local server (it runs this branch's code without the fix, so adding a manga locally can still crash it until the fix is merged in).
- Committed (`5384510`), pushed `fix/add-manga-crash`, opened PR #80 into `main`. Needs a Render redeploy after merge.

### "Relink AniList" prompt (branch `feature/anilist-relink-prompt`, off `main`)
- Problem: when someone's AniList token expires (they last a year; AniList now refuses expired ones), syncing silently stops and nothing tells them.
- Server (`routes/users.ts`): new `GET /users/me/anilist/status` → `{ linked: false }` or `{ linked: true, valid: true | false | null }`. It asks AniList directly (no cache); `null` means AniList didn't answer, so the app stays quiet.
- App (on `main`'s current UI, so live users get it):
  - `components/AnilistRelink.tsx`: checks the status when the app opens, after log in, after relinking and when you come back to the tab. If expired, a toast at the top: "your anilist link expired." + why it matters, with **relink anilist** (opens AniList sign-in) and **not now** (asks again in a day).
  - The header menu shows "Relink Anilist (expired)" and relinks when tapped.
  - Coming back from AniList now updates the app straight away (before, only storage was updated), which re-checks and takes the toast away.
  - Fixed the source of "undefined" tokens: logging in saved a missing AniList token, which the browser stored as the text "undefined". It's no longer saved, and old "undefined" values are cleared on start.
  - Mock mode: log in as `expired` to see the prompt.
- Tested: server against a throwaway database (not linked / dead token / "undefined" / logged out → right answers); app with fake data (toast shows, menu label, relink opens AniList sign-in, "not now" survives a reload, returning with a new token saves it, hides the toast and the menu says "Anilist linked"). Lint clean, no new type errors (two existing ones in `app/app/_layout.tsx` are on `main` too).
- Still to do on the 2.0 branch after this merges: the "you" page's AniList row should show the expired state too, and `app/app/_layout.tsx` will need a hand merge.
- Committed (`45c7bdc`), pushed `feature/anilist-relink-prompt`, opened PR #81 into `main`. Needs a Render redeploy and a web deploy after merge.

---

## Next
Ria picks A or B (or a mix) for nav + library at /dev/compare. After that: manga page.
