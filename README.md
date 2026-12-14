<div align="center">

# commitwrap

**Your GitHub year in review, as a shareable 3D card.**

[**Try it live →**](https://atillagungor.github.io/commitwrap/)

![commitwrap card](public/og.png)

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-App%20Router-black)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)](https://www.typescriptlang.org/)

</div>

Enter a GitHub username and get your commit count, top languages, busiest day and longest streak. Drag the card to spin it in 3D, tap to flip it (the back shows your language breakdown), and download it as a PNG.

## Privacy

There is no backend and no database. Everything runs in your browser and talks straight to the GitHub API. Nothing is sent to a server of mine, and there is no tracking.

A token is **optional**. If you add one, it stays in the page's memory, is only sent to `api.github.com`, and is gone when you close the tab. The code is open, so you can check that yourself.

## Features

Drag-to-spin, tap-to-flip 3D card that fits any screen without scrolling. GitHub avatar on the card and in the PNG, with the site address printed at the bottom. Share as PNG, on X, on LinkedIn (caption is copied for you), as a link, or through the native share sheet on phones.

A link like `?u=<username>&y=<year>` opens the site and wraps that user straight away:

```
https://atillagungor.github.io/commitwrap/?u=octocat&y=2026
```

## How it works

Stats are built from GitHub's API, called straight from your browser.

**Without a token** it uses the public commit search API. Only public commits on default branches are counted, and requests are rate limited (10 a minute), so a busy year can take a minute or two. Totals are exact; weekday, streak and language stats use up to 1,000 commits per month.

**With a token** (a classic token with only the `read:user` scope) it uses one GraphQL request, which is fast and can include private contributions if you enabled "Include private contributions on my profile". Streak and busiest day then come from GitHub's contribution calendar. Days are in UTC.

## Tech stack

[Next.js](https://nextjs.org/) (App Router) with static export, TypeScript, Tailwind CSS, deployed to GitHub Pages via GitHub Actions.

## Getting started

Requires Node.js 22+.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

| Script                 | Description                       |
| ---------------------- | --------------------------------- |
| `npm run dev`          | Start the dev server              |
| `npm run build`        | Build the static site into `out/` |
| `npm run lint`         | Run ESLint                        |
| `npm run typecheck`    | Run the TypeScript compiler       |
| `npm run format`       | Format the codebase with Prettier |
| `npm run format:check` | Check formatting without writing  |

## Deployment

Pushes to `main` trigger `.github/workflows/deploy.yml`, which lints, builds and publishes `out/` to GitHub Pages. In the repository settings, set **Pages → Source** to **GitHub Actions**. The workflow sets `NEXT_PUBLIC_BASE_PATH` to `/<repo-name>` so assets resolve correctly on project pages.

## Roadmap

Contribution heatmap, themes, and personality labels (night owl and friends).

If you like it, a ⭐ on the repo helps a lot.

## License

[MIT](LICENSE)
