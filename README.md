# blairnangle-dot-com

[![infra](https://github.com/blairnangle/blairnangle-dot-com/actions/workflows/infra.yml/badge.svg)](https://github.com/blairnangle/blairnangle-dot-com/actions/workflows/infra.yml)

[![website](https://github.com/blairnangle/blairnangle-dot-com/actions/workflows/website.yml/badge.svg)](https://github.com/blairnangle/blairnangle-dot-com/actions/workflows/website.yml)

Personal website. Hosted on AWS S3 and CloudFront.

## Running locally

### Development mode

To run the site in development mode with hot reloading:

```shell
./run-local.sh
```

### As-production

To ensure content is server-side rendered locally (as it is in production):

```shell
./run-production-build-local.sh
```

## Information diet

`/diet.json` combines the four public lists used by `/diet/`. Run
`node scripts/diet.js` to print a snapshot locally. `updated` records each
source's S3 modification time in UTC, not the time the snapshot was built.
`dateModified` tracks content changes, starting with the existing snapshot's
HTTP `Last-Modified` time for legacy data. It also supplies the collection's
JSON-LD modification date and sitemap `lastmod`.

Gatsby embeds the latest published snapshot in `/diet/` at build time. If the
snapshot is unavailable, Gatsby uses its cached copy or fetches the public
lists directly. A clean build needs one of those sources to succeed. Browsers
refresh the lists and their JSON-LD together from `/diet.json` after hydration.
Without JavaScript, readers see the snapshot from the last website build.

The **website** workflow refreshes the sources daily at 04:37 UTC and during
deployments. Scheduled runs compare the new snapshot to the deployed Gatsby
page data. Unchanged lists only refresh `diet.json`; changes trigger a full
build from that exact snapshot so HTML, JSON-LD and the sitemap stay in sync.
Manual dispatch on `main` forces a build. A failed scheduled fetch leaves the
previous snapshot in place. Routine deployments can fall back to published data.

## IndexNow

Before deployment, CI compares the sitemap's HTML pages with production,
ignoring generated CSS classes and bundle names. After the CloudFront
invalidation completes, it submits new and changed URLs to IndexNow using
the public verification file in `static/`. It skips unchanged pages and
does not report removals (the deployment retains old S3 objects). Notification
failures are non-fatal. The CI identity needs `cloudfront:GetInvalidation`
to wait for invalidation. Run `node --test scripts/publishing.test.mjs` after
building for offline tests. `node scripts/indexnow.mjs compare changes.json`
compares against production without submitting URLs.

## Diagrams

Blog posts can include [Excalidraw](https://excalidraw.com/) diagrams. The
editable source is committed alongside each post and rendered to an inline SVG:

1. Draw at [excalidraw.com](https://excalidraw.com/) and **Save to file** to get
   a `.excalidraw` file.
2. Place it next to the post's `index.mdx` (e.g. `pipeline.excalidraw`).
   The source must be plain Excalidraw JSON. For Obsidian drawings, export as
   `.excalidraw` JSON first; renaming an `.excalidraw.md` file does not convert
   its compressed drawing data. Keep Obsidian Markdown files outside the posts
   directory, where Gatsby would otherwise treat them as blog content.
3. Render every diagram to a co-located `*.excalidraw.svg`:

   ```shell
   npm run diagrams
   ```

4. Import the generated SVG in the post and use it as a component:

   ```markdown
   import Pipeline from './pipeline.excalidraw.svg';

    <div className="excalidraw-diagram">
      <Pipeline />
    </div>
   ```

Commit both the `.excalidraw` source and the generated `.excalidraw.svg`. The
render step uses a headless browser locally (via the `puppeteer` dev
dependency), so the production build only ever consumes the committed SVG.

## Article dates

Keep `date` as the original publication date. For a substantive revision, add
`updated: "YYYY-MM-DD"` to the post's frontmatter. This sets the modification
date in JSON-LD and Open Graph. Sitemap `lastmod` uses `updated` when present
and otherwise uses the publication date. Rebuilding does not advance either date.

## Checking the production build

Run `npm run check:build` after `./build.sh`. This checks the files in `public/`
against published MDX, including the sitemap, feeds, Markdown exports, page
metadata and internal links. It runs offline and blocks deployment on failure.

## Feeds and Markdown exports

`/rss.xml` and `/feed.json` (JSON Feed 1.1) include full articles with absolute
links, images, code and MathML. JSON Feed also includes the Markdown body as
`content_text`. Both feeds use the same published posts as the Markdown exports.

`./build.sh` generates `/llms.txt` (an index), `/llms-full.txt` (all published
posts) and `/blog/<slug>/index.md` for each published post. Each article's
HTML advertises its Markdown URL with `rel="alternate"`. The exports are
generated after the production build, not by the development server.

CloudFront also serves Markdown at the canonical article URL when explicitly
requested:

```sh
curl -H 'Accept: text/markdown' https://blairnangle.com/blog/hyperloglog/
```

Without an explicit Markdown preference, including `Accept: */*` or equal
weights for HTML and Markdown, the response is HTML. CloudFront rewrites the
URI before its cache lookup and adds `Vary: Accept` for downstream caches.
Run `node --test infra/article-negotiation.test.mjs` to test the edge handlers
locally. Gatsby's local server only supports the explicit `index.md` URL.

Keep images alongside `index.mdx`. For an imported SVG, put the description
in `aria-label` on the component so the Markdown export can reuse it as alt
text. Without a label, the export uses the filename.

## License

Distributed under an [MIT License](./LICENSE).
