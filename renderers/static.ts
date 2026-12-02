import { asError } from "../core/errors";
import { mediaUrl } from "../core/media";
import {
  experiments,
  validateExperiment,
} from "../runtime/experiment-registry";
import { selectCode } from "../core/code-source";
import { z } from "zod";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { createRequire } from "node:module";
import { promisify } from "node:util";
import sharp from "sharp";
import { codeToHtml } from "shiki";
import modelManifest from "../publishing/models.json";
import katex from "katex";
import { parse as parseCsv } from "csv-parse/sync";
import {
  Registry,
  type Request,
  type Rendition,
  type Plugin,
} from "./registry";
import { escape as e, safeUrl, hash } from "../core/assets";
import {
  noteRenditionOrigin,
  pinnedRecipeBytes,
  recordRecipe,
} from "../core/asset-build";
import { siteConfig, type SiteConfig } from "../core/config";
const exec = promisify(execFile);
/**
 * Mermaid sizes its SVG to 100% of the container; as an <img> that stretches
 * every diagram to the column. Use the drawing's own size so text stays at the
 * page's scale and only narrow screens shrink it (img max-width: 100%).
 */
export function naturalSize(svg: string) {
  return svg.replace(/<svg\b[^>]*>/, (tag) => {
    const box = /viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"/.exec(tag);
    if (!box) return tag;
    const [w, h] = [box[1], box[2]].map((n) => Math.ceil(Number(n)));
    return tag
      .replace(/\swidth="[^"]*"/, "")
      .replace(/\sheight="[^"]*"/, "")
      .replace(/max-width:\s*[\d.]+px;?\s*/, "")
      .replace(/^<svg/, `<svg width="${w}" height="${h}"`);
  });
}
/**
 * House style for Mermaid diagrams: site colours, no shadows and opaque label
 * backgrounds. Meaning comes from shapes and line styles (docs/authoring-format.md).
 */
export function mermaidStyle(t: SiteConfig["tokens"]) {
  const box = { fill: "#ffffff", line: t.muted };
  return {
    theme: "base",
    flowchart: {
      htmlLabels: false,
      padding: 12,
      nodeSpacing: 40,
      rankSpacing: 48,
      wrappingWidth: 260,
    },
    sequence: {
      mirrorActors: false,
      actorMargin: 24,
      width: 116,
      diagramMarginX: 4,
      diagramMarginY: 4,
    },
    themeVariables: {
      fontFamily: `${t.sans}, system-ui, sans-serif`,
      fontSize: "15px",
      background: t.paper,
      primaryColor: box.fill,
      primaryTextColor: t.ink,
      primaryBorderColor: box.line,
      secondaryColor: box.fill,
      tertiaryColor: box.fill,
      lineColor: t.ink,
      clusterBkg: t.paper,
      clusterBorder: t.rule,
      edgeLabelBackground: t.paper,
      actorBkg: box.fill,
      actorBorder: box.line,
      actorTextColor: t.ink,
      signalColor: t.ink,
      signalTextColor: t.ink,
      noteBkgColor: t.paper,
      noteBorderColor: t.hairline,
      noteTextColor: t.ink,
    },
    themeCSS: `.edgeLabel rect,.edgeLabel .background,.labelBkg{fill:${t.paper}!important;opacity:1!important;background:${t.paper}!important}.node rect,.node polygon,.node path,.node circle,rect.actor,rect.note,.cluster rect{filter:none!important}.cluster-label text{fill:${t.muted}!important;font-size:13px}.actor-line{stroke:${t.hairline}!important;stroke-width:1px!important}.messageText{paint-order:stroke;stroke:${t.paper};stroke-width:6px;stroke-linejoin:round}`,
  };
}
const empty = z.object({}).strict();
const text = (v: unknown, name: string) => {
  if (typeof v !== "string" || !v.trim()) throw Error(`Missing ${name}`);
  return v;
};
async function source(r: Request, field = "path") {
  return r.block.source[field]
    ? (
        await r.assets.read(r.owner, text(r.block.source[field], field))
      ).toString()
    : text(r.block.source.text, "source text");
}
function description(r: Request) {
  return text(r.block.description ?? r.block.summary, "accessible description");
}
async function imageResult(r: Request, svg: string) {
  if (/<script\b|\bon\w+\s*=|javascript:|<iframe\b/i.test(svg))
    throw Error("Unsafe generated SVG");
  const url = await r.assets.emit(svg, ".svg");
  return {
    html: `<img src="${url}" alt="${e(description(r))}" loading="lazy" />`,
    asset: url,
  };
}
async function cached(
  r: Request,
  plugin: string,
  generate: () => Promise<string>,
) {
  const inputs: Record<string, string> = {};
  for (const field of ["path", "data"])
    if (typeof r.block.source[field] === "string")
      inputs[field] = (
        await r.assets.read(r.owner, r.block.source[field])
      ).toString();
  const lock = await fs.readFile("package-lock.json", "utf8");
  const key = hash(
    JSON.stringify({
      source: r.block.source,
      inputs,
      options: r.options,
      target: r.target,
      plugin,
      lock: hash(lock),
    }),
  );
  // Release builds reuse the bytes prepared on the author's machine, because
  // re-rendering elsewhere can lay text out with different fonts.
  const pinned = await pinnedRecipeBytes(key);
  let svg: string;
  if (pinned) svg = pinned.toString("utf8");
  else {
    const file = path.join("cache", "renditions", key + ".svg");
    try {
      svg = await fs.readFile(file, "utf8");
    } catch (caught) {
      const err = asError(caught);
      if (err.code !== "ENOENT") throw err;
      svg = await generate();
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, svg);
    }
  }
  const result = await imageResult(r, svg);
  const name = path.basename(result.asset);
  noteRenditionOrigin(name, `${r.owner} (${r.block.kind}, ${plugin})`);
  // Only the website's SVG pins a recipe. Cross-post exports convert the same
  // rendering to PNG, and recording that would make the site reuse PNG bytes.
  if (path.extname(name) === ".svg") await recordRecipe(key, name);
  return result;
}
export function publicEmbed(format: string, value: string) {
  const u = new URL(safeUrl(value));
  if (
    u.protocol !== "https:" ||
    u.hostname !== "docs.google.com" ||
    u.username ||
    u.password
  )
    throw Error("Expected a public Google published URL");
  const kind = format === "google-docs-published" ? "document" : "presentation";
  const suffix = kind === "document" ? "pub" : "embed";
  if (!new RegExp(`^/${kind}/d/e/[A-Za-z0-9_-]+/${suffix}$`).test(u.pathname))
    throw Error("Use Publish to web, not a private/edit/share URL");
  if (
    [...u.searchParams.keys()].some(
      (k) => !["embedded", "start", "loop", "delayms"].includes(k),
    )
  )
    throw Error("Unsupported embed parameter");
  return u.href;
}
function activation(
  url: string,
  title: string,
  provider: string,
  summary: string,
  view: string,
  height: number,
) {
  return `<section class="document-view"><p>${e(summary)}</p><p><a href="${e(view)}" rel="noopener">Open ${e(title)}</a></p><button type="button" class="load-embed" data-src="${e(url)}" data-title="${e(title)}" data-height="${height}">Load ${e(provider)} viewer</button><div class="embed-host"></div><noscript><p>Use the original link to read this document.</p></noscript></section>`;
}
async function alternative(r: Request): Promise<Rendition> {
  const a = r.block.alternative;
  if (!a) throw Error(`Book alternative required for ${r.block.kind}`);
  let html = `<p>${e(a.text)}</p>`;
  if (a.url)
    html += `<p><a href="${e(safeUrl(a.url))}">${e(r.block.title ?? "Companion material")}</a></p>`;
  if (a.mode === "static") {
    if (!a.capturedAt || !a.assets?.length)
      throw Error("Static alternative requires dated assets");
    for (const asset of a.assets) {
      const url = await r.assets.copy(r.owner, asset.path);
      html += `<img src="${url}" alt="${e(asset.description)}"/>`;
    }
  }
  return { html };
}
export type PdfCover = {
  pages: number;
  width: number;
  height: number;
  image: Buffer;
  imageWidth: number;
  imageHeight: number;
};
export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
const COVER_WIDTH = 1600;
/**
 * Draws a PDF's first page as the viewer's cover and reads its page count and
 * size. Glyphs are drawn as outlines so embedded fonts render without a browser.
 * Results are cached by file hash under cache/renditions.
 */
async function pdfCover(data: Buffer): Promise<PdfCover> {
  const key = hash(JSON.stringify({ pdf: hash(data), cover: 1, COVER_WIDTH }));
  const base = path.join("cache", "renditions", "pdf-" + key);
  try {
    const meta = JSON.parse(await fs.readFile(base + ".json", "utf8")) as Omit<
      PdfCover,
      "image"
    >;
    return { ...meta, image: await fs.readFile(base + ".webp") };
  } catch (caught) {
    const err = asError(caught);
    if (err.code !== "ENOENT") throw err;
  }
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const fonts = path.join(
    path.dirname(
      createRequire(import.meta.url).resolve("pdfjs-dist/package.json"),
    ),
    "standard_fonts",
  );
  const doc = await getDocument({
    data: new Uint8Array(data),
    disableFontFace: true,
    useSystemFonts: false,
    standardFontDataUrl: fonts + path.sep,
    verbosity: 0,
  }).promise;
  try {
    const page = await doc.getPage(1);
    const size = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: COVER_WIDTH / size.width });
    const factory = (
      doc as unknown as {
        canvasFactory: {
          create(
            w: number,
            h: number,
          ): {
            canvas: HTMLCanvasElement & { toBuffer(type: string): Buffer };
            context: CanvasRenderingContext2D;
          };
        };
      }
    ).canvasFactory;
    const { canvas, context } = factory.create(
      Math.round(viewport.width),
      Math.round(viewport.height),
    );
    await page.render({ canvasContext: context, canvas, viewport }).promise;
    const image = await sharp(canvas.toBuffer("image/png"))
      .webp({ quality: 86 })
      .toBuffer();
    const meta = {
      pages: doc.numPages,
      width: size.width,
      height: size.height,
      imageWidth: canvas.width,
      imageHeight: canvas.height,
    };
    await fs.mkdir(path.dirname(base), { recursive: true });
    await fs.writeFile(base + ".webp", image);
    await fs.writeFile(base + ".json", JSON.stringify(meta));
    return { ...meta, image };
  } finally {
    await doc.loadingTask.destroy();
  }
}
const plugin = (
  id: string,
  kinds: Plugin["kinds"],
  formats: string[],
  render: Plugin["render"],
  options: Plugin["options"] = empty,
): Plugin => ({
  id,
  version: "1",
  kinds,
  formats,
  targets: ["web", "book"],
  options,
  render,
});
export function registry() {
  const reg = new Registry();
  reg.register(
    plugin(
      "shiki",
      ["code"],
      ["source-code"],
      async (r) => {
        const code = selectCode(
          await source(r),
          r.block.source.region
            ? text(r.block.source.region, "region")
            : undefined,
        );
        return {
          html: await codeToHtml(code, {
            lang: text(r.block.source.language, "language"),
            theme: String(r.options.theme ?? "github-light"),
          }),
          markdown: `\n\n\`\`\`${r.block.source.language}\n${code}\n\`\`\`\n`,
        };
      },
      z
        .object({ theme: z.enum(["github-light", "github-dark"]).optional() })
        .strict(),
    ),
  );
  reg.register(
    plugin("code-plain", ["code"], ["source-code"], async (r) => ({
      html: `<pre><code>${e(selectCode(await source(r), r.block.source.region ? String(r.block.source.region) : undefined))}</code></pre>`,
    })),
  );
  reg.register(
    plugin(
      "image",
      ["image"],
      ["image"],
      async (r) => {
        const data = await r.assets.read(
          r.owner,
          text(r.block.source.path, "image path"),
        );
        const url = await r.assets.emit(
          await sharp(data)
            .resize({
              width: Number(r.options.width ?? 1600),
              withoutEnlargement: true,
            })
            .webp({ quality: 88 })
            .toBuffer(),
          ".webp",
        );
        return {
          html: `<img src="${url}" alt="${e(description(r))}" loading="lazy"/>`,
          asset: url,
        };
      },
      z
        .object({ width: z.number().int().min(200).max(3200).optional() })
        .strict(),
    ),
  );
  reg.register(
    plugin("table", ["table"], ["csv"], async (r) => {
      const rows = parseCsv<Record<string, string>>(await source(r), {
        columns: true,
        skip_empty_lines: true,
        bom: true,
      });
      if (!rows.length) throw Error("Table dataset is empty");
      const columns =
        (r.block.source.columns as string[] | undefined) ??
        Object.keys(rows[0]);
      for (const c of columns)
        if (!(c in rows[0])) throw Error(`Missing column ${c}`);
      return {
        html: `<div class="table-scroll" tabindex="0" role="region" aria-label="${e(r.block.caption ?? "Data table")}"><table><thead><tr>${columns.map((c) => `<th scope="col">${e(c)}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${columns.map((c) => `<td>${e(row[c])}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`,
      };
    }),
  );
  reg.register(
    plugin(
      "vega-lite",
      ["chart"],
      ["chart-v1", "vega-lite"],
      (r) =>
        cached(r, "vega-lite", async () => {
          const { compile } = await import("vega-lite");
          const { View, parse } = await import("vega");
          let spec: Record<string, unknown>;
          if (r.block.source.format === "vega-lite")
            spec = JSON.parse(
              selectCode(
                await source(r),
                r.block.source.region
                  ? String(r.block.source.region)
                  : undefined,
              ),
            );
          else {
            const s = r.block.source;
            if (!["line", "bar", "point"].includes(String(s.mark)))
              throw Error("chart-v1 supports line, bar, point");
            spec = {
              mark: s.mark,
              encoding: {
                x: s.x,
                y: s.y,
                ...(s.color ? { color: s.color } : {}),
              },
            };
          }
          if (r.block.source.data) {
            const csv = (
              await r.assets.read(r.owner, text(r.block.source.data, "dataset"))
            ).toString();
            spec.data = {
              values: parseCsv(csv, {
                columns: true,
                skip_empty_lines: true,
                cast: true,
              }),
            };
          }
          const inspect = (v: unknown): void => {
            if (!v || typeof v !== "object") return;
            if ("url" in v && v.url)
              throw Error("Chart data must be local and versioned");
            Object.values(v).forEach(inspect);
          };
          inspect(spec);
          spec = {
            ...spec,
            width: Number(r.options.width ?? 640),
            height: Number(r.options.height ?? 300),
            background: "transparent",
          };
          const view = new View(
            parse(
              compile(spec as unknown as import("vega-lite").TopLevelSpec).spec,
            ),
            {
              renderer: "none",
            },
          );
          try {
            return await view.toSVG();
          } finally {
            view.finalize();
          }
        }),
      z
        .object({
          width: z.number().min(240).max(1600).optional(),
          height: z.number().min(160).max(1000).optional(),
        })
        .strict(),
    ),
  );
  reg.register(
    plugin(
      "d2",
      ["diagram"],
      ["d2"],
      (r) =>
        cached(r, "d2", async () => {
          const dir = await fs.mkdtemp(path.join(os.tmpdir(), "notes-d2-"));
          try {
            const input = path.join(dir, "source.d2");
            const output = path.join(dir, "diagram.svg");
            await fs.writeFile(input, await source(r));
            await exec(
              process.execPath,
              [
                "scripts/render-d2.mjs",
                input,
                output,
                String(r.options.layout ?? "elk"),
              ],
              { timeout: 60000 },
            );
            return fs.readFile(output, "utf8");
          } finally {
            await fs.rm(dir, { recursive: true, force: true });
          }
        }),
      z.object({ layout: z.enum(["elk", "dagre"]).optional() }).strict(),
    ),
  );
  reg.register(
    plugin(
      "mermaid",
      ["diagram"],
      ["mermaid"],
      async (r) => {
        const style = mermaidStyle((await siteConfig()).tokens);
        return cached(
          r,
          `mermaid-house-sized-${hash(JSON.stringify(style))}`,
          async () => {
            const dir = await fs.mkdtemp(
              path.join(os.tmpdir(), "notes-mermaid-"),
            );
            try {
              const input = path.join(dir, "source.mmd"),
                output = path.join(dir, "diagram.svg"),
                config = path.join(dir, "config.json");
              await fs.writeFile(input, await source(r));
              await fs.writeFile(
                config,
                JSON.stringify({
                  securityLevel: "strict",
                  htmlLabels: false,
                  ...style,
                  ...r.options,
                }),
              );
              await exec(
                process.execPath,
                [
                  "node_modules/@mermaid-js/mermaid-cli/src/cli.js",
                  "-i",
                  input,
                  "-o",
                  output,
                  "-c",
                  config,
                  "-b",
                  "transparent",
                  "--quiet",
                  ...(process.env.AWS_APP_ID
                    ? ["-p", "infrastructure/puppeteer-ci.json"]
                    : []),
                ],
                { timeout: 60000 },
              );
              return naturalSize(await fs.readFile(output, "utf8"));
            } finally {
              await fs.rm(dir, { recursive: true, force: true });
            }
          },
        );
      },
      z.object({ layout: z.enum(["elk", "dagre"]).optional() }).strict(),
    ),
  );
  reg.register(
    plugin("katex", ["math"], ["tex"], async (r) => ({
      html: katex.renderToString(await source(r), {
        throwOnError: true,
        displayMode: true,
        trust: false,
      }),
    })),
  );
  reg.register(
    plugin("prose", ["callout", "exercise"], ["text"], async (r) => ({
      html: `<aside class="callout"><strong>${e(r.block.title ?? (r.block.kind === "exercise" ? "Exercise" : "Note"))}</strong><p>${e(selectCode(await source(r), r.block.source.region ? String(r.block.source.region) : undefined))}</p>${r.block.source.solution ? `<p><a href="#${e(r.block.source.solution)}">See solution</a></p>` : ""}</aside>`,
    })),
  );
  reg.register(
    plugin("media", ["audio", "video"], ["audio", "video"], async (r) => {
      if (r.target === "book") return alternative(r);
      const s = r.block.source;
      const url = s.path
        ? await r.assets.copy(r.owner, String(s.path))
        : safeUrl(text(s.url, "media URL"));
      const tag = r.block.kind;
      return {
        html: `<${tag} controls preload="none" src="${e(url)}"></${tag}><p>${e(description(r))}</p>${s.transcript ? `<details><summary>Transcript</summary><p>${e(s.transcript)}</p></details>` : ""}`,
      };
    }),
  );
  for (const format of [
    "pdf",
    "google-docs-published",
    "google-slides-published",
  ])
    reg.register(
      plugin(
        format === "pdf" ? "pdf-native" : format,
        format === "google-slides-published" ? ["presentation"] : ["document"],
        [format],
        async (r) => {
          if (r.target === "book") return alternative(r);
          const s = r.block.source;
          if (Boolean(s.path) === Boolean(s.url))
            throw Error("Document requires exactly one path or URL");
          let url = s.path
            ? await r.assets.copy(r.owner, String(s.path))
            : safeUrl(mediaUrl(text(s.url, "document URL")));
          if (format !== "pdf") url = publicEmbed(format, url);
          const view = s.viewUrl ? safeUrl(String(s.viewUrl)) : url;
          return {
            html: activation(
              url,
              text(r.block.title, "document title"),
              format === "pdf" ? "PDF" : "Google",
              text(r.block.summary, "document summary"),
              view,
              Number(r.options.height ?? 540),
            ),
          };
        },
        z
          .object({ height: z.number().int().min(240).max(1000).optional() })
          .strict(),
      ),
    );
  reg.register(
    plugin(
      "pdf-js",
      ["document", "presentation"],
      ["pdf"],
      async (r) => {
        if (r.target === "book") return alternative(r);
        const s = r.block.source;
        if (Boolean(s.path) === Boolean(s.url))
          throw Error("Document requires exactly one path or URL");
        const title = text(r.block.title, "document title");
        const summary = text(r.block.summary, "document summary");
        let url: string,
          info: PdfCover | undefined,
          size = "";
        if (s.path) {
          const data = await r.assets.read(r.owner, String(s.path));
          url = await r.assets.emit(data, ".pdf");
          info = await pdfCover(data);
          size = ` · ${formatBytes(data.length)}`;
        } else url = safeUrl(mediaUrl(text(s.url, "document URL")));
        const ratio = info ? info.width / info.height : 1 / Math.SQRT2;
        const noun = String(
          r.options.noun ??
            (r.block.kind === "presentation" || ratio > 1.2 ? "slide" : "page"),
        );
        const count = info
          ? `${info.pages} ${noun}${info.pages === 1 ? "" : "s"}`
          : "";
        const cover = info
          ? `<img src="${await r.assets.emit(info.image, ".webp")}" alt="${e(`First ${noun} of ${title}`)}" width="${info.imageWidth}" height="${info.imageHeight}" loading="lazy" decoding="async">`
          : `<span class="pdf-cover-blank" aria-hidden="true"></span>`;
        return {
          html: `<section class="pdf-viewer" data-src="${e(url)}" data-noun="${e(noun)}" style="--pdf-ratio: ${ratio.toFixed(4)}"><div class="pdf-stage"><button type="button" class="pdf-cover" aria-label="${e(`View ${noun}s: ${title}${count ? ` (${count})` : ""}`)}">${cover}<span class="pdf-cover-action" aria-hidden="true"><span class="pdf-cover-play"><svg viewBox="0 0 24 24" focusable="false"><path d="M9 6.5v11l8.5-5.5z"/></svg></span><span class="pdf-cover-label">View ${e(noun)}s</span>${count ? `<span class="pdf-cover-count">${e(count)}</span>` : ""}</span></button></div><div class="pdf-caption"><span class="pdf-title">${e(title)}</span><span class="pdf-summary">${e(summary)}</span><a class="pdf-download" href="${e(url)}" download>Download PDF${e(size)}</a><span class="pdf-failed" role="alert" hidden>The viewer could not open this file. Use the download link to read it.</span></div></section>`,
        };
      },
      z.object({ noun: z.enum(["slide", "page"]).optional() }).strict(),
    ),
  );
  reg.register(
    plugin("gallery-link", ["gallery"], ["public-photo-album"], async (r) => {
      if (r.target === "book") return alternative(r);
      const s = r.block.source;
      const url = safeUrl(text(s.url, "album URL"));
      if (s.provider !== "icloud-shared-album")
        throw Error("Unregistered photo provider");
      const u = new URL(url);
      if (
        u.hostname !== "www.icloud.com" ||
        u.pathname !== "/sharedalbum/" ||
        !u.hash
      )
        throw Error("Use an iCloud public shared album, not an expiring link");
      return {
        html: `<section class="album"><h3>${e(r.block.title)}</h3><p>${e(r.block.summary)}</p><a href="${e(url)}">View album on iCloud Photos</a></section>`,
      };
    }),
  );
  reg.register(
    plugin(
      "simulation",
      ["simulation"],
      ["registered-simulation"],
      async (r) => {
        if (r.target === "book") return alternative(r);
        const s = r.block.source;
        if (!experiments[String(s.module)])
          throw Error("Unknown simulation module");
        const scenarios = z
          .record(
            z.string().regex(/^[a-z0-9-]+$/),
            z
              .object({
                label: z.string(),
                input: z.record(z.string(), z.number()),
              })
              .strict(),
          )
          .parse(s.scenarios ?? {});
        for (const scenario of Object.values(scenarios))
          validateExperiment(experiments[String(s.module)], scenario.input);
        const scenarioControls = Object.keys(scenarios).length
          ? `<label>Scenario <select data-action="scenario"><option value="">Choose a scenario</option>${Object.entries(
              scenarios,
            )
              .map(
                ([id, scenario]) =>
                  `<option value="${e(id)}">${e(scenario.label)}</option>`,
              )
              .join("")}</select></label>`
          : "";
        return {
          html: `<section class="experiment" data-experiment="${e(s.module)}" data-scenarios="${e(JSON.stringify(scenarios))}">${scenarioControls}<p>${e(description(r))}</p>${experiments[String(s.module)].fields.map((f) => `<label>${e(f.label)} <input name="${e(f.name)}" type="number" min="${f.min}" max="${f.max}" step="${f.step}" value="${f.initial}"></label>`).join("")}<div class="controls"><button data-action="run">Run</button><button data-action="stop">Stop</button><button data-action="reset">Reset</button><button data-action="capture">Save result</button></div><output aria-live="polite">${e(s.recordedResult ?? "Choose values and run the example.")}</output><div class="experiment-results"></div></section>`,
        };
      },
    ),
  );
  reg.register(
    plugin(
      "browser-model",
      ["model-experiment"],
      ["text-generation"],
      async (r) => {
        if (r.target === "book") return alternative(r);
        const s = r.block.source;
        // `model` is one id or a preference-ordered list of ids.
        const ids: unknown[] = Array.isArray(s.model) ? s.model : [s.model];
        if (
          s.locality !== "local" ||
          !ids.length ||
          !ids.every((id) =>
            modelManifest.models.some(
              (m) => m.id === id && m.runtime === (s.runtime ?? m.runtime),
            ),
          )
        )
          throw Error("Model requires a registered local runtime");
        const model = ids.map((id) => text(id, "model ID")).join(" ");
        return {
          html: `<section class="model-experiment" data-model="${e(model)}"><p>${e(description(r))}</p><p>Runs on your device using WebGPU. Model files download only when you choose to load them; your prompts stay in this browser.</p><p class="model-info"></p><button data-action="load-model">Check and load model</button><button data-action="cancel-model">Cancel / unload</button><button data-action="clear-model">Clear downloaded model</button><label>Prompt<textarea rows="3">${e(s.prompt ?? "Explain the idea in three sentences.")}</textarea></label><button data-action="generate">Generate</button><button data-action="stop-model">Stop</button><button data-action="reset-model">Reset conversation</button><button data-action="capture-model">Save result</button><output aria-live="polite">${e(s.recordedResult ?? "Load a model to try this example.")}</output></section>`,
        };
      },
    ),
  );
  return reg;
}
