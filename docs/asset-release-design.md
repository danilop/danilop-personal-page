# Asset release workflow

Status: implemented. Existing editorial binaries are backed up in S3 and removed
from Git's current tree; source-only public builds and private resource restoration
have been verified. Releases confirm hosted delivery before recording deployment.
The existing private S3 media bucket and CloudFront distribution are reused.
No second media domain or asset distribution is required.

## Storage and identities

`publishing/media-assets.json` is the tracked inventory. Each logical source and
public rendition has a SHA-256, byte size, MIME type and immutable storage key.
Content, image selection, alt text, captions and publication settings stay in Git.
Generated social cards, rendered chart and diagram SVGs (Vega-Lite, Mermaid
and D2 blocks) and cross-post PNGs (converted figures and Medium table images)
also have committed recipe identities and byte checksums. A recipe
hashes the block source, its data, render options, target, renderer and
`package-lock.json`. Release and CI builds reuse the prepared bytes, from
`.asset-cache/` or the public CDN, instead of rendering again: renderers lay text
out with the machine's fonts, so a Linux build cannot reproduce SVGs prepared on
the author's Mac byte for byte (implemented and tested 2026-11-23, after the first
article with rendered blocks failed its Amplify build). Preparation and authoring
preview still render afresh. An unprepared rendition fails the build with an error
that names its article, block kind and renderer. Because the recipe includes the
lockfile, run `npm run assets:prepare` after a dependency update and commit the
manifest before releasing. Other regenerated outputs must match their committed
checksums.

Managed binary sources stay at their existing authoring paths:

- `content/pieces/<id>/assets/<filename>`
- `content/collections/assets/<filename>`

Supported image binaries, PDFs, ZIPs, MP3s and MP4s in those folders are ignored by
Git. `.asset-cache/` holds ignored checksum-addressed public renditions. Editable
SVGs, diagrams, code, small CSV datasets, theme resources and the historical
snapshot remain versioned. Changing the ignore rules does not erase old Git history.

S3 stores originals under private `originals/`. Only production dependencies and
explicitly shared downloads get public copies under `published/media/` or
`published/sources/`. Draft cover candidates are backed up privately. CloudFront's
OAC origin serves only `published/`; it cannot expose private originals.
Bucket settings and credentials remain outside the repository.

The common local-asset resolver restores missing files and checks their identity.
Writing checks use this resolver too, so a fresh checkout can validate linked
assets before a preview build. Rewriting local `/media/` paths preserves authored
absolute URLs, including existing media-domain links.
Managed imports restore linked image/download and block resources before copying
them into their validation sandbox; unreferenced private candidates remain private.
A fresh production checkout restores selected sources, pinned social cards and
pinned chart and diagram renditions from the public CDN without AWS credentials. It rejects private-only dependencies.
Local authoring can restore draft sources through authenticated S3 reads. Images
and covers keep their local syntax, so preview, import and book exports use the
same verified source bytes. Frozen editions still contain their own resource
copies and checksums; arbitrary remote book-image freezing remains unsupported.

Enrolled public external copies use the same dependency and output inventory.
Their PNG renditions and downloads are prepared, pinned and uploaded before the
source is pushed, even when that rendition differs from the website image. Draft
enrolment stays private. Local export bundles contain their referenced bytes and
are never cleanup protection roots or deployment inputs; save enrolment and prepare
a release to retain CDN assets for online copies.

Published pages and social metadata use the configured media domain. New managed
renditions are omitted from the site artifact. The initial migration's old
`/media/` URLs are explicitly pinned, hydrated and retained in that artifact so
existing links and cached social previews keep working after image replacements.

## Prepare, commit and release

```sh
npm run assets:prepare
# Review content, settings and publishing/media-assets.json.
git add <reviewed-source-and-manifest-files>
git commit -m "Publish the reviewed article"
npm run release
```

Preparation takes the editor's write lock, discovers supported sources, registers
cleanup ownership, reconciles missing unreferenced entries and prepares production
renditions. Missing referenced files must be restored with matching checksums or
preparation fails. Save alone neither uploads files nor deploys content, and
preparation records identities without uploading bytes.

A plain `git push` bypasses the release upload. The `pre-push` hook
(`scripts/check-pushed-assets.ts`, installed by `npm run analysis:setup`) compares
the manifest in each pushed commit with the remote's, and checks every new or
resized object with an S3 HeadObject: private `originals/` and public copies
under `published/`. If any is missing, has a different size, or cannot be checked
(no AWS sign-in), the push is refused with the upload command:
`npm run release -- --upload-only`. Pushes that add no asset records make no AWS
requests. `npm run release` uploads before pushing, so its own push passes. The
hook was added after a draft figure was pushed without an upload and could not be
restored on another machine.

Release requires `main`, upstream `origin/main`, and no unstaged, staged or
non-ignored untracked work. It captures HEAD, runs validation with strict source
checks and locks local cleanup. Ignored bytes must match the committed inventory.
It then acquires a distributed S3 lease shared with the collector, records a
private pending inventory, and uploads missing objects using create-only writes.
Existing objects must match S3 SHA-256, size and MIME type; they are reused.
Reviewed public copies are checked through CloudFront, with a bounded retry for
its short negative cache. It rechecks the source tree and HEAD and pushes exactly
that SHA to `origin/main` without force. A failed upload or changed tree prevents
the push. `npm run release -- --upload-only` performs the same validation and
storage checks but skips push and deployment; it is useful during migration.

The deploy workflow's build independently checks the checked-out manifest, generated bytes and CDN
availability. A push that omitted required asset uploads fails the build. After
pushing, release waits for exact-revision live verification, records the confirmed
deployment inventory from that immutable Git tree (even if local edits were made
while deployment was running) and invokes remote cleanup. A successful build alone does
not mark an inventory deployed. There is no transaction spanning S3, GitHub and
the website deployment: immutable objects and upload-before-push make partial failures recoverable.

## AWS CLI dependency and transfer boundary

The CLI adapter was deployed and verified on 13 October 2026. Automated local
and Linux CI checks passed, followed by production S3/CDN verification and an
exact-revision website check; see [verification](verification.md).

Install AWS CLI **v2 2.37.12 or newer (v2 only)** on the release machine using the
[official installer](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html).
An existing Homebrew-managed installation can remain Homebrew-managed. Do not add
an npm package named `aws-cli` or the Python `awscli` v1 package: this is a native
operator dependency, not a website or Python narration dependency. Check it with:

```sh
npm run assets:doctor
npm run test:aws-cli
```

`assets:doctor` only runs `aws --version`; it needs no credentials or network.
`test:aws-cli` runs the actual executable against a loopback S3 fixture with dummy
credentials and an isolated profile. It tests conditional small/multipart uploads,
existing-key preservation, retained remote objects, output formats and failures.
Use `NOTES_AWS_CLI=/absolute/path/to/aws` to select another installation. Release
runs the version check automatically, before expensive validation or AWS writes.
Missing, old, malformed and future-major versions fail with setup guidance.
There is no silent install or automatic machine-wide upgrade during publishing.
Preview, builds, commit checks and ordinary unit tests do not require the CLI.

CI installs the exact `tested` version from `core/aws-cli-version.json` using
`tools/aws-cli/install-ci.sh`, verifies its pinned SHA-256 before extraction, then
runs the doctor and real-CLI contract test without AWS credentials. The initial
Linux archive checksum was established after verifying AWS's detached signature.
To update: choose an official v2 release, verify its signature, update the tested
version and archive checksum together, run the contract test on Mac and CI, and
raise the minimum only when needed. AWS CLI is outside npm audit/lockfile coverage.

The release stages only manifest-approved bytes in a temporary private directory,
grouped by visibility and MIME type. All source/output hashes are checked before
any transfer. Files are copied, not symlinked, into the snapshot; conflicting
identities fail. The directory is removed on success or failure. Draft originals
and selected public renditions use separate destination prefixes and metadata.

**The upload command is `aws s3 cp --recursive --no-overwrite`, not `s3 sync`.**
Testing CLI 2.37.12 exposed a distinction in AWS's implementation: `sync` drops the
conditional-write parameter after listing/comparing keys; `cp` retains it for
both PutObject and CompleteMultipartUpload. Conditional copies preserve the
existing create-only contract even if another writer appears after comparison.
The CLI handles file traversal, concurrency, multipart transfer, retries and
existing-object skips. This repository does not implement a general sync planner
or parse human-readable dry-run output. Repeated copies can issue extra requests;
existing multipart objects can incur part uploads before the conditional
completion is skipped. This is the tradeoff for retaining atomic protection
without maintaining a separate remote comparison engine.

The adapter uses argv without a shell, disables prompts/progress/pagers, sets
explicit region/MIME/cache/disposition, requests SHA-256, and never uses `--delete`.
It checks the expected bucket owner before transfer and supplies the SDK-resolved
credentials in the child environment so CLI and SDK use the same identity. A
separate temporary config selects the tested classic transfer engine; profile
transfer tuning is not inherited. No
credentials are written to staging, reports or command arguments. Normal AWS
credential setup (including SSO) remains external. Release credentials need bucket
listing, object reads/writes/tagging and multipart-abort permissions, in addition
to the existing lease/inventory/cleanup permissions. Incomplete multipart uploads
should be expired by the bucket's existing lifecycle policy.

Every non-zero exit code, launch failure, timeout or signal blocks publication.
`--output json --cli-error-format json` requests structured output where supported,
but high-level S3 progress/errors can still be text; successful copies with
`--only-show-errors` normally return empty stdout/stderr. The adapter captures both
streams without treating text as proof of success. CLI-recognised precondition
skips are successful reuse candidates; missing/unreadable-file warnings (code 2)
and transfer failures (code 1) fail. No error is ignored based on message matching.
See AWS's [return codes](https://docs.aws.amazon.com/cli/latest/userguide/cli-usage-returncodes.html)
and [error formats](https://docs.aws.amazon.com/cli/latest/userguide/cli-usage-error-format.html).

After a zero exit, SDK checks verify every expected object's size, MIME and whole
file SHA-256, preserve unrelated tags and renew cleanup ownership. Multipart
SHA-256 is composite, so those objects are streamed back and hashed rather than
compared incorrectly with the manifest hash. Full-object checksums avoid that
extra read. CDN byte/MIME checks still run before pushing. A successful release
upload saves an ignored `.publication-state/assets/<revision>.transfers.json`
report containing revision, timestamp, CLI version, exit code, captured output and
verified-object counts. It is diagnostic evidence, not a deployment receipt.
No production bucket mutation is part of the automated CLI tests.

## Share a download

Place the file in an article's or collection's managed asset folder, then:

```sh
npm run assets:prepare -- --share content/pieces/example/assets/guide.pdf
```

The command prints a portable `media:sources/<descriptive-name>-<checksum>.pdf`
reference. Use that reference in Markdown or a PDF block, prepare again after
changing content, commit, then release. The corresponding HTTPS URL works for
external sharing after release. A shared file cannot be changed in place during preparation: use a new filename
and retain the old pin while its URL is still needed. `--unshare` explicitly
retires the old identity. The `shared` manifest list is an explicit pin:
a file shared elsewhere stays protected even without an article link. Retire it
only when its external consumers no longer need it:

```sh
npm run assets:prepare -- --unshare content/pieces/example/assets/guide.pdf
```

Retirement is not immediate deletion; live and rollback inventories still apply.
Managed `media:sources/` links in eligible public content also remain protected
while linked, even after their external-share pin is removed.
The existing manual `npm run media -- upload` command remains supported. Unknown
manually maintained objects outside the managed prefixes are never swept.

## Compatibility with existing orphan cleanup

Local image cleanup still runs after Save, at preview startup and daily while
preview is open. It protects saved content, covers, history, trash, retained
edition checksums, recovery sessions and explicit shared-file pins. Preparation
opts supported imported/manual binary assets into managed ownership; modified
files with a different ownership checksum are preserved rather than deleted.
A manifest catalog entry alone does not pin an abandoned source indefinitely.

Unused managed sources and cached renditions have a seven-day grace period,
then move to recoverable local trash, retained for thirty days. Preparation prunes
missing unreferenced manifest entries before commit. It never treats a missing
referenced file as an orphan. Release and preparation share the editor's write
lock, so cleanup cannot remove required bytes during either operation.
Local cleanup never mirrors a deletion into S3.

## Remote retention

`npm run assets:provision-cleanup` prepares the collector's CloudFormation change
set; `-- --apply` deploys it and applies managed-prefix lifecycle rules while
preserving unrelated rules. The media stack template contains matching retention
rules. Existing media stacks can report lifecycle drift after this direct
reconciliation until their updated template is applied; review change sets before
refreshing that stack. Cleanup provisioning does not change its CDN or DNS.
The collector runs after verified releases and once daily independently of
local preview. `npm run assets:cleanup` is a dry run; `-- --apply` performs collection.

The collector protects the live deployment regardless of age, deployed inventories
for thirty days, pending inventories for seven days, initial legacy URLs and
explicit shared pins in those inventories. Retained local editions protect their
source identities during preparation; exported editions carry their own bytes.
There is no separate indefinitely retained remote edition registry.

Only objects tagged `asset-managed=v1` by this workflow are eligible. Other
objects remain untouched even inside a managed prefix. Unprotected owned objects
are first tagged unused. After seven days, another scan checks
all protection roots again and adds a recoverable S3 delete marker. Private trash
receipts record the original version ID. Owned data versions remain recoverable for
thirty days after deletion; lifecycle then expires noncurrent versions and unused
delete markers. Expired release inventories are collected; their obsolete versions
and lease versions expire after one day, and trash receipts after thirty-one days.
The collector has no permission to permanently delete object versions. Manually
uploaded objects outside `originals/`, `published/media/` and `published/sources/`
remain untouched. Corrupt inventories, an unknown live revision or a held lease
stop collection. Both release and collection use conditional S3 writes/deletes.

## Migration and verification

Back up and verify existing source bytes before removing them from Git's current
tree. Preserve authoring paths and legacy delivery URLs. Test dirty source state,
changed ignored bytes, missing and corrupt CDN files, private draft isolation,
failed uploads, source changes before push, replacements, PDF references and
recoverable collection. Verify a production build from a clean source-only
checkout, public media checks and exact-revision hosted output before calling the
migration deployed. Existing binary history is intentionally retained.

See [media operations](media-storage.md), [publishing](publishing-workflow.md),
[image authoring](image-authoring-workflow.md), [social previews](social-previews.md)
and [verification evidence](verification.md).

## Article narration integration

[Article narration](article-narration.md) reuses the immutable byte inventory,
hydration and upload-before-push workflow. MP3s are prepared on the Mac before
commit and stay out of Git. `publishing/narrations.json` adds speech/review/profile
identities, measured duration and timing coverage. Production builds include only
verified public renditions; private draft audio and proposals are not enrolled.

Cleanup traverses saved private rendition receipts as well as the public index and
existing retention roots. Replacements retain old bytes under the established
retention policy. Local range serving and the first hosted narration release are
verified: audio/mpeg, the existing revalidation policy, HEAD/range responses, exact
bytes and browser playback. See [verification](verification.md).
