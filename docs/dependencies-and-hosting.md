# Dependencies and deployment

## Security patches and dependency refresh — 2026-12-22

This refresh patches the five open Dependabot alerts and one advisory that only
`npm audit` reported:

- `parse5` moved from 7.3.0 to 8.1.1 through an override, because cheerio 1.2.0
  (the latest) still asks for version 7. `parse5-parser-stream` is overridden to
  8.1.1 to match, and `hast-util-from-html` moved to 2.1.0, which accepts parse5 8.
- `css-what` moved to 8.1.0 through an override. cheerio and svgo still ask for
  versions 6 and 7.
- `semver` 6.3.1, used by Babel, moved to 6.3.2.
- `transformers` in the narration requirements moved from 5.20.2 to 5.27.1
  ([GHSA-p9cj-vqc4-6qf6](https://github.com/advisories/GHSA-p9cj-vqc4-6qf6)). See
  [the narration profile update](article-narration.md#source-and-artifact-layout).

Remove the overrides when cheerio and svgo accept the patched versions. `npm audit`
reports no vulnerabilities in either workspace.

The runtime moved to **Node 26.15.1**; 26.15.0 was a security release. npm 12.2.3 is
still the latest. npm dependencies in both manifests moved to their latest releases,
including Astro 7.5.3, ESLint 10.17.0, Playwright 1.66.1 and the AWS SDK clients
3.1195.0. Python requirements for content quality and code analysis were re-resolved
(spaCy 3.8.21, Ruff 0.17.8, ty 1.5.0). ShellCheck moved to 0.12.0. CI uses uv 0.14.0,
setup-node 7.2.0, configure-aws-credentials 6.3.3 and AWS CLI 2.44.6, whose installer
was checked against the AWS CLI Team PGP signature before its SHA-256 was pinned.

`@litert-lm/core` moved from 0.19.0 to 0.21.0, which renames parts of its API. A
conversation can no longer be reused after it is cancelled, so the adapter starts a
new one for the next prompt after Stop.

`npm run assistant:eval` with the real model in Chrome **does not pass** its 80%
citation threshold. The evaluation gained 14 questions for the three newest articles,
which had none. Both versions answered the same 25 questions:

| Version | Cited the gold section (threshold 80%) | Declined unanswerable (threshold 75%) | Median answer |
| ------- | -------------------------------------- | ------------------------------------- | ------------- |
| 0.19.0  | 68% (13 of 19)                         | 83% (5 of 6)                          | 2.2 seconds   |
| 0.21.0  | 74% (14 of 19)                         | 83% (5 of 6)                          | 1.7 seconds   |

All 8 earlier answerable questions pass on both versions. The misses are in the new
questions, so they are an existing weakness on those articles and not a regression.
Improving the citations there is remaining work.

These packages stay behind on purpose:

- **TypeScript 6.0**: typescript-eslint 8.77 supports TypeScript below 6.1 only.
- **Puppeteer 25.19.0**: `@mermaid-js/mermaid-cli` 12.2.0 (the latest) requires
  Puppeteer 25.
- **MLX 0.32.4 and MLX-Audio 0.5.8** (narration): MLX 0.33.0 and MLX-Audio 0.6.13
  are out, but MLX 0.33.0 changes the generated audio and needs an audition first.
- **imageio-ffmpeg 0.6.0** (narration): 0.8.2 replaces the pinned FFmpeg 7.1 encoder.
- **torch below 2.16** (narration): 2.16 removes `torch.jit.script`, which the
  phonemiser's `curated-transformers` dependency still uses.

## Security patches — 2026-12-09

Three packages were patched to close the open Dependabot alerts:

- `cross-spawn` moved from 7.0.6 to 7.1.2 in the lockfile. The Dependabot bump
  of 2 December was reverted on 5 December because the lockfile feeds every
  rendition recipe. This time `npm run assets:prepare` ran before the release.
- The `minimatch` override moved from 11.0.9 to 11.0.10.
- `filelock` in the narration requirements moved from 4.2.4 to 4.4.1. It was
  re-resolved with `uv pip compile --upgrade-package filelock --generate-hashes`.

After the patches, `npm audit` reports no vulnerabilities.

## Dependency refresh — 2026-12-02

npm dependencies in both manifests moved to their latest releases, including
Astro 7.4.14, ESLint 10.16.0, D2 0.3.0, Playwright 1.65.2, sharp 0.35.6, the AWS SDK
clients 3.1183.0 and, in the prototype, Vite 8.4.1. Three stay behind on purpose:

- **TypeScript 6.0**: TypeScript 7 is out, but typescript-eslint 8.74 supports
  TypeScript below 6.1 only.
- **Puppeteer 25.19.0**: Puppeteer 26 is out, but `@mermaid-js/mermaid-cli` 12.2.0
  (the latest) requires Puppeteer 25. The install-script allowlist approves
  `puppeteer@25.19.0`.
- **`@litert-lm/core` 0.19.0**: 0.20.0 is out, but it runs the deployed on-device
  assistant and moves only after `npm run assistant:eval` passes with the real model
  in Chrome, as on 2026-11-20.

The unused Amplify SDK, kept until this refresh because removing it changes the
lockfile and therefore every rendition recipe, leaves `package.json` and Knip's
ignore list. Assets were prepared again for the new lockfile, and every rendition
kept its bytes. Python requirements were not re-resolved in this refresh.

## Dependency and runtime refresh — 2026-11-20

The runtime moved from Node 24.21.0 to **Node 26.13.1**, the Active LTS line
(Node 27 is still an alpha), with npm 12.2.3, the latest npm, which supports
Node 26. `.nvmrc`, both `engines` ranges (`>=26.13.1 <27`) and
`packageManager` are updated. Amplify and GitHub CI both read `.nvmrc`
(`nvm install` in `amplify.yml`, `node-version-file` in the workflows), so no
hosting setting changes. One build-image change was needed: Node 26's Linux
binaries link against `libatomic.so.1`, which Amplify's Amazon Linux 2023 image
lacks, so `amplify.yml` installs `libatomic` with `dnf` before `nvm install`. The
first Node 26 Amplify build failed on this and the live site stayed on the previous
deployment. The analysis setup check now compares the running Node major with
`.nvmrc` instead of a hardcoded 24. `@types/node` moved to 26.6.6 to match the runtime.

Every npm dependency in both manifests is on its latest release, including
the majors stylelint 18.1.0 and stylelint-config-standard 41.1.0, plus Astro
7.4.13, ESLint 10.15.0, Pagefind 1.6.0, Playwright 1.65.1, Puppeteer 25.18.1, the
AWS SDK clients 3.1173.0 and, in the prototype, Vite 8.3.8 and its React plugin
6.3.0. Exact pins stay exact. The install-script allowlist now approves
`puppeteer@25.18.1`. A new `glob` override (14.0.6) patches
[GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) in the
c8 → test-exclude chain. The `minimatch` override moved to 11.0.9. `npm audit`
reports no vulnerabilities in either workspace.

`@litert-lm/core` moved from 0.18.0 to 0.19.0. Because it runs the deployed
on-device assistant, it was checked with the real model: `npm run
assistant:eval` with Gemma 4 E2B on LiteRT-LM in Chrome cited the gold section
for all answerable questions and declined all unanswerable ones (thresholds 80%
and 75%), median 4.4 seconds. The 0.18 workarounds (wrapped tool declarations,
constrained decoding off) are kept. WebLLM 0.2.89 is covered only by the mocked
runtime tests. The tool upgrades required small source changes: `@types/node` 26
types assertion messages strictly (two tests now pass a string), Knip 6.47
reports three schema constants in `core/model.ts` that were exported but only
used inside the module (no longer exported), and ty renamed the
`unresolved-import` rule to `import-not-found` (`pyproject.toml`).

Python requirements for content quality and code analysis were re-resolved with
`uv pip compile --upgrade --generate-hashes` and synced with hash checks (for
example spaCy 3.8.18, Ruff 0.17.6, ty 0.0.107). **Narration requirements are
deliberately unchanged.** The production voice profile in
`publishing/narration.yaml` is pinned to a hash of `tools/narration/requirements.txt`,
`worker.py` and `profile.json`, so any change to that stack (for example torch
2.15 or transformers 5.23) counts as a new voice and must be auditioned and
approved before audio is generated with it. Upgrade it as a separate,
listened-to change.
CI now bootstraps uv 0.13.9. The CI AWS CLI moved from 2.37.12 to 2.41.2; its
installer was checked against the AWS CLI Team PGP signature (fingerprint
`FB5D B77F D5C1 18B8 0511 ADA8 A631 0ACC 4672 475C`) before its SHA-256 was
pinned. Gitleaks 8.30.1, actionlint 1.7.12, ShellCheck 0.11.0 and the pinned
GitHub Actions were already the latest releases.

**TypeScript stays on 6.0.3**, the latest 6.x. TypeScript 7 (the native
compiler) does not yet provide the JavaScript compiler API that
`typescript-eslint` (8.73.0, and its 8.73.1 canary: `<6.1.0`) and
`@astrojs/check` (0.9.12: `^5 || ^6`) need for typed linting and `astro check`.
Revisit when either widens its range.

## Dependency refresh — 2026-10-13

The root application and isolated prototype manifests and npm lockfiles were
refreshed against stable registry releases, including compatible transitive
updates. Python requirements were re-resolved with `uv pip compile --upgrade
--generate-hashes` and installed with hash verification in both project virtual
environments. This refresh was committed and deployed on 13 October 2026 with
the narration release; see [verification](verification.md).

## Dependency refresh — 2026-10-23

All npm dependencies in the root and prototype manifests were moved to their
latest stable releases (including Astro 7.4.2, ESLint 10.13, Playwright 1.64.1,
Puppeteer 25.16.0 and the AWS SDK clients 3.1156.0) with compatible transitive
updates; `npm audit` reports no vulnerabilities. The install-script allowlist pins
exact versions, so it now allows `puppeteer@25.16.0` and keeps `core-js@3.51.0`
disabled, as before. Python requirements in all three tools were re-resolved with
`uv pip compile --upgrade --generate-hashes` (code analysis after content quality,
which it includes) and reinstalled with hash checks; this moves `certifi` to
2026.10.23, resolving the critical emSign-root advisories.

Two latest majors are deliberately not adopted:

- **TypeScript 7** (the native compiler): `typescript-eslint` 8.72 supports
  TypeScript below 6.1 and `@astrojs/check` 0.9.12 supports 5 and 6, so TypeScript
  stays on 6.0.3.
- **`@types/node` 26**: the site runs Node 24 (`.nvmrc`), so its types stay on the
  24 line (24.19.2, the latest).

The same refresh added `pagefind` 1.5.2 (dev) and `@litert-lm/core` 0.18.0 for
search and the reading assistant.

## Front-matter parser — 2026-10-22

## Front-matter parser — 2026-10-22

Front matter is split with `@11ty/gray-matter` 3.0.0, the Eleventy team's
maintained fork of `gray-matter`. The original `gray-matter` 4.0.3 is unmaintained
and pins `js-yaml` 3, whose `argparse` 1 dependency pulled in `sprintf-js`
([GHSA-hp3w-g68c-fv3c](https://github.com/advisories/GHSA-hp3w-g68c-fv3c), no
patched release). The fork uses `js-yaml` 5, so `sprintf-js` is no longer installed.

Every production `matter()` call that reads front-matter data passes the `yaml`
package as its YAML engine (`YAML.parse` with `maxAliasCount: 0`), so dates stay
strings, as the content schema expects, and `js-yaml` 5's schema changes
(unquoted dates as strings, no `<<` merge keys, errors on `!!binary`/`!!set` tags)
do not affect content. `scripts/prepare.ts` reads only the body of `about.md` and
keeps the default engine. Implemented and tested; it deploys with the commit that
introduces it.

## Supported stack

The [interactive Python pilot](code-activities.md) also pins Pyodide 314.0.7
as an on-demand browser dependency from jsDelivr. It is outside npm lockfiles and
audit coverage. Runtime upgrades require updating both its Worker import and
sandbox CSP, then testing real browser execution; there is no floating CDN URL.
The download happens only when a reader presses Run or Step. The simplified runner is
included in this release; the pilot chapter remains a draft.

| Component  | Version     | Update policy                                                   |
| ---------- | ----------- | --------------------------------------------------------------- |
| Node.js    | 26.13.1 LTS | Pin `.nvmrc`; stay on the supported LTS major                   |
| npm        | 12.2.3      | Pin `packageManager`; enforce engines                           |
| Astro      | 7.4.13      | Current stable; validate renderer and route compatibility       |
| TypeScript | 6.0.3       | Astro checker supports 5.x/6.x; typescript-eslint requires <6.1 |
| Node types | 26.6.6      | Match the runtime major                                         |
| Prettier   | 3.10.1      | Current stable                                                  |

PDF.js (`pdfjs-dist` 6.5.438) renders PDF covers at build time and powers the
on-demand PDF viewer. It is bundled from npm, not loaded from a CDN; its optional
`@napi-rs/canvas` dependency supplies the build-time canvas through prebuilt
binaries with no install scripts.

Current direct versions include AWS SDK clients 3.1173.0, WebLLM 0.2.89, PostHog
1.453.1, Vega-Lite 6.5.0, Zod 4.6.7, Puppeteer 25.18.1 and Playwright 1.65.1. The
prototype uses Vite 8.3.8 and its React plugin 6.3.0. The dev-only analysis tools
include ESLint 10.15.0, typescript-eslint 8.73.0, Knip 6.47.0, dependency-cruiser
18.8.0, Ruff 0.17.6 and ty 0.0.107. See the [analysis guide](code-analysis.md) for setup.

The only newer direct npm release intentionally held back is TypeScript 7.0.2,
which is outside both Astro checker's and typescript-eslint's peer ranges.
Node 26.13.1 and npm 12.2.3 are current on the supported lines. The spaCy 3.8 family is
retained to match the pinned English model. Python transitives `thinc` 8.3.13
and `mando` 0.7.1 remain constrained by spaCy (`<8.4`) and Radon (`<0.8`)
respectively. Native analysis pins remain Gitleaks
8.30.1, actionlint 1.7.12 and ShellCheck 0.11.0; official releases were checked.

CI uses uv 0.13.9 and immutable commit pins for checkout 7.0.1, setup-node 7.1.0,
upload-artifact 7.0.2 and configure-aws-credentials 6.3.0. Keep committed lockfiles;
production builds must not perform dependency upgrades. The separate design
prototype is not part of the deployed bundle.

## Security status — 2026-10-13

The root `overrides` retain patched `lodash-es` 4.18.1 and make all npm KaTeX dependency edges
resolve to the root KaTeX 0.19.0 declaration (`"katex": "$katex"`). This replaces vulnerable
0.16.x copies used by Mermaid CLI and Markdown maths rendering, addressing
[GHSA-238p-pmpm-9mq7](https://github.com/advisories/GHSA-238p-pmpm-9mq7).
Mermaid's prebuilt browser bundle separately embeds patched KaTeX 0.18.11;
the override does not rewrite prebuilt bundles. Retain the overrides until upstream
constraints and a fresh audit make them unnecessary.

Astro now resolves `http-cache-semantics` 4.3.0. Although the published affected
range for [GHSA-ch52-4w7c-c8xp](https://github.com/advisories/GHSA-ch52-4w7c-c8xp)
ends at 4.2.0, **4.3.0 still reproduces the reported behaviour**: bare or numeric
`max-stale` can reuse a shared Set-Cookie response whose freshness was zeroed.
The advisory lists no patched release. An audit no longer flagging this package
must not be treated as proof of a fix.

The current static site has no demonstrated path to that vulnerable operation.
Astro's build-time remote-image loader calls `storable()` and `timeToLive()`, not
`evaluateRequest()` or `satisfiesWithoutRevalidation()`, and does not forward
visitor request headers. `test/astro-cache-boundary.test.mjs` exercises the installed
Astro loader with both vulnerable methods guarded, covering public images,
Set-Cookie responses with zero reusable lifetime, and conditional 304 responses.
Reassess this conclusion before adding a server/shared response cache or changing
Astro's cache usage. No custom fork or dependency patch was introduced.

The root npm audit still reports seven high-severity package entries, all arising
from one advisory in `braces` 3.0.3 (Stylelint's dev-only glob chain), a current
release with no patched version available. The `sprintf-js` advisory was removed on
22 October 2026 by the [front-matter parser switch](#front-matter-parser--2026-10-22).
The audit's suggested old major downgrades are not applied. This is a dependency status report, not a full
assessment of those additional findings. The prototype audit reports zero known
vulnerabilities. See [verification evidence](verification.md#dependency-refresh-and-cache-boundary-check--2026-10-13).

## One validation command

```sh
npm ci
npm run validate
```

Validation runs tests, prepares clean content, checks types, builds, packages both
sites, and verifies the artifact. Tests run first so their generated media is
cleared before production preparation. Preparation runs once. `npm run build`
remains available for a build without the full test/check sequence.

`.npmrc` enforces engines and explicit lifecycle-script approvals. Review installer
changes when upgrading esbuild, fsevents, or Puppeteer; do not bypass the allowlist.
Mermaid rendering requires Chromium and its system libraries. GitHub validation
and the deploy workflow use Ubuntu 24.04, install Chromium's system dependencies,
and permit user namespaces for the exact installed browser path through AppArmor
so Chromium's sandbox can run.

## GitHub → S3 + CloudFront → live verification

1. Pull requests run **Validate website** with a read-only token and no publishing
   credentials. The same job can be dispatched manually.
2. Pushing to `main` triggers **Deploy site to S3 and CloudFront**
   (`.github/workflows/deploy-site.yml`), which also runs on manual dispatch and
   never on pull requests.
3. The deploy workflow runs `npm run validate`, then syncs `dist/` to a private S3
   bucket with `--delete`, pins the Content-Types that the CLI would otherwise
   guess, and invalidates `/*`. Astro's content store and Vite caches use
   workspace-local `.astro/` paths, keeping parallel isolated builds independent
   even when they share dependency installations.
4. **Verify deployment and update short links** independently waits for the exact
   revision at the uncached build marker, even when publication is disabled.
   It checks pages, resources/cache headers, RSS, true 404 responses, and original
   snapshot navigation and indexing. A newer main revision supersedes an older check explicitly;
   superseded checks cannot authorize publication.
5. Only a verified, indexable main revision can reach the optional publication
   job for short links. Its `--wait` step polls the same build marker, so it does
   not depend on any hosting API. Third-party delivery is excluded from all GitHub
   workflows; its CLI requires a manually selected, reviewed copy. Short-link
   access remains a separate setup task.

`publishing/deployment.json` is the single source for HTTPS origin, base path,
indexing, and original-root preservation. CloudFront functions set the matching
response headers and redirects; `customHttp.yml` records the header values the
former host used. Review the functions' path patterns when changing the base.

The website is served by a directly managed CloudFront distribution with OAC in
front of the private bucket, on its own
[CloudFront flat-rate](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/flat-rate-pricing-plan.html)
Free plan, separate from the short-link distribution's plan. Each plan covers one
distribution, with up to three Free subscriptions per account. The workflow
assumes an OIDC role whose trust is limited to this repository's `main` branch and
whose policy covers only that bucket and an invalidation of that distribution. The
role, bucket, distribution, region and the public `PUBLIC_*` analytics values are
repository variables (`AWS_ROLE_ARN`, `SITE_BUCKET`, `SITE_DISTRIBUTION_ID`,
`AWS_REGION`); without them the job is skipped.

The site moved from AWS Amplify to S3 + CloudFront on 24 November 2026. Amplify
hosting, its build configuration (`amplify.yml`) and its redirect rule files were
retired the same day. Earlier sections and the verification log that mention
Amplify jobs describe the previous host.
No code imports `@aws-sdk/client-amplify` any more; it stays in
`package.json` (and in knip's ignore list) until the next dependency refresh,
because the lockfile is part of every rendition recipe and removing it alone
would require `npm run assets:prepare` and a media upload.

Repository workflow defaults are read-only, with pull-request approval disabled.
Each workflow declares its own permissions. `main` currently permits direct pushes:
PR validation is available but is not a required merge gate. Branch protection
and automated dependency-update PRs are optional follow-up decisions.

## Evidence and operation

The pre-change main revision `686b116` matched successful Amplify job 5 and the
live `/new/build.json`; its build took about 2 minutes 24 seconds. The earlier
GitHub workflow only checked publication mode and skipped delivery, so its green
status did not prove deployment. The independent verifier closes that gap.
Local validation now passes 43 tests and checks 178 new-site files and 733 links.
See [verification](verification.md) for hosted results and
[publishing workflow](publishing-workflow.md) for author steps.

```sh
npm run verify:deployment           # verify the current commit is live
npm run verify:deployment -- --wait # wait up to 20 minutes for the marker, plus 3 for CDN convergence
```

Sources checked during this review: [Node releases](https://nodejs.org/en/blog/release),
[npm registry](https://www.npmjs.com/package/@astrojs/check),
[Amplify build settings](https://docs.aws.amazon.com/amplify/latest/userguide/build-settings.html),
[GitHub workflow permissions](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#permissions).

## Local speech runtime

Kokoro uses a separate hash-locked Python 3.12.13 environment, MLX-Audio 0.5.8,
Misaki 0.9.4 and pinned model/voice/encoder checksums. `npm run narration:setup`
installs it explicitly on Apple Silicon. CI and reader browsers use prepared
MP3 assets and never download models or run inference. See [runtime comparison](narration-runtime-comparison.md)
and [article narration](article-narration.md) for provenance and licence boundaries.
