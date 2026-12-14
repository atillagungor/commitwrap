# commitwrap

Your GitHub year in review. Enter a GitHub username and get your commit count, top languages, most active day and longest streak — as a shareable card you can download as a PNG.

Everything runs in the browser against GitHub's public API. No backend, no database, no tracking.

> **Status:** early development. The card and the GitHub integration work; heatmap and themes are next.

## How it works

Stats are built from GitHub's public REST API, called straight from your browser:

- The total is exact. Weekday, streak and language stats come from up to 1,000 commits per month.
- Only public commits on default branches are counted. Days are in UTC.
- Anonymous requests are limited by GitHub (the commit search allows 10 requests a minute), so a full year can take a minute or two. An optional personal access token, with no scopes, raises the limits. It is kept in memory and only sent to `api.github.com`.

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
