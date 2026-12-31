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


## 2026-12-18: branch renamed to `feature/ui`, fixes merged in
- Renamed `feature/ui-nav-library` to `feature/ui` and pushed it. The old remote branch name is deleted. Older entries above keep the old name.
- Merged `fix/add-manga-crash` (PR #80) into `feature/ui` (`daee72d`). No conflicts.
- Merged `feature/anilist-relink-prompt` (PR #81) into `feature/ui` (`e4dd4be`).
  - Conflict in `server/src/routes/users.ts`: kept the combined import (`AnilistInvalidTokenError` added).
  - Conflict in `client/app/app/_layout.tsx`: kept the redesigned layout and dropped the old header menu. The AniList redirect now saves the token through `setAnilistLink` (via a ref), so the "expired" toast clears after relinking.
  - tsc and eslint show no new errors in the merged files.
- Deleted `feature/ui-landing-auth-404`, locally and on GitHub (merged in PR #73).
- PRs #80 and #81 are still open against `main`. Merging them there is still needed for production.


## 2026-12-18: manga page redesign (`feature/ui`)
- Rewrote `app/app/manga/[mangaId].tsx` (was ~1,100 lines) into small pieces in `components/manga/`:
  - `MangaHero`: cover, title, chapters/publication status, genres; reading-status pill (opens a status sheet), favorite and lists buttons (reuses `ListSheet` and `useLibrary`). "add to library" when the manga isn't in it.
  - `About`: synopsis folded to 4 lines, and "your notes, summed up" (AI summary as text plus chapter key points).
  - `NoteCard`: chapter pill, date, text (5 lines, search words highlighted), tags, first image with a "+n" count; edit button beside it.
  - `NoteViewerSheet`: full note with images, previous/next (arrow keys on web), edit, delete with a confirm step.
  - `NoteComposer`: the "+ note" sheet replaces the inline form. Chapter range or "whole series", text, tags (with suggestions from this manga's tags), images by picker, drop or paste; text in images is still read with tesseract. Asks before throwing away an unsaved note.
  - `components/Sheet.tsx`: shared bottom sheet / centered card.
- Notes section: search (text, image text, tags), tag filter chips, sort by chapter / newest / edited (tap again to reverse), empty and "no match" states, skeletons.
- Layout: two columns from 900px (manga left, notes right, "new note" button in the header); phones stack, with a floating "+ note" button above the tab bar. Own back link; removed the old native header for this route.
- Added a `success` toast type. Deleted unused `MangaOverviewHeader`, `NoteViewer`, `NewCustomListView`.
- Checked in mock mode (Playwright, 1280 and 390 wide): open note, next note, tag filter, search, sort, add note, change status, delete note, edit opens the editor and comes back, empty manga. No page errors. tsc and eslint clean for the new files.
- Not committed yet.


## 2026-12-18 (later): the rest of the screens (`feature/ui`, local only)
Ria: no commits tonight, keep everything local.
- **Note editor** (`edit_note/[noteId].tsx`): full screen, the same form as "+ note". The form moved into `components/manga/NoteForm.tsx`, shared by the sheet and the editor. In the editor, save only lights up after a change; leaving with changes asks first; AniList notes say to edit them on AniList.
- **Search page** (`app/app/search`): big field, manga / notes / lists tabs, result count, more results while scrolling, query kept in the url.
  - manga: cover grid with "add" / "in library"
  - notes: chapter pill and highlighted words; opens the manga page with that note open (`?note=<id>`)
  - lists: cover stack; opens the library on that list (`/app?list=<id>`)
  - Fixed a crash when switching tabs (old results drawn as the new kind).
- **Lists**: "edit list" in the library opens a sheet to rename, change the description or delete the list (`EditListSheet`; `editList` and `deleteList` in `useLibrary`). `/app/custom-lists` and `/app/custom-lists/<id>` now redirect to the library. Live-search list results go there too.
- **You page**: the AniList row shows "anilist link expired" with a relink button. Removed the theme row, since every page is now dark.
- **Toasts**: dark pill with an icon (success / error / info / loading). Added success and info types; folded `LoadingToast` in.
- First loading screen and root background now use the brand colors.
- Manga page waits for a sleeping server before loading, instead of showing "couldn't find this manga".
- Removed the old native header code from `app/app/_layout.tsx` (no screen uses it now).
- Deleted unused `AdvancedSearchModal`, `ThemeCarousel`, `ThemeDropdown`, `AutoGrowingTextInput`, `LoadingToast`.
- Checked in mock mode at 1280 and 390 wide: manga page, editor, search (all tabs, add, note link, list link), list rename and delete, old list urls, expired AniList, toasts. No page errors. tsc and eslint clean for the changed files.
- Not committed.


## 2026-12-18 (late): old components gone, light mode (`feature/ui`, local only)
- **Cleanup**: deleted the 1.0 theme system and every component that used it:
  - components: `MangaCard`, `NotePreviewCard`, `ThemeBadge`, `ThemeButton`, `ThemeMenu`, `ThemeSearchbar`, `ThemeText`, `ReadMore`
  - the theme context `context/usePersistentTheme.tsx`, and `tailwind.config.js` (Tailwind 4 never read it)
  - the old tests for `ThemeText` / `ThemeButton`
- Removed `PaperProvider` and `VariableContextProvider` from both layouts.
- `global.css` is now Tailwind plus the palette variables and the halftone dots.
- `components/util.tsx` is cut down to the two helpers still in use.
- **Dev gallery** rewritten with the new pieces: palette (current theme), type, buttons, chips/pills, cover cards, note cards, sheet, toasts, waking banner, and a theme switch.
- **Light mode**:
  - `components/brand.tsx` has `DARK` and `LIGHT` palettes. `C` is live: it reads whichever is active, so screens didn't need rewriting.
  - `setPalette()` also sets `--c-*` CSS variables on web; hover classes use them (`hover:bg-[var(--c-panel2)]`).
  - New colours:
    - `onText`: text on C.text-filled chips and buttons
    - `accentInk`: yellow as text, icon or border; a darker ochre in light mode
    - `onError`: text on red buttons
    - `bar`: tab bar background
    - `countOnText`: small counts in selected chips
    - `dots`: halftone
  - `context/ThemeContext.tsx`: dark (default), light or system, saved on the device under a new key (`likh_theme`), so 1.0's saved "light" doesn't carry over. The root view is keyed on the theme: switching redraws everything while keeping the page and back history.
  - You page: dark / light / system control.
  - The landing and privacy pages use the shared palette. The landing's stickers (recap note, feature cards) keep fixed colours in both themes.
  - Palette reads moved out of reanimated worklets (tab bar, auth form) so phones don't keep stale colours.
  - Card hovers (note cards, search results) now work on web: their background comes from a class, via `hoverableBg()`. Before, the inline background always won.
- **Tests**: `__tests__/brand-test.ts` (palette switching, same keys in both themes, `t()`), `__tests__/manga-util-test.ts` (chapter labels, status labels, html to text). 7 pass.
- Checked in mock mode, light, at 1280 and 390: landing, login, relink toast, library, manga page, note viewer, status sheet, composer, search, You, gallery, 404. Switching themes live keeps your place, back history and the saved choice. All the dark-mode flows were rerun and pass unchanged.
- tsc: 0 errors in the client (the old ones went with the deleted files). eslint clean.
- Packages now unused, to remove with the dependency upgrade: react-native-paper, react-dropzone, react-native-dropdown-picker, react-native-reanimated-carousel, jwt-decode, expo-clipboard, expo-blur, expo-image.
- Not committed.


## 2026-12-18 (night): stats page, notes chart, waitlist landing (`feature/ui`, local only)
- **Yellow periods**: the "." after likh / you / library / privacy is bright yellow again in light mode. On the landing page, "write about it." and the step numbers become a yellow marker swipe in light mode.
- **Stats page** (`/app/analytics`):
  - Reached from a new Stats tab on phones and a chart button in the desktop top bar.
  - Tiles: total manga, chapters read, volumes read, chapters planned, mean score, standard deviation.
  - Charts: score and length (titles / chapters / mean score toggles), a status strip, top genres.
  - The numbers come from your AniList statistics when it's linked; otherwise they're worked out from the likh library and AniList's manga details.
  - Expired AniList shows a relink banner.
  - A "your notes" section: notes, chapters noted, manga noted, tags, images, top tags.
- **Notes by chapter** (part of stats): a stock-style chart.
  - One candle per chapter, as tall as the number of notes covering it: green when that's more than the chapter before, red when fewer.
  - A glowing yellow line, plus volume bars for the notes that start at each chapter.
  - Point at a candle (hover or tap) to read it; you can pick the manga.
  - Always on a dark card.
  - Hand-built with Views (no chart library).
  - The maths is in `components/analytics/stats.ts`, with tests.
- **Server** (needed for both features, local only so far):
  - `GET /analytics`: library status and score, note spans (no note text), manga details, AniList stats and planned chapters. Read-only.
  - `POST /waitlist` + `WaitlistEntry` model:
    - checks the email and caps field lengths
    - a duplicate email updates the existing entry
    - a hidden bot-trap field
    - 5 posts per IP per 10 minutes
  - `POST /users` returns 403 when `SIGNUPS_CLOSED=true` (off by default, so nothing changes until it's set). Also fixed a missing `return` after the password-rule error.
- **Waitlist landing (version B)**: same page. "Join the waitlist" replaces "Get started" / "Start your journal". The final section becomes the form:
  - email required; name, how often you read, what you track with, and wishes optional
  - a consent line
  - Log in stays. With sign-ups closed, the register screen redirects to `/`, and "sign up" links become "join the waitlist".
  - Turned on by `EXPO_PUBLIC_SIGNUPS_CLOSED=1`. In dev, `/?v=waitlist` or `/?v=signup` previews either version.
  - Compare page: `/dev/compare?page=landing`.
  - Privacy page has a waitlist section.
- Mock mode:
  - log in as `anilist` for linked-AniList stats
  - Vinland Saga has more notes so the chart has shape
  - waitlist email `taken@example.com` returns an error
- Checks:
  - Stats in mock mode at 1280 and 390, dark and light, as ria / anilist / expired: no page errors.
  - Waitlist flow at both sizes and both themes.
  - Server routes against an in-memory database (sign-up closed and open, analytics, waitlist validation, duplicates, bot trap, rate limit).
  - jest 16/16, tsc and eslint clean.
- Not committed.


## 2026-12-18: landing tweaks (`feature/ui`, local only)
- The small "Works with your AniList" line under the hero button is gone. The hero paragraph now ends with "Works with your [AniList logo]".
  - The logo comes from AniList's own icon, saved as `assets/images/anilist-on-dark.png` and `anilist-on-light.png`.
  - It's the original on dark pages; on light pages the "A" is near-black so it stays visible.
  - Screen readers read it as "AniList".
- Footer: the wordmark, then "Privacy · © year likh · made with 💛 by woh labs" on one line.
- Checked at 1280 and 390 in dark and light: no page errors. tsc and eslint clean.
- Not committed.


## 2026-12-18: You page redesign (`feature/ui`, local only)
- New page: `components/you/YouPage.tsx`.
  - Desktop: a profile card on the left (avatar, name, "8 manga · 3 lists", your stats, log out) and one settings card on the right.
  - Phones: the same cards, stacked.
  - Removed: "your likh account", the separate "reading" section, the save button.
- Settings card:
  - AniList row: logo, "synced" / "not linked" / "link expired, not syncing", with a link or relink button.
  - Theme as three picture cards: dark, light, system.
  - "show 18+ manga" switch.
  - Every setting saves the moment it changes; if a save fails, the switch flips back and a toast says so.
- **Theme saved to the account**:
  - New `theme` field on the user (dark / light / system).
  - `GET /users/me/settings` returns it; `PUT` saves it.
  - `PUT /users/me/settings` now changes only the fields it's sent. Before, it set `allowsAdultContent` from whatever was posted, so saving anything else would have reset it.
  - `ThemeContext` keeps a device copy for pages before log in. After log in it uses the account's theme, and every change goes to the account.
  - Accounts from before this get their device's current choice the first time.
- The old page lives on as `components/you/YouPageCurrent.tsx`, shown with `/app/settings?v=current` in dev. Delete it once a version is picked.
- `/dev/compare?page=you` shows three versions: A main (8083, log in inside its frame), B current, C redesign.
- Checks:
  - Mock mode at 1280 and 390 as ria / expired / anilist: theme switch keeps the page and saves, the 18+ switch saves, "your stats" opens stats, no page errors.
  - Settings save tested on an in-memory database: theme and 18+ don't overwrite each other, and a bad theme is ignored.
  - tsc and eslint clean.
- Not committed.


## 2026-12-18: You page round 2, edit name and picture (`feature/ui`, local only)
- **Stats out of the nav**: no stats button in the desktop top bar and no Stats tab on phones.
  - Stats open from "your stats" on the You page; the You tab stays highlighted there.
  - The stats page has a "← you" link back.
- **Log out last**: phones show it at the very bottom of the page, under the settings. On desktop it's at the bottom of the profile card.
- **Edit profile** (`components/you/EditProfileSheet.tsx`), opened from "edit profile" or the pencil on the avatar:
  - Photo: add / change / remove. Saved right away. Square-cropped and shrunk to 512px on web; phones crop in the picker.
  - Username: 3–24 characters (a–z, 0–9, `. _ -`), saved on "save". A taken name shows an error, and it says you'll log in with the new name.
- **Server**:
  - `GET /users/me` returns `{ id, username, avatar }`.
  - `PATCH /users/me` changes the username: checks the rules, lowercases it, and returns 409 if it's taken.
  - `POST /users/me/avatar` uploads one image (JPEG/PNG/WebP/GIF, ≤ 5 MB) into the images bucket and deletes the previous picture.
  - `DELETE /users/me/avatar` removes it.
  - New `avatar` field on the user. Login returns `avatar`.
  - Users are keyed by their Mongo `_id`. Notes, lists and reading status all store `userId`, and the login token carries the id, so renaming never orphans data.
- **App**:
  - `AuthContext` keeps `avatar`, has `setProfile()`, and re-reads `/users/me` after login so a rename or new picture made on another device shows up.
  - `Avatar` shows the picture when there is one.
- Mock mode: name and picture survive reloads (kept in localStorage); renaming to `taken` gives the "taken" error.
- Checks:
  - Mock mode at 1280 and 390: no stats in the nav, log out below the settings on phones, rename (bad / taken / good, survives reload), add and remove a photo, stats from You and back. No page errors.
  - Server on an in-memory database: rename rules, taken name, the old name can't log in, the library stays with the same token, non-images refused, a picture only served to its owner, a replaced or removed picture's file deleted.
  - tsc and eslint clean.
- Not committed.


## 2026-12-18: waitlist B redone, login logo back arrow (`feature/ui`, local only)
- **Waitlist landing (B)**, after the ISO Meet / Telescope references:
  - The first screen is one centred ask: the likh app tile, "Your manga journal / is almost here.", one line, and an email field with "Join the waitlist" beside it (stacked on phones).
  - Under it: "private beta · have an account? Log in".
  - Floating stickers drift around it on wide screens: a note, tags, a saved screenshot, an AI recap, the notes chart, a "68 chapters with notes" card.
  - **Email only**: the extra questions are gone.
  - The nav has "log in" plus a yellow "join waitlist" that scrolls up and puts the cursor in the email field.
  - The final section uses the same email-only form.
  - The rest of the page (statement, how it works) stays below the hero.
  - Privacy page now says the waitlist collects only an email (and which page version).
- **Login logo** (`components/auth/HomeMark.tsx`): hovering "likh." slides a back arrow in on its left (the wordmark doesn't move), and clicking goes home. Touch screens show the arrow all the time, a little softer.
- Checks:
  - B at 1440 and 390, light and dark: the nav button focuses the email field, bad email rejected, success state, no page errors.
  - Login logo: arrow hidden, shows on hover, goes home; always shown on phones.
  - tsc and eslint clean.
- Not committed.


## 2026-12-18: waitlist links from log in focus the email field (`feature/ui`, local only)
- Every "join the waitlist" way off the log in screen now goes to `/?join=1`:
  - the "new to likh? join the waitlist" link
  - the "no account called …" error's fix
  - the sign-up URL redirect
- The landing page puts the cursor in the hero's email field when it sees `join=1`, like the top-right "join waitlist" button. A plain visit to `/` doesn't take focus.
- Both versions (A sign-up, B waitlist) stay; B is kept for later.
- The error's fix ("sign up instead" / "join the waitlist") is now announced as a link to screen readers.
- Checked at 1280 and 390: all three routes land on `/` with the email field focused. No page errors; tsc and eslint clean.
- Not committed.

## 2026-12-18: phone sheets and search stop sliding the whole screen (`feature/ui`, local only)
- **Sheets** (`components/Sheet.tsx`): on phones the dark backdrop slid up from the bottom together with the card (edit profile, every sheet). Now the backdrop only fades in and just the card rises (RN `Animated`, 280ms; none with reduce motion). Desktop is unchanged.
- **List sheet** (`components/library/ListSheet.tsx`) had its own copy of the same bug; it now uses the shared `Sheet`.
- **Phone search** (`components/nav/Search.tsx`, `app/app/_layout.tsx`): no longer a sliding full-screen modal with "cancel" in the top-right corner.
  - It is drawn in place, with the field at the top, focused, and the tab bar stays on top.
  - To close it, tap Search again or any other tab. Escape and the Android back button also close it.
  - Results leave room for the tab bar.
- Checks:
  - Measured on a 390 phone frame by frame: the backdrop stays full-screen while fading, the card rises, the search field never moves, and the tab bar stays visible.
  - Desktop new-list and add-to-list sheets look right.
  - No page errors; tsc, eslint and 16 jest tests pass.
- Not committed.

## 2026-12-18: phone search bar full height (`feature/ui`, local only)
- The phone search bar was squashed to about 22px: its `flex: 1` (meant to fill a row) shrank its height inside a column. Removed it (and the now-unused `grow` prop).
- The phone bar is also a little bigger: 52px tall, 17px text, larger icons, a bit more space around it. The desktop top-bar search is unchanged.
- Checked at 390: the bar measures 362×52 and there are no page errors. tsc and eslint clean.
- Not committed.

## 2026-12-18: You page drops the "edit profile" button (`feature/ui`, local only)
- The picture's pencil and the "edit profile" button opened the same sheet, so the button is gone. Tapping the picture is now the only way in; screen readers call it "edit profile".
- "your stats" now spans the card on its own, on phone and desktop.
- Checked at 390 and 1280: the picture opens the sheet, no page errors, tsc and eslint clean.
- Not committed.

## 2026-12-18: tapping your name opens edit profile too (`feature/ui`, local only)
- On the You page, the picture, name and counts are now one button that opens edit profile ("edit profile, <name>" for screen readers), so it's clear the name can be changed there too.
- Checked at 390 and 1280: tapping the name opens the sheet, no page errors, tsc and eslint clean.
- Not committed.

## 2026-12-18: committed, PR #83, and merged `main` into `feature/ui`
- Committed the work so far in two commits (server, then client) and opened PR #83 (`feature/ui` → `main`). `client/env.production` stays uncommitted.
- Merged `main` (#81 plus Chau's follow-ups) into `feature/ui`. Two conflicts:
  - `client/app/app/_layout.tsx`: kept the redesign and added main's two changes. The login redirect waits until the saved login is read (`loading`). After linking AniList, the token is cleared from the address bar without leaving the page.
  - `server/src/routes/anilist.ts`: kept the branch version, which already guards against an unreadable token (main's change there did the same).
  - Everything else from main merged on its own: the AniList client ID per environment, opening AniList in the same tab on web, and awaiting the save on link.
- Checks:
  - client and server tsc clean, 16 jest tests pass, no new lint problems.
  - In mock mode at 390 and 1280: logged out goes to log in, a reload keeps you on the page, and returning from AniList clears the token, stays on the page and shows "synced". No page errors.
  - Local server restarts and answers.

## 2026-12-18: PR #83 is a draft until the team review
- `feature/ui` is the latest branch: it has everything on `main`, plus the add-manga crash fix and the 2.0 work. It goes into `main` once, at the end, after the team reviews it.
- PR #83 is now a draft so it isn't merged early. Mark it ready for review once the team signs off.
- The add-manga crash fix (#80) is on `feature/ui` but not yet on `main`. It can go to `main` as a hotfix any time; `feature/ui` already has the same commit.

## 2026-12-18: glass effects, first pass (branch `feature/liquid-glass`, off `feature/ui`, local only)
- New `Glass` piece (`client/components/Glass.tsx`) for things that float over the page. Covers, notes and charts stay solid.
  - iOS 26+: Apple's Liquid Glass via `expo-glass-effect` (~0.1.10, new dependency), in likh's own light/dark.
  - Web: CSS glass. Blur, extra colour from behind, a bright top edge and a soft sheen. Two strengths: "bar" (clearest) and "panel" (frosted, for results you read).
  - Android, older iPhones, or glass off: the solid look from before.
- Used on the phone tab bar, the desktop top bar, and the desktop search field and results.
  - With glass on, the desktop top bar floats over the page, so covers scroll under it. Screens add its height to their top padding (`useTopSpace()`), and the "waking up the server" strip rides under the bar.
- "Glass effects" switch on the You page, under theme. Off by default, and saved to the account like the theme (`glass` in `/users/me/settings` and the user model). It is only shown where glass can be drawn. It stays off while the device asks for less transparency (iOS Reduce Transparency, or the browser's prefers-reduced-transparency).
- Compare: `/dev/compare?page=glass`, A solid (`/app?glass=0`) vs B glass (`/app?glass=1`). `?glass=` is a dev-only preview for that page load and is never saved.
- Checks:
  - Mock mode, 1280 and 390, dark and light. Glass is drawn on the top bar and tab bar, with covers visible through them.
  - Headings on library, search, stats, You and the note editor start at the same place with glass on and off, so nothing is hidden under the bar.
  - The switch saves, survives a reload, and turns back off.
  - No page errors. tsc (client and server), 16 jest tests and eslint pass (2 old warnings).
  - Not yet seen on a real iPhone: needs a new iOS build with Xcode 26.
- Not committed.

## 2026-12-18: calmer phone tab switching, like the portfolio nav (`feature/liquid-glass`, local only)
- Switching tabs on phones felt jumpy. The active tab unfolded its label, which pushed the other tabs sideways, and the new page also faded and lifted in.
- Now, like the portfolio's bottom nav:
  - All three tabs are the same size (64×48) and show only their icon, so nothing in the bar moves.
  - The yellow highlight swaps to the new tab with a quick 150ms fade (none with reduce motion).
  - The new page is there straight away. Wide screens keep their gentle page fade, since they don't use this bar.
- Screen readers still hear each tab's name.
- Checked at 390 with glass on and off: tab positions are identical before and after switching, the page doesn't move, no page errors. tsc, eslint and 16 jest tests pass.
- Not committed.

## 2026-12-18: phone tab pill glides between tabs (`feature/liquid-glass`, local only)
- The quick swap still didn't feel smooth: for a moment both the old and new tab were half yellow, then the page jumped in.
- Now one yellow pill sits behind the tabs and glides to the one you pick (320ms, easing out). Each icon turns dark as the pill lands. The bar keeps its shape: three same-size icon tabs.
- The new page fades in softly on phones (220ms, no lift), in step with the pill. Wide screens keep their fade and small lift. Reduce motion turns both off.
- Search follows too: opening search glides the pill to search, and tapping it again glides back.
- Checked at 390 with glass on and off, sampling the pill every frame: it moves in small easing steps (e.g. 7 → 30 → 58 → … → 143px) in every direction, with no page errors. tsc, eslint and 16 jest tests pass.
- Not committed.

## 2026-12-18: desktop search results are real frosted glass (`feature/liquid-glass`, local only)
- The results under the desktop search box looked almost solid (78% dark / 82% light). Making them clearer showed a deeper problem: they weren't blurred at all, so covers showed through sharp behind the text.
  - Cause: the results sit inside the glass top bar, and a browser won't let anything inside a blurring element blur the page behind it.
  - Fix: on web, `Glass` now draws its surface (tint, blur, edge, shadow) on its own layer behind the content, not on the element that holds the content. The holder's border becomes padding of the same size, so the layout doesn't move.
- Results panel is now 50% dark / 52% light with a heavier blur (36px) and the soft sheen, so covers turn to soft colour and the text stays easy to read.
- The tab pill is now placed against the row of tabs, so it stays lined up with the new layering.
- Checks:
  - Screenshots of the results over covers in dark and light.
  - Glass on and off give the same top bar height and logo position, the same tab bar size (214×62), and the same heading positions on library, search, stats and You.
  - The pill lines up with its tab and still glides. No page errors. tsc, eslint and 16 jest tests pass.
- Not committed.

## 2026-12-18: one search field on the search page (`feature/liquid-glass`, local only)
- On desktop the search page showed two search boxes, the top bar's and the page's own, and they could hold different words.
- Now the top bar hides its search box while you're on the search page. The page's big field (with manga / notes / lists) is the only one. Every other page keeps the search in the top bar.
- The "/" and ⌘K / Ctrl+K shortcuts focus the page's field there.
- Phones already had only the page's field (there's no top bar).
- Checked at 1280 and 390: one field on the search page, "/" focuses it, the top-bar search comes back on the library, no page errors. tsc and eslint clean.
- Not committed.


### manga page tidy-up (`feature/liquid-glass`, local only)
- next to the cover: just the title (and on desktop the actions). the facts moved into the about card's heading: "about · 700 chapters · finished". genres now sit at the bottom of the about card.
- "your notes, summed up" is its own card at the top of the notes, under the "your notes." heading and above the empty state or the note list.
- empty state is just "no notes for this one yet." and its line; the duplicate "write the first note" button is gone.
- "new note" sits right of "your notes." on phones too, like desktop. the floating "+ note" button is gone.
- reading status and lists open as dropdowns under (or above, when there's no room) their buttons on every screen size, instead of a centred card or bottom sheet. new `components/Dropdown.tsx` (transparent modal, measures the button, glass panel, tap outside or escape closes).
- status pill no longer stretches: status, favorite and the list icon sit left-aligned in a row. the list dropdown toggles lists and has the "new list with this manga" field.
- fixed the "create" button getting cut off when the new-list field is in a narrow space (`minWidth: 0` on the input).
- checked in mock mode at 390 and 1280: picking a status saves and closes the menu, escape closes, no console errors. tsc and eslint clean.


### manga page on phones, list shown twice, synopsis codes (`feature/liquid-glass`, local only)
- phones: chapters · finished, then status, favorite and lists now sit under the title, beside the cover (cover 108 wide, 40px buttons; wraps if a phone is too narrow). "add to library" sits there too. the about card below says just "about" on phones; desktop still says "about · 224 chapters · finished".
- the new list showing twice was a mock bug: the mock answered with its own live array, so the app's state and the mock shared it. making a list pushed it in once on the mock side and once on the app side. the mock now copies every reply like a real network does. real servers weren't affected.
- also guarded the new-list field against a double submit (a ref), and the app ignores a list it already has.
- synopses with html codes (`&ldquo;`, `&rsquo;`, `&hellip;`, `&#x2019;`…) now show the real characters.
- checked in mock mode at 390 and 1280: one row per new list (enter and click), status menu fits, no console errors. tsc, eslint and 16 tests pass.


### compare page: dropped finished pages (`feature/liquid-glass`, local only)
- removed "nav + library" and "landing: sign-up vs waitlist" from `/dev/compare`, since both are final. left: "you page" (now the default) and "solid vs glass".
- the landing's `?v=signup` / `?v=waitlist` preview switch in the app itself is untouched.


### compare page: manga page, main vs 2.0 (`feature/liquid-glass`, local only)
- `/dev/compare` now opens on "manga page": A is main (8083) at `/app/manga/35616` ("teacher"), B is this branch at the same page. another manga: `?page=manga&manga=<anilist id>`.
- moved the `likh-main` copy from `687b4d4` (5 commits behind) to the current main, `e802f3b` (no package changes).
- started the branch app in mock mode (8082), main's app (8083) and the local server (3000), which main needs. main's frame asks you to log in once.


### "add to library" vs "new note" (`feature/liquid-glass`, local only)
- two yellow "+" buttons read as the same action. "new note" stays the one yellow action; "add to library" is now a grey pill with the library tab's book icon (`MangaHero.tsx`).
- checked at 1280 and 390 in mock mode; tsc and eslint clean.


### glass toasts, under the top bar on desktop (`feature/liquid-glass`, local only)
- `ThemeToast` (note saved, errors, info, loading) now uses `Glass` (panel strength) when glass is on; the solid pill otherwise.
- there were two toast hosts (root layout and `app/app/_layout.tsx`); the root one won, so offsets set in the app layout did nothing. removed the app-layout one; the root host sets `topOffset` to sit 14px under the top bar (plus the waking notice when the server is asleep) in the app on wide screens. phones and the logged-out pages keep the default.
- the anilist relink toast moves under the top bar too, so it no longer covers the search box.
- checked in mock mode by saving a note: desktop toast top 82 (bar is 68), blur on with glass and off without, phone unchanged at 40. no errors; tsc and eslint clean.


### glass anilist relink toast (`feature/liquid-glass`, local only)
- `AnilistRelinkToast` now uses `Glass` (panel strength) like the other toasts; solid card when glass is off.
- checked in mock mode as "expired": desktop sits at 82 under the top bar, phone at 40, blur on with glass and off without, text stays readable over covers. no errors; tsc and eslint clean.


### slimmer list dropdown (`feature/liquid-glass`, local only)
- list dropdown on the manga page is 240 wide (was 300).
- new-list field: placeholder "add to new list" (was "new list with this manga"); the "+" on the left and the "create" text button are gone, replaced by one round "+" button on the right (grey until you type, yellow when ready, label "create list"). same field in the library's list sheet.
- checked in mock mode at 390 and 1280: creates the list in one row, no errors; tsc and eslint clean.


### list dropdown with many lists (`feature/liquid-glass`, local only)
- tested with 23 lists: the menu ran to the screen edge, the new-list field was cut off on desktop and hidden behind the tab bar on phones, and it scrolled away with the lists.
- now the lists scroll on their own (max 280 tall, about 6 rows) and the "add to new list" field is pinned under them. `Dropdown` takes a `maxHeight` (default 440) so menus never stretch to the screen edge.
- checked at 390 and 1280: menu 345 tall, the last list scrolls into view, field always visible above the tab bar. no errors; tsc and eslint clean.


### phone manga header + library list sheet with many lists (`feature/liquid-glass`, local only)
- phones: cover on the left; title, then status, favorite and lists on the right. the facts line under the title is gone; the about card says "about · ongoing" / "about · 7 chapters · finished" on every screen size again.
- library list sheet tested with 23 lists: the lists scrolled but "add to new list" sat below the screen edge (phone and desktop). now the lists scroll on their own and the field is pinned at the bottom of the sheet (`ListSheet.tsx`).
- checked at 390 and 1280: field visible at the bottom (y 782 / 770) before and after scrolling to the last list; frieren shows "about · ongoing". no errors; tsc and eslint clean.


### you page: redesign kept, theme-switch flicker fixed (`feature/liquid-glass`, local only)
- picked C (the redesign). removed "you page" from `/dev/compare` (left: manga page, solid vs glass), deleted `YouPageCurrent.tsx` and the dev-only `?v=current` switch in `app/app/settings/index.tsx`.
- bug: switching theme made "8 manga · 3 lists" blank out and reload, and "show 18+ manga" flick off then on. cause: the root view is keyed on the theme, so the whole app redraws from scratch; the library lived under it (reloaded) and the 18+ switch started at off until the server answered.
- fix: `LibraryProvider` moved from `app/app/_layout.tsx` to the root layout, above the theme redraw, so the library stays loaded. the 18+ switch remembers its last value per account (module cache) and starts from it.
- checked in mock mode at 1280 and 390: sampled every frame across four theme switches, counts and the 18+ switch never changed. no errors; tsc, eslint and 16 tests pass.


### calmer note filters on phones (`feature/liquid-glass`, local only)
- phones: the three-way sort pill is gone. search and sort share one row: the search field plus a small "⇅ chapter" button that opens a dropdown with plain-word choices: chapter first to last / last to first, newest first, oldest first, recently edited. no arrow to decode.
- tag chips on phones are filled (panel colour, no outline) so they read lighter; the active one is still yellow.
- desktop keeps the segmented sort (it fits in one row there).
- checked at 390 in mock mode: same row, picking "chapter, last to first" puts ch. 101 first, menu closes. no errors; tsc and eslint clean.


### phone sort button: fixed width, arrows, white (`feature/liquid-glass`, local only)
- the sort button is a fixed 112 wide, so the search field stays the same width whatever is picked (was changing with the label).
- white like the active desktop sort pill, with the label and an arrow: "chapter ↑", "chapter ↓", "newest ↓", "oldest ↑", "edited ↓".
- checked at 390 in mock mode: search width 184 for all five choices. no errors; tsc and eslint clean.


### new-note form redesign, A/B on compare (`feature/liquid-glass`, local only)
- redesign (`NoteForm.tsx`, used by the new-note sheet and the full-screen editor):
  - where in the manga is one small line: a "ch. 41 – end" pill plus a "whole series" toggle (it says "chapters instead" when on). was two big fields with "whole series" wrapped onto its own line.
  - the note is the page: no box, bigger text (19/29), it fills the space.
  - tags are one scrolling row above the footer: your tags (white, tap to remove), a small "# tag" field, then suggestions.
  - footer: a round image button, the drop/paste hint on web, save. save is grey until there's something to save (was a faded yellow).
  - saving, images, OCR, discard prompt unchanged.
- the old form is kept as `NoteFormCurrent.tsx` (dev only) for the comparison. dev-only url params on the manga page: `?compose=1` opens the new-note sheet, `&form=current` shows the old form.
- `/dev/compare?page=note`: A current vs B redesign, on frieren (has tags).
- checked in mock mode at 390 and 1280: filled range, text and tags, whole-series toggle, saved ("note saved"); editor page renders with the new form. no errors; tsc and eslint clean.


### new-note form: clearer chapters, "add media" (`feature/liquid-glass`, local only)
- the "ch. 41 – end" pill and the "whole series" / "chapters instead" toggle read as confusing. replaced with a two-way switch, "chapters | whole series" (white = picked, like the sort pill), and when it's chapters, labelled boxes "from [41] to [—]" beside it (wraps under it on phones).
- a new note now starts with the suggested chapter filled in as a real value, selected so typing replaces it. before it was only a grey hint, and leaving it blank quietly saved the note as "whole series".
- the image button now says "add media" next to the icon; web hint is "or drop / paste".
- checked at 390 and 1280 in mock mode: start prefilled 41, switching to whole series hides the boxes, saved note shows ch. 41. no errors; tsc and eslint clean.


### new-note form: chapters as one chip (`feature/liquid-glass`, local only)
- the "chapters | whole series" switch plus from/to boxes still felt cluttered. now it's one quiet chip under the title: "ch. 41 ▾" (or "ch. 41–43", "whole series").
- tapping it opens a small dropdown: "chapters" with two boxes (41 – 43), or "whole series". enter or tapping outside closes it.
- the note text now gets focus when the sheet opens (the chapter is already filled in).
- checked at 390 and 1280 in mock mode: chip updates to "ch. 41–43", whole series and back, saved note shows "ch. 41–43", the sheet stays open when the menu closes. no errors; tsc and eslint clean.


### new-note form: cleaner header (`feature/liquid-glass`, local only)
- removed the manga title under "new note" / "edit note" (the sheet opens over that manga's page) and the bookmark icon on the chapter chip. header is now just the heading, the close button and "ch. 41 ▾".
- checked the sheet at 390 and 1280 and the full-screen editor at 390. no errors; tsc and eslint clean.


### new-note form: "new note for [ch. 41 ▾]" (`feature/liquid-glass`, local only)
- the chip (bookmark icon back) now sits in the heading, so it reads "new note for [ch. 41 ▾]" / "edit note for [ch. 1–3 ▾]". manga title stays out. wraps under the heading if a screen is too narrow.
- checked the sheet at 390 and 1280 and the editor at 390; range save still gives "ch. 41–43". no errors; tsc and eslint clean.


### chapter menu: whole series first (`feature/liquid-glass`, local only)
- in the chapter dropdown, "whole series" now comes before "chapters" (with its from/to boxes).
- checked at 390 and 1280: switching both ways and saving a range still work. no errors; tsc and eslint clean.


### new notes save drafts (`feature/liquid-glass`, local only)
- a new note is kept as a draft on this device while you type (half a second after you stop), per account and manga (`likh_note_draft_<username>_<mangaId>` in AsyncStorage): text, chapters, whole series, tags.
- closing (tap outside, ✕, escape) no longer asks "throw this note away?": it closes and shows a small "draft saved" toast. opening "new note" on that manga again brings the draft back.
- a small "✓ draft saved · discard" line sits above the tags while there's a draft; discard clears it and empties the note. saving the note clears the draft; emptying the note drops it.
- the old prompt stays for two cases: a new note with added images (they can't be kept in a draft) and editing an existing note.
- checked at 390 and 1280 in mock mode: type, close without a prompt, toast, reopen restores text and tag, discard, save clears it. no errors; tsc and eslint clean.


### drafts for note edits too (`feature/liquid-glass`, local only)
- editing a note now keeps a draft as well, one per note (`likh_note_draft_<username>_<mangaId>_<noteId>`). leaving the editor (back, cancel) closes without "throw away your changes?" and shows "draft saved"; opening the note again brings your edit back.
- the draft remembers which version of the note it started from (`modifiedAt`); if the note changed since (saved, or edited on another device), the old draft is dropped instead of overwriting newer text.
- "discard" puts the saved note back; saving clears the draft; undoing your changes by hand drops it.
- the prompt still shows only when images were added or removed (a draft can't hold those).
- checked at 390 and 1280 in mock mode: edit, leave with no prompt, toast, reopen restores, discard returns the saved text, save clears; an out-of-date draft is ignored and removed. new-note drafts retested. no errors; tsc and eslint clean.


### note form: redesign kept, footer tidy (`feature/liquid-glass`, local only)
- kept the redesign: deleted `NoteFormCurrent.tsx`, the `previous` prop on `NoteComposer`, the `&form=current` param and the "new note" page on `/dev/compare` (left: manga page, solid vs glass). `?compose=1` stays as a dev-only shortcut that opens the sheet.
- "draft saved · discard" moved into the footer, just left of the save button, with a check-circle icon. phones stack it ("draft saved" over "discard") because the footer is tight.
- the button is "✓ save" for new notes and edits (was "save note" / "save changes").
- full-screen editor on phones: no "cancel" in the footer ("back" at the top does the same); it overflowed the screen before.
- checked at 390 and 1280, sheet and editor: save stays inside the screen (371 / 374 of 390), draft flows (new and edit) pass. no errors; tsc and eslint clean.


### draft icon, first commit on feature/liquid-glass
- "draft saved" uses a save (floppy) icon instead of the check-circle.
- committed everything on `feature/liquid-glass` (server: glass setting; client: glass, nav, manga page, note form, drafts, toasts, fixes) and pushed the branch. `client/env.production` stays untracked. nothing deployed.


### tag field reads "# add tag" (`feature/liquid-glass`, local only)
- the tag field in the new-note sheet and the editor now reads "# add tag" (was "# tag"), with a space after the #; the empty field is a bit wider so it fits. (tried "#add tag" with no space first, put the space back.)
- checked at 390 for a new note and an edit: placeholder fits, enter still adds the tag. no errors; tsc and eslint clean.


### tag field fits its text (`feature/liquid-glass`, local only)
- the "# add tag" pill had a guessed fixed width, leaving a big gap after "tag". the field is now sized from an invisible copy of its text (same font), so the pill is even on both sides and grows/shrinks as you type.
- checked at 390 in the editor: empty pill 81 wide, "worldbuilding" 114, back to 81 after adding; text never clipped. no errors; tsc and eslint clean.


### chapter chip matches the editor heading (`feature/liquid-glass`, local only)
- in the full-screen editor ("edit note for", 30px heading) the chapter chip is bigger: 44 tall, 18px text and icons (was 34 / 14, sized for the sheet's 22px heading). the sheet keeps the smaller chip.
- checked the editor and the sheet at 390. no errors; tsc and eslint clean.


### edit notes in the sheet, not a page (`feature/liquid-glass`, local only)
- editing a note now opens the same sheet as "new note" over the manga page ("edit note for [ch. 1–3 ▾]"), from the pencil on a note card or "edit note" in the note viewer. saving says "changes saved", closes the sheet and refreshes the list.
- `NoteComposer` takes a `note` to edit; the manga page keeps `editingNote` next to `composing`.
- `/app/manga/<id>/edit_note/<noteId>` is now just a redirect to `/app/manga/<id>?edit=<noteId>`, which opens that note in the sheet, so old links still work.
- removed the full-screen mode from `NoteForm` (`page`, the big chip, the cancel button) and the editor-only rule that hid the tab bar.
- checked at 390 and 1280 in mock mode: card pencil, viewer edit and an old editor link all open the sheet; save updates the list; edit drafts (leave, toast, restore, discard, save) pass. no errors; tsc, eslint and 16 tests pass.


### commit: note sheet for edits, tag field, chip
- committed and pushed on `feature/liquid-glass`: edits in the sheet, the old editor route as a redirect, "# add tag" sized to its text. `client/env.production` stays untracked. nothing deployed.

### 2026-12-19 · note viewer redesign (uncommitted, feature/liquid-glass)
- `NoteViewerSheet` redesigned: chapter as the heading with the date beside it, words first (19/29), images after without the black box, filled tag chips, footer with a "‹ 2 of 4 ›" pager on the left and a round delete + white "edit" button on the right. Delete confirm row and ← → keys kept.
- Old viewer kept as `NoteViewerSheetCurrent` (dev only, `?viewer=current`) for the compare page's new "note viewer" tab.
- Checked in mock mode at 390 and 1280: pager, delete confirm, edit opens the edit sheet, no page errors.
- Ria's call: keep the redesign, but the chapter goes back to the yellow pill (accent bg, dark text) to match the note cards, sized up to 18 for the heading.
- Old viewer deleted (`NoteViewerSheetCurrent.tsx`, the `?viewer=current` param and the compare tab). Only the redesign remains.
- Committed and pushed as `f8acb32` on feature/liquid-glass.

### 2026-12-19 · merges
- `fix/add-manga-crash` (5384510) was already in feature/liquid-glass; nothing new to merge.
- feature/liquid-glass merged into feature/ui (fast-forward; feature/ui had nothing new) and pushed. Draft PR #83 now carries the glass work. Checks: client tsc, jest 16/16, server tsc.

### 2026-12-19 · cleanup
- Deleted feature/liquid-glass (local + origin) after it landed in feature/ui. Local checkout is now feature/ui; future 2.0 work happens there (or on a new branch off it).
- Deleted fix/add-manga-crash too (local, origin, and its likh-add-fix worktree) at Ria's call. PR #80 to main was closed unmerged, so the crash fix reaches main with feature/ui.

### 2026-12-19 · viewer images: slide + arrows (uncommitted, feature/ui)
- New `components/manga/NoteImages.tsx`: a note's images sit in a paging strip you can slide (phone swipe, trackpad); with more than one, a still round glass arrow sits on each edge that has more to see (tap/click to move), plus dots in a glass pill and the thumbnails, all kept in step. One image: no arrows or dots. Remounted per note so each starts at image 1.
- First pass had the arrows nudging; Ria found it too distracting, so they're static now.
- Dots pill removed at Ria's call (arrows + thumbnails are enough).
- Mock note n2 (frieren ch. 12) now has two images (img1, img2) to test with.
- Checked at 390 and 1280: slide → arrows swap, ‹ / › clicks, single-image note shows none, no page errors.

### 2026-12-19 · note form: images row + drafts keep images (uncommitted, feature/ui)
- The "throw away your changes?" prompt is gone everywhere: closing always keeps a draft. Drafts now hold images too, under their own key (`…_media`, written only when the image set changes, not per keystroke): new images (blob: urls turned into data: urls so they survive a reload, with their OCR text) and saved images taken out. If they're too big for storage the words are still kept and the toast says the images weren't. Discard restores the saved images.
- Images moved out of the text area into one scrolling row of 64px thumbnails above the tags (Ria: "like the tags"), ending in a dashed + tile; the words keep the whole page, so no more half-empty sheet or text sliding under images.
- "add media" in the footer only shows when there are no images (the + tile covers it otherwise); the hint becomes "drop / paste more images".
- Checked at 1280 and 390: paste an image → row of 3, close → no prompt + "draft saved", reopen → image and text back, removed saved image stays removed, discard → back to 2 images and saved text. (A full reload in mock mode resets note times, which makes edit drafts look stale; tested with in-app navigation.)

### 2026-12-19 · edit list sheet redesign (uncommitted, feature/ui)
- `EditListSheet` now reads like the list: a quiet "✎ edit list · N manga" label + close, the name as a big xbold heading you type into, the description under it in softer text, no boxes or field labels.
- Footer matches the note viewer: round trash button on the left, save on the right (grey until something changed and the name isn't empty). Delete asks "delete this list? / the manga stay in your library." with keep it / delete.
- Checked at 1280 and 390: rename saves and closes, the chip shows the new name, delete confirm shows and backs out, no errors.

### 2026-12-19 · new list sheet (uncommitted, feature/ui)
- "new list" (library chips and the empty-state button) now opens `EditListSheet` in a `creating` mode instead of the old one-field ListSheet: "+ new list" label, the name as the heading (autofocused, "name your list"), an optional description, and a "+ create list" button (grey until there's a name; Enter works too). No delete.
- `createList` / `createListAndShow` take an optional description, so it's saved with the list. ListSheet now only serves the per-manga sheet (its pinned add-to-new-list field stays).
- Checked at 1280 and 390: name is focused on open, create closes the sheet, selects the new list and shows its description; editing it afterwards shows "edit list · 0 manga".

### 2026-12-19 · filling a list (uncommitted, feature/ui)
- Ria found "use the ⋯ on any cover to add manga to it" unclear. An empty list now says "nothing here yet. / pick manga from your library to put in this list." with an "+ add manga" button.
- New `components/library/AddToListSheet.tsx`: "add manga to [list]" heading, a search field when the library has more than 6 manga, every library manga as a row (cover, title, checkbox) that adds/removes on tap, footer "N in this list" + done.
- The list header always has "+ add manga" next to the edit button, which is renamed "edit list details" (and the sheet label "edit list details · N manga"), since it changes the name/description, not the manga in it.
- Order swapped at Ria's call: "edit list details" first, then "+ add manga".
- "+ add manga" fills yellow (accent, dark text) on hover (`AddMangaButton` in Library.tsx).
- Labels settled with Ria: "✎ edit details" and "+ add to list" (header and the empty-state button); the sheet label reads "edit details · N manga".
- List header on phones: description on its own line (hidden when there's none; "no description yet." dropped), buttons under it. Wide screens keep one row.
- Checked at 1280 and 390: new list → empty state → add manga → tick two → "2 in this list" → search narrows to 1 → done shows both covers.

### 2026-12-19 · library fixes + commit
- List view rows: the whole row (heart and ⋯ included) lights up on hover; before, only the cover/title part did.
- Sheets no longer flash on close: `Sheet` keeps showing what it showed while open until it has faded out (callers clear their state on close, which briefly showed the ⋯ sheet's "new list" version, and could blank the note viewer or flip the list sheet's label). Fixed once in `Sheet`, so every sheet gets it.
- Shelves view: an empty list's text no longer mentions the ⋯ ("nothing here yet. open the list to add manga from your library.").
- Checked at 1280: closing the ⋯ sheet keeps the manga title until it's gone, reopening another manga shows that one, row lights up with the pointer over the heart.
- Committed and pushed everything since f8acb32 to feature/ui (note viewer images, note form images row + image drafts, edit/new list sheets, filling a list, these fixes).

### 2026-12-19 · you page: counts + stats in one line (uncommitted, feature/ui)
- The "your stats" card row is gone; under your name it now reads "8 manga · 3 lists · full stats →", where "full stats →" goes to /app/analytics (turns yellow on hover).
- The picture and the name still open edit profile (now two pressables, the picture carries the screen-reader label); the counts line is no longer inside the edit button.
- Checked at 1280 and 390: line renders on one row, full stats opens the stats page, the name opens edit profile on phone.

### 2026-12-19 · glass switch removed (uncommitted, feature/ui)
- Ria agreed the "glass effects" switch wasn't needed. Removed it from the You page (18+ is the last row now) and the glass setting from ThemeContext: glass is now on wherever the device can draw it, and off when the device asks for less transparency (iOS setting / prefers-reduced-transparency). Note it was off by default before, so this turns glass on for everyone. Old `likh_glass` local value is cleared. The dev `?glass=0/1` preview and the compare page's solid-vs-glass tab stay.
- Server change d5e49de (glass field + settings route) reverted in the working tree; server tsc passes.
- Correction to what I told Ria: feature/ui is still not server-free; it already carries earlier approved server work vs main (analytics, waitlist, users routes incl. theme/avatar, anilist + notes fixes). Only the glass bit is undone.
- Checked at 1280: library bars still draw glass (2 blurred layers), You page has no glass row.

### 2026-12-19 · commit + split planning
- Committed and pushed the You page counts line and the glass switch removal (incl. reverting d5e49de's server bits) to feature/ui.
- Ria wants feature/ui / PR #83 split into smaller reviewable PRs; drafted a split by issue (see chat). #84 (note drafts) needs no server change: drafts live on the device (AsyncStorage).

### 2026-12-19 · split into 7 stacked PRs
- Read the open issues on GitHub to link them right: #14 (notes timeline) is on the stats page; #78 is already on main via #81 but still open.
- Built in a temporary worktree (removed after), each branch on the one before:
  - #86 `fix/expired-anilist-crash` → main (closes #82): the crash fix cherry-picked onto main.
  - #87 `server/stats-waitlist-profile` (analytics, waitlist, profile, theme endpoints; SIGNUPS_CLOSED).
  - #89 `ui/1-foundation`: brand, sheet/dropdown/glass, shell + search bar, contexts, useLibrary, mocks, compare. Temporary `LegacyProviders` in app/_layout.tsx (1.0 ThemeProvider + nativewind vars + PaperProvider) keep not-yet-migrated screens running; util.tsx keeps the 1.0 helpers.
  - #90 `ui/2-library`, #91 `ui/3-manga-notes` (closes #84), #92 `ui/4-you-stats-landing` (closes #30, #14, #46), #93 `ui/5-search-cleanup` (search, gallery, deletes 1.0 + the bridge).
- Every slice: tsc shows only main's 6 old errors (none at the top), lint clean on changed files, jest passes, and it runs in mock mode (library, manga, viewer, composer, you, stats, landing, search checked at 1280 and 390). The top of the stack is byte-identical to feature/ui.
- Closed #78 at Ria's call (shipped in #81).
- Commented on #83 with the order. App parts are review-only until all are in main; deploy:prod only after.

### 2026-12-19 · running against the real server
- Started the server from feature/ui (`npm run dev`, port 3000, server/.env, the database the .env points at, which looks like production) and the app without mock mode on port 8081 (API falls back to localhost:3000). Mock app still on 8082. Login page loads, no errors. I didn't log in or write anything.

### 2026-12-19 · waitlist is the default home page (uncommitted, feature/ui)
- Ria expected the waitlist as the main page. It only showed with EXPO_PUBLIC_SIGNUPS_CLOSED=1, which nothing set (not .env.production either), so the home page fell back to sign up.
- `signups.ts`: closed unless EXPO_PUBLIC_SIGNUPS_CLOSED=0. Home is the waitlist; /app/users/register redirects to /?join=1; login's link says "join the waitlist".
- The server still only blocks sign-up with SIGNUPS_CLOSED=true (not in server/.env). Ria: keep the server as is for now. App-only change, so #87 is unchanged; added to #92 and carried into #93 so the stack still matches feature/ui.
- Checked on the real-server app (8081) at 1280 and 390.

### 2026-12-19 · search tiles: + on the cover, lists compare
- Search page manga tiles: title is one line ending in "…" (was up to 2 lines, so long titles pushed their add button below the others). Checked on phone in mock mode with "frieren": buttons line up. Mock search skips 18+ titles.
- Ria asked about putting add on the artwork instead; recommended a corner + on the cover rather than tap-the-cover-to-add. Ria: yes, and keep two lines.
- Search tiles now: the cover opens the manga, a round yellow + in the cover's top-right corner adds it (turns into a ✓ once it's in your library), titles back to two lines and always take room for two so tiles line up. Checked on phone in mock mode: + adds and becomes ✓, cover still opens the manga.
- /dev/compare got a "lists" tab: main's lists page (port 8083) next to the 2.0 library; &list=<id> shows one list on both sides.
- Ria's `client/env.development.local` (API at localhost, AniList client id) wasn't being read: Expo loads `.env.development.local`. Copied it to the dotted name (git-ignored); the undotted file is not ignored, so careful not to commit it.

### run app for review (2026-12-19)
- restarted the app on :8081 (feature/ui, real server on :3000) so it loads `client/.env.development.local` (api url + anilist client id).
- started main (likh-main worktree, e802f3b) on :8083 so `/dev/compare?page=lists` can show old vs new lists side by side.
- mock app still on :8082.

### search titles one line, ignore undotted env (2026-12-19)
- search tiles: title back to one line with an ellipsis (dropped the two-line clamp and min height).
- `client/.gitignore`: added `env.development.local` (the undotted copy) so it can't be committed.
- added to #89 (gitignore) and #93 (search), merged up the stack.

### ignore env.production (2026-12-19)
- `client/.gitignore`: added `env.production` too. on feature/ui and #89, merged up the stack.

### prs #99 and #100 now target feature/ui (2026-12-20)
- merged main into feature/ui first (feature/ui matched ui/5's last head, already in main; conflicts from main's cleanups resolved by taking main). feature/ui == main after the merge. pushed.
- retargeted #99 (recent manga) and #100 (note dates) to feature/ui: 8 and 7 files, both mergeable. flow: review → merge into feature/ui → feature/ui into main.

### stats page redesign (2026-12-20, branch ui/stats-redesign off feature/ui, not committed)
- notes first: a headline card ("22 notes on 68 chapters across 6 manga", tags + images, top tags as chips; the most used in yellow), then notes by chapter.
- "your library." under it: one "at a glance" card (the numbers in a row with dividers, empty ones skipped, standard deviation folded into mean score as "± 0.71") with the status bar; shorter score + length charts side by side; genres in two columns on wide screens.
- dropped: 11 separate number boxes, the separate status card (mostly empty on desktop), the full-width top tags bars. `Tiles` removed from charts.tsx; `RowBars` takes columns.
- timeline on phones: the whole series fits the width (columns down to 2.5px; scrolls only past that), chapter labels spaced by the width of the numbers and kept inside the chart, the key wraps instead of running off the card.
- compare: before/after screenshots at 1280 and 390 in the scratchpad (stats_compare_*.png). phone page 3085px → 2276px tall.

### stats page rethink (ui/stats-redesign, uncommitted)
- rebuilt the stats page around what you write, not library numbers: a notes hero line ("22 notes on 68 chapters across 6 manga") with tag chips, a "writing over time" weekly bar chart (12 weeks), a "most written about" ranking, a "where in {title}" chapter map, then a compact "your library" card (figures, status strip, top genres).
- dropped: the score and length charts, standard deviation, chapters planned, and the candle-style notes timeline (`NotesTimeline.tsx` deleted).
- `stats.ts`: added `notesPerWeek`, `weekStart`, `chapterCells`; `notedManga` now returns note count and last date. tests: 20/20 pass.

### #50 device-size sweep (mock mode, no code changes)
- 12 screens at 14 widths (320–1920), 168 screenshots: no page errors, no horizontal overflow, no unintended clipped text. tablets fine (744 uses the phone tab bar, 768+ the top bar, 1024 gives two columns).
- found: library title truncates to "ria's libr…" at 320 only; tap targets under 44px on touch (cover heart/⋯ 30×30, clear search 18×20, text links ~18px tall, chips and sort segments 30 tall).

### stats layout finalized (ui/stats-redesign, uncommitted)
- removed the "writing over time" weekly bars (`WeekBars`, `notesPerWeek`, `weekStart` and their test).
- two rows on wide screens (980+): your notes | your library at a glance, then most written about | where in {title}. phones stack in the same order. the separate "your library." heading is gone; the card is now "your library at a glance" with figures in a 2×2 grid when it shares the row.
- checked at 1280 and 390 in light theme, no errors; tsc, eslint and the stats tests (11/11) pass.
- polish pass: the top two cards are now a matching pair (label, one big sentence, a detail line, then a top-5 list at the bottom).
  - your notes: dropped "with 8 tags and 3 images"; added "last one 2 days ago, on {title}"; tags are ranked bars (yellow, share of your notes) instead of chips.
  - your library: "8 manga" sentence (adds chapters/volumes read from anilist), "you score them 9 on average"; dropped the figure grid (completed/reading repeated the status strip, ± sd was jargon); "no status" is "not set"; genres are ranked bars (share of your manga) instead of pill chips, which looked tappable.
  - most written about: compact rows, the count as a big number on the right, no bars; hint without the misleading arrow.
  - chapter map: squares size themselves to fill the card (12–30px), bigger "ch. 4" readout, "32 of 107 chapters have notes".
  - big sentences shrink to 32px when the cards share a row below 1200 wide.
- tags and genres: ranked bars replaced by weighted words (`WeightedWords`): up to 8, bigger and darker the more used, count beside each; the top tag gets the yellow marker. reads like the sentences above and nothing looks tappable.
- chapter map keeps one height whichever manga is picked: readout pinned to the top, legend to the bottom, and the squares size to fit the space between (`fitSquares`; side by side they take the row's height, on phones a fixed 170px with a two-line footer). checked: bottom row 385px for all 5 manga at 1280 and 1000, 801px card on phone.
- hover fix: moving between squares no longer flashes back to "your most"; only leaving the grid resets the readout (checked by sweeping ch. 3 → 7).
- trimmed: your notes no longer has the "last one 2 days ago, on {title}" line; your library leads with "9 avg score" (the manga count is already in the status key; it falls back to "8 manga" when nothing is scored), and the separate "you score them 9 on average" line is gone.
- chapter map title in light mode: the manga name uses the yellow highlighter (dark text on yellow) since dark-gold text was hard to read; dark mode keeps yellow text.
- your library: the status bar, with its key right under it, now sits beside "8 manga", so the notes card has no empty middle. `StatusStrip` split into `StatusBar` + `StatusLegend`; unused `Empty` removed.
- tags: removed the yellow marker from the top tag; size and weight alone show the ranking.
- chapter map title: the manga name is in the accent colour (`accentInk`: yellow in dark, dark gold in light so it reads on white). `Card` titles now take any text, not just a string.

### stats moved onto the You page (ui/stats-redesign, uncommitted)
- the stats page is now a "your stats." section under the profile and settings boxes on the You page (`components/analytics/StatsSection.tsx`); on phones log out stays last.
- removed the "full stats →" link from the profile card; `/app/analytics` now redirects to `/app/settings` so old links still work.
- the source hint now says "link anilist above…" since the anilist row is on the same page.
- checked at 1000, 1280 and 390: no errors, the redirect lands on the You page. note: PR #105 touches the old stats back link and the full stats link, so merging both will need a small conflict fix (keep the deletions).

### stats PR and #103
- committed the stats redesign on ui/stats-redesign (0455f5f) and opened #106 into feature/ui.
- commented on #103 (stats ui wonky on mobile and small screens) with how #106 fixes it and what was checked.
- stopped both mock servers (8082, 8083).
  
### #79 shipped as pr #99 (2026-12-20)
- all split prs (#87, #89–#93) merged into main; #83 closed.
- `feature/recent-manga` off main: the recent commit moved onto main (conflicts: main removed `addMangaNote`, kept that; search imports kept both). pushed, pr #99 (closes #79).

### note dates match the sort (2026-12-20)
- bug: cards showed `modifiedAt` but "newest/oldest" sorts by `createdAt`, so an edited note looked out of order (a dec 24 date among nov 30 notes).
- `noteDate()` in `components/manga/util.ts`: the written date, then "· edited dec 24" if edited on a later day. sorted by "edited", the edit date leads: "edited dec 24 · written nov 30". used by the note card and the viewer (whose date can now wrap).
- mock note n2 is now edited 3 days ago so this shows in mock mode. tests: `noteDate` cases, jest 18/18.
- branch `fix/note-dates` off main, pr opened.

### #50 tap targets and small-phone title (fix/tap-targets → feature/ui)
- found that `hitSlop` does nothing on react-native-web 0.21, so every control relying on it only answered taps on its visible area on the web.
- added `.hit-N` / `.hit-y-N` classes in `global.css`: an invisible ring around a control (padding-free, no layout change). applied with matching `hitSlop` for native to cover buttons, sheet close, list add, viewer arrows, image remove, note edit, clear search (×3), see all (search and shelves), discard, summarize again, read more, full stats, waitlist/sign-up switch, stats back link, tag chips, view tabs, the AniList link button and the top-bar wordmark.
- manga tag chip scroller got 8px vertical padding so it no longer clips the chips' rings.
- library title: 26px below 360 wide and wraps to 2 lines instead of truncating ("ria's libr…" at 320).
- checked in mock mode at 320/390/768 (touch): 153 taps inside the rings reach the right control, no page errors; also captured the real note viewer, shelves view and ⋯ sheet, which the first sweep missed.
- waitlist hero: the whole "private beta · have an account? log in" line is now one link, 44px tall, text 14→16px, with "log in" kept on one line. checked at 320 and 390: tapping the plain text opens log in.

### top bar: avatar only (ui/avatar-only from feature/ui, uncommitted)
- the top-right "You" button shows just your picture, now 40px (was 30), with no name and no outlined pill around it.
- on the You page it gets a 2px accent ring (transparent elsewhere, so nothing shifts); hover fades it slightly. the 48px button keeps the same screen-reader label, "You: account and settings".
- checked in mock mode at 1280, light and dark: no errors, clicking it opens the You page.

### split prs ready, #39 closed (2026-12-19)
- marked #87, #89–#93 ready for review (#86 was already merged into main by ChauLe19).
- closed #39 (theme sync across open tabs) as not planned, with a comment: system mode already follows the device live, a manual choice reaches other tabs on refresh; a web `storage` listener would cover the rest if ever wanted.

### #79 access frequent manga: "recent" (2026-12-19, not committed)
- merged origin/main into feature/ui with --no-commit: nothing new (main only has #86, already in feature/ui), so the merge was aborted, no commit.
- prototyped three options (a: "jump back in" strip, b: "recent" chip, c: recent in search); ria picked b + c. prototype removed.
- "recent" = library manga ordered by latest note, with the highest chapter noted ("ch. 41 · 2d ago"; just "2d ago" if no chapter).
  from GET /analytics (no server change). one shared copy (`components/library/useRecent.ts`), fetched again when over a minute old,
  after a note is saved or deleted (`markRecentStale` in NoteForm and notes.service), or for another user.
- library: "recent" chip after "all" (only once you have notes), captions under covers and in list rows, a "recent" shelf first in shelves view,
  refreshed when the library comes back into focus. empty text: "no notes yet."
- search: before you type, the top-bar dropdown (desktop) and the search tab (phones) show your 5 most recent manga; "see all" opens the library on "recent".
- note: recency uses when a note was written, not edited (analytics only sends createdAt).
- also fixed the stale "two lines" comment on the search tile (belongs in #93).
- checked: tsc, eslint, jest 16/16, mock mode at 1280 and 390 (a new note jumps to the top of recent). all dev servers stopped.

### log in / sign up remember the username (2026-12-26)
- ria's request: type a username, tap the likh mark to go back to the landing page, return, and it's still there.
- one value in memory, shared by log in and sign up. gone after you log in, or when the app is closed or the page is refreshed. the password is never kept.
- where you come back to (ria's call): the password if you had pressed continue, the username if you had only typed it.
  if there's no such account, you come back to the username, since there's no password to enter.
- the error now reads: there's no account called "wiwi" → join the waitlist. the name was briefly in italics; ria prefers quotes, the same on every platform.
- checked: new jest test (both forms, which step you come back to, cleared after log in, the error), jest 18/18, tsc, eslint, web export; log in tried on the ios simulator. sign up is only covered by the test while sign-ups are closed.
- merged feature/ui in after #100, #106, #110, #113 and #118 (log conflict only, kept both sides).

### branch cleanup and logo for github (2026-12-26)
- pulled `main`, `feature/ui`, `feature/perf`, `feature/server`. deleted the branches of merged prs, local and on github.
- #116 and #117: merged feature/ui in (log conflicts only). they also merge cleanly with each other now, in either order.
- drew a 1280x640 social preview for the github repo: the likh wordmark on the dark dotted background. not in the repo, it's uploaded in github's settings.

### library: "try again" flicker (2026-12-26)
- found by ria on localhost: on "couldn't load your library", pressing "try again" flashed "your library is empty / find a manga" and then went back to the error.
- cause: `load` cleared the error before the new attempt had an answer, so for a moment it looked like an empty library.
- now the error stays up, with a spinner on the button, until the library has loaded.
- a failed refresh no longer wipes a library that's already on screen.
- checked: new jest test, jest 17/17, tsc, eslint. not clicked through in a browser.
- not changed: a saved login the server no longer accepts still shows this error instead of the log in page.
  
### app icon (2026-12-26, ui/app-icon)
- replaced expo's grey placeholders. likh now has two logos (ria's call):
  - the full "likh." where there's room: splash screen, site header, github preview.
  - the mark, for small squares: app icon, android icon, browser tab. it's the "l." slanted like a pen, with a cap line, and the yellow dot as ink.
- the splash and android backgrounds are dark instead of white.
- the web gets the tab icon on the next deploy; the app icon and splash need a new app build.

### 2026-12-25 · header less see-through (`ui/header-glass`, into feature/ui)
- Ria's screenshot: page text showed sharply through the top bar, over the logo and search box. Cause: the bar was only 42% solid and relied on the browser's blur; when the browser doesn't draw the blur, everything behind shows. Same picture reproduced by turning blur off.
- New `header` strength in `Glass.tsx` (95% solid, no shine, softer shadow), used only by `TopBar`. The phone tab bar, menus and search results keep their glass.
- Checked at 1280, dark and light, blur on and off, note viewer open, search results open. tsc, eslint, jest 16/16.
- Search results had the same weakness, so they got the same treatment: new `results` strength (96-97% solid), used only by the top bar's search results. Checked dark and light, blur on and off.

  ### #106 conflicts fixed (2026-12-25)
- merged feature/ui into ui/stats-redesign. the old stats page and the "full stats" link stay removed; the anilist button keeps its tap area from #105; log keeps both sides.
- checked: tsc, eslint, jest 18/18.
  
### local cleanup (2026-12-25)
- pulled the latest: `main`, `feature/ui`, `fix/note-dates` and `ui/stats-redesign` match github.
- removed four extra working folders, all clean and already merged into main: `likh-a11y`, `likh-avatar`, `likh-main`, `likh-relink`.
- deleted 13 local branches already merged into main. left: `main`, `feature/ui`, `fix/note-dates`, `ui/stats-redesign`, `perf/optimization`.
- kept `likh-perf`: its `perf/optimization` edits are not committed or pushed.

### "whole series" square on the chapter map (2026-12-26, ui/whole-series-square)
- chaule19's review of #106: notes on the whole series counted in the ranking but had no square, so the numbers didn't add up. they now get the first square, outlined, only when there are any.
- "n notes on m chapters" counted the whole series as a chapter; it no longer does. a note on ch. 0 gets a square too.
- checked: new jest tests, tsc, eslint; looked at 1280 and 390 against a local test server.

### #100 note dates: one format in the note viewer (2026-12-25)
- chaule19 asked for the same date line whatever the sort, edit date first, "created" instead of "written".
- viewer: always "edited dec 24 · created nov 30", or "created nov 30" if never edited (`noteViewerDate()`). cards unchanged: their date still follows the sort.
- merged feature/ui in (log conflict only, kept both sides).
- checked: tsc, eslint, jest 20/20, mock mode at 1280 (chapter, newest, edited) and 390, no page errors.

### expired login goes to log in (2026-12-26, ui/expired-login)
- when the server no longer accepts your saved login, likh logs you out and shows log in, instead of "couldn't load your library" with a button that can't help.
- only for a refused login: other errors, or a 401 about someone else's list or picture, don't log you out. a late answer to an old login can't end a new one.
- a library still loading when you log out is now dropped, so it can't show up for the next person.
- checked: 3 new jest tests, tsc, eslint.

### server follow-up to #87 (2026-12-25, server/waitlist-stats-cleanup off main, pr #109)
- waitlist: one zod schema replaces `clean()`; too long or unknown answers get a 400. stats: manga asked for in groups of 50, no page cap. `trust proxy` 2, so the rate limit counts each visitor. `npm test` added (6 tests).

### tap component, follow-up to #105 (2026-12-25, ui/tap-component on top of #106)
- `components/Tap.tsx`: a Pressable whose `hitSlop` also works on the web. replaces the `.hit-N` classes on 21 controls; the classes are gone from `global.css`.
- controls already 44px (library list row, delete note, delete list, add media) stay plain Pressables, as before.
- checked against the old version in mock mode at 320, 390, 768 and 1280: 642 tap points behave the same, no visual change, no page errors. tsc, eslint, jest 20/20.

### library covers that don't all load (2026-12-28, ui/library-covers, on top of #121)
- found by running the app against the real server (:3000, database from server/.env). nothing written by claude.
- with 1061 manga, anilist refused some cover requests (too many in a minute). one refusal threw every cover away, the page said "nothing here yet" and "recent" crashed. now it keeps the covers it got and carries on from where it stopped after 15, 30 then 60 seconds.
- "recent" skips manga whose title and cover haven't loaded, like the other chips and shelves.
- "some covers are still loading" is in the yellow bar, in the same place and style as "waking up the server" (`NoticeBar` / `useNotice()` in AppNav). the server message wins if both apply. library page only.
- icon: ria picked the loader from eight samples. it turns slowly while covers load, and is still once likh gives up or if the device asks for less motion.
- "some covers couldn't load" is there too, with "try again". with no covers at all, the page says so in the middle, in the shelves view too (`components/Empty.tsx`, moved out of Library).
- split out of the local branch ui/library-stats-fixes, so there are two smaller PRs. the heart and ⋯ icon fix was left out: #116 has it.

### stats and search (2026-12-28, ui/stats-and-search, on top of ui/library-covers and #123)
- stats: kept in the query cache and shared with "recent" (`services/useAnalytics.ts`), so switching theme doesn't load them again and the picked manga stays picked. one request instead of two.
- "couldn't load your stats" and "couldn't search right now" are centred, with an icon and "try again". if loading more results fails, the ones on the page stay.
- 18+ covers: ria picked a version of design d. 18+ results are now in manga search for everyone, blurred with a light yellow tint and "18+" on a yellow pill. "18+" on the search page, or pressing a covered one, asks "are you 18+?"; only yes uncovers them, and they can be covered again.
- a covered result can't be opened or added. the title stays readable.
- yes is saved to the account in the old setting (`allowsAdultContent`), so anyone who had it on isn't asked. the switch is gone from the you page.
- no server change: `/search/manga` drops 18+ results and doesn't say which they are, so the search page asks anilist through our `/anilist` route, which has `isAdult`. the top bar's quick search is unchanged: no 18+ until you've said yes.
- phone tabs (`components/search/SearchTabs.tsx`): separate buttons, and only the picked one is spelled out, so 18+ fits at the right of the same row. one pill glides between them like the bottom bar.
- each tab keeps its own result count, so a new tab no longer flashes the last one's number. the count is left out under 360 wide.

### open prs checked, deploy tried (2026-12-30)
- #119: chau read the summary as "3 tests are failing". all 9 pass; reworded the summary, no code change.
- #120: posted a 50-second demo video of the waitlist limit for chau (local simulation).
- #116, #121, #123, #126, #127: no review comments. each merges cleanly with the latest `feature/ui`; tsc, eslint, jest pass. nothing merged.
- `deploy:prod` tried from a clean copy of `main`: the web build works, the upload didn't run (`eas` isn't installed, and not logged in to expo). production unchanged.
- later that day: replied to chau on #119. chau merged #119 into `feature/server` and #120 into `main`.
- deployed the web app from `main` (`5b5fc4b`) to likh.expo.app. the expo project now belongs to `wohlabs`; `app.json` still says `jaikog01`, corrected only in the copy that was deployed.
- waitlist limit on the live server after #120 merged: still not blocking. to check: whether render has deployed `5b5fc4b`.
- deleted merged branches: `server/visitor-address`, `server/reading-status`, `ui/remember-username`.
- `app.json`: expo owner is now `wohlabs`, so `deploy:prod` works again. then `feature/ui` into `main` for release; #116, #121, #123, #126 and #127 stay open for review.

---

## Next
Ria picks A or B (or a mix) for nav + library at /dev/compare. After that: manga page.
