# How to update the OUSAC website

Pick the recipe you need and follow the steps. Every change is checked before it goes live, so it is safe to try.

- **First time here?** Read [How a change goes live](#how-a-change-goes-live).
- **Each year:** [Start a new year](#start-a-new-year) · [Date or venue](#change-the-date-or-venue) · [Speakers](#add-a-speaker) · [Schedule](#add-the-schedule) · [Registration and abstracts](#open-and-close-registration-and-abstracts) · [Photos and recordings](#add-photos-and-recordings-after-the-conference)
- **Any time:** [Sponsorship package](#change-the-sponsorship-package-link) · [Sponsors](#add-sponsors) · [Clubs](#add-a-club) · [Fix a failed check](#fix-a-failed-check) · [Handover list](#handover-list)

## How a change goes live

You need a GitHub account that has been added to the project. The whole project is public, so never add passwords or private details.

### In your browser

This is enough for every recipe here, except the share picture in "Start a new year".

1. Go to https://github.com/ousac/ousac.github.io and open the file you want to change. Click the pencil (**Edit file**) and make your change.
2. Click **Commit changes...** and say in a few words what you did. A commit is a saved change.
3. Choose **Create a new branch**, then click **Propose changes**. A branch is a separate copy that is not live.
4. Click **Create pull request**. A pull request asks to add your branch to the live site.
5. More files to change? On the project's front page, open the menu that says `main` and pick your branch. Edit or add files there, and commit to the same branch. The pull request updates itself.
6. Wait for the two checks at the bottom of the pull request: `check` and `browser tests`. If one is red, see [Fix a failed check](#fix-a-failed-check).
7. Ask a teammate to read it, then click **Merge pull request**. This adds your change to `main`, the live version, and publishes the site. It usually takes a few minutes. The **Actions** tab shows a green tick when it is done.

To make a new file, click **Add file > Create new file** and type its whole name, folders too, like `content/2028/event.ts`. To add pictures, open their folder and click **Add file > Upload files**.

### On your computer

Use this to see a change before it is live, or when a recipe has a command. Set it up once with the [README](README.md).

1. In GitHub Desktop, choose the `main` branch and click **Fetch origin**, then **Pull origin** if it appears. Then choose **Branch > New branch**.
2. Change the files in a text editor, such as Visual Studio Code. Type `npm run dev` to see the result, and stop it with Ctrl+C.
3. Type `npm run check`. It finds most mistakes and takes about a minute.
4. In GitHub Desktop, write a short message and click **Commit**, **Publish branch** (or **Push origin**), then **Create Pull Request**. Carry on from step 6 above.

### Good to know

- **To undo a change,** open its merged pull request, click **Revert** near the bottom, and merge the new pull request it makes.
- **Keep the quotes and commas** in the content files. If your text has an apostrophe, put it in double quotes: `"Queen's University"`.
- **A line that starts with `//`** is a note, or is switched off. Remove the `//` to switch it on.

## What the site does by itself

- It changes before, on and after the conference day, in Toronto time. The day after, the conference moves to the past ones. Nobody has to edit anything.
- Old links, such as `/conference/speakers`, go to the newest year that has that content.
- Links to other websites open in a new tab and say so.
- **It does not close registration.** After the deadline it still says "Open" until someone changes the status to `'closed'`.
- **It does not move on to the next year.** That happens only when someone changes `currentYear`.

## Start a new year

The example is 2028. Do this in your browser.

1. Make a new file, `content/2028/index.ts`. Copy everything from `content/_template/index.ts` into it.
2. Make `content/2028/event.ts` the same way, from `content/_template/event.ts`. Change `year` to 2028 and fill in what you know. These two files are all a new year needs.
3. In `src/lib/content/index.ts`, find the newest year's two lines. One starts with `import * as conference2027`, the other with `'2027':`. Copy each one, paste it just below, and change every 2027 in the copy to 2028. The year now has its own page, `/conference/2028/`. If that page is missing, or a warning says the site does not show `content/2028`, look at this step again.
4. Once this year's conference is over, change `currentYear` in `content/settings.ts` to 2028. The homepage and menu now show 2028. Do not do this early: it moves the current conference to the past ones.

**Share picture.** This is the picture people see when someone shares a link. It shows the year, date and city, so when one of those changes it must be made again. Until then you see a warning, and the site uses a general picture. To make it, type these on your computer, then commit the files that changed. You need the first line only once.

```bash
npx playwright install chromium
npm run og
```

## Change the date or venue

1. In your browser, open `event.ts` in the year's folder.
2. Write the date as year-month-day: `date: '2028-03-18',`. A new date or city also needs a new share picture: see [Start a new year](#start-a-new-year).
3. Same building as another year? Copy the whole `venue` block from that year's `event.ts`. New building? Fill in the block. For `mapUrl`, find the building on Google Maps, click **Share** and copy the link. For `mapEmbedUrl`, the map on the page, write the building's name, street and city in this address, with `+` for each space: `https://www.google.com/maps?q=Building+name,+1+Street+name,+City&output=embed`. Open it without `&output=embed` to check the pin. When you know the room, add `room: '...',` under the venue's `name`.

## Add a speaker

1. In your browser or with a command, [get the photo ready](#get-a-photo-or-logo-ready). Name it after the speaker, like `sam_lee.webp`.
2. Open `speakers.ts` in the year's folder. If it is not there, make it and copy in everything from `content/_template/speakers.ts`.
3. Fill in one `{ ... },` block per speaker. To add another, copy a block. Give each a different `id`. The year's main page shows only the keynotes when there are any. Everyone is on its speakers page.
4. For the first speaker of the year, open `index.ts` in the same folder and remove the `//` in front of the `speakers` line.

## Get a photo or logo ready

Use small letters and no spaces in file names: `Sam.webp` and `sam.webp` are different files. Save iPhone `.heic` photos as JPG first. In the content files, leave out `public`, like `/img/speakers/sam_lee.webp`.

| Picture | Folder for the small copy | Folder for the full size | Width |
| --- | --- | --- | --- |
| Speaker | `public/img/speakers/` | `originals/speakers/` | 800 |
| Sponsor logo | `public/img/sponsors/` | `originals/sponsors/` | 480 |
| Club logo | `public/img/clubs/` | `originals/clubs/` | 480 |
| Conference photo | `public/img/archive/<year>/` | `originals/archive/<year>/` | 1600 |

**In your browser:** open https://squoosh.app and drop the picture in. Turn on **Resize** and type the width from the table, unless the picture is already smaller. Under **Compress**, choose **WebP**. The result must be under 500 KB. If it is not, lower the quality. Download it, rename it, and upload it to the small copy folder on GitHub. Keep the full size in the shared Drive.

**With a command:** make the folder for the full size on your computer if it is not there, and put the JPG or PNG in it. Type `npm run images`. It makes the small copy. Commit only the small copy: Git ignores `originals/`, so keep the full size in the shared Drive.

## Add the schedule

1. Add the speakers first. Then, in your browser, make `schedule.ts` in the year's folder and copy in everything from `content/_template/schedule.ts`.
2. Fill in one `{ ... },` block for each part of the day. Use the 24-hour clock: 1:30 pm is `'13:30'`.
3. In `speakerIds`, write the `id` of each speaker from `speakers.ts`, like `['s1', 's2']`. If nobody is speaking, write `[]`.
4. In `index.ts`, remove the `//` in front of the `schedule` line.

## Open and close registration and abstracts

1. In your browser, open the year's `event.ts` and find the `registration` or `abstracts` line.
2. To open it, write `registration: { status: 'open', url: 'https://...', deadline: '2028-03-10' },`. The `url` is the link to your form. You can leave out the deadline. When registration opens, also update `cost` with the price. When abstracts open, also write this year's terms in `abstractTerms`: what to send in, and what selected students get. Until then the page shows the last terms, labelled with their year. While abstracts are open, the homepage also shows a **Present your research** button.
3. To say what it costs, who can attend, or that people can join online, write a sentence in `cost`, `whoCanAttend` or `online` in the same file. Leave them out until they are decided. The page shows them until the conference day.
4. The day after the deadline, change `'open'` to `'closed'`. Put a reminder in your calendar.

## Add photos and recordings after the conference

1. Pick about ten good photos and [get them ready](#get-a-photo-or-logo-ready). In your browser, the year has no folder yet, so put them in a folder on your computer named after the year. Open `public/img/archive/`, click **Upload files** and drag the whole folder in.
2. Make `archive.ts` in the year's folder and copy in everything from `content/_template/archive.ts`.
3. Add one `{ ... },` block per photo. In `alt`, say what is in the photo, for people who cannot see it.
4. Add the links you have. For the recordings, `youtubePlaylistId` is only the part after `list=` in the playlist link. In Google Drive, set sharing to **Anyone with the link** first.
5. In `index.ts`, remove the `//` in front of the `archive` line. Keep the photos of past years: other pages use some of them.

## Change the sponsorship package link

Upload the new PDF to Google Drive, set sharing to **Anyone with the link**, and open the link in a private window to test it. Then, in your browser, paste the link into `sponsorPackageUrl` in `content/settings.ts`.

## Add sponsors

1. In your browser or with a command, [get the logo ready](#get-a-photo-or-logo-ready).
2. Make `sponsors.ts` in the year's folder and copy in everything from `content/_template/sponsors.ts`. Fill in one `{ ... },` block per sponsor.
3. In `index.ts`, remove the `//` in front of the `sponsors` line. Until then, the site shows the sponsors of the last year that had some.

## Add a club

1. In your browser or with a command, [get the logo ready](#get-a-photo-or-logo-ready).
2. In `content/clubs.ts`, copy the last club's block, paste it below and change every line. The `id` must be new, like `'m6'`.
3. In `content/settings.ts`, change the number of clubs in `description`. The general share picture says the number too: make it again as in [Start a new year](#start-a-new-year).

## Fix a failed check

A failed check never harms the live site. The site stays as it was until everything passes. In the pull request, click the red check and scroll to the end. Look for a message like one of these. It names the file: fix it on the same branch. The checks start again by themselves.

- `there is a typing mistake on this line or just before it`: add the missing comma or quote. If the text has an apostrophe, use double quotes.
- `image "..." does not exist`: the picture is not in `public/img/`, or its name is spelled differently. Check capital letters too.
- `sam_lee.jpg is 2.1 MB` or `cannot be read as a picture`: make the small copy again. See [Get a photo or logo ready](#get-a-photo-or-logo-ready).
- `no content/2028 folder is loaded`: do step 3 of [Start a new year](#start-a-new-year).
- `year is 2099, but the folder is named 2028`, or `The date is in a different year`: change `year` in that folder's `event.ts`.
- `The status is "open" but there is no url`: add the link to your form.
- `is not a field that can be used here`: the word before the colon is misspelled.
- `Not a real date`, `Use the 24-hour clock`, `This still says "..."`, `This is the example name`, `is not known here` and similar: the message itself says what to write.
- `lists speaker "s9", but speakers.ts has no speaker with that id`: use an `id` that is in `speakers.ts`.
- `it switches on "./speakers", but there is no ...`: make that file, or put the `//` back in `index.ts`.
- **Warning** is not a failure. About `public/img/og/`: see the share picture in [Start a new year](#start-a-new-year). About a file that is `not switched on`: remove the `//` in that year's `index.ts` when it is ready.

Something else, or only `browser tests` is red? Click **Re-run failed jobs** once. If it is still red, copy the message into the pull request and ask someone who writes code. If it failed after merging, revert the pull request.

## Handover list

Give the new team access to each of these, and check that they can sign in before the old team leaves. Do not write passwords here.

- [ ] **GitHub:** add the new people to https://github.com/ousac. At least two people should be owners.
- [ ] **Domain:** `www.ousac.ca` must be renewed or the site goes offline. Bought from: ______ Renewal date: ______ Which role looks after it (no names, this page is public): ______ On GitHub, under **Settings > Pages**, check that **Enforce HTTPS** is ticked.
- [ ] **Email:** `info.ousac@gmail.com`, and the phone number or email that recovers it. Every email link on the site goes here, also from universities that want to join.
- [ ] **Social accounts:** Instagram, LinkedIn, X, YouTube and Linktree.
- [ ] **Google Drive:** the sponsorship package, photos and programs. They should belong to the shared email, not to one person. The full-size photos and logos are kept only there.
- [ ] **Forms:** who can open the registration and abstract forms and see the answers.
- [ ] **The day after each conference:** on GitHub, open **Actions > Deploy to GitHub Pages**, click **Run workflow**, keep the branch on `main` and click the green button. Visitors already see the right page. This updates the copy that some search and AI tools read.
- [ ] **Turn on required checks, once:** wait until the new site is live and has settled. Then, on GitHub, **Settings > Branches > Add classic branch protection rule**. Type `main`, tick **Require status checks to pass before merging**, and add `check` and `browser tests`.
- [ ] **Updates:** once a month GitHub opens pull requests named after Dependabot. Merge them if the checks are green. It skips big new versions, so ask someone who writes code to look at those once a year. Every Monday GitHub also tests the links to other websites. Look under **Actions > Link check** now and then. If it has stopped, open it there and click **Enable workflow**.
