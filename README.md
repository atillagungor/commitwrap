# commitwrap

![commitwrap card](public/og.png)

**Live:** <https://atillagungor.github.io/commitwrap/>

Your GitHub year in review. Enter a GitHub username and get your commit count, top languages, most active day and longest streak — as a shareable card you can download as a PNG.

Everything runs in the browser against GitHub's public API. No backend, no database, no tracking.

> **Status:** early development. The card and the GitHub integration work; heatmap and themes are next.

## Sharing

Every card can be downloaded as a PNG, shared on X or LinkedIn, or shared as a link. A link like `?u=<username>&y=<year>` opens the site and wraps that user straight away. On phones the native share sheet is offered as well.

## How it works

Stats are built from GitHub's public REST API, called straight from your browser:

- **Without a token** it uses the public commit search API: only public commits on default branches are counted, and requests are rate limited (10 a minute), so a busy year can take a minute or two. Totals are exact; weekday, streak and language stats use up to 1,000 commits per month.
- **With a token** (a classic token with only the `read:user` scope) it uses one GraphQL request, which is fast and can include private contributions if you enabled "Include private contributions on my profile". Streak and busiest day then come from GitHub's contribution calendar. The token stays in memory and is only sent to `api.github.com`.

## Tech stack

- [Next.js](https://nextjs.org/) (App Router) with static export
- TypeScript
- Tailwind CSS
- Deployed to GitHub Pages via GitHub Actions

## Getting started

Requires Node.js 22+.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

## Scripts

| Script                 | Description                       |
| ---------------------- | --------------------------------- |
| `npm run dev`          | Start the dev server              |
| `npm run build`        | Build the static site into `out/` |
| `npm run lint`         | Run ESLint                        |
| `npm run typecheck`    | Run the TypeScript compiler       |
| `npm run format`       | Format the codebase with Prettier |
| `npm run format:check` | Check formatting without writing  |

## Deployment

Pushes to `main` trigger `.github/workflows/deploy.yml`, which lints, builds and publishes `out/` to GitHub Pages. In the repository settings, set **Pages → Source** to **GitHub Actions**.

The workflow sets `NEXT_PUBLIC_BASE_PATH` to `/<repo-name>` so assets resolve correctly on project pages.

## License

[MIT](LICENSE)
