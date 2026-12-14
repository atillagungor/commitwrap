# commitwrap

Your GitHub year in review. Enter a GitHub username and get your commit count, top languages, most active day and longest streak — as a shareable card you can download as a PNG.

Everything runs in the browser against GitHub's public API. No backend, no database, no tracking.

> **Status:** early development. The project scaffold is in place; the card design and API integration are next.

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
