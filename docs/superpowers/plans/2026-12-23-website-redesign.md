# OUSAC Website Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild ousac.ca as an accessible, fast, conference-first coalition site that a new student can update by editing content files.

**Architecture:** Typed content lives in one folder per conference year and is checked with Zod at build time. Server components render it to a static export; only the date-based homepage switch, menu, gallery and click-to-load embeds run in the browser. Old URLs become small forwarding pages because GitHub Pages has no redirects.

**Tech Stack:** Next.js 16 (App Router, static export), React 19, Tailwind CSS 4, TypeScript 5.9, Zod 4, sharp, Vitest, Playwright with axe, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-23-website-redesign-design.md`

## Global Constraints

- Work only in this worktree. Never push, merge or touch `main`.
- Commit messages are short and conventional, with **no** co-author, Claude or "Generated with" lines. Never use `--no-verify`.
- Never read, print or copy `.env*` files.
- npm only. Keep TypeScript on 5.9.x. Next, React and React DOM on matching current 16.x / 19.x versions.
- Static export: no server features, no HTTP redirects. `trailingSlash: true`; every internal link, canonical and sitemap URL ends in `/` (before any `#`).
- WCAG 2.2 AA. One `h1` and one `main` per page. Interactive targets at least 44px high. Works at 320px wide and 200% text size.
- Colours: `#004aad` court blue, `#f6cc25` line gold, `#6740b4` coalition purple, `#a58be0` line lilac (court lines only), `#0a1a3c` ink, `#eaf0fa` pale blue. Gold is never text, an icon or a button edge on white.
- Archivo only, through `next/font/google` with the `wdth` axis. Body 17px or larger; nothing under 16px. 1200px maximum content width, 4px button corners, square photos. No shadows, gradients, scroll animations, all-caps labels, small labels above headings, or arrows in link text.
- Copy: plain, sentence case, "Toronto time" dates. OUSAC does **not** run hackathons or competitions; member clubs and outside organizations do.
- Never invent facts. Unknown items say they are not announced yet. Existing names, roles, bios, links and policy text move across unchanged.
- Content modules that use `fs` are imported by server code only; client components receive plain props.
- Visual reference (ignored by git, open in a browser): `.superpowers/ref/a.html` home before, `e.html` home after, `d.html` conference. Match layout, type and spacing; the copy in this plan wins where it differs.

## Review Focus

1. A visitor in Tokyo or Vancouver opens the site near the conference day: the state follows Toronto's date, not theirs (Task 1, Task 4).
2. The site was last built before the conference and nobody redeployed: the homepage still switches (Task 4).
3. Someone follows an old printed or shared link, including with a trailing slash: they land on the right page and section (Task 6).
4. A speaker has no LinkedIn, no bio or a very long role: the card still reads and wraps at 320px (Task 5).
5. JavaScript is off or YouTube is blocked: content, menu links and recordings stay reachable (Task 3, Task 5).

---

### Task 1: Content folders, rules and conference phase

**Files:**
- Create: `content/settings.ts`, `content/clubs.ts`, `content/{2025,2026,2027,_template}/index.ts` and each year's files, `src/lib/content/schema.ts`, `src/lib/content/index.ts`, `src/lib/conference-phase.ts`, `src/lib/dates.ts`, `vitest.config.ts`
- Test: `tests/unit/content.test.ts`, `tests/unit/conference-phase.test.ts`
- Modify: `package.json`, `package-lock.json`, `tsconfig.json` (add `"@content/*": ["./content/*"]`)
- Leave `src/lib/constants.ts` and old pages working; Task 6 deletes them.

**Interfaces — Produces:**

```ts
// src/lib/content/schema.ts — Zod schemas plus inferred types
type OpenStatus = { status: 'not-open' | 'open' | 'closed'; url?: string; deadline?: string } // deadline YYYY-MM-DD
type Venue = { name: string; room?: string; streetAddress: string; postalCode: string; mapUrl: string; mapEmbedUrl?: string; directions: { label: string; text: string }[] }
type ConferenceEvent = { year: number; date?: string; city: string; summary: string; venue?: Venue; registration: OpenStatus; abstracts: OpenStatus; dataChallenge?: { title: string; text: string } }
type Speaker = { id: string; firstName: string; lastName: string; role: string; organization: string; bio?: string; image: string; category: 'keynote' | 'panel' | 'student'; linkedin?: string }
type ScheduleItem = { id: string; start: string; end?: string; title: string; description?: string; type: 'keynote' | 'panel' | 'talk' | 'break' | 'social' | 'remarks'; speakerIds: string[] } // HH:MM, 24h
type Sponsor = { id: string; name: string; tier: 'Platinum' | 'Gold' | 'Silver' | 'Bronze' | 'In-Kind'; logo: string; url: string; darkBackground?: boolean }
type Archive = { photos: { src: string; alt: string }[]; programUrl?: string; brochureUrl?: string; photosUrl?: string; youtubePlaylistId?: string }
type Club = { id: string; name: string; fullName: string; university: string; logo: string; url: string }
type Conference = { event: ConferenceEvent; speakers?: Speaker[]; schedule?: ScheduleItem[]; sponsors?: Sponsor[]; archive?: Archive }
type Settings = { currentYear: number; siteUrl: string; shortName: string; name: string; description: string; email: string; joinUrl: string; sponsorPackageUrl: string; socials: { instagram: string; linkedin: string; x: string } }

// src/lib/content/index.ts
export function validateConference(input: unknown, imageExists: (publicPath: string) => boolean): Conference
export function validateSite(settings: Settings, conferences: Conference[]): void
export const settings: Settings
export const clubs: Club[]
export const conferences: Conference[]            // newest first
export const currentConference: Conference
export const latestSponsors: { year: number; sponsors: Sponsor[] } // newest year that has sponsors
export function getConference(year: number): Conference | undefined

// src/lib/conference-phase.ts (no fs, safe in the browser)
export type ConferencePhase = 'tba' | 'upcoming' | 'live' | 'past'
export function getConferencePhase(date: string | undefined, now: Date): ConferencePhase

// src/lib/dates.ts (safe in the browser)
export function formatDate(date: string): string   // '2027-03-20' -> 'Saturday, March 20, 2027'
export function formatTime(time: string): string   // '13:30' -> '1:30 pm'
```

- [ ] **Step 1:** Install `zod`, `sharp` (dev), `vitest` (dev); update `next`, `eslint-config-next`, `react`, `react-dom` to matching current versions. Add scripts `"lint": "eslint ."`, `"typecheck": "tsc --noEmit"`, `"test": "vitest run"`. Remove the broken `next lint`.
- [ ] **Step 2: Write failing phase tests** (`conference-phase.test.ts`), date `'2027-03-20'`:

```ts
expect(getConferencePhase(undefined, new Date())).toBe('tba')
expect(getConferencePhase('2027-03-20', new Date('2027-03-20T03:59:00Z'))).toBe('upcoming') // 11:59 pm Mar 19 Toronto
expect(getConferencePhase('2027-03-20', new Date('2027-03-20T04:00:00Z'))).toBe('live')     // midnight Toronto (EDT)
expect(getConferencePhase('2027-03-20', new Date('2027-03-21T03:59:00Z'))).toBe('live')
expect(getConferencePhase('2027-03-20', new Date('2027-03-21T04:00:00Z'))).toBe('past')
expect(getConferencePhase('2027-03-01', new Date('2027-03-01T04:59:00Z'))).toBe('upcoming') // EST side of the clock change
expect(formatDate('2027-03-20')).toBe('Saturday, March 20, 2027')
expect(formatTime('09:00')).toBe('9:00 am'); expect(formatTime('12:00')).toBe('12:00 pm'); expect(formatTime('13:30')).toBe('1:30 pm')
```

- [ ] **Step 3:** Run `npm test`; expect failure because the modules are missing. Implement both files with `Intl.DateTimeFormat` and `timeZone: 'America/Toronto'`. The result must not depend on the machine's zone: also run `TZ=Asia/Tokyo npm test`.
- [ ] **Step 4: Write failing content tests** using small inline fixtures. Each asserts that validation throws a message containing the year, file and bad value: missing `summary`; date `2027-02-30`; `registration.status: 'open'` without `url`; schedule `speakerIds: ['ghost']`; two speakers with id `s1`; image path that `imageExists` rejects; `currentYear` with no folder; two folders with the same year. One valid fixture passes, and a year with only `event` passes.
- [ ] **Step 5:** Implement the schemas and loader. Messages read like `content/2027/schedule.ts: "Keynote 1" lists speaker "ghost", but speakers.ts has no speaker with that id.` Images are checked under `public/`.
- [ ] **Step 6:** Move the content from `src/lib/constants.ts` and the page files.
  - `settings.currentYear` is `2027`; joinUrl `https://linktr.ee/ousac`; email `info.ousac@gmail.com`; sponsor package URL from the current sponsors page.
  - `2026`: date `2026-03-14`; all 19 speakers (`Featured` becomes `panel`); 21 schedule items; 5 sponsors; Bahen Centre venue with room `BA 1160` and directions from the current venue page; data challenge text from its page; registration and abstracts `closed`; archive links. Drop company logos and the old `SHOW_*`, `isKeynote`, `isAnnounced` and `track` fields.
  - `2025`: date `2025-03-01`, confirmed by OJ; archive only.
  - `2027`: date `2027-03-20`, city `Toronto`, same Bahen venue **without a room**, registration and abstracts `not-open`. No other files.
  - Photo descriptions: open every archive photo and describe what is visible. Do not name people. Drop 2025 `photo8` (identical to `photo15`).
  - Schedule types: registration, lunch and adjourn `social`; opening and final remarks `remarks`; student and SPL presentations and the Canada Basketball winner `talk`.
  - `_template/` is commented, type-checked and never loaded.
- [ ] **Step 7:** Add a test that loads the real content and asserts: years `[2027, 2026, 2025]`; 19 speakers, 21 schedule items and 5 sponsors in 2026; 5 clubs; every photo `alt` is at least 15 characters and unique within its year.
- [ ] **Step 8:** Run `npm test && npm run typecheck && npm run lint && npm run build`. Fix lint errors only in new files; list old-file errors in the report. Commit `feat: add yearly content folders with build-time checks`.

---

### Task 2: Image script and optimized images

**Files:**
- Create: `scripts/images.mjs`, `scripts/check-images.mjs`, `scripts/lib/image-rules.mjs`, `originals/README.md`
- Test: `tests/unit/images.test.ts`
- Modify: content image paths, `src/lib/constants.ts` paths, `package.json`
- Move: heavy files from `public/img/` to `originals/` with `git mv`

**Interfaces — Produces:** `npm run images`, `npm run check:images`; WebP files at `public/img/{speakers,archive/<year>,clubs,sponsors}/`; `processImage(input: string, output: string, kind: 'headshot' | 'photo' | 'logo'): Promise<void>`; `findOversized(dir: string, limitBytes: number): Promise<{ path: string; bytes: number }[]>`.

- [ ] **Step 1: Write failing tests** with images generated by sharp in a temporary folder: a 4000×6000 headshot becomes WebP 800px wide; an image with EXIF orientation 6 comes out upright with no EXIF; a transparent logo keeps its alpha; a 300px image is not enlarged; `findOversized` returns a 600 KB file and ignores a 100 KB one.
- [ ] **Step 2:** Implement. Widths: headshot 800, photo 1600, logo 480; WebP quality 78. `originals/` mirrors `public/img/`; the folder decides the kind (`speakers` headshot, `archive` photo, `clubs`/`sponsors` logo). SVG files are copied unchanged. Unchanged files are skipped by comparing modified times unless `--force`. Output names keep the source name with `.webp`. Errors name the file and exit 1.
- [ ] **Step 3:** `git mv` originals out of `public/img/speakers`, `archive`, `clubs`, `sponsors` and `ousac_logo.png` into `originals/`, preserving paths. For 2026 archive photos, the full-size files become the originals and the older 1920px copies are removed. Do **not** delete any full-size original and do not gitignore `originals/`: backup is not confirmed yet. `originals/README.md` says in three plain sentences what the folder is, and that it can leave git once copies are in the shared Drive.
- [ ] **Step 4:** Run the script. View every output at least once in a contact sheet and confirm nothing is sideways, clipped or blank. Create `public/img/ousac-logo.webp` trimmed to the badge, and `src/app/icon.png` at 512px from the same crop.
- [ ] **Step 5:** Delete unused `public/*.svg` starter files and `public/img/universities/` once `grep` shows only old pages use them; if old pages still do, leave them for Task 6. `check:images` fails over 500 KB (500,000 bytes) per file with: `public/img/x.jpg is 2.1 MB. Move it to originals/ and run "npm run images".`
- [ ] **Step 6:** Run tests, both scripts and the build. `du -sh public` must be under 5 MB. Commit `feat: add image script and shrink site images`.

---

### Task 3: Design foundations and site shell

**Files:**
- Rewrite: `src/app/globals.css`, `src/app/layout.tsx`
- Create in `src/components/`: `SiteHeader.tsx`, `MobileMenu.tsx`, `SiteFooter.tsx`, `CourtLines.tsx`, `Hero.tsx`, `Section.tsx`, `Button.tsx`, `PersonCard.tsx`, `ClubList.tsx`, `SponsorList.tsx`, `StatusList.tsx`, `ScheduleList.tsx`
- Create: `playwright.config.ts`, `tests/e2e/shell.spec.ts`, `src/lib/routes.ts`

**Interfaces — Consumes:** Task 1 types. **Produces:**

```ts
// src/lib/routes.ts
export const routes: { home: '/'; about: '/about/'; clubs: '/members/'; conferences: '/conference/'; past: '/conference/#past'; sponsor: '/sponsor/'; privacy: '/privacy/'; conduct: '/code-of-conduct/' }
export function conferenceRoute(year: number): string  // '/conference/2027/'
export function scheduleRoute(year: number): string
export function speakersRoute(year: number): string
// components
Hero({ title: string; lead?: ReactNode; actions?: ReactNode; note?: ReactNode; children?: ReactNode })  // lead is the gold line, children the paragraph
Section({ id?: string; title?: string; tone?: 'white' | 'pale' | 'gold' | 'purple'; action?: ReactNode; children: ReactNode })
Button({ href: string; variant?: 'gold' | 'blue' | 'ink' | 'outline'; children: ReactNode })  // renders a link; outline only on blue
PersonCard({ speaker: Speaker; headingLevel?: 3 | 4; showBio?: boolean })
ClubList({ clubs: Club[] }); SponsorList({ sponsors: Sponsor[] })
StatusList({ event: ConferenceEvent; hasSchedule: boolean }); ScheduleList({ items: ScheduleItem[]; speakers: Speaker[]; compact?: boolean })
```

- [ ] **Step 1:** Install `@playwright/test` and `@axe-core/playwright`. Playwright serves `out/` on a free port with the existing `serve` package, Chromium only, projects `desktop` (1280×800) and `phone` (390×844), fully parallel. Script `"test:e2e": "playwright test"`.
- [ ] **Step 2: Write failing shell tests:** first Tab shows a "Skip to content" link that moves focus to `main`; exactly one `main` and one header; phone menu button has `aria-expanded`, opens with Enter, closes with Escape and returns focus to the button; menu closes after choosing a link; with JavaScript disabled the phone menu still opens (use `<details>` enhanced by script); footer has Instagram, LinkedIn, X, email, code of conduct and privacy links; header links are About, Clubs, Conference, Past conferences, Sponsor in that order.
- [ ] **Step 3:** Build tokens in `@theme`: the six colours, type sizes and `--font-sans`. Delete the shadcn variables, chart colours and animations. Old pages may look unstyled until later tasks; they must still build.
- [ ] **Step 4:** Build the shell and components to match the reference. Layout owns the only `<main id="content" tabindex="-1">`; pages return fragments or sections. The current page is marked with `aria-current="page"`; any `/conference/<year>/` URL marks Conference. `CourtLines` is `aria-hidden`, sits right of the text on desktop and becomes a strip above it on phones.
- [ ] **Step 5:** Focus ring is visible on white, blue, gold and purple. Schedule entries with a description use `<details>`; others are plain rows. Schedule types show as text, not only colour. External links open in the same tab.
- [ ] **Step 6:** Run unit, lint, typecheck, build and e2e. Take screenshots at 1280, 390 and 320 and compare with the reference. Commit `feat: add design foundations and site shell`.

---

### Task 4: Homepage with conference states

**Files:**
- Rewrite: `src/app/page.tsx`
- Create: `src/components/PhaseSwitch.tsx` (client), `src/components/home/{UpcomingHero,LiveHero,PastHero,DateComingHero}.tsx`
- Test: `tests/e2e/home.spec.ts`

**Interfaces — Consumes:** Tasks 1 and 3. **Produces:** `PhaseSwitch({ date?: string; initialPhase: ConferencePhase; views: Record<ConferencePhase, ReactNode> })`.

- [ ] **Step 1: Write failing tests** with `page.clock.setFixedTime`, each on both projects:
  - `2027-03-19T16:00:00Z` heading "Ontario’s student sports analytics conference" and text "Saturday, March 20, 2027"
  - `2027-03-20T16:00:00Z` heading "OUSAC 2027 is today"
  - `2027-03-21T16:00:00Z` heading "Thanks for coming to OUSAC 2027"
  - the last two repeated with `timezoneId` `Asia/Tokyo` and `America/Vancouver`
  - only one `h1` exists in each state; no hydration or console errors; with JavaScript disabled the page still has its `h1`, date and club list
- [ ] **Step 2:** Implement `PhaseSwitch` with `useSyncExternalStore`; the server snapshot is `initialPhase`. Recheck when the tab becomes visible again.
- [ ] **Step 3:** Build the page. Exact copy:
  - **Upcoming:** lead "Saturday, March 20, 2027 / Toronto, Ontario" from content. Text "Hear from industry professionals, see student research and meet people who work in sports analytics." Buttons "See conference details" and "Watch the 2026 talks" (latest earlier year with a playlist). Note from registration status: "Registration has not opened yet." When open, the first button is "Register" and links to the form; when closed, the note is "Registration is closed."
  - **Live:** text "Doors, talks and breaks are all listed in Toronto time." only when a schedule exists; button "See today’s schedule", otherwise "See conference details".
  - **Past:** lead "Talks, photos and awards". With an archive: "Missed it, or want to see a talk again? Recordings and photos from the day are here." and "See OUSAC 2027 highlights". Without: "Recordings and photos will be posted here soon." and "Browse past conferences". Second button "Get news about next year" to Instagram.
  - **Date coming:** heading "OUSAC <year> is coming", text "The date has not been announced yet.", button "Follow for news".
  - **Gold band:** "We’re a coalition of five university clubs" (number from content, spelled out up to ten). "The conference is our biggest day. The rest of the year, our clubs learn and build together." Button "Find your club".
  - **What the clubs do together:** "Team up for competitions" / "Find teammates for events run by member clubs and partners, such as the MLSE and Canada Basketball data challenges or the Big Data Bowl."; "Share what we learn" / "Swap tutorials and workshops between clubs."; "Hear from professionals" / "Attend seminars with people who work in sports analytics."; "Present research" / "Share your work at our conference and others."
  - Then Find your club, with "Is your university missing? Bring your club into the coalition"; Past conferences with the audience photo; Sponsors from `latestSponsors` with "Become a sponsor".
- [ ] **Step 4:** Run all checks, compare screenshots with `a.html` and `e.html`, commit `feat: rebuild homepage around the conference`.

---

### Task 5: Conference pages

**Files:**
- Create: `src/app/conference/page.tsx`, `src/app/conference/[year]/page.tsx`, `src/app/conference/[year]/schedule/page.tsx`, `src/app/conference/[year]/speakers/page.tsx`, `src/components/PhotoGallery.tsx` (client), `src/components/ClickToLoad.tsx` (client)
- Test: `tests/e2e/conference.spec.ts`

**Interfaces — Produces:** section ids `register`, `present`, `speakers`, `venue`, `data-challenge`, `highlights`, `photos` on year pages and `past` on the hub. `ClickToLoad({ title: string; src: string; buttonLabel: string; fallbackHref: string; fallbackLabel: string })`. `dynamicParams = false`; `generateStaticParams` emits schedule and speakers only for years that have them.

- [ ] **Step 1: Write failing tests:** `/conference/2027/` shows date, Bahen Centre, "Not open yet" for registration and abstracts, no room number, and does not say the venue is unannounced; `/conference/2027/schedule/` is 404; `/conference/2026/schedule/` has 21 items in time order; `/conference/2026/speakers/` has 19 names under Keynotes, Panel and Student presenters; `/conference/` lists 2027 first, then 2026 and 2025 under Past conferences; no request goes to `youtube` or `google.com/maps` until its button is pressed, and each embed has a plain link beside it; gallery opens by keyboard, arrow keys move, Escape closes and focus returns to the photo that opened it; a speaker without LinkedIn has no empty link; no sideways scrolling at 320px on any of these pages.
- [ ] **Step 2:** Build the hub: next conference on top, past years below, each with date and links to that year.
- [ ] **Step 3:** Build year pages. A current or future year shows Where things stand (registration, abstracts, venue, program), How the previous year ran, who spoke that year, and Present your research. A past year shows highlights first: recordings, program, photos, speakers, schedule link, data challenge, venue, sponsors. The current year uses `PhaseSwitch` so it becomes a past page by itself. Empty sections are left out.
  - Present copy: "Send a one-page abstract with your question, method and early results. Selected students give a 13-minute talk, take questions and attend free." It is followed by the abstract status, and labelled as how 2026 worked until abstracts open.
- [ ] **Step 4:** The gallery uses a native `<dialog>`, real buttons, and Previous, Next and Close labels. Embeds use `youtube-nocookie.com`. Frames have titles.
- [ ] **Step 5:** Run all checks, compare with `d.html`, commit `feat: add yearly conference pages`.

---

### Task 6: Remaining pages, old links and cleanup

**Files:**
- Rewrite: `src/app/{about,members,privacy,code-of-conduct}/page.tsx`, `src/app/not-found.tsx`, `src/app/error.tsx`
- Create: `src/app/sponsor/page.tsx`, `src/components/ForwardPage.tsx`, `src/lib/old-links.ts`
- Replace with forwarding pages: `conference/{schedule,speakers,venue,student-competition,data-challenge,sponsors}`, `past-conferences`, `register`
- Delete: `call-for-papers`, `loading.tsx`, `src/lib/constants.ts`, `src/types/types.ts`, old `Navbar`, `Footer`, `FuzzyText`, `PastEventBanner`, `components/ui/`, `components.json`, unused packages and images
- Modify: `next.config.ts` (`trailingSlash: true`, no `remotePatterns`)
- Test: `tests/e2e/old-links.spec.ts`, `tests/e2e/pages.spec.ts`

**Interfaces — Produces:** `oldLinks: { from: string; to: string }[]` with the spec's eight rows; current-year targets are built from `settings.currentYear`.

- [ ] **Step 1: Write failing tests:** each old URL, with and without a trailing slash, ends at its new URL including the hash, and the target id exists; with JavaScript off it still forwards and shows a visible link; it is `noindex` with a canonical to the new page; `/call-for-papers/` is 404; 404 has links to home and the conference; the built site contains no `googleusercontent.com`.
- [ ] **Step 2:** Forwarding pages use `<meta http-equiv="refresh" content="0;url=…">`, a canonical tag and the sentence "This page has moved." with a link.
- [ ] **Step 3:** About keeps its vision and objectives text, uses real photos, and adds "Member clubs and outside organizations run hackathons and competitions. OUSAC helps students find them, form teams and present their work." Clubs keeps its text. Policy wording is unchanged; compare the visible text before and after and put the result in the report.
- [ ] **Step 4:** Sponsor page: "Connect with the top analytics talent from Ontario’s leading universities.", package button, email link with subject "Partnership inquiry", and current sponsors grouped by tier.
- [ ] **Step 5:** Delete old code and packages (`framer-motion`, `class-variance-authority`, `tw-animate-css`, and `clsx`, `tailwind-merge`, `lucide-react` if unused). Check each with `grep`.
- [ ] **Step 6:** Run all checks. Commit `feat: rebuild remaining pages and forward old links`.

---

### Task 7: Search and sharing

**Files:**
- Modify: `src/lib/metadata.ts`, `src/app/sitemap.ts`, `src/app/robots.ts`, every page's metadata
- Create: `src/lib/structured-data.ts`, `src/components/JsonLd.tsx`, `scripts/og.mjs`, `public/img/og/{general,2027,2026,2025}.png`
- Test: `tests/unit/structured-data.test.ts`, `tests/e2e/metadata.spec.ts`

**Interfaces — Produces:** `pageMetadata({ title, description, path, year?, absoluteTitle? }): Metadata`; `organizationJsonLd(settings: Settings): object`; `eventJsonLd(conference: Conference, settings: Settings): object | null`.

- [ ] **Step 1: Write failing unit tests:** no date returns `null`; 2027 has `startDate` and `endDate` `2027-03-20`, location `Bahen Centre for Information Technology` with street, Toronto, ON, CA, `eventAttendanceMode` offline, organizer OUSAC and no `offers`; with registration open and a URL, `offers.url` is set with no invented price; no venue gives a city address and no `location.name`; 2026 lists performers; `</script>` inside a content string is escaped by `JsonLd`.
- [ ] **Step 2: Write failing e2e tests** over every URL in the built sitemap: unique title and description; description 50 to 160 characters; canonical equals the sitemap URL; `og:image` exists in `out/` and is 1200×630; sitemap has no forwarding page, no `lastmod`, and includes every real page.
- [ ] **Step 3:** Implement. Organization data goes on the homepage and Event data on dated year pages. `npm run og` renders the images with Playwright in the hero style; the loader fails the build with a clear message if the current year's image is missing.
- [ ] **Step 4:** View each image. Run all checks. Commit `feat: add structured data, share images and sitemap`.

---

### Task 8: Automatic checks

**Files:**
- Create: `.github/workflows/ci.yml`, `.github/workflows/links.yml`, `.github/pull_request_template.md`, `tests/e2e/accessibility.spec.ts`, `.nvmrc`, `.worktreeinclude`
- Modify: `.github/workflows/deploy.yml`, `package.json`, `next.config.ts` if needed

- [ ] **Step 1: Write the accessibility test:** for every sitemap URL plus the 404 page, on both projects, axe with tags `wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa` reports no violations; there is no sideways scrolling at 320px; there is no overflow with root text at 200%. Also run axe with the menu, a schedule item and the gallery open, and in all homepage states.
- [ ] **Step 2:** Add `"check": "npm run lint && npm run typecheck && npm run check:images && npm test && npm run build"`.
- [ ] **Step 3:** `ci.yml` runs on pull requests with `contents: read`: a `check` job, then an `e2e` job. `deploy.yml` runs `npm run check` before deploying. `links.yml` runs lychee weekly on the built site and never blocks. Use current major versions, pinned to a commit for third-party actions.
- [ ] **Step 4:** Prove each check fails for the right reason: temporarily add an oversized image, a bad speaker id and an image without `alt`; record the output and undo. Commit `ci: check pull requests before they go live`.

---

### Task 9: Student guide

**Files:** Rewrite `README.md` and `DEVELOPMENT.md`; adjust `content/_template/` comments.

- [ ] **Step 1:** `README.md`, under 60 lines: what OUSAC and this site are, how to see it on your computer in three commands, where things live, and a link to the guide.
- [ ] **Step 2:** `DEVELOPMENT.md`, under 160 lines: start a new year, add a speaker, add photos, open registration, change the sponsorship link, post highlights, add a club, fix a failed check, and a handover list (GitHub, domain, email, socials, Drive) with no passwords. Short sentences, everyday words, one numbered recipe each, no jargon without a plain explanation.
- [ ] **Step 3:** Follow "start a new year" literally for 2028 in a temporary copy, including one speaker and one photo. Build it, then fix any unclear or missing step. Record what happened. Commit `docs: write the student guide`.
