# Cross-posting adapters

Status: adapters and media export implemented. Third-party creation and updates
are manual. On 2 December 2026 the two Inkling articles were enrolled for DEV
(drafts) and Medium (assisted import); nothing has been sent yet. Provider
capabilities were checked against official documentation on 2026-09-15, and the
DEV adapter against the current Forem source on 2 December 2026.

The [product design](product-design.md#cross-posting-and-updates) defines the
experience. Delivery adapters remain separate from rendering plugins and themes.
The GitHub website/short-link workflow does not consume `DEV_API_KEY` or invoke
delivery. See [publishing workflow](publishing-workflow.md#5-manually-publish-an-external-copy-when-wanted)
for the per-article file and explicit local command, and
[credentials and access](credentials-and-access.md) for secret/state setup.

## Local export and readiness

Implemented locally on 2026-10-03: the editor's **External copies · export** panel
sits below **Short links**, beside publication controls. It exports current text to
DEV.to or Medium, including unsaved edits and explicitly labelled drafts. Drafts
require a standalone surface and a slug; this local preview exception never enables
remote delivery. Editor-generated payloads always request an unpublished copy.
Collections, book-only pieces and retired articles cannot be exported here.

**Generate export** creates a Markdown preview, an asset inventory and media review.
**Download bundle** contains `article.md` with relative `assets/` paths,
`article-online.md` and `payload.json` with CDN URLs, media review in Markdown/JSON,
`assets.json` with checksums, and referenced image/download bytes. Local PNGs,
PDFs, audio and other downloads are included. Local PDF/audio/video blocks retain
their authored fallback and add the downloadable source; manifest-pinned public CDN objects
are restored from checksum-verified cache or public storage. Arbitrary remote images
and live embeds remain external references, explicitly listed for review. No remote
page, private original, credential, delivery state or unrelated asset is packaged.
The `zip` command is required (included with macOS). Exports are ignored by Git.

**Copy online Markdown** copies the platform-facing version. **Download asset**
saves an individual bundled file. Downloads require the local session token, are
restricted to generated files, and expire after regeneration or a server restart.
Changing text/settings invalidates the visible result; failed regeneration removes
old files. One output directory is reused per article/destination.

**Save export settings** requires saved source and records explicit enrolment and
tag overrides in `publishing/distribution.yaml`. It retains existing title, summary,
series, excerpt, embed and delivery settings; advanced options remain in YAML.
New assignments default to full article, draft creation and reviewed updates.
Neither saving settings nor exporting sends anything. For online use: save source
and settings, run `npm run assets:prepare`, review and commit the manifest, then
`npm run release`. Enrolled public exports contribute rendition and source
identities to the same release/cleanup inventory as website assets. Draft enrolment
never puts its private media into public build outputs.

The old absolute website `/media/` export path is replaced by the configured media
CDN for generated assets. The panel distinguishes unprepared assets from manifest
pins; a pin does not prove live availability. Local bundles work immediately;
online assets must be released and verified before provider use. CLI delivery
checks both image URLs and bundled downloads after the exact source deployment.

The DEV adapter has local draft/update/remote-ID fixture coverage, but real-account
creation, rendering and authentication remain unverified until the first draft
run. A review before that run (2 December 2026) changed the adapter:

- Every read goes through the author's own inventory, `GET /api/articles/me/all`.
  `GET /api/articles/{id}` serves published articles only, so reading a new draft
  there failed and left the copy impossible to adopt.
- Tags are sent as an array, which current Forem accepts; a comma-separated string
  can be dropped. Exports reject more than four tags or any tag that is not
  lowercase letters and digits (at most 30 characters).
- After each create or update, the stored title, canonical URL, tags and
  publication state must match what was sent, or the run fails instead of
  recording the copy as current.
- A definite rejection (HTTP 4xx other than 408 or 429) clears the create intent,
  because nothing was created; timeouts and server errors keep it, so the next
  run reconciles by canonical URL first. Error messages include DEV's reason.
- Updates honour DEV's `Retry-After` up to 60 seconds; creates are never retried.

GitHub website workflows do not consume the stored `DEV_API_KEY`.
Local API delivery still needs a separately injected key; GitHub secrets cannot
be retrieved into a local command. See [local usage](local-authoring.md#export-an-external-copy).

## Provider feasibility

| Destination         | Initial adapter                     | Update behavior                                                                                       |
| ------------------- | ----------------------------------- | ----------------------------------------------------------------------------------------------------- |
| DEV / Forem         | API-backed delivery                 | Create and update the same remote article by ID; API supports Markdown and canonical URLs             |
| Medium              | Assisted import/export              | Prepare content and a revision diff for manual application; automatic synchronization is not promised |
| Future destinations | Registered capability-based adapter | Enable only operations supported by the provider and connected account                                |

DEV exposes `POST /api/articles` and `PUT /api/articles/{id}` with author API-key
authentication. Its format includes a canonical URL, a maximum of four tags, and
a series field. Updates must preserve the intended publication state explicitly;
an update must not accidentally revert a published article to a draft.
[Forem API](https://developers.forem.com/api/v1).

Medium does not issue new integration tokens or allow new integrations; its help
page says existing tokens continue to work. Its API repository is archived and
labels the API unsupported. Do not build the default integration around legacy
tokens or assume a supported update endpoint exists.
[Medium integration policy](https://help.medium.com/hc/en-us/articles/213480228-API-Importing),
[archived API documentation](https://github.com/Medium/medium-api-docs).

Medium's import tool can import a published page and assign its original date
and canonical link. Treat import as initial creation, not a subscription to later
source changes. Prepare subsequent revisions for the editor, retaining the same
remote story URL. Manual completion records the applied source revision; it is
reported as author-confirmed rather than API-verified.
[Medium importing](https://help.medium.com/hc/en-us/articles/214550207-Importing-a-post-to-Medium).

### Medium import page — implemented 2 December 2026, used for two imports

Importing the canonical article page would bring SVG figures, which Medium does
not support, and HTML tables, which Medium does not have. Instead, each build
writes an unlisted import page for every `medium-assisted` assignment at
`/import/medium/<slug>/`. It holds the Medium copy as plain HTML: the title, the
opening attribution line, charts and diagrams as PNGs, and tables as PNGs. Medium's
**Import a story** fetches that page and re-hosts its images itself, so nothing
is pasted or uploaded by hand. The page carries `noindex, nofollow`, has no
search-index marker, and is not in the sitemap, RSS feed or listings.

It deliberately has no canonical link. The first real import (2 December 2026)
showed that Medium's importer follows a page's canonical link: it imported the
original article page, with its SVG figures and narration transcript, instead of
the import page. Medium sets the story's canonical link to the URL it imports, so
after the import set it to the original article under the story's **More
settings → Advanced Settings → Customize Canonical Link**, and keep only one
attribution if Medium adds its own footer.

What the imports showed (Bonsai article on 2 December 2026, Pi article on
3 December 2026, both checked in Medium):

1. Medium caches what it fetched for a URL. After the page changed, a second
   import of the same URL returned the cached original; adding a query string
   (`?fresh=1`) made Medium fetch the import page again.
2. Charts, diagrams and table images arrived as images; figure captions arrived as
   ordinary paragraphs ("Figure 1. …"), which read well.
3. Medium dropped the italic attribution paragraph. Typed below the title, Medium
   styles the line as the story's subtitle; link "danilop.net" to the article with
   the toolbar's link button (the keyboard shortcut did not apply it). Make the
   whole line italic, as on DEV.
4. Medium appended a separator and "Originally published at https://www.danilop.net"
   linking to the import URL; delete both.
5. Extra space appeared after headings: Medium adds an empty heading-styled
   line after every section heading. Removing the whitespace between blocks on
   the import page (2 December) did not stop it on the second import
   (3 December), so delete those empty lines in Medium: put the cursor on each
   one and press Backspace.
6. On the second import, code blocks lost their line breaks and indentation, and
   each gained an empty code line after it. Since 3 December the import page
   sends code line breaks as `<br>`, the way Medium's editor stores them, with
   no trailing newline (to confirm on the next import). Until confirmed, compare
   each code block with the article and retype it if needed: in a Medium code
   block, Return starts a new line inside the block. Set each code block's
   language from the menu at its top left (Bash, JSON and so on): Medium's
   "Auto" picked CSS for shell commands.
7. Add one drop cap, on the first body paragraph only (Danilo's choice,
   2 December 2026): section headings already mark the breaks.
8. Set the canonical link as above, then publish from Medium and record the copy
   with `npm run distribute -- --apply --reviewed --piece ID --destination medium
--complete-manual <story URL>`.

Tables become images only for the Medium profile; DEV keeps Markdown tables.
Each table is rendered by `core/table-image.ts`:

- Inter, the font of the site's charts, with tabular figures in numeric cells;
- a fixed width of about 1,360 px, twice Medium's 680 px column, so text stays
  sharp and every table shows at the same size (about 15 px text on screen);
- a bold header row on a light grey band, thin horizontal rules, no vertical
  lines, Markdown alignment kept, and long cells wrapped within their column;
- alternative text that carries every cell in a fixed order:
  `Table with N rows. Columns: A; B; C. Row label: B = value; C = value.` Two-column
  tables omit the column name: `Row label: value.`

Rasterizing text depends on the machine's fonts, so cross-post PNGs (converted
charts, diagrams, figures and tables) are pinned by recipe like the website's
SVGs: release and CI builds reuse the PNG prepared on the author's Mac. Only the
website's SVG renditions record the block recipe itself; a cross-post PNG records
its own recipe. Without this, CI rebuilt different PNG bytes on Linux and the
release of 2 December failed before deployment.

## Configuration and contract

### Media portability clarification — 2026-09-16

Implemented on 2026-09-16 in `core/distribution-media.ts`, separately from the
book target. Each destination plugin has a replaceable media profile. Local
figures, chart and diagram renditions, inline/reference-style Markdown images,
and authored static previews become content-addressed PNGs. Captions, alternative
text and Markdown tables survive export; figure references link to the original.

PNG output uses a white background and a maximum width of 1600 pixels by default.
SVG is rasterized at density 144. Static formats supported by the installed Sharp
build can be converted, including PNG, JPEG, WebP, AVIF and SVG. Animated/multipage
inputs need an authored static export. SVG must be self-contained, with native
text and no active/HTML content. Mermaid generates native SVG labels and its word
spans are normalized before rasterization. Unsupported inputs fail the copy rather
than silently dropping an image. Remote images remain authored HTTPS URLs and are
reported for review; the exporter does not download or convert them.

Images and downloads are hosted by the configured media CDN, with local bytes
in the export bundle; DEV payloads reference those public URLs.
A changed rendition gets a new URL derived from its PNG bytes; the payload changes
and delivery updates the stored remote article ID. Delivery checks that image URLs
are reachable after the exact canonical revision has deployed.

Built-in profiles preserve YouTube/Vimeo embeds using DEV's native Liquid syntax
or Medium's editor URL workflow. Published Google Docs/Slides use authored
fallbacks on DEV. Medium exports their published URL on its own line with an
explicit instruction to press Enter and verify the viewer in the editor. Arbitrary
HTML iframes are never copied. Other interactive blocks require an authored
static/summary alternative and a public HTTPS companion link.

Optional assignment settings:

```yaml
media:
  imageWidth: 1600 # 640–3200
  embeds: prefer # prefer, require, or fallback
  requiredEmbeds: [] # block IDs that must remain live
  verifiedEmbeds: [] # exact public URLs already verified in the destination editor
```

`require` applies to every exported interactive/embed block; `requiredEmbeds`
selects specific blocks. Unsupported required embeds block that copy. Medium's
required embeds additionally need their exact normalized URL in `verifiedEmbeds`;
this records an author check, not an automated provider guarantee. It cannot add
support to DEV. Required block IDs must appear in a full-article export; excerpt
assignments cannot declare them.

CLI exports use the same bundle writer as the local editor. `article.md` is the
portable local copy; `article-online.md` and `payload.json` use public URLs. Exports
also include `bundle.zip`, referenced `assets/`, checksum inventory,
`media-review.md` and `media-review.json`. A failed export clears stale outputs and writes `blocked.json`. Build
preparation records blocked copies privately in `.generated/distribution-blocked.json`
and continues building the canonical website; the delivery command independently
blocks those copies and reports failure. Medium completion requires
`--embeds-reviewed` when the report contains editor-verification items.

Local tests cover real PNG bytes, captions, fallback links, reference images,
Mermaid spacing, asset-change identity, repeat-delivery idempotence, provider
profiles, required-embed blocking, private URLs and unsafe SVG rejection. Actual
DEV draft rendering/caching and a real Medium Google viewer remain account/content
dependent checks. No article has been enrolled or remotely published.

DEV documents Markdown images and a supported list of Liquid URL embeds; Google
Docs and Slides are not on that list. Do not assume a generic iframe will work.
Medium supports URL-based embeds through Embed.ly and lists Google Drive, but
does not accept arbitrary embed HTML. Verify the exact public document URL in
the destination editor; neither provider guarantees every embed works everywhere.
[DEV editor guide](https://dev.to/p/editor_guide),
[Medium embeds](https://help.medium.com/hc/en-us/articles/214981378-Using-embeds).

Static image changes require a cross-post update. Changes inside a supported
live Google embed may appear without changing the article, according to the
provider's publication and caching behavior. A static preview image will not
refresh just because the remote document changes.

### Article assignments

Use versioned `publishing/destinations.yaml` for adapter/account references and
`publishing/distribution.yaml` for explicit piece-to-destination assignments.
Keep credentials in server-side secret storage; manifests contain references
only. Start with new native, public standalone pieces. Existing external archive
records are not automatically enrolled or republished.

Each installed adapter declares its version, configuration schema, supported
formats, limits, and capabilities: preview/export, create draft, publish, read
managed fields, update, canonical link, assets, series, and unpublish. Unsupported
operations return an actionable manual step, not a false success. A second
adapter must not require changes to the article model or delivery coordinator.

Assignments select full article or authored excerpt, target-specific title,
summary, tags and optional remote series, and delivery policies. Initial creation
can be a draft, a public copy (`published`), or assisted manual publication.
Updates are reviewed or paused. Every create/update requires an explicit manual
command selecting one piece and destination with `--reviewed`; no standing
assignment, commit, push, or tag authorizes a send. Automatic policies are rejected.

Render the assembled standalone document into destination Markdown/HTML. Apply
explicit destination overrides last, preserving them across revisions. Do not
copy a book-context placement or private opening/closing material into an export.
Resolve diagrams/charts to supported static assets; replace interactive blocks
with approved accessible fallbacks and links to the live original. Unsupported
content without a fallback blocks that destination with a clear explanation.

Use the full canonical site URL as the original-source reference, not its short
alias. Crawlers and platform link checks should reach the original without a
redirect, and a visible short link whose text differs from its target reads as a
tracking link. `danilop.link` can still link to interactive companions in copy.
Every exported article body, including excerpts, begins with one italic line:
`*Originally published on [danilop.net](CANONICAL_ARTICLE_URL).*`
This replaced the earlier opening "The original article can be found here" and
closing "Originally published at Notes Along the Way" lines on 2 December 2026:
one descriptive link at the top, no repeat at the end. The line is a reader-facing
attribution. Search engines rely on the canonical URL instead: the DEV payload
sets `canonical_url`, and Medium sets it only when a story is created with
**Import a story** from the live URL, not when content is pasted.
The opening line participates in the payload hash, so existing enrolled copies
receive it on their next permitted update; Medium uses the assisted edit workflow.
Platform series mapping is optional: one chosen ordered collection can map to a
remote series, without adding a series entity to the content model. Validate tag
limits and format differences; do not silently discard editorial choices.

## Durable delivery state

Keep a durable publication ledger outside disposable build/metadata caches and
outside the public bundle. Key it by piece ID, destination and account. Retain:

- Remote article ID and URL, desired and observed publication state.
- Last delivered source/deployment revision and destination payload hash.
- Adapter/rendering versions and destination settings that shaped that payload.
- Last observed remote revision or normalized managed-field snapshot/hash.
- Pending operation, attempt identifier, status, error, verification method/time.

This ledger is not the existing Open Graph metadata cache. Clearing or refreshing
that cache cannot lose remote IDs or cause duplicate publication. State uses local atomic files or private S3 conditional writes and a lock;
see [operations](operations.md) for recovery and explicit mapping commands.

## Synchronization flow

1. Build a reviewable destination payload from eligible source and explicit
   overrides; validate capabilities, assets, links and publication policy.
2. Wait for and verify the exact source commit's canonical site deployment.
   Reject stale jobs and serialize delivery per piece/destination/account.
3. Compare the resulting payload hash with the last delivered version. A site
   theme change alone does not trigger a remote edit unless its rendition changes.
4. For updates, read remote managed fields where supported. Compare with the last
   observed snapshot to detect direct remote edits. Surface a conflict for review;
   do not silently overwrite or merge remote prose into the Markdown source.
   Without reliable remote inspection, require a reviewed/manual update.
5. Create once or update the stored remote ID. Persist an operation intent before
   the request. Use provider idempotency support where available; otherwise
   reconcile uncertain creation results before retrying. Never blindly repeat a
   create request after a timeout. Respect rate limits and bounded retry/backoff.
6. Verify and record the result. Assisted destinations show a pending manual
   update with a rendered diff and remote URL until completion is recorded.

Expose per-copy states such as not published, pending, current, needs update,
conflict, failed, paused, and manual action required. An external failure does
not roll back the main site or successful destinations. Retry only the affected
copy. Preserve remote identity and original publication date when supported.

Retiring a local article or removing an assignment pauses delivery and flags the
remote copy for an explicit retain/update/unpublish decision; it does not silently
delete copies, comments, or reactions. Adoption of an existing remote post requires
an explicit verified mapping. Inbound AWS/DEV discovery must recognize mapped
copies as the same work and avoid duplicating them in the archive or homepage.

## Verification before enabling delivery

- Create, update, retry, and unchanged rerun preserve one remote identity.
- A timeout after successful creation is reconciled without a duplicate.
- Source updates and destination overrides compose predictably.
- Remote edits produce a conflict; stale deployments cannot overwrite newer work.
- Canonical URL changes propagate while the remote ID stays stable.
- Draft/book-only content is excluded, including transcluded pieces and assets.
- Diagram/interactive fallbacks are readable in the destination preview.
- Expired credentials and rate limits produce recoverable per-copy failures.
- Medium export does not claim automatic publication or verified synchronization.

Use fixtures/adapter conformance checks first, then an account-authorized draft
integration check. Two articles are enrolled; account-authorized draft delivery remains a
separate verification step. Local tests do not establish remote account readiness.
