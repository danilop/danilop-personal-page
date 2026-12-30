import { bookPreviewScope, publicAudiobook } from "../core/audiobook-public";
import { publicationOrder } from "../core/publication-time.mjs";
import { asError } from "../core/errors";
import { deployment, siteUrl } from "../core/deployment.mjs";
import { deploymentHtml } from "../core/deployment-html";
import {
  assignmentSchema,
  exportPublication,
  mediumImportPage,
} from "../core/distribution";
import { loadEditions } from "../core/editions";
import fs from "node:fs/promises";
import path from "node:path";
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import sharp from "sharp";
import {
  loadLibrary,
  readYaml,
  allowed,
  articleUrl,
  assemble,
  standalone,
  collectionUrl,
} from "../core/model";
import { siteConfig, homeSchema, tokensCss } from "../core/config";
import { renderDocument, renderProse } from "../core/render";
import { Assets, localAsset, escape } from "../core/assets";
import { compileLinks } from "../core/shortlinks";
import type { CompiledSite, ArchiveRecord } from "../core/site-data";
import metadata from "../lib/link-metadata.js";
import matter from "@11ty/gray-matter";
import { prepareIcons } from "./prepare-icons";
import { homepageWriting } from "../core/homepage";
import { collectionCover } from "../core/collection-cover";
import { authoringContext } from "../core/authoring-preview";
import { prepareSocialPreviews } from "../core/social-preview";
import { finishAssetBuild } from "../core/asset-build";
import { publicNarration } from "../core/narration-public";
import { readingMinutes } from "../core/reading-time";
async function main() {
  const authoring = await authoringContext();
  const lib = await loadLibrary(),
    config = await siteConfig(),
    home = homeSchema.parse(await readYaml("publishing/home.yaml")),
    defaults = await readYaml("publishing/renderers.yaml");
  await fs.rm(".generated", { recursive: true, force: true });
  await fs.mkdir(".generated/public/brand", { recursive: true });
  const assets = new Assets();
  await prepareStaticAssets();
  const site: CompiledSite = {
    ...(authoring
      ? {
          authoring: {
            pieces: authoring.pieces,
            collections: authoring.collections,
            date: authoring.date,
          },
        }
      : {}),
    // Generate after legacy copies so the current root favicon wins.
    icons: await prepareIcons(
      config.favicon,
      ".generated/public",
      config.tokens.paper,
    ),
    articles: [],
    collections: [],
    archive: [],
    elsewhere: [],
    externalCopies: [],
    home,
    about: await renderProse(
      matter(await fs.readFile("content/about.md", "utf8")).content,
    ),
    revision: execFileSync("git", ["rev-parse", "HEAD"], {
      encoding: "utf8",
    }).trim(),
    isPreview:
      !deployment.indexable ||
      Boolean(process.env.AWS_BRANCH && process.env.AWS_BRANCH !== "main"),
    buildTime: new Date().toISOString(),
    shortlinks: compileLinks(
      await readYaml("publishing/links.yaml"),
      lib,
      config.url,
      await loadEditions(),
    ),
  };
  await prepareWriting();
  site.social = await prepareSocialPreviews(
    site,
    assets,
    config.title,
    undefined,
    new Map(
      [...lib.pieces.values()].flatMap((p) =>
        p.homeImage ? [[p.id, p.homeImage] as const] : [],
      ),
    ),
  );
  // Prepare portable image renditions before deployment, so remote copies never
  // refer to assets that only exist in the publisher's temporary workspace.
  await prepareDistribution();
  validateHomepage();
  await prepareArchive();
  // The relaunch is a boundary, not a new publication date for historical work.
  const cutoff = config.relaunchDate;
  site.elsewhere = site.archive.filter(
    (r) =>
      r.kind === "posts" &&
      r.publishedAt &&
      r.publishedAt.slice(0, 10) > cutoff,
  );
  site.archive = site.archive.filter((r) => !site.elsewhere.includes(r));
  const delivered = await finishAssetBuild(site, assets, Boolean(authoring));
  await fs.writeFile(".generated/site.json", JSON.stringify(delivered));
  await fs.writeFile(
    ".generated/pieces.json",
    JSON.stringify(delivered.articles),
  );
  await fs.writeFile(
    ".generated/collections.json",
    JSON.stringify(delivered.collections),
  );
  await fs.writeFile(
    ".generated/public/build.json",
    JSON.stringify({ revision: site.revision, builtAt: site.buildTime }),
  );
  await fs.writeFile(
    ".generated/shortlinks.json",
    JSON.stringify(site.shortlinks, null, 2),
  );
  console.log(
    `Prepared ${site.articles.length} articles, ${site.collections.length} collections, ${site.archive.length} historical records.`,
  );

  async function prepareArchive() {
    const imported = JSON.parse(
        await fs.readFile("data/link-metadata.json", "utf8"),
      ),
      overrides = JSON.parse(
        await fs.readFile("data/link-overrides.json", "utf8"),
      );
    let legacy: Record<string, unknown> = {};
    try {
      legacy = JSON.parse(
        await fs.readFile("data/legacy-metadata.json", "utf8"),
      );
    } catch (caught) {
      const e = asError(caught);
      if (e.code !== "ENOENT") throw e;
    }
    for (const kind of ["posts", "decks", "videos"]) {
      const urls: string[] = JSON.parse(
        await fs.readFile(`data/${kind}.json`, "utf8"),
      );
      for (const url of urls) {
        await prepareArchiveRecord(url, kind);
      }
    }

    async function prepareArchiveRecord(url: string, kind: string) {
      if (!legacy[url] && !imported[url]) {
        const cache = path.join(
          "cache",
          crypto.createHash("sha256").update(url).digest("hex"),
        );
        try {
          legacy[url] = JSON.parse(await fs.readFile(cache, "utf8"));
        } catch {
          throw Error(
            `Missing versioned metadata for ${url}; refresh before building`,
          );
        }
      }
      const record = await metadata.getLinkData(url, {
        cacheFolderName: "cache",
        imported: { ...legacy, ...imported },
        overrides,
        scrape: async () => {
          throw Error("Production build cannot discover metadata");
        },
      });
      const publisher = archivePublisher();
      const r: ArchiveRecord = { ...record, sourceUrl: url, publisher, kind };
      const canonical = imported[url]?.canonicalUrl;
      if (
        canonical &&
        site.articles.some(
          (p) =>
            siteUrl(p.url, config.url).replace(/\/$/, "") ===
            String(canonical).replace(/\/$/, ""),
        )
      )
        site.externalCopies.push(url);
      else site.archive.push(r);

      function archivePublisher() {
        const host = new URL(url).hostname;
        const publisher =
          host === "aws.amazon.com"
            ? "AWS"
            : host === "dev.to"
              ? "DEV"
              : host.endsWith("nearform.com")
                ? "Nearform"
                : host.includes("speakerdeck")
                  ? "Speaker Deck"
                  : host.includes("youtu")
                    ? "YouTube"
                    : host;
        return publisher;
      }
    }
  }

  function validateHomepage() {
    for (const announcement of home.newIn) {
      const book = lib.collections.find(
        (c) => c.id === announcement.collection && c.book,
      );
      const references = (nodes: import("../core/model").Node[]): boolean =>
        nodes.some(
          (n) =>
            n.ref === announcement.piece ||
            references(n.before ?? []) ||
            references(n.children ?? []) ||
            references(n.after ?? []),
        );
      if (
        !book ||
        !lib.pieces.has(announcement.piece) ||
        !references([...book.frontMatter, ...book.body, ...book.backMatter])
      )
        throw Error(
          `Invalid new-in-book announcement for ${announcement.piece}`,
        );
    }
    site.homeWriting = homepageWriting(site, lib);
    for (const article of site.homeWriting) {
      if (!article.publishedAt && !authoring)
        throw Error(
          `Publish ${article.id} locally to set publishedAt before building a release.`,
        );
    }
    if (
      home.lead &&
      !lib.pieces.has(home.lead) &&
      !lib.collections.some((c) => c.id === home.lead)
    )
      throw Error("Unknown homepage feature");
    for (const id of home.collections)
      if (!site.collections.some((c) => c.id === id))
        throw Error(`Invalid homepage collection ${id}`);
  }

  async function prepareDistribution() {
    const distributionReview: {
      piece: string;
      destination: string;
      error: string;
    }[] = [];
    for (const raw of (await readYaml("publishing/distribution.yaml"))
      .assignments) {
      const assignment = assignmentSchema.parse(raw);
      const piece = lib.pieces.get(assignment.piece);
      if (!piece) throw Error("Unknown distribution source");
      try {
        const exported = await exportPublication(
          piece,
          lib,
          assignment,
          config.url,
        );
        for (const [file, digest] of exported.dependencies)
          assets.dependencies.set(file, digest);
        if (exported.profile === "medium-assisted") {
          const dir = path.join(".generated/public/import/medium", piece.slug!);
          await fs.mkdir(dir, { recursive: true });
          await fs.writeFile(
            path.join(dir, "index.html"),
            await mediumImportPage(exported.payload),
          );
        }
      } catch (error) {
        distributionReview.push({
          piece: piece.id,
          destination: assignment.destination,
          error: String(error),
        });
        console.warn(
          `Cross-post export blocked for ${piece.id}/${assignment.destination}: ${String(error)}`,
        );
      }
    }
    // Publication re-renders and blocks the affected destination; this private
    // report must not prevent the canonical website from being deployed.
    await fs.writeFile(
      ".generated/distribution-blocked.json",
      JSON.stringify(distributionReview, null, 2),
    );
    site.articles.sort(publicationOrder);
  }

  async function prepareWriting() {
    for (const c of lib.collections.filter((c) => c.status === "published")) {
      const d = await renderDocument(
        assemble(c, lib, "web"),
        lib,
        defaults,
        assets,
      );
      site.collections.push({
        audiobook: await publicAudiobook(
          process.cwd(),
          c,
          lib,
          assets,
          bookPreviewScope(
            authoring,
            c.id,
            d.nodes.map((n) => n.pieceId),
          ),
        ),
        cover: await collectionCover(
          c.cover,
          path.resolve("content/collections"),
          assets,
        ),
        id: c.id,
        title: c.title,
        summary: c.summary,
        introduction: await renderProse(c.introduction ?? ""),
        url: collectionUrl(c),
        ordered: c.ordered,
        book: c.book,
        completion: c.completion,
        html: d.html,
        nodes: await Promise.all(
          d.nodes.map(async (n) => ({
            ...n,
            ...(n.pieceId
              ? {
                  tags: lib.pieces.get(n.pieceId)!.tags,
                  language: lib.pieces.get(n.pieceId)!.language,
                  summary: lib.pieces.get(n.pieceId)!.summary,
                  publishedAt: lib.pieces.get(n.pieceId)!.publishedAt,
                  updatedAt: lib.pieces.get(n.pieceId)!.updatedAt,
                  narration: await publicNarration(
                    process.cwd(),
                    lib.pieces.get(n.pieceId)!,
                    lib,
                    assets,
                    Boolean(authoring),
                    n.title,
                  ),
                }
              : {}),
          })),
        ),
      });
    }
    for (const p of [...lib.pieces.values()].filter((p) =>
      allowed(p, "standalone"),
    )) {
      const d = await renderDocument(standalone(p), lib, defaults, assets);
      const narration = await publicNarration(
        process.cwd(),
        p,
        lib,
        assets,
        Boolean(authoring),
      );
      site.articles.push({
        narration,
        id: p.id,
        title: p.title,
        summary: p.summary,
        language: p.language,
        url: articleUrl(p),
        publishedAt: p.publishedAt,
        updatedAt: p.updatedAt,
        tags: p.tags,
        html: d.html,
        minutes: readingMinutes(p.body, narration?.duration),
        collections: site.collections
          .filter((c) => c.nodes.some((n) => n.pieceId === p.id))
          .map((c) => ({ title: c.title, url: c.url })),
      });
    }
  }

  async function prepareStaticAssets() {
    for (const [slot, a] of Object.entries(config.assets)) {
      if (!a) continue;
      const file = await localAsset(process.cwd(), a.path);
      await sharp(await fs.readFile(file))
        .resize({
          width: slot === "portrait" ? 480 : 1200,
          withoutEnlargement: true,
        })
        .webp({ quality: 90 })
        .toFile(`.generated/public/brand/${slot}.webp`);
    }
    await fs.mkdir(".generated/public/apps/icons", { recursive: true });
    for (const file of await fs.readdir("site-assets/apps"))
      if (file.endsWith(".png"))
        await sharp(await fs.readFile(`site-assets/apps/${file}`))
          .resize({ width: 240, withoutEnlargement: true })
          .webp({ quality: 90 })
          .toFile(
            `.generated/public/apps/icons/${file.replace(/\.png$/, ".webp")}`,
          );
    await fs.cp("site-assets/apps/shots", ".generated/public/apps/shots", {
      recursive: true,
    });
    await fs.cp("site-assets/licenses", ".generated/public/licenses", {
      recursive: true,
    });
    await fs.writeFile(".generated/public/theme-tokens.css", tokensCss(config));
    if (config.overrideCss) {
      const file = await localAsset(process.cwd(), config.overrideCss);
      await fs.copyFile(file, ".generated/public/theme-overrides.css");
    }
    await fs.cp(
      "legacy/snapshot-2026-09-15",
      ".generated/public/original-site",
      {
        recursive: true,
      },
    );
    for (const file of await fs.readdir(".generated/public/original-site"))
      if (file.endsWith(".html")) {
        const p = ".generated/public/original-site/" + file;
        let s = await fs.readFile(p, "utf8");
        s = s
          .replace(/(href|src)="\/(?!\/)/g, '$1="/original-site/')
          .replace(
            "</head>",
            '<meta name="robots" content="noindex,follow"></head>',
          )
          .replace(
            /<body\b[^>]*>/i,
            (body) =>
              `${body}<nav aria-label="Return to current website" style="padding:12px 20px;background:#f6f3eb;color:#13191c;font:16px/1.5 system-ui,sans-serif;border-bottom:1px solid #708091">You are viewing the preserved original site. <a href="/" style="color:#164b88;text-decoration:underline">Return to ${escape(config.title)}</a></nav>`,
          );
        await fs.writeFile(p, deploymentHtml(s));
      }
    // Keep historical asset URLs usable as well as the dated snapshot.
    await fs.cp("static", ".generated/public", { recursive: true });
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
