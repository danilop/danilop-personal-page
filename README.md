# Danilo Poccia

_Notes Along the Way_

Articles, experiments, and ideas that will grow over time.

Every Python fence uses [reusable interactive Python activities](docs/code-activities.md):
one editable code area, labelled Run, Step, Restore original and Copy code icon
buttons, and one output. Both examples in the draft opening chapter are runnable.
Icons and their layout are shared with audio controls. Step highlights the next
line in that same editor, without a numbered gutter, and follows longer examples
by scrolling within the editor. The simplified runner passed all 26 repository checks, the production build and
desktop/mobile browser checks. It is included in this release.
The chapter remains a draft; see [verification](docs/verification.md).

[Website](https://www.danilop.net) · [Publishing](docs/publishing-workflow.md) · [Design](docs/product-design.md) · [Operations](docs/operations.md)

## One article. Many ways to read it.

Write in Markdown. Publish an article on its own, place it in a collection, or
make it a section of a growing book. Collections can gain chapters, introductions,
appendices, and other book material without duplicating the original writing.

The Ink & Paper theme puts reading first: a name-first masthead, blue ink,
serif headlines, and generous space. Its masthead pairs medium-weight Newsreader
for the name with a smaller, lightly spaced Inter publication title. Fonts, colors,
images, CSS, and templates live apart from the content and publishing system.
Reading headings adapt to the current article or chapter page, and all six
heading levels have an explicit scale that never falls below the prose size.
The [shared reading structure](docs/reading-structure.md) distinguishes chapter
body articles from titled sections, keeping headings consistent across web and
book views without duplicating chapter titles.
The configurable SVG favicon generates browser and iPhone home-screen icons;
see [branding assets](docs/authoring-format.md#browser-icons).

- **Rich explanations:** source code, CSV tables and charts, Mermaid and D2
  diagrams, equations, citations, figures, audio, and video.
- **Interactive examples:** registered JavaScript/WASM simulations and replaceable
  browser model runtimes, with explicit activation and static book alternatives.
- **Portable publishing:** frozen Markua manuscripts, a Leanpub adapter, DEV
  synchronization, and an assisted Medium workflow. Exported full articles and
  excerpts open with a direct link to the original article.
- **Durable links:** reviewed aliases for new work at `danilop.link`, activated
  only after the canonical publication is live.
- **Apps & Games:** `/apps/` links each public app or game to its own site and,
  where there is one, its App Store page.
- **Earlier Work:** the historical catalogue in the new design. **The Original
  Site** preserves the old look, with a return link to the current website. **Elsewhere** is reserved for external writing
  published after relaunch. Empty sections stay hidden.

Public PDFs and published Google Docs/Slides load on reader request. PDFs show
the first page as a cover and open in a built-in slide and page viewer. iCloud
Photos albums use public album links; photographs are not copied into this repo.
The About page presents social profiles in a separate row below the biography,
with local icons and visible platform names configured in `publishing/site.yaml`.

## Release status

The new site is live at the main URL, with the historical catalogue at
`/archive/` and the preserved snapshot at `/original-site/`. Temporary `/new/`
links redirect to their root equivalents. See [verification](docs/verification.md)
for release evidence.

Elsewhere has three Nearform articles, added by hand: “Neurosymbolic guardrails for
AI agents” (29 Oct 2026), “Every October, the bug came back” (4 Nov 2026) and
“Eighteen operations to make a pin: redesigning work for AI agents” (9 Dec 2026);
see [current site](docs/current-site.md).

Third-party publication is manual: assignments prepare exports; commits and tags
never send or update external posts. No articles are enrolled. The DEV key is
not consumed by website builds or GitHub workflows. The local editor’s **External
copies · export** panel prepares DEV.to/Medium Markdown, platform payloads and ZIP
bundles with referenced local media/downloads. Online assets use the media CDN;
**Save export settings** includes their renditions in release preparation, without
sending a post. Draft/unsaved exports remain local. See
[local exports](docs/local-authoring.md#export-an-external-copy) and
[credentials and access](docs/credentials-and-access.md) before first delivery.
Short-link infrastructure is active with private S3, OAC, one CloudFront Function
and the Free flat-rate plan. The local editor has **Short links** controls for
reservations, verified activation and live checks. Article aliases require a
committed registry and verified deployment; see the
[design and operating instructions](docs/short-link-design.md).
The local editor suggests new short codes from distinctive saved-title words,
avoiding existing, removed and system codes. Suggestions stay editable; remote
ownership is checked on reservation. No code is reserved merely by opening the
panel, and existing aliases are preserved.
Article illustrations can be generated explicitly in the local editor through a
ChatGPT-signed-in Codex CLI. Static full-text search (Pagefind, `/search/`, `/`
shortcut), WebMCP browser-agent tools with a “For AI agents” page and an
on-device “Ask about this page” assistant (browser built-in model or a 2 GB
Gemma 4 E2B download, never cloud; `npm run assistant:eval` checks it with the real
model) were deployed on 23 October 2026; see the
[plan](docs/agent-and-browser-ai-plan.md).

## Develop

Use the pinned Node.js 26.15.1 LTS and npm 12.2.3. Dependencies were refreshed on
22 December 2026; [compatibility holds, security overrides, and unresolved advisories](docs/dependencies-and-hosting.md)
are documented. With nvm installed:

```sh
nvm install --skip-default-packages
nvm use
npm install --global npm@12.2.3
npm ci
npm --prefix prototypes/ink-and-paper ci
npm run dev
```

If another application changes which Node your shell selects, see
[Node selection troubleshooting](docs/authoring-preview.md#node-selection-troubleshooting).

For a production build and preview:

```sh
npm run validate
npm run preview -- --release
```

To review the full site with selected drafts at `/`, use the
[authoring preview](docs/authoring-preview.md):

```sh
npm run preview
```

Open `http://127.0.0.1:4322/`. The site uses production templates and normal URLs,
with draft notices and quiet Edit links. Follow Edit to reach the editor; `/_author/`
is an optional direct shortcut, not a separate launch step. Saved changes
refresh the site automatically. Saving writes local sources but does not deploy.
Run writing checks from Review when needed; startup does not run NLP.
In the repetition list, **Review all repetitions in this article** sends the complete
current-article list and text to selected Claude Code, Codex or Pi agents. The review
considers distance and context, keeps useful repetition, and proposes edits for
your approval. **Small changes per passage** means small edits to every worthwhile
case, returned together. Batch reviews must assess every affected paragraph;
their saved instructions are separate from single-finding preferences.
**Rephrase where useful** permits broader sentence changes with the same complete
review scope. Batch review offers only these two approaches.
Fix proposals are validated before display; invalid output gets one
automatic retry with validation feedback, using the same selected agent and model.
Apply updates the editor; Save remains explicit.
For application development, run `./preview.sh` (equivalent to
`npm run preview -- --watch --open`). It opens the homepage in your default browser
once the first build succeeds; restarts do not open extra tabs. Use
`./preview.sh --no-open` to keep the browser closed. The script selects the pinned Node version through
nvm when needed and can be launched by its path from any directory. It also restarts
the editor server when its entrypoint or imported code changes. Leave it running;
there is no need to repeat `nvm use` between edits. Reading pages reconnect and
refresh after restarts. Refresh the editor tab manually to load changed browser
scripts; it is not forcibly reloaded while you work. Server-side jobs and review
sessions restart with the server, so avoid code changes during an active AI job.
`npm run preview -- --release` serves the existing release build without the editor.
Use `--snapshot` only for a read-only, filtered or external-source snapshot.

Output goes to `dist/`. Ordinary article reading needs no JavaScript. Model
weights are downloaded only when a reader explicitly starts a model experiment.

## Publish

Follow the [publishing workflow](docs/publishing-workflow.md) from draft to release:

1. Import once, or create/edit the Markdown article and media under `content/`.
   Keep `draft: true` while it is being written.
2. Run `npm run preview` to browse, edit and review the full site, including drafts.
   When approved, clear Draft and Save in the editor, or run
   `npm run article:publish -- <piece-id>`. The local save sets `publishedAt` once;
   standalone articles also require a slug. Enable the collection separately if
   needed. Run
   `npm run prepublish:check` and `npm run preview -- --release` before pushing.
3. Run `npm run assets:prepare`, review and commit the manifest with the source,
   then run `npm run release` on `main`. It uploads and verifies assets before
   pushing the exact commit and waiting for the production deployment.
4. Optionally review and manually deliver an explicitly selected external copy.

`draft: true` excludes content from the website build. This GitHub repository is
public, so committed and pushed draft source remains readable on GitHub. Keep
confidential writing in an external local library until it can be shared.

For reviewed content in a separate local library, use the
[content importer](docs/content-import.md). It defaults to a dry run; a collection
selection includes its referenced pieces and leaves unrelated preview snapshots out:

```sh
npm run content:import -- --from exports/chronicles-pilot/content \
  --collection chronicles-of-computation
```

Review the file list, then repeat with `--apply` to copy new content as drafts.
Use repeatable piece/collection selectors or explicit `--all`, with exclusions as
needed. Changed existing content requires `--update`; publication settings are
preserved. Importing never publishes or deletes the source.

The guide also covers collections, book editions, updates, and recovery. Use the
[authoring reference](docs/authoring-format.md) for file formats and the
[image authoring workflow](docs/image-authoring-workflow.md) for subscription-based Codex generation.

The unpublished article [Do second brains dream of agentic loops?](content/pieces/a-second-brain-for-my-ai-agents/index.md)
describes personal memory maintained with AI agents, the history of the term,
nightly wiki consolidation and the project's reported evaluations. The narrative
uses Forte's account of organising medical records and Bush's imagined research
trail to introduce the idea, with restrained humour in the technical account.
A human-memory comparison distinguishes working, episodic and semantic memory;
sleep and dream studies explain the inspiration without claiming biological
equivalence or that dreams cause consolidation. The dreaming section connects
the title to tool use and continuity across runs, distinguishing the implemented
maintenance job from repetition until a measured target is reached.
Four Mermaid diagrams show the hand-over between agents, the search pipeline,
the memory lifecycle and where the brain runs; a dot plot compares the raw
journal with the consolidated wiki across three evaluations. All follow the
[diagram conventions](docs/authoring-format.md#diagram-conventions) and render
as SVG figures. Deployment details follow the conceptual account and
evaluations, including the versioned S3 store that replaced nightly backups and
a verified restore drill. Its
[source notes and publication preparation](docs/second-brain-article-research.md)
separate verified desktop access, recorded deployment details and planned work.
The article will be published only once the application repository is public and
its links work without authentication. Neither the article nor a repository
visibility change has been published as part of this drafting work.

The article on the limits of reward-based AI training has a
[article](content/pieces/clever-enough-to-find-the-loophole/index.md),
[researched outline](docs/ai-taming-outline.md) and
[source notes and reading guide](docs/ai-taming-research.md), comparing RLHF,
Jev's RLCD and methods outside RL alongside recent agent safety evidence,
including AISI and FelonyBench. The article uses sourced stories to explain the
mechanisms for readers interested in AI, with detailed method comparisons kept
in the research notes. Sources were checked on 1 October 2026.
The article is published at its canonical writing URL. Its `clever-loophole`
short code is active and resolves to the same verified social preview.
The Chronicles pieces remain drafts. Their Introduction and Chapter 1 were
[synchronised with the book source on 10 November 2026](docs/content-import.md#source-synchronisation-on-10-november-2026).
The Introduction now includes the EDSAC opening and revised reading guide;
apostrophe typography matches the original manuscript. Chapter 1 now also includes
exact and approximate quantity, Exchequer split tallies, and clay tokens and
envelopes, with two runnable Python examples and eleven source notes.

**Good Enough: The Local Minimum Trap** also has a
[local opening draft](docs/local-minimum-serialization.md): the restored
Introduction, Part I and Chapters 1 and 2. Chapter 1 is one article; Chapter 2 uses two consecutive articles while
remaining one book chapter. The latest 10 November manuscript revisions are
synchronised, including updated source notes, the four-arrangements diagram
and the renumbered objective-function figure. The latest recheck adds the new
Sweden Introduction, Chapter 1’s “The second entry” section and Chapter 2’s
revised ending. Original prose and the table are preserved. Later chapters and publication remain pending.

Book YAML now supports `completion: in-progress` or `completion: complete`,
independently of draft/published status. Both opening serializations are marked
`in-progress`: contents say **More to come**, and the last available reading page
and continuous view end with **You’re up to date. This book will continue here.**
These interface messages do not enter the manuscript or Leanpub export. See
[completion authoring](docs/authoring-format.md#book-completion). Implemented locally;
not deployed.

These growing-book collections are also intended to supply formatted Leanpub
editions. Articles may cover a whole chapter or sections within one chapter;
the collection preserves the book hierarchy. Local Markua export now supports
[continuous chapters across articles](docs/book-serialization.md#articles-within-book-chapters),
chapter source notes and a complete opening-chapter sample. Live Leanpub delivery
and rendering remain unverified.

Keep [content structure separate from publishing](docs/content-model.md#content-structure-and-publication-are-independent):
pieces and book order remain independent of weekly release groups and announcements.

For an existing manuscript, see the [weekly book serialization plan](docs/book-serialization.md):
exact source extraction, article sizing, short introductions, and preserved book
order. The Chronicles local preview starts with Introduction → Chapter 1 as
separate pages, with book/component labels, a prominent Next link and an optional
continuous-reading view. Production
source integration is complete; publication and scheduling remain pending.

The [tagging system](docs/tagging.md) is implemented locally: a shared vocabulary,
article topic labels, and a private searchable inventory with published/draft/retired
usage counts and reuse guidance. Run `npm run tags` to generate the review. Public
topic pages are not implemented; public article labels are deployed. The
[content discovery review](docs/content-discovery.md) retains proposed search
improvements for separate book reading pages.

The [reading-time comparison](docs/reading-time-experiment.md) records a local
experiment with parsed text and `reading-time`. It left all four current reading-time
labels unchanged at the time. The new local implementation uses available audio
duration at 1× for “min read”, rounded up to whole minutes (minimum one), and
falls back to raw word count at 220 words per minute when audio is unavailable.
Listening labels follow playback speed independently. The release workflow verifies these labels against the deployed revision. No new runtime dependency was adopted.

The [writing style](docs/writing-style.md) records the voice, the habits to avoid,
the typography standard and which check covers each rule.
The [content review workflow](docs/content-quality.md) combines local NLP, stem-sequence
counts, source/reference checks, tag reuse, and declared Python example tests.
Run `npm run quality:setup` once, then `npm run prepublish:check` for the review
and site validation together. Editorial suggestions remain advisory; missing tools
and technical failures are explicit. Nothing is published by these commands.

## Private authoring on your computer

One command, `npm run preview`, runs the complete local workspace independently
of the deployed website. Browse the site and use Edit, or edit the Markdown/YAML
sources directly. The editor saves local files; standalone tag/quality reports
remain read-only tools. No separate `author` command is provided.

Run `npm run preview` for the [local editor](docs/local-authoring.md): live prose
preview, explicit saves, undo/redo, post details and recoverable saved versions.
Use **Preview content → Published only** in the local site banner to rebuild the
view without drafts, or **Show drafts** to restore them. This does not publish content.
The editor pairs a spacious **Write** pane with **Preview** and **Review** views,
with local save status and history controls above the workspace.
The **Images** panel offers editable briefs from installed agents, Codex subscription
image generation, preserved candidates, and explicit insertion with automatically
suggested, editable alt text for generated images. Insert at the beginning (after
the title and summary) or the end of the article.
For books and collections, the same panel generates or imports a dedicated cover;
**Use as cover** assigns it to the unsaved collection, then **Save** applies it.
Article and cover generation use the chosen shape and ask for artwork filling the
canvas, with small margins, clear silhouettes and no blank bands; covers reserve
no space for title lettering. Inspect physical details before selecting a candidate.
Image filenames describe their visible content and retain a hash suffix for uniqueness.
Automatic image cleanup runs after saves, at startup and daily while preview runs.
Unused candidates and managed source assets get a seven-day grace period, then
30 days in recoverable trash before deletion. Saved versions and browser recovery
protect their images. See [cleanup and recovery](docs/image-authoring-workflow.md#automatic-cleanup).
The **Review** panel adds [Writing checks and Editorial review](docs/editorial-review.md):
local language analysis and an explicit review through installed Claude Code, Codex or Pi.
Browse `http://127.0.0.1:4322/` and click **Edit** beneath an article or book
heading, or open `http://127.0.0.1:4322/_author/` directly. Draft and published
pages use the same local-only link. **View on site** opens the saved page in a
new tab, preserving the editor and its unsaved changes. Saved changes refresh the full site in the
background; nothing is deployed. The editor is implemented locally, not hosted.

| Local view                              | Generate                        | Serve                                                                             |
| --------------------------------------- | ------------------------------- | --------------------------------------------------------------------------------- |
| Tag inventory                           | `npm run tags`                  | `python3 -m http.server 8769 --bind 127.0.0.1 --directory exports/tag-review`     |
| Content review                          | `npm run quality`               | `python3 -m http.server 8770 --bind 127.0.0.1 --directory exports/content-review` |
| Full site and editor, including drafts  | `npm run preview`               | Live workspace on 4322                                                            |
| Read-only snapshot with selected drafts | `npm run preview -- --snapshot` | Builds and serves on 4322; see [preview modes](docs/authoring-preview.md)         |

Run commands from the repository root after setup. Tag/content commands select
`content` by default; use the linked guides' source options to include private drafts.
Open `http://127.0.0.1:<port>/`. The old book-specific HTML preview remains a design
snapshot; the full-site authoring preview is the normal visual review workflow.
Ctrl+C stops the preview; start it again after stopping it or restarting the
computer. Stop it before switching modes on the same port, or use `-- --port NUMBER`.
The live workspace refreshes after saved edits. Standalone tag/quality reports and
read-only snapshots remain on disk and require their generators to be rerun.

GitHub validation runs `npm run verify:ci`, including analysis, coverage and release
checks. The deploy workflow runs `npm run validate` and publishes only `dist/`. Neither runs
the article NLP review or these private servers. The combined
`npm run prepublish:check` remains a local release step, not an enforced CI gate.
Ignored `exports/` reports and pilot drafts are excluded from the public build;
this is local-only storage, not password-protected hosting. A draft committed to
this public GitHub repository is still readable there, regardless of draft status.
See [where authoring runs](docs/publishing-workflow.md#where-authoring-runs).

## Repository guide

| Directory                | Purpose                                                               |
| ------------------------ | --------------------------------------------------------------------- |
| `content/`               | Markdown pieces, collections, references, and edition manifests       |
| `core/`                  | Content model, assembly, rendering, editions, and publishing          |
| `renderers/`, `runtime/` | Replaceable renderers and browser experiment adapters                 |
| `themes/`, `site/`       | Theme templates, styles, and Astro routes                             |
| `publishing/`            | Theme, homepage, renderers, models, aliases, and destinations         |
| `data/`, `lib/`          | Historical source lists and metadata resolution                       |
| `legacy/`                | Preserved original-site snapshot                                      |
| `scripts/`, `test/`      | Build/publication tools and representative tests                      |
| `docs/`                  | Product decisions, implementation choices, and operating instructions |

`dist/`, `.generated/`, `exports/`, caches, and publication state are generated
or private local data and are ignored by Git. The original generator remains
available through `npm run build:legacy`; its output is `public/`.

## Specifications

- [Publishing workflow](docs/publishing-workflow.md): drafting, review, release, distribution, and updates.
- [Content import](docs/content-import.md): selection, dry runs, dependencies, draft staging, and controlled updates.
- [Authoring preview](docs/authoring-preview.md): full-site draft review at `/`, isolation, and release preview.
- [Product design](docs/product-design.md): reader and author experience.
- [Article narration](docs/article-narration.md): local Kokoro audio, compact listening controls with voice names kept in authoring, reviewed explanations, measured listening durations (adjusted to playback speed), browser-local listening progress, 1.1× default playback with 0.8–2× controls and mandatory publication gates; deployed on 13 October 2026.
- [Growing audiobooks](docs/book-audiobooks.md): book-page listening, passage-based browser progress, spoken book structure and full current-edition MP3 downloads; implemented with publication and release verification gates.
- Shared SVG play/pause controls with visible, accessible action labels now cover article narration, book players and private voice previews. Pause preserves progress. This interface update is included in the 14 October 2026 release; see the [control contract](docs/article-narration.md#shared-playback-controls).
- Listening controls share a tinted, bordered panel and headphones heading. The book player plays the full audiobook; its reading table of contents links to chapter pages with bounded chapter audio. There is no duplicate audio chapter list; see [book listening](docs/book-audiobooks.md).
- Python examples now include an information disclosure with project credits and official Python, Pyodide and WebAssembly links; see [interactive code activities](docs/code-activities.md). Included in this release.
- Quiet paragraph emphasis uses a documented [Pandoc/Quarto callout subset](docs/authoring-format.md#quiet-paragraph-callouts), with preview styling, native Markua asides for Leanpub exports, and unchanged narration. The [book emphasis conventions](docs/book-emphasis.md) cover 33 reviewed placements in the canonical Chronicles book and the matching introduction/Chapter 1 website copies; included in this release.
- Inline emphasis uses italics for introduced terms and ordinary text for acronyms and product/model names. This has been applied to “Clever Enough to Find the Loophole”; see the [emphasis conventions](docs/book-emphasis.md#standalone-article-review). The article wording and narration are unchanged; included in this release.
- [Content model](docs/content-model.md): pieces, collections, placements, editions.
- [Authoring format](docs/authoring-format.md): Markdown/YAML, math syntax and configuration.
- [Architecture](docs/architecture.md): replaceable implementation choices.
- [Cross-posting](docs/cross-posting.md): delivery policies and provider limits.
- [Newsletter research — deferred](docs/newsletter-plan.md): homepage/article/book subscriptions and optional distribution; saved provider comparisons (including Substack), free and paid pricing, API constraints and email-format trade-offs. Selection and implementation are deferred for a future discussion.
- [WebMCP and agent-facing web research](docs/webmcp-research.md): October 2026 state of WebMCP (browser positions, consuming agents, adoption, security), adjacent techniques and ranked options for this site. Research only; nothing is implemented or decided.
- [Agent tools and in-browser models plan — deployed 23 October 2026; Chrome and Edge trial tokens registered](docs/agent-and-browser-ai-plan.md): Pagefind search; a shared agent tool registry exposed through WebMCP (Chrome and Edge origin-trial tokens configured); agent-operable Python activities; Prompt API and LiteRT-LM runtimes beside WebLLM; an on-device “Ask about this page” assistant on all reading pages (built-in model first, then an explicit Gemma 4 E2B download of about 2 GB, never cloud); UX, browser capability matrix and phased delivery. An article is drafted.
- [Analytics and privacy](docs/analytics-and-privacy.md): PostHog EU analytics, visitor consent and event definitions. Run `./analytics.sh` for the dashboard list, `./analytics.sh traffic` for visitor statistics or `./analytics.sh collections` for book/collection metrics; links stay in the private operations note. The October review fixes are local and not yet deployed; MCP and exports remain unconfigured.
- [Media storage](docs/media-storage.md): configured S3/CloudFront delivery, uploads and corrections for images/PDFs.
- [Asset release design](docs/asset-release-design.md): ignored editorial media, checksum manifests, release/deployment gates and automatic retention.
- [Social link previews](docs/social-previews.md): deployed Open Graph/X article cards, locally tested book covers and verified full/short article URLs.
- [Private operations](docs/private-operations.md): where account-specific notes live, how they are versioned in a separate private repository for use on other computers, and how to recover them.
- [Credentials and access](docs/credentials-and-access.md): provider capabilities, secret locations, and setup steps.
- [Dependencies and hosting](docs/dependencies-and-hosting.md): current toolchain, compatibility exceptions, and S3 + CloudFront hosting.
- [Operations](docs/operations.md): deployment, export, recovery, and maintenance.
- [Implementation status](docs/implementation-plan.md): capability and verification map.
- [Code analysis](docs/code-analysis.md): installed commit checks, complexity limits, coverage thresholds, bounded test concurrency and reports.
- [Social publishing and Trash plan](docs/social-publishing-plan.md): researched next scope, migrations, milestones and acceptance tests.
- [Navigation review](docs/navigation-review.md): tested visitor journeys, improvements, and hosting limitations.

Keep documentation brief, professional, and task-focused. The README and affected
guides must change alongside the implementation; see [AGENTS.md](AGENTS.md).

## Deployment

Pull requests run the same validation command as the deploy workflow. On each push
to GitHub `main`, `.github/workflows/deploy-site.yml` builds `dist/` and publishes it
to a private S3 bucket behind CloudFront, which serves `www.danilop.net`. An independent
GitHub job verifies the exact live revision, routes, assets, RSS, indexing, and the
original-site snapshot. After integration setup, the publication workflow requires
that verification before activating short links. Third-party delivery is a separate
manual operation. Local commits must be pushed to trigger website deployment. The
site moved from AWS Amplify to S3 + CloudFront on 24 November 2026; see
[dependencies and hosting](docs/dependencies-and-hosting.md).

Editorial image/PDF binaries stay in ignored article/collection asset folders;
`publishing/media-assets.json` tracks their checksums. `npm run assets:prepare`
prepares selected public renditions and privately backed-up sources before commit.
`npm run release` rejects uncommitted work, verifies ignored bytes, uploads to the
existing media bucket, checks `media.danilop.net`, then pushes the exact commit and
verifies live delivery. Asset transfers use AWS CLI v2 (>= 2.37.12) conditional
recursive copies; the SDK retains integrity checks, tags and release coordination.
Run `npm run assets:doctor` to check the native dependency and `npm run test:aws-cli`
to test the real CLI against a local fixture. CI pins and checks the CLI; publishing
never installs or upgrades it automatically. Fresh public builds need neither AWS
credentials nor the CLI. This transfer adapter was deployed and verified on 13 October 2026.

The [asset release workflow](docs/asset-release-design.md) preserves local cleanup,
book/export resolution and existing `/media/` URLs. The remote collector protects
the live release, thirty-day rollbacks, seven-day pending releases and explicit
shared downloads. Only workflow-owned objects are collected. It uses a seven-day unused grace period and recoverable S3
deletions, then scoped lifecycle expiry. Collection runs after releases and daily;
local file deletion is never mirrored with `sync --delete`.

## License

[MIT](LICENSE) — Copyright © 2026 Danilo Poccia.
See [asset provenance](docs/assets.md) for fonts, artwork, and preserved material.

### Homepage discovery and draft labels

The [homepage discovery design](docs/homepage-discovery-plan.md) is implemented:
the newest published article leads, with compact book overviews alongside it on
desktop. Each book shows its latest instalment, or points to the lead when it is
already featured above. Standalone articles appear under **More articles**: three initially,
then six per **Show more articles** action. **All writing** includes chronological
articles and linked filters labelled **Articles** and each published book’s title.

Real paginated pages support sharing, JavaScript-free navigation and indexed links.
The enhanced control appends articles, announces results and restores loaded batches
and scroll on return. Drafts stay in a separate **Drafts in preview** section.
The latest article uses its first body image when present, with a compact image
height so artwork does not displace the books. Book covers remain on book pages.

The homepage and Writing index include visible collection articles as well as
standalone posts, without duplicate entries. Book articles show their collection
and chapter context and link to the reading page. Publication dates determine
latest order. The [publication timestamp workflow](docs/publication-time.md) is
implemented, with public date ordering deployed: first local publication saves a UTC timestamp
in the article's `publishedAt` metadata. Prepare assets, commit, then run `npm run release`; the deploy workflow delivers
the dated article in one deployment. Drafting dates stay internal, and edits or
republishing preserve the original publication time. Actual delivery can be later
than the local publication action.

Preview and test builds keep Astro/Vite caches inside their own ignored `.astro/`
directories, even when installed dependencies are shared. Concurrent builds cannot
replace each other's cached article inventory.

`publishing/home.yaml` configures `independentCount` (default 3), `pageSize`
(default 6), and preferred book order through `collections`. Other eligible books
follow in their stable library order. Legacy `lead` and `recentCount` settings
remain readable for compatibility but do not override this discovery layout.
Draft badges appear only in authoring previews, on draft lists, collection contents
and article headers. They are publication-state labels, not topic tags or access controls.

Book cards use **Book**. Optional `newIn` entries in `publishing/home.yaml` show
**New in [book title]** for explicitly announced material. Adding existing writing
to a book does not mark it new. Remove announcements when no longer current; see
[book labels](docs/authoring-format.md#book-labels-and-new-material-announcements).

The chosen opening/announcement card can use `kind: introducing` in its `newIn`
entry to show **Introducing [book title]**. Omitting `kind` retains **New in…**.
This is an explicit announcement choice, not inferred from reading order or
article age, and works for books assembled from existing writing. The Chronicles
Introduction introduces the book; Chapter 1 retains New in.

Finding-specific **Suggest a fix** assistance supports [one or more agents](docs/finding-fixes-design.md),
customizable instructions, named proposals for comparison, and explicit undoable
application to unsaved text.

Authoring fix proposals are automatically checked locally before application. A compact
Writing check summary compares new, no-longer-reported and remaining findings;
details and coverage expand on demand. Edited proposals are rechecked, failed
checks can be retried, and Apply remains explicit. This is advisory checking, not
a guarantee of factual or editorial correctness.

The [authoring UX review](docs/authoring-ux-review.md) records the September 2026
flow audit and the implemented local workflow improvements.

The local author workspace now separates article text from optional full source,
unifies details with normal Save/Undo, keeps Checks and Editorial results separate,
and checks proposals before Apply with explicit applied/undo states. Images use
three stages; mobile uses one workspace pane at a time. See
[local authoring](docs/local-authoring.md) for the current flow.

Post details also offers **Unpublish to draft** and **Delete draft…**. Unpublishing
preserves content and reserved URLs; deletion requires draft state and cleans up
owned assets, placements, promotions, distribution assignments and short links,
with a local recovery copy. Shared resources remain, and incoming references
must be resolved first. Public removal takes effect after deployment and short-link
publication. See [article lifecycle](docs/local-authoring.md#unpublish-and-delete).
These controls and short-link removal handling are implemented locally; no public
article has been unpublished or deleted as part of this implementation.

The [social publishing and Trash plan](docs/social-publishing-plan.md) records the
next agreed scope: a private social composer preserving
each article's language and voice; a reusable assistant catalog;
automatic short-code allocation on publication and richer link management; further social preview controls; and
free analysis hooks/CI. Draft removal will become **Move to Trash**, with restore
as draft, explicit permanent deletion and **no automatic expiration**. These
composer, link-management and Trash additions remain planned. Reader sharing is
implemented, tested and deployed: **Share ↗** beside article metadata and **Share this article** after
topic tags open one accessible panel with copy, Email, device sharing and platform
links. An on-demand status check confirms a short link before using it; an explicit
full-link fallback handles unavailable aliases. Drafts have no sharing controls.
See [article sharing](docs/article-sharing.md) for behavior and verification. Automatic
Open Graph/X preview cards are implemented and deployed: article illustrations and
book covers become hashed JPEGs, with title-card fallback, complete static metadata
and `npm run verify:social -- <url>` for crawler checks, including GET/HEAD and
byte-range redirect parity. Full and short article URLs
were verified live on 2 October 2026; book-cover cards remain locally tested while
the current collection is draft. LinkedIn Post Inspector rendered the AI article's
short-link preview after the deployed byte-range redirect fix.
See [social previews](docs/social-previews.md). The plan includes platform limitations,
ordered technical milestones and acceptance tests. The
[code-analysis pipeline](docs/code-analysis.md) is now implemented locally: the
installed pre-commit hook first restores published narration audio the checkout
lacks (for example audio released from another machine), then prepares
missing/stale public narration from staged content, automatically stages only generated audio metadata, then checks the
resulting staged snapshot. Conflicting unstaged metadata stops the commit; partial
staging and unrelated work are preserved. This commit-time preparation is
implemented locally and tested separately from deployed site behaviour.
`npm run verify:worktree` runs validation before staging without synthesis. ESLint/Knip,
Astro/TypeScript, HTML/CSS/configuration checks, Ruff/ty/Vulture, security checks,
complexity limits and JS/Python coverage gates block on failures. The initial
findings have been corrected without lowering thresholds; browser and disposable
server integration tests exercise the authoring and publishing boundaries.
Publication CLI tests use controlled article text and generated image bytes,
so fresh CI checkouts do not depend on the author's ignored artwork or local cache.
Dependency rules also block runtime cycles and forbidden browser/server
or production/prototype imports. Reports prioritise complex files using current
changes, 90-day commit frequency and file coverage, with unavailable measurements
labelled explicitly. See the guide for setup, thresholds and coverage scope.

Editorial review requests concrete edits in the **same review response**, preserving
language, tone and voice. **Review edit** opens a verified original/replacement pair
with local before/after checks; **Apply to editor** remains explicit and unsaved.
If information is missing, **Answer question** collects the author's answer before
an explicit drafting request. Older generic advice uses **Draft an edit** and is
never inserted as article text. Alternatives remain optional. See the
[finding-fix workflow](docs/finding-fixes-design.md#reuse-an-editorial-suggestion).

Machine-readable reviews and fixes use schema-constrained output with Claude and
Codex, or Pi's final completed JSON-event answer followed by local validation.
Generated-image results also use a Codex output schema; illustration briefs stay
plain text. Source and image-file checks remain in place. See
[CLI response handling](docs/editorial-review.md#cli-implementation).

Both review types expose **Run … again** beside their results. Reloading a file
refreshes review state, and a lost review job unlocks retry controls with an error;
no editorial rerun is sent automatically.

For fixes in your own words, use **Edit myself**, change the article, then **Mark
as addressed**. Addressed and Kept as written remain separate, reversible decisions
for the current review session; they neither save text nor suppress future checks.

Finding links track unchanged quotations through edits; changing one passage no
longer disables links to every other finding. Missing or ambiguous targets are
disabled individually, while the report retains its out-of-date notice.

The draft Chronicles opening chapter now uses one runnable tally example; its
Ishango discussion explains the limits of arithmetic evidence in prose. See the
[editorial refresh](docs/content-import.md#chapter-1-example-refinement-on-16-october-2026).

The [whole-book code example review](docs/code-example-editorial-review.md) records
the teaching and length criteria and their individual application to the original
book and existing Chapter 1 article. The book now has 104 included programs,
16 appendix snippets and one optional attention companion. Draft status is preserved.
The canonical book's 224-page native PDF has also been built and visually checked;
all 120 printed Python listings pass character and pagination checks. See the
[PDF verification record](docs/verification.md#chronicles-native-pdf-proof--16-october-2026)
for the Homebrew setup, fixes and remaining publisher-proof boundary.
Every book sample must use Python built-ins and the standard library only, with
no external packages or services. Narrative examples must reveal something through
execution or experimentation, rather than merely print an obvious answer.
