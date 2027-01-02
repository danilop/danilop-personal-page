# Product design

Status: agreed product specification; local implementation and release verification in progress.
Date: 2026-09-15.

This document defines the experience independently of rendering libraries and
hosting mechanisms. See [the content model](content-model.md) for the concepts
and [the architecture](architecture.md) for implementation choices. “Must” means
required; “should” means preferred. All planned publishing capabilities are in launch scope. Static search,
browser-agent tools and an on-device reading assistant are implemented (see
§6), and browser editing remains a separate future decision. Newsletter subscriptions and
optional article distribution are now requested future scope; see the
[newsletter proposal](newsletter-plan.md), with provider and format still undecided.
The owner deferred selection and implementation on 17 October 2026; the research
is saved for a future discussion.

## 1. Purpose

Build a distinctive personal website where Danilo can develop and publish ideas,
connect them into larger works, and eventually release books. Support both
intentional book writing and collections that emerge from articles.

The homepage introduces the person and provides a curated entry into the work.
The publishing system makes that work durable, reusable, and easy to maintain.
The balance of professional and personal material, and the visual direction,
remain editorial decisions for the design phase.

The identity hierarchy is **Danilo Poccia** first, with **Notes Along the Way**
beneath it as the publication title. Explore their visual
presentation together with the portrait and overall style. The title accommodates writing, experiments, photography,
and collections that grow into books. The preference does not select a portrait
or visual direction. The implemented Ink & Paper masthead pairs Newsreader for
the name with Inter for the publication title. The current refinement uses a
lighter name and a smaller, more closely spaced title; a separate tagline remains
open. Website naming is separate from the archive label and does not imply a
domain change.

### Profile portrait

Compare reusing the existing portrait, selecting another photo from the author's
collection, and creating an illustrated interpretation (such as manga or ink).
A photographic portrait and an illustrated version may serve different contexts;
the selected Ink & Paper concept uses an ink portrait as the starting point, while
the final treatment remains open. Assess recognizability, personal expression,
fit with the page design, and clarity at small sizes. Review candidates in the
actual homepage and author-bio layouts before deciding. The current photo remains
the baseline; alternative personal photos have not yet been reviewed.

### Identity directions — recorded exploration

Three [homepage visual studies](design-concepts/README.md) now make these
directions concrete: Ink & Paper, Open Workshop, and Wide Horizons. The user
selected the first, **Ink & Paper**, as the visual starting point. A separate
[working prototype](../prototypes/ink-and-paper/README.md) explores it with sample
content. This selection establishes the direction, not every generated detail.
See the studies document for the displayed option mapping.

The following table preserves the three concepts considered. Notes Along the Way
is the preferred name across all three directions; earlier name suggestions below
are exploration history, not competing active recommendations.
Keep Danilo's personal identity visible across writing, technical experiments,
books, and photography. A publication title may be secondary to his name.

| Direction          | Name possibilities                                         | Portrait                                                     | Visual language                                                                              | Tradeoff                                                                   |
| ------------------ | ---------------------------------------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Editorial notebook | Danilo Poccia; Fieldnotes by Danilo Poccia; In the Margins | Loose ink interpretation, with a photo on the biography page | Warm off-white, charcoal, deep blue, serif reading text, restrained annotations              | Fits writing/books; needs room for strong photography and interactive work |
| Workshop           | Danilo Poccia; Danilo's Workshop; Working Notes            | Photo or simplified manga illustration                       | Clean pale surfaces, strong sans-serif headings, diagrams, selective bright accents          | Fits building and experiments; can overemphasize technology                |
| Visual journal     | Danilo Poccia; Open Horizons; Notes Along the Way          | Natural photographic portrait                                | Generous spacing, large photographs, quiet captions, alternating visual and written features | Fits personal breadth; must keep articles easy to discover                 |

Selected starting direction: use the name-first
hierarchy and an editorial foundation with blue accents, an ink
portrait, generous photo-gallery layouts, and purpose-built experiment pages.
The portrait can still be refined or replaced as the direction develops.
Avoid giving every content type the same card layout. Keep article reading calm,
gallery viewing image-led, and experiment controls close to their explanation.

Refine the selected direction with real content and portrait treatments.
Candidate names were creative suggestions only;
availability and potential name conflicts have not been checked. No domain change
is proposed. The historical sections are named Earlier Work and The Original Site.

## 2. Principles

The visual theme must be configurable and replaceable. Ink & Paper is the first
theme, not a permanent dependency of the content model. Colors, typography,
spacing, CSS, portraits, decorative images, and supported layouts belong to a
separate presentation layer. Routine changes use configuration and asset
references; new layout structures may require new template code. A theme change
must preserve articles, collection/book structure, publication rules, and URLs,
with readable, accessible, responsive output. Website themes and book typography
are independently chosen.

Reading headings must remain visually distinct from the prose at every nesting
level. On an individual article page, source H2 sections sit below the page H1,
regardless of the article's depth in a book. Chapter and part pages rebase their
descendants to the current page; continuous reading retains the full hierarchy.
No prose heading is smaller than body text. The deepest levels use weight and
spacing as well as size. Captions, code, tables and metadata keep their own
reading scales. This web presentation does not change the manuscript hierarchy
or the separately formatted book export.

1. Writing has an identity independent of URL, placement, and renderer.
2. Articles are grouped in collections. Ordering uses the same model; there is
   no separate “series” entity to maintain.
3. A collection can acquire a book structure at any time, including at creation.
4. Chapters group articles; articles become sections in a book.
5. Opening, closing, and supporting pieces use the same writing workflow.
   Independent publication is optional.
6. Sources remain editable: code, data, and diagram definitions accompany outputs.
7. Tool choices are replaceable plugins, with explicit compatibility limits.
8. Web and book presentations are deliberately designed for their medium.
9. Historical content and existing URLs remain usable during migration.
10. Ordinary reading requires no simulator startup or model download.

## 3. Author experience

The author must be able to:

- Write Markdown with local assets and a small metadata header.
- Preview a piece independently and in a collection/book context.
- Publish an article without first creating a collection.
- Use the same piece in multiple collections without copying its body.
- Create unordered collections or specify an intentional reading order.
- Add parts, chapters, appendices, and opening/closing material gradually.
- Change a contextual section title independently of the article's web title.
- Add an opening or conclusion around a particular use of an article.
- Choose independent web, web collection, book, or combined publication.
- Create a separate adaptation when a book needs substantially different text.
- Distinguish first publication from a substantive revision.
- Receive clear errors for broken references and incomplete exports.

The initial workflow uses files and version control. A future browser editor
must preserve the source format and publication rules.

The [local editor](local-authoring.md) implements Markdown/source editing, live
prose preview, explicit saves, undo/redo and saved-version restoration. Restoring
creates a new revision and retains later history. Post details have forms;
collection order, homepage settings and aliases currently use YAML. Expensive
publication checks remain outside the typing loop. The [design review](local-authoring-proposal.md)
records remaining scope, including incremental full-site preparation.

## 4. Reader experience

### Homepage — editorial front page

The [homepage discovery design](homepage-discovery-plan.md) is implemented.
The latest published article appears first, regardless of whether it belongs to a
book. Desktop places compact book overviews beside it; mobile uses lead, books,
then standalone articles. Every readable public book remains discoverable. When
its latest instalment is the lead, its overview links upwards without repeating
the article or misleadingly calling an older chapter “latest”.

The **More articles** section shows three standalone entries initially and six more on explicit request.
The All writing index provides chronological discovery with linked filters labelled
**Articles** and each public book’s title. It includes each piece once, even when
reused across books. Reading-order tables of contents remain on book pages.
Both surfaces share article rows and an accessible Show more control with real
paginated fallback links, result counts, failure recovery and history restoration.
There is no automatic infinite scrolling, carousel or nested scroll area.

Saved publication dates and stable identity determine ordering; edits do not move
articles to the top. Legacy editorial lead settings cannot displace the newest
publication. Preview-only books do not reclassify public standalone articles,
and drafts remain in their own labelled preview section without publication dates.
Three article columns reduce to two and then one as width decreases. Lead artwork
is limited to 180px high (130px on narrow phones) with its aspect ratio preserved.
The personal masthead and restrained typography remain unchanged.

### Articles

Articles should offer clear titles, summaries, dates, readable prose,
illustrations, and references. Collection memberships and reading paths should
be discoverable without requiring search.

Book-component identity is now an explicit requirement: distinguish Introduction,
Chapter 1, Appendix A, and other roles/positions from their actual titles. The
[serialization proposal](book-serialization.md#component-names-and-article-context--proposal-2026-09-20)
records the accepted linked book context above an article's subject headline and onward
navigation below it, including for visitors arriving directly from search.
This treatment is implemented in the local Chronicles preview. Production
integration remains pending; the standalone template currently lists collection
membership only below the article.

The [accepted reading-unit design](book-serialization.md#reading-units-and-release-groups--accepted)
uses separate pages for meaningful book components released in the same week,
with a prominent Next link. The local preview follows Introduction → Chapter 1;
continuous reading is secondary, and numbered weekly instalments are not shown.

### Collections

A collection has a title and introduction explaining what connects its contents.
Tags describe subjects and may suggest membership; editorial selection determines
what belongs to the published collection.

An ordered collection should have a table of contents and previous/next
navigation. A growing book may show deliberately public planned sections,
clearly distinguished from readable sections. Draft text must remain private.

Book contents show **More to come** while the book is in progress, without
promising a whole chapter or a date. The last available reading page and the
continuous book view show **You’re up to date** / **This book will continue here.**
This follows the available reading order automatically. An explicitly complete
book shows **Complete book** in contents and **End of the book** /
**You’ve reached the end of this book.** after reading. Unspecified completion
gets a neutral last-available-part message; it must not imply a finished book.
These are interface messages, excluded from authored prose and book exports.
Implemented locally; not deployed.

### Archive

Preserve old posts, decks, videos, and relevant biographical material, retaining
original destinations and historical context. **Earlier Work** is the integrated
catalogue. **The Original Site** is a dated snapshot preserving the old look.
Both presentations are selected. Metadata corrections can improve the catalogue
without changing the historical snapshot. Preserving the site does not preserve
the full contents or availability of external destinations.

The archive is initially a catalogue of external publications. Preserving links
does not mean their full text or transcripts exist in this repository. New
collections may reference archived work as related material. New short links
are not automatically assigned to the archive.

### Apps and games

`/apps/` (**Apps & Games** in the main navigation, before Earlier Work) lists the
owner's apps and games that people can get today: an App Store page, or a Mac
build that downloads (or installs with Homebrew) from the app's own site. An
app the owner asks to list before it reaches the App Store is listed too, with
plain text and no store link: "Coming soon to the App Store" once it is
submitted (Glances, 2026-12-31), "Not on the App Store yet" before that (Fresh
Ears, 2027-01-01). Until an app has a real screenshot, its card shows the large
icon. Other apps in TestFlight, in review or without a public build stay off
the page. Under
the title, an icon shelf names every app with a short caption and jumps to its
card. Filter chips (All, Games, iPhone & iPad, Mac) narrow the cards; they
appear only with JavaScript, and without it every card shows. Each card has one
real screenshot from the app's own site, the icon, an App or Game label, the app
name linking its own site, a one-line summary, the devices on the App Store and,
for a Mac build, its Homebrew command, then plain text links to the website and,
where it has one, the App Store. No App Store badges or drawn devices; an Apple
trademark credit closes the page. The list lives in `site/apps.ts`.
`/llms.txt`, a plain-text summary for AI assistants, is built from that list and
the published articles (`site/pages/llms.txt.ts`), so neither needs a second edit.
Deployed 2026-12-30.

## 5. Rich content

| Element                     | Required capability                                                                           |
| --------------------------- | --------------------------------------------------------------------------------------------- |
| Code                        | Highlighting, source-file inclusion, captions/references, optional annotations                |
| Images                      | Original assets, captions, accessible descriptions, suitable output sizing                    |
| Photo galleries             | Curated albums, external hosting, captions, accessible viewing, and source links              |
| Tables                      | Structured values, header semantics, captions, and references                                 |
| Charts                      | Data and visualization specification, with units, scales, and annotations                     |
| Diagrams                    | Editable definitions, configurable rendering, captions, and references                        |
| Mathematics                 | Inline/display equations and optional numbering/references                                    |
| Citations                   | Reusable sources and contextual bibliographies                                                |
| Callouts                    | Definitions, observations, examples, and practical advice                                     |
| Exercises                   | Prompts and separately addressable solutions                                                  |
| Audio/video                 | Playback with transcripts or equivalent written explanation                                   |
| Documents and presentations | Read-only PDF/document/deck embeds, accessible summaries, direct links, and book alternatives |
| Simulations                 | Controls, named scenarios, reproducible inputs, book alternatives                             |
| Model experiments           | Explicit activation, compatibility/download information, recorded examples                    |

A figure is a publishing role for an image, chart, diagram, or simulation
snapshot. Tables, equations, and listings may use separate numbering. All
numbering and cross-references are generated for the publication context.

### Photo galleries

Support galleries within articles and dedicated pieces introducing an album.
Prefer iCloud Photos as the author's photo source and keep photo binaries out of
Git. Repository content stores album references and editorial metadata. Embedding
the hosted album is preferred where reliable; a clearly labelled link to the
public album remains a fallback. Inline iCloud embedding is not yet verified.

Keep the photo provider separate from gallery presentation. A native gallery
should support intentional order, captions, accessible descriptions, responsive
images, and keyboard/touch navigation. A provider-hosted album may offer fewer
controls; do not promise per-photo features unless the adapter supports them.
Only deliberately published albums are eligible; the site needs no private
library access. Live albums can evolve outside site deployments.

Books use an authored album summary/link or explicitly selected, versioned images
from external asset storage. A live album is not a frozen book illustration.
External derivative hosting is an optional future choice, not implied consent to
copy the library. Album titles and summaries remain useful if the provider fails.

### Embedded documents and presentations

Authors can include PDFs and publicly published documents or slide decks from
another account. Readers can view them without signing in or receiving editing
access. Provider integrations and PDF viewers are replaceable plugins.

Every embed has a title, meaningful written summary, and an always-available
open-original link. Layouts adapt to phones and keyboards. Unavailable or blocked
embeds leave the surrounding article readable. Third-party viewers load on reader
activation by default, with the provider identified before loading.

Live documents may evolve independently of the article. Authors choose a live
source or a frozen snapshot explicitly. Books use an authored summary/reference
or versioned static material, never a live viewer. An embed does not automatically
turn the external document into reusable article sections.

## 6. Interactive experiments

Content describes the experiment independently of its runtime library. Provide
meaningful initial inputs, model assumptions, and appropriate run/stop/reset
controls. Simulations should have named scenarios referenced by the prose.

Before a browser model starts, show device compatibility and required downloads.
A local-only experiment must keep inputs on the device; swapping a runtime must
not silently introduce cloud inference.

Every interactive element needs a meaningful static presentation for books,
unsupported devices, and ordinary reading. A sequence of states or recorded
results may explain an experiment better than a single screenshot.

Experiments are content elements. Decided on 23 October 2026: static full-text
search for every reader (deployed 23 October 2026; a masthead Search
link, `/` shortcut and `/search/` page with highlighted excerpts); read/navigate
and Python activity tools offered to browser agents through WebMCP, each
mirroring a visible control and announced when used, with a “For AI agents” page
and a per-browser switch; and an “Ask about this page” assistant on all
reading pages that runs only on the reader's device (the browser's built-in model,
or an explicit download of a small open model), cites the sections it used, and never falls back
to a cloud model. See the
[agent tools and in-browser models plan](agent-and-browser-ai-plan.md) and the
[WebMCP research](webmcp-research.md).

## 7. Books and editions

A collection can start with a book outline or gain one later. Support optional
parts, chapters grouping articles as sections, appendices, and appropriate
front/back matter. Chapters may have introductions and conclusions.

Books can include pieces never published independently online. Titles,
numbering, references, and heading levels adapt to the book context.

An edition captures a stable assembly of text, assets, settings, and outputs.
Later edits to a growing collection must not silently alter a released edition.
Repeated model or numerical runs are not assumed identical; retain the recorded
results actually used by the publication.

Book export must have a replaceable publishing-service adapter. Leanpub is the
intended first integration; the content remains portable.

## 8. Durable short links

New public articles, collections, and eventually book companions may receive
human-readable `danilop.link` aliases. An alias identifies a work even if its
canonical address changes.

Distinguish links to living collections from links to specific editions. Never
silently reassign a code to unrelated work. Activate links only after verifying
the public destination. Drafts and book-only text must not become public through
link generation.

### Cross-posting and updates

Write once on the personal website and distribute selected articles to other
websites through replaceable destination plugins. The local article remains the
editorial source and its public URL is the canonical original. Choose destinations
per article; support full copies or deliberate excerpts without duplicating the
source body. Destination-specific titles, summaries and tags may be retained.
Every external copy or excerpt opens with a short attribution line linking
directly to the original article, before the exported body content.

After changes, update the existing remote copy where supported. Track whether
each copy is current, needs an update, failed, or requires manual action. Support
only explicit manual creation and updates, with review or pause policies.
A content change, assignment, commit, push, or tag must never trigger a remote send.
Flag direct remote edits as conflicts before overwriting them. Preserve remote
identity rather than creating a new post for each revision.

Capabilities differ by destination: assisted export/import and manual updates
are valid plugin outcomes when automation is unavailable. Adapt rich content
with readable static alternatives and links back to interactive originals.
Exclude drafts, book-only pieces and the legacy catalogue from external
delivery. Local standalone draft exports may be reviewed without becoming public.
Retirement does not silently delete remote copies.

The local editor offers destination selection, a Markdown preview, media review
and a downloadable portable copy with referenced assets. Exporting and enrolment
are separate actions. Saving destination settings includes media in later release
preparation; sending a third-party post always remains explicit and separate.
Remote services stay linked, with limitations visible, rather than falsely claiming
an offline copy.

This is an accepted launch requirement; actual external publication remains an
explicit per-article choice. See
[cross-posting adapters](cross-posting.md) for technical choices and current
DEV/Medium constraints.

## 9. Quality and scope

Support mobile layouts, keyboard navigation, accessible structure, reduced
motion, and useful reading without optional client features. Visuals need
legible labels and descriptions. Prioritize reading and publishing in release 1.

Launch scope includes native Markdown articles, collections/book structure,
static rich content, archive migration, short links, simulations/WASM, browser
model adapters, frozen editions/Markua export, Leanpub and cross-posting adapters.
Account-dependent verification is recorded separately from local implementation.
Browser editing remains deferred. Static search, browser-agent tools and an on-device
reading assistant are implemented (see §6). Newsletter
subscriptions on the homepage, article pages and book pages, with optional article
distribution, are requested future scope; the [proposal](newsletter-plan.md)
separates those requirements from recommendations that remain undecided.

## 10. First-release success criteria

- Publish a piece and place it in two collections without duplicating the body.
- Organize an ordered collection into chapters and retain a book-only preface.
- Display appropriate titles and numbering in each public context.
- Exclude draft/restricted content from routes, feeds, assets, and metadata.
- Render static rich content while retaining its editable sources.
- Preserve archive URLs or redirect them to equivalent destinations.
- Resolve a new short link correctly before and after a canonical slug change.
- Require no model download or experiment startup for ordinary reading.

### About-page social profiles

Preserve the social profile links with recognizable monochrome icons and visible
platform names in a separate row below the biography. The row wraps on mobile,
uses a generous clickable area and clear keyboard focus, and introduces no
third-party widgets or requests before activation. Keep each icon and label in
one link. Placement below the short bio is a design choice; icon-plus-text
accessibility follows [W3C guidance](https://www.w3.org/WAI/tutorials/images/decorative/).

### Navigation across reading surfaces

The main navigation indicates the current page or parent section. Collections &
Books appears when a public collection or published edition exists; neither empty
sections nor unreleased content create navigation entries. Writing remains the
current label; Journal is a recommendation awaiting a decision.

Ordered collections offer Start reading, section position, contextual chapter
links, previous/next sections and an always-present Back to contents link. Chapter
pages continue beyond their own sections. The final section acknowledges the end.
Unordered collections offer contents navigation without imposing a reading order.
Contextual sections link to their standalone post only if that version is public.

Published editions are discoverable from Collections & Books even without a live
collection, and link back to the growing collection when available. Fixed editions
and growing books remain distinct. Planned outline entries are visibly labelled
and do not pretend to be readable links.

Earlier Work includes explicit Previous/Next pagination. The generated Original
Site adds a small return banner without changing the preserved snapshot sources.
See [navigation review](navigation-review.md) for verification and remaining gaps.

## Topic discovery — local implementation, 2026-09-20

Article topics appear as quiet labels below the prose, separate from book roles
and publication groups. A private searchable tag inventory helps authors review
existing vocabulary, scope, usage counts, and possible duplicates before publishing.
Counts distinguish published, draft, and retired pieces, with each piece counted
once regardless of placements. Tag changes require editorial judgment. The
[tagging reference](tagging.md) describes the implemented local tools. Public topic
landing pages remain future work; the new tagging behavior is not deployed.

## Importing prepared content — local implementation, 2026-09-20

An author can inspect all import candidates, select individual pieces or whole
collections, and exclude unwanted candidates before copying. Collection selection
includes its dependencies without changing reading order. Applying requires an
explicit scope. New imports are drafts, existing revisions require an explicit
update choice, and publication identity remains under the release workflow's
control. Every copied file is visible in the plan; a filter cannot silently create
a broken collection. Import does not publish or delete the source. See the
[import guide](content-import.md) for implemented commands and limits.

## Full-site draft review — local implementation, 2026-09-20

Visual authoring review opens the full website at its root, using production
templates and intended URLs. Existing published content and explicitly selected
drafts can be reviewed together through homepage, collection and reading navigation.
A clear authoring notice identifies unpublished pages and provides draft links.
This preview neither changes source status nor imports or publishes material.
Release preview remains a separate view of production-eligible content; tag and
quality reports remain separate tools. See [authoring preview](authoring-preview.md).

The everyday workflow is now import/create once → edit in `content/` → plain
`npm run preview` → remove the draft flags when approved → release checks and push.
The default preview includes all non-retired local content and runs content checks
automatically. Source selections remain advanced options for external libraries.
Release preview is explicitly requested with `--release`.

Reader-facing book labels use **Book**, not Growing book. New material can carry
**New in [book title]**, independent of the book's age. Creating a collection from
existing articles must not relabel those articles as new. New book is reserved
for the initial book announcement. These announcements belong to publishing,
not the permanent content structure; see the authoring reference.

The opening card can explicitly announce **Introducing [book title]**, including
when the book assembles existing articles. It is not assigned automatically to
the first placement. Later additions retain **New in [book title]**.

### Author review tools

**Writing checks** offers repeatable local language feedback; **Editorial review**
asks an explicitly selected installed CLI for contextual suggestions. Both review
snapshots, preserve source text and show stale results after edits. Findings link
to passages; suggestions are never applied automatically and do not assign an
AI-authorship score. Collection scope is optional and deduplicates pieces.
The model-provider transfer is disclosed beside the explicit run control.
See [workflow and scope](editorial-review.md).

### Local editor visual hierarchy (implemented)

Use an editorial workspace with serif headings, quiet forest-green actions,
neutral surfaces and thin dividers. Give writing and its preview equal space on
desktop; stack them on narrow screens. Keep Save distinct from review actions,
expose saved/unsaved state, and progressively disclose metadata and advanced
review settings. Writing checks and Editorial review remain separate actions;
suggestions do not edit the source. Typography and keyboard focus must remain
legible across both layouts.

### Article image creation (implemented locally)

The companion panel has an **Images** view in the same visual system as Review.
Three numbered stages separate shaping an editable brief, generating a candidate,
and choosing/describing it. Manual briefs and local imports are supported. Brief
writers are selectable installed agents; image generation is always Codex with
ChatGPT subscription authentication. Keep transmission/usage explanations adjacent
to their actions, preserve previous candidates, and require explicit insertion.

### Finding-specific fixes (implemented locally)

Add **Suggest a fix** to every review finding, using a focused detail view within
Review. Preserve the writing pane and return location. Default to minimal edits,
with multiple agent checkboxes and progressively disclosed prompt/context settings.
Named proposal controls compare independent agent responses; apply only the selected
proposal and preserve successful results if another agent fails. Compare
exact changes before explicit application to unsaved text; retain undo and require
fresh source anchors. Operational findings offer advice, not automatic actions.
See [finding fix design](finding-fixes-design.md) for states and validation rules.

Authoring fix proposals are automatically checked locally before application. A compact
Writing check summary compares new, no-longer-reported and remaining findings;
details and coverage expand on demand. Edited proposals are rechecked, failed
checks can be retried, and Apply remains explicit. This is advisory checking, not
a guarantee of factual or editorial correctness.

## Authoring experience audit

See [the 24 September authoring UX review](authoring-ux-review.md) for observed
workflow issues and their implementation status. The resolution section records
the local improvements, preserving the current visual identity.

### Browse to edit (implemented locally)

Local authoring uses the same discreet **Edit** text link in the heading metadata
for drafts and published pages. The Draft badge communicates status only. Book
overviews edit the collection outline; individual reading pages edit their source
piece. **View on site** preserves that reading context and opens the saved page
in another tab, leaving unsaved editor changes in place. No author toolbar or
additional reader-facing visual layer is added.

### One preview command

Accepted and implemented locally: `npm run preview` starts the complete browsing,
editing and review workspace. Browse first at `/`, use the quiet Edit links, and
return through View on site. The separate author command and compatibility aliases
are removed. `--release` serves built public output; `--snapshot` is an explicit
advanced read-only mode. All modes use port 4322 by default, with `--port` available.

## Article publication controls

Implemented in the local editor: **Unpublish to draft** preserves the article for
revision and republication. **Delete draft…** requires saved draft state and shows
which article assets and dependent assignments will be removed before confirmation.
Incoming references must be resolved; shared resources and external publications
are preserved. Deletion retains a local recovery copy. Public availability changes
only after deployment and short-link reconciliation. See the [content lifecycle](content-model.md#3-piece)
and [author workflow](local-authoring.md#unpublish-and-delete).

### Accepted next scope: sharing, links and Trash

The [detailed plan](social-publishing-plan.md) is proposed implementation work.
Readers get one compact Share control with normal platform/copy actions and no AI.
Authors get a private, editable social composer supporting X and Bluesky single
posts/threads and LinkedIn posts. Adaptation must retain the published article's
language, tone, meaning and qualifications. A shared assistant picker is used
across author tools; no social post is sent automatically.

Publication will reserve a primary short link automatically. Sharing uses that
verified short link; canonical and short domains are configurable. A private
Short links section supports search, configurable sorting (newest first), alias
management and visible publication status. Social previews use article-specific
metadata and images, subject to each platform's rendering and caches.

Draft removal will be labelled **Move to Trash**. Trash supports **Restore as
draft** and separately confirmed **Delete permanently**, with no automatic
expiration. Restoration preserves identity and resolves dependency conflicts
without overwriting newer work. Published articles must first be unpublished.
These controls are not yet implemented; the current recovery copy remains manual.

## Article narration — deployed, 2026-10-13

A quiet **Listen to this article** row below metadata preserves Ink & Paper's
reading hierarchy. Measured `mm:ss listen` complements `min read`, estimated
from the full 1× audio duration rounded up to whole minutes (minimum one), with
word count at 220 words per minute as the fallback when audio is unavailable.
The reading estimate stays fixed when playback speed changes.
Playback is explicit, with inline seek/speed controls, ±15 seconds, an exact
transcript and download. Public players show the listening action and duration
without an “AI narration” badge. Voice names appear only in the authoring preview;
George is the default.
Playback starts at 1.1×; readers can choose 0.8×, 1×, 1.1×, 1.2×, 1.5× or 2×.
The listening label shows the full audio duration divided by the selected speed
and updates immediately; homepage estimates use the default 1.1×. Seek-bar
timestamps retain original recording time. The native player without JavaScript
shows listening duration at 1×.
Native controls remain without JavaScript; missing audio does not obscure prose.

The author selects a voice and auditions the first paragraph in Narration. Full
preparation reports freshness/progress and supports cancellation. Decorative
illustrations are silent; meaningful visuals/code have reviewed treatments.
Claude/Codex/Pi proposals require explicit acceptance. Publication waits for ready
audio; unchanged speech reuses existing work. See [narration](article-narration.md)
for scope and checks. Hosted delivery is verified; Safari/iPhone/VoiceOver remain
to verify;
continuous or sticky playback and Media Session are outside this delivery.

## Growing audiobook listening — implemented, 2026-10-13

A compact player on the book main page sits below the summary. It offers explicit
playback, chapter navigation, seek, ±15 seconds, the shared speed choices and a
full current-edition MP3 download. It distinguishes Published so far from Complete,
identifies partial chapters, and keeps the detailed transcript behind More options.
Stable browser progress follows unchanged passages when the book grows; revised
or removed passages produce an explained reading-boundary fallback. Downloaded
files are snapshots and do not update themselves. Draft editions are private.
See [growing audiobooks](book-audiobooks.md) for the implemented scope and
[verification](verification.md) for release and platform status.
