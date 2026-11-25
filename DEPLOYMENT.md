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

Build from a clean checkout of the release commit. Run `npm ci`, `npm test`,
and `npm run build:pages`. The Pages build checks the sitemap, canonicals, internal
links, AdSense publisher ID, and the isolated private converters. The package
includes a file hash manifest. Publish `dist` after the checks pass.

After deploying, run `npm run verify:production` from the release checkout. It
compares the production release fingerprint and JavaScript and CSS hashes with
the local build. It verifies the public and private tool headers, selected
canonical URLs, sitemap, and AdSense configuration. The check reports HSTS and
HTTP-to-HTTPS redirection from the production domain.

On a Pages preview deployment, check the browser's CSP diagnostics while opening
the public tool and using copy, text conversion, and file conversion. Check both
private conversion modes at `/private/` and `/private/encode.html` with the same
flows. The private document and the file worker have a restricted CSP. The public
tool enforces frame and object restrictions while loading the Google ad tag.

In GA4, verify that outbound click measurement does not collect sensitive
destination URLs. Use a non-sensitive sample and review the network requests
when using the converter's explicit link button.

In Search Console, inspect `/`, `/encode.html`, `/ko/`, and `/ko/encode.html`.
Compare each Google-selected canonical to its inspection URL and submit the
production sitemap if it has not already been submitted. In AdSense, verify the
site and ads.txt status. Verify the Privacy & messaging configuration for any
EEA, UK, or Switzerland ad traffic.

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
