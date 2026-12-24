# OUSAC website redesign: design plan

Date: 2026-12-23. Status: approved by OJ on 2026-12-23.

Items marked **(proposed)** were the author's calls; OJ approved them with the plan.

## 1. Purpose

OUSAC is a coalition of five Ontario university sports analytics clubs. It runs a yearly conference where students present research, hear from industry professionals and meet them. Member clubs and outside organizations run hackathons and competitions; OUSAC helps students find them, form teams and present the work.

The rebuild should make the site modern, accessible, easy to use and find, and easy for a new student developer to update each year.

**Goals**

- A visitor sees when and where the next conference is without scrolling, on phone or desktop.
- Pages meet WCAG 2.2 AA.
- Every page has correct search and sharing metadata.
- A student can add a new conference year by editing content files only.
- Images in `public/` total under 5 MB (119 MB today).

**Not in scope**

- Accounts, payments, a ticketing system or an online content editor.
- Dark mode.
- Rewriting git history to shrink the repository.
- A new logo.

**This would be a failure if** the site looks good but next year's team needs the original developer to update it, or if it claims OUSAC runs competitions that it does not.

## 2. Constraints

- Next.js 16 static export on GitHub Pages at `www.ousac.ca`: no server and no HTTP redirects.
- npm stays, because `package-lock.json` and the deploy workflow already use it.
- The repository is public. No secrets or private contact details in content files.
- Work happens on a branch. Every push to `main` deploys.

## 3. Approaches considered

| Approach | Trade-off | Decision |
|---|---|---|
| Restyle existing pages | Fastest, but keeps the 679-line content file and oversized images | No |
| **Keep Next.js; reorganize content and rebuild the UI** | More work now, simpler yearly updates | **Chosen by OJ** |
| Move to a CMS | Friendly editing, but adds a login and service to hand over yearly | No |

For the look, OJ chose direction A (gym floor) over B (running order) and C (photo-led).

## 4. Pages and URLs

Menu: About, Clubs, Conference, Past conferences, Sponsor.

| Page | URL | Notes |
|---|---|---|
| Home | `/` | Conference first, coalition second |
| About | `/about` | Same content, new style, real photos; states who runs competitions |
| Clubs | `/members` | URL kept so existing links work; labelled "Clubs" |
| All conferences | `/conference` | Next conference, then past years. "Past conferences" links to `/conference#past` |
| One conference | `/conference/2027`, `/2026`, `/2025` | Permanent. "Conference" links to the current year |
| Schedule | `/conference/<year>/schedule` | Exists only when that year has a schedule |
| Speakers | `/conference/<year>/speakers` | Exists only when that year has speakers |
| Sponsor | `/sponsor` | Why sponsor, package, contact, current sponsors |
| Policies | `/privacy`, `/code-of-conduct` | Content unchanged, new style |
| Not found | `404` | Links to Home and Conference |

Venue, how to present, data challenge, photos and recordings become sections of the year page. **(proposed)**

Addresses end in a slash (`trailingSlash: true`), so GitHub Pages cannot confuse the `/conference/2027` page with the folder of the same name. It forwards the version without a slash by itself.

**Old URLs.** Each old address keeps a small page with an instant refresh, a visible link and a canonical tag pointing to the new page. These stay out of the sitemap.

| Old | New |
|---|---|
| `/conference/schedule` | `/conference/2026/schedule` |
| `/conference/speakers` | `/conference/2026/speakers` |
| `/conference/venue` | `/conference/2026#venue` |
| `/conference/student-competition` | `/conference/2027#present` |
| `/conference/data-challenge` | `/conference/2026#data-challenge` |
| `/conference/sponsors` | `/sponsor` |
| `/past-conferences` | `/conference#past` |
| `/register` | `/conference/2027#register` |

`/call-for-papers` only returns "not found" today, so it is removed.

## 5. Homepage states

The current year's date decides what leads the homepage. All dates use Toronto time.

| State | When | Homepage leads with |
|---|---|---|
| Date coming | Current year has no date | "Date coming soon" and where to follow news |
| Upcoming | Before the conference day | Date, city, details, registration status |
| Live | On the day | Today's schedule, or conference details if none exists |
| Past | From the next day | Thank you, highlights, news about next year |

Changing the current year to the next one starts the cycle again.

One function, `getConferencePhase(event, now)`, makes this decision. The built page contains the state from build time. A small browser component then checks today's date and updates it if needed. Without JavaScript, visitors still get a complete page from the last build. If highlights have not been added yet, the Past state says they are coming and links to earlier years.

Past conferences stay in the menu all year.

## 6. Content structure

```
content/
  settings.ts        current year, email, social links, site description
  clubs.ts
  2025/ index.ts event.ts archive.ts
  2026/ index.ts event.ts speakers.ts schedule.ts sponsors.ts archive.ts
  2027/ index.ts event.ts
  _template/         copied to start a new year
src/lib/content/
  schema.ts          the rules for each file
  index.ts           loads and checks every year
```

Only `event.ts` is required for a year. Speakers, schedule, sponsors and archive are optional, so a page never shows empty sections.

**`event.ts` holds:** year, date (optional), city, venue (optional: name, address, directions), summary, registration and abstracts. Registration and abstracts each have a status of `not-open`, `open` or `closed`, plus an optional link and deadline.

**The build fails with a plain message when:**

- a required field is missing or a date is invalid
- the current year has no folder
- a status is `open` but has no link
- a schedule item names a speaker who does not exist
- two speakers in a year share an ID
- an image file does not exist

Checks use Zod and run only during the build, so visitors do not download them. The `SHOW_*` flags go away: a section appears when its content exists.

**Moving content.** Existing speakers, schedule, sponsors, clubs and archive links move across unchanged, except for the duplicate 2025 photo (`photo8` and `photo15` are identical). The 2025 conference was on March 1, 2025, in the same room as 2026 (BA 1160), confirmed by OJ.

## 7. Visual design

| Name | Hex | Use |
|---|---|---|
| Court blue | `#004aad` | Hero, links, main buttons on white |
| Line gold | `#f6cc25` | Main button on blue or purple, coalition band |
| Coalition purple | `#6740b4` | Sponsor band |
| Line lilac | `#a58be0` | Court lines only |
| Ink | `#0a1a3c` | Text, footer |
| Pale blue | `#eaf0fa` | Alternate sections |

Checked contrast: white on blue 8.1:1, gold on blue 5.3:1, ink on gold 11.1:1, white on purple 7.1:1, blue on pale blue 7.1:1. Gold on white is 1.6:1, so it is never used for text, icons or button edges there.

- **Type:** Archivo through `next/font`, wide and heavy for headings, normal width for text. Body text is at least 17px; nothing is under 16px.
- **Signature:** overlapping basketball, volleyball and futsal lines in the hero, at true scale and around one shared centre, as on a university gym floor. From tablets up they sit beside the text; on phones they are dimmed behind it. They are hidden from screen readers. This is the only decorative device.
- **Layout:** left-aligned, 1200px maximum width, 4px button corners, square photos. No shadows, gradients or scroll animations.
- **Phone:** sections stack, people and clubs show two per row, and the menu opens from one button.
- **Photos:** real OUSAC photos only. The Google-hosted arena images are removed.

**Shared components (proposed):** `SiteHeader`, `SiteFooter`, `Hero`, `CourtLines`, `Section`, `Button`, `PersonCard`, `ClubList`, `SponsorList`, `StatusList`, `ScheduleList`, `PhotoGallery`. Colours and type sizes live once in `globals.css`.

Framer Motion, `FuzzyText`, the shiny button and the current animated menu are removed.

## 8. Accessibility

- Skip link, one `h1` and one `main` per page, headings in order, current page marked in the menu.
- Everything works by keyboard with a visible focus ring. Escape closes the menu and photo viewer, and focus returns to the button that opened it.
- Schedule details use real buttons. Today they are clickable boxes that a keyboard cannot reach.
- Every gallery photo gets a written description in `archive.ts`.
- Colour is never the only way information is shown.
- Buttons and menu items are at least 44px high.
- Pages work at 320px wide and at 200% text size.
- YouTube and Google Maps load only when the visitor presses a button, with a plain link beside each. **(proposed)**

## 9. Images

- `npm run images` reads the `originals/` folder and writes WebP files into `public/img/`. It fixes rotation and removes metadata such as location.
- Longest widths: headshots 800px, photos 1600px, logos 480px. SVG logos are kept as they are.
- A check fails for any image in `public/` over 500 KB and says how to fix it.
- Originals live in a shared OUSAC Drive. Until OJ confirms a copy exists there, tracked originals move from `public/` to a top-level `originals/` folder, so they leave the site but not the repo.
- Test conversions took speaker photos from 48.4 MB to 0.5 MB and gallery photos from 4.9 MB to 1.8 MB.

## 10. Search and sharing

- Every page has its own title, description, canonical URL and share image, all from the existing `pageMetadata` helper.
- Share images are static PNGs, one per conference year plus a general one. The build fails if the current year has none. **(proposed)**
- Home page: `Organization` structured data with name, logo, description, email and social links.
- Year pages with a date: `Event` structured data. The 2027 venue is the same U of T building as 2026 (Bahen Centre, confirmed by OJ; room not confirmed). If a future year has no venue yet, the location is Toronto, Ontario, Canada with no venue name. Ticket details are left out until registration opens.
- Structured data uses the same content files as the page, so the two always match.
- The sitemap is generated from the content folders. `lastModified` is left out, because today it reports every page as changed on every build.

## 11. Automatic checks

`npm run check` runs lint, types, image sizes and the build. `next lint` no longer exists in Next 16, so the lint command becomes `eslint .`.

| When | What runs |
|---|---|
| Pull request | `npm run check`, then Playwright tests on the exported site |
| Push to `main` | `npm run check`, then deploy. A failure leaves the live site as it was |
| Weekly | External link check, report only |

**Playwright tests cover:** axe accessibility rules on every page at phone and desktop size; no sideways scrolling at 320px; keyboard use of the menu, schedule and gallery; all homepage states, including the day before, the day of and the day after in Toronto time; and every old URL.

Before launch there is also a manual pass with keyboard, zoom and a screen reader, plus a speed check using the `core-web-vitals` skill from a temporary folder. The speed target is a largest paint under 2.5 seconds and layout shift under 0.1 in a mobile Lighthouse run.

## 12. Student guide

Both files are short, plain and friendly, written so a non-developer can follow them. `README.md` explains what the site is and how to run it. `DEVELOPMENT.md` is rewritten as short recipes: start a new year, add a speaker, add photos, open registration, post highlights, add a club, fix a failed check. It ends with a handover list covering GitHub, domain, email, social accounts and Drive access, without any passwords.

The guide is finished when someone new to the project can add a test year using only the guide.

## 13. Order of work

1. Content folders, rules and moved content
2. Image script and optimized images
3. Colours, type and shared components
4. Homepage with its states, then conference pages
5. Remaining pages and old-URL pages
6. Metadata, structured data and sitemap
7. Automatic checks and tests
8. Accessibility and speed pass, then the student guide

The branch goes live as one pull request after OJ reviews it running locally.

## 14. Needed from OJ

None of these block the start.

1. Confirm the 2025 conference date. Done: March 1, 2025.
2. Confirm originals are backed up before they leave the repo.
3. Provide the 2027 registration link and abstract dates when known. The sponsorship package link stays as it is and is one line in `settings.ts`.
