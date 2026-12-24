# OUSAC website

The website of the Ontario Universities Sports Analytics Coalition: https://www.ousac.ca

OUSAC is a group of Ontario university sports analytics clubs. Together they run a yearly student conference. This site tells people about the conference, the clubs and how to sponsor. It also keeps the talks and photos from past years.

**Want to change something on the site?** Read the [guide](DEVELOPMENT.md). You can make most changes in your web browser, with nothing to install.

## See the site on your own computer

You need this only to look at a change before it goes live, or to use the photo and share image commands.

First, install two free programs, once:

- [Node.js](https://nodejs.org/), version 24
- [GitHub Desktop](https://desktop.github.com/). Sign in, choose **File > Clone repository** and pick `ousac/ousac.github.io`. This copies the project to your computer.

In GitHub Desktop, open the **Repository** menu and choose to open the project in Terminal (called Command Prompt on Windows). A window opens where you type commands. Type these, and press Enter after each:

```bash
npm install
npm run dev
```

Then open http://localhost:3001 in your browser. Only you can see this copy. It updates when you save a file.

To stop it, click the command window and press Ctrl+C. Next time you need only `npm run dev`. If the project was updated since, run `npm install` again first.

`npm install` may print warnings about "vulnerabilities" or "install scripts". You can ignore them.

## Where things are

| Folder or file | What it holds |
| --- | --- |
| `content/` | The words, dates, people and links. Most changes happen here. |
| `content/settings.ts` | The current year, email address and email subjects, social links and sponsorship package |
| `content/clubs.ts` | The member clubs |
| `content/_template/` | Empty files to copy for a new year |
| `public/img/` | The small photos and logos the site shows |
| `originals/` | The full-size photos and logos |
| `src/` | The code that draws the pages |
| `scripts/`, `tests/` | The tools and automatic checks |

Some sentences stay the same every year, such as the About page. Those are in `src/app/` and `src/components/`.

## For developers

The site is built with Next.js, TypeScript and Tailwind CSS, and published on GitHub Pages as plain files. `npm run check` runs every check that must pass before the site is published. `npm run test:e2e` opens the built site in a browser and tests it. Run `npx playwright install chromium` once before it. Write links with `SiteLink` or `Button`: they open other websites in a new tab and say so.
