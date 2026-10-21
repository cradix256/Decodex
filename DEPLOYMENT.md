# Decodex deployment

- Repository: `cradix256/Decodex`
- Cloudflare Pages project: `decodex`
- Production branch: `main`
- Build command: `npm run build:pages`
- Build output: `dist`
- Production URL: https://decodex.fyi/

Pushes to `main` should create a Cloudflare Pages Git deployment for the exact
commit. Confirm the commit and successful build in Pages > Deployments before
reporting a change as live. A successful Git push alone is not deployment proof.

Run `npm test` before publishing converter or guide changes. Source content and
generation scripts are kept outside the public output; publish `dist` only.

If GitHub account or installation settings change, check the Pages repository
connection and the Cloudflare Workers and Pages GitHub App installation. Keep
existing access scoped as configured; do not add unrelated repositories or
disable security checks to repair deployment.

For an urgent release, an already-authorized Wrangler session can upload the
verified `dist` directory with `wrangler pages deploy dist --project-name decodex
--branch main`. Record that as a direct deployment, and verify the separate Git
integration with a subsequent commit.

## Repair after a GitHub username change

If the repository name and permissions look correct but pushes create no Pages
deployment, reconnect this project's Git repository in Pages > Settings > Builds.
Choose `cradix256/Decodex`, branch `main`, build command `npm run build:pages`,
and output directory `dist`. This does not require deleting the Pages project,
changing its custom domains, or uninstalling the shared GitHub App.

The build started by reconnecting is not sufficient proof of automatic delivery.
Push a subsequent commit and verify that Pages records `github:push` with that
commit hash and completes the production deployment successfully.
