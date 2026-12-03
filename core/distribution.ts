import type { Definition } from "mdast";
import { asError } from "./errors";
import { mediaUrl } from "./media";
import { siteUrl } from "./deployment.mjs";
import fs from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { unified } from "unified";
import rehypeParse from "rehype-parse";
import rehypeRemark from "rehype-remark";
import remarkStringify from "remark-stringify";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import rehypeStringify from "rehype-stringify";
import { visit } from "unist-util-visit";
import { hash } from "./assets";
import {
  mediaPolicySchema,
  mediaProfiles,
  PortableAssets,
  portableRegistry,
  portableHtml,
  portableTables,
  type MediaProfiles,
  type MediaReview,
} from "./distribution-media";
import {
  allowed,
  articleUrl,
  standalone,
  readYaml,
  parser,
  type Piece,
  type Library,
} from "./model";
import { renderDocument } from "./render";
/** Opening line of every external copy: a direct link to the canonical original. */
function attribution(canonicalUrl: string) {
  return `*Originally published on [danilop.net](${canonicalUrl}).*`;
}

export const assignmentSchema = z
  .object({
    piece: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    destination: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    mode: z.enum(["full", "excerpt"]).default("full"),
    excerpt: z.string().optional(),
    creation: z.enum(["draft", "published", "manual"]).default("draft"),
    updates: z.enum(["review", "paused"]).default("review"),
    media: mediaPolicySchema.optional(),
    overrides: z
      .object({
        title: z.string().optional(),
        summary: z.string().optional(),
        tags: z.array(z.string()).optional(),
        series: z.string().optional(),
      })
      .strict()
      .default({}),
  })
  .strict();
export type Assignment = z.infer<typeof assignmentSchema>;
export type Payload = {
  title: string;
  body_markdown: string;
  canonical_url: string;
  description: string;
  tags: string[];
  series?: string;
  published: boolean;
};
type Remote = { id: number; url: string; payload: Payload };
export type Delivery = {
  sourceRevision: string;
  payloadHash: string;
  remote?: Remote;
  intent?: { hash: string; operation: "create" | "update"; startedAt: string };
  status: "pending" | "current" | "conflict" | "failed" | "manual" | "paused";
  lastVerifiedAt?: string;
  verification?: "api" | "author";
  error?: string;
  manualUrl?: string;
};
export interface Destination {
  id: string;
  capabilities: { create: boolean; update: boolean; read: boolean };
  read(id: number): Promise<Remote>;
  find(canonical: string): Promise<Remote[]>;
  create(payload: Payload): Promise<Remote>;
  update(id: number, payload: Payload): Promise<Remote>;
}
function normalizeRemote(input: unknown): Remote {
  const raw = z
    .object({
      id: z.number(),
      url: z.string(),
      title: z.string(),
      body_markdown: z.string().optional(),
      canonical_url: z.string(),
      description: z.string().optional(),
      tags: z.union([z.string(), z.array(z.string())]).optional(),
      tag_list: z.union([z.string(), z.array(z.string())]).optional(),
      series: z.string().optional(),
      published: z.boolean().optional(),
      published_at: z.string().nullable().optional(),
    })
    .parse(input);
  return {
    id: raw.id,
    url: raw.url,
    payload: {
      title: raw.title,
      body_markdown: raw.body_markdown ?? "",
      canonical_url: raw.canonical_url,
      description: raw.description ?? "",
      tags: [
        ...(Array.isArray(raw.tags)
          ? raw.tags
          : Array.isArray(raw.tag_list)
            ? raw.tag_list
            : []),
      ].sort(),
      ...(raw.series ? { series: raw.series } : {}),
      published: raw.published ?? Boolean(raw.published_at),
    },
  };
}
export function payloadHash(payload: Payload) {
  return hash(
    JSON.stringify({
      ...payload,
      body_markdown: payload.body_markdown.replace(/\r\n/g, "\n").trim(),
      tags: [...payload.tags].sort(),
    }),
  );
}
/** DEV accepts at most four tags of lowercase letters and digits. */
function destinationTags(tags: string[], profile: string) {
  const unique = [...new Set(tags)];
  if (profile !== "dev") return unique;
  if (unique.length > 4)
    throw Error("DEV supports four tags; specify destination overrides");
  const bad = unique.filter((t) => !/^[a-z0-9]{1,30}$/.test(t));
  if (bad.length)
    throw Error(
      `DEV tags must be lowercase letters and digits: ${bad.join(", ")}`,
    );
  return unique;
}
function validateExportSource(piece: Piece, previewDraft = false) {
  if (
    !allowed(piece, "standalone") &&
    !(
      previewDraft &&
      piece.status === "draft" &&
      piece.publication.surfaces.includes("standalone")
    )
  )
    throw Error("Only public standalone articles can be distributed");
  if (!piece.slug)
    throw Error("Set an article slug before exporting its canonical URL");
}
function prepareExportPiece(piece: Piece, a: Assignment) {
  const exportedPiece =
    a.mode === "excerpt"
      ? {
          ...piece,
          body: a.excerpt!,
          ast: parser().parse(a.excerpt),
        }
      : { ...piece, ast: structuredClone(piece.ast) };
  visit(exportedPiece.ast, (node) => {
    if (
      "url" in node &&
      typeof node.url === "string" &&
      node.url.startsWith("media:")
    )
      node.url = mediaUrl(node.url);
  });
  const definitions = new Map<string, Definition>();
  visit(exportedPiece.ast, "definition", (node) => {
    definitions.set(node.identifier, node);
  });
  visit(exportedPiece.ast, "imageReference", (node, index, parent) => {
    const definition = definitions.get(node.identifier);
    if (!definition) throw Error(`Missing image definition ${node.identifier}`);
    if (parent && index !== undefined)
      parent.children[index] = {
        type: "image",
        url: definition.url,
        title: definition.title,
        alt: node.alt,
        position: node.position,
      };
  });
  return exportedPiece;
}
export async function exportPublication(
  piece: Piece,
  lib: Library,
  a: Assignment,
  origin: string,
  options: {
    plugin?: string;
    assetsOut?: string;
    profiles?: MediaProfiles;
    previewDraft?: boolean;
  } = {},
) {
  validateExportSource(piece, options.previewDraft);
  const configured =
    options.plugin ??
    (await readYaml("publishing/destinations.yaml")).destinations[a.destination]
      ?.plugin;
  const profile = (options.profiles ?? mediaProfiles()).get(configured ?? "");
  const policy = mediaPolicySchema.parse(a.media ?? {});
  const review: MediaReview[] = [];
  const assets = new PortableAssets(policy, review, options.assetsOut);
  const assetUrls = new Map<string, string>();
  const canonical_url = siteUrl(articleUrl(piece), origin);
  let body: string;
  if (a.mode === "excerpt") {
    if (!a.excerpt) throw Error("Excerpt mode requires authored excerpt");
    if (policy.requiredEmbeds.length)
      throw Error("Required block embeds cannot be omitted by an excerpt");
  }
  {
    const exportedPiece = prepareExportPiece(piece, a);
    const doc = standalone(exportedPiece);
    const tokens = new Map<string, string>();
    const rendered = await renderDocument(
      doc,
      lib,
      await readYaml("publishing/renderers.yaml"),
      assets,
      portableRegistry(exportedPiece, profile, policy, review, tokens),
    );
    const html = await portableTables(rendered.html, profile, assets, review);
    for (const url of assets.emitted.keys())
      assetUrls.set(url, mediaUrl("media:" + url.slice(1)));
    body = String(
      await unified()
        .use(rehypeParse, { fragment: true })
        .use(rehypeRemark)
        .use(remarkGfm)
        .use(remarkStringify)
        .process(portableHtml(html, canonical_url, origin, review, assetUrls)),
    );
    for (const [token, markdown] of tokens)
      body = body.replaceAll(token, markdown);
    for (const id of policy.requiredEmbeds)
      if (
        !review.some(
          (item) =>
            item.block === id &&
            ["embed", "embed-review"].includes(item.action),
        )
      )
        throw Error(`Required embed ${id} is absent from the exported article`);
  }
  body = body.replace(
    /\]\(\/(?!\/)([^)]+)\)/g,
    (_, p) => `](${new URL("/" + p, origin).href})`,
  );
  body = `${attribution(canonical_url)}\n\n${body.trim()}\n`;
  const tags = destinationTags(a.overrides.tags ?? piece.tags, profile.id);
  const payload = {
    title: a.overrides.title ?? piece.title,
    description: a.overrides.summary ?? piece.summary,
    body_markdown: body,
    canonical_url,
    tags,
    series: a.overrides.series,
    published: !options.previewDraft && a.creation === "published",
  } satisfies Payload;
  return {
    payload,
    profile: profile.id,
    dependencies: assets.dependencies,
    assets: [...assets.emitted].map(([localUrl, value]) => ({
      ...value,
      name: path.basename(value.file),
      url: assetUrls.get(localUrl)!,
    })),
    review: review.map((item) => ({
      ...item,
      ...(item.url
        ? { url: assetUrls.get(item.url) ?? new URL(item.url, origin).href }
        : {}),
    })),
  };
}
/** An HTTP failure that proves the request was not applied, so a retry cannot duplicate it. */
class RejectedRequest extends Error {}
const DEV_TAG = /^[a-z0-9]{1,30}$/;
function checkStored(remote: Remote, payload: Payload) {
  const wanted = {
    title: payload.title,
    canonical_url: payload.canonical_url,
    tags: [...payload.tags].sort().join(","),
    published: payload.published,
  };
  const stored = {
    title: remote.payload.title,
    canonical_url: remote.payload.canonical_url,
    tags: [...remote.payload.tags].sort().join(","),
    published: remote.payload.published,
  };
  const wrong = (Object.keys(wanted) as (keyof typeof wanted)[]).filter(
    (k) => wanted[k] !== stored[k],
  );
  if (wrong.length)
    throw Error(
      `DEV stored different ${wrong.join(", ")} for article ${remote.id}`,
    );
  return remote;
}
/**
 * An unlisted page for Medium's "Import a story": the Medium copy as plain HTML,
 * so Medium fetches and re-hosts its PNG images itself. Search engines are told
 * not to index it. It has no canonical link: Medium's importer follows one and
 * would import the original page instead; set the story's canonical link to the
 * original in Medium after importing.
 */
export async function mediumImportPage(payload: Payload) {
  const body = String(
    await unified()
      .use(remarkParse)
      .use(remarkGfm)
      .use(remarkRehype)
      .use(rehypeStringify)
      .process(payload.body_markdown),
  )
    // Medium's importer collapses the newlines in a code block into spaces and
    // adds an empty code line after it. Its editor stores code line breaks as
    // <br>, so send them that way, without the trailing newline.
    .replace(
      /<pre><code[^>]*>([\s\S]*?)<\/code><\/pre>/g,
      (_, code: string) =>
        `<pre>${code.replace(/\n+$/, "").replace(/\n/g, "<br>")}</pre>`,
    )
    // Whitespace between blocks is dropped too. It did not stop Medium adding an
    // empty line after each heading, which still has to be deleted in Medium.
    .replace(
      /(<\/(?:h[1-6]|p|ul|ol|li|blockquote|pre|table|figure)>|<hr>)\s+(?=<)/g,
      "$1",
    );
  const text = (value: string) =>
    value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${text(payload.title)}</title>
<meta name="description" content="${text(payload.description)}">
<meta name="robots" content="noindex, nofollow">
</head>
<body>
<article>
<h1>${text(payload.title)}</h1>
${body}
</article>
</body>
</html>
`;
}
export function devAdapter(
  apiKey: string,
  account: string,
  request: typeof fetch = fetch,
): Destination {
  const send = async (method: string, route: string, body?: unknown) => {
    for (let attempt = 0; attempt < 3; attempt++) {
      const response = await request("https://dev.to/api" + route, {
        method,
        headers: {
          "api-key": apiKey,
          "Content-Type": "application/json",
          Accept: "application/vnd.forem.api-v1+json",
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(30000),
      });
      if (response.ok) return response.json();
      const status = response.status;
      if (
        method !== "POST" &&
        (status === 429 || status >= 500) &&
        attempt < 2
      ) {
        // DEV asks for up to 30 seconds between article updates.
        const seconds = Math.min(
          60,
          Number(response.headers.get("retry-after")) || 2 ** attempt,
        );
        await new Promise((r) => setTimeout(r, seconds * 1000));
        continue;
      }
      const reason = await response
        .json()
        .then((b: { error?: unknown }) => String(b?.error ?? "").slice(0, 300))
        .catch(() => "");
      const message = `DEV ${method} failed (${status})${reason ? ": " + reason : ""}`;
      throw status >= 400 && status < 500 && status !== 408 && status !== 429
        ? new RejectedRequest(message)
        : Error(message);
    }
    throw Error("DEV retries exhausted");
  };
  // Only the author's own inventory includes drafts: GET /articles/{id} serves
  // published articles only, so every read goes through /articles/me/all.
  const inventory = async () => {
    const all: Remote[] = [];
    for (let page = 1; page <= 100; page++) {
      const records = await send(
        "GET",
        `/articles/me/all?per_page=100&page=${page}`,
      );
      if (!Array.isArray(records)) throw Error("Invalid DEV inventory");
      for (const raw of records) {
        if (raw.user?.username && raw.user.username !== account)
          throw Error("Remote article belongs to another account");
        all.push(normalizeRemote(raw));
      }
      if (records.length < 100) return all;
    }
    throw Error("DEV inventory exceeded page limit");
  };
  const read = async (id: number) => {
    const found = (await inventory()).find((r) => r.id === id);
    if (!found) throw Error(`DEV article ${id} is not in this account`);
    return found;
  };
  const article = (payload: Payload) => {
    const bad = payload.tags.filter((t) => !DEV_TAG.test(t));
    if (bad.length)
      throw Error(
        `DEV tags must be lowercase letters and digits: ${bad.join(", ")}`,
      );
    return { article: { ...payload, tags: payload.tags } };
  };
  return {
    id: "dev",
    capabilities: { create: true, update: true, read: true },
    read,
    async find(canonical) {
      return (await inventory()).filter(
        (r) => r.payload.canonical_url === canonical,
      );
    },
    async create(payload) {
      const result = await send("POST", "/articles", article(payload));
      return checkStored(await read(result.id), payload);
    },
    async update(id, payload) {
      await send("PUT", "/articles/" + id, article(payload));
      return checkStored(await read(id), payload);
    },
  };
}
export const mediumAdapter: Destination = {
  id: "medium-assisted",
  capabilities: { create: false, update: false, read: false },
  async read() {
    throw Error("Medium requires manual verification");
  },
  async find() {
    return [];
  },
  async create() {
    throw Error("Use Medium import");
  },
  async update() {
    throw Error("Apply the reviewed revision in Medium");
  },
};
/** A definite rejection created nothing, so the next attempt may create again. */
function failedEntry(entry: Delivery, error: unknown): Delivery {
  const next: Delivery = { ...entry, status: "failed", error: String(error) };
  if (error instanceof RejectedRequest) delete next.intent;
  return next;
}
export async function syncCopy(
  adapter: Destination,
  payload: Payload,
  revision: string,
  previous: Delivery | undefined,
  save: (entry: Delivery) => Promise<void>,
  policy: Assignment,
  reviewed = false,
): Promise<Delivery> {
  let desired = payloadHash(payload);
  let entry: Delivery = previous ?? {
    sourceRevision: revision,
    payloadHash: "",
    status: "pending",
  };
  const persist = async (next: Delivery) => {
    entry = next;
    await save(entry);
    return entry;
  };
  if (policy.updates === "paused")
    return persist({ ...entry, status: "paused" });
  if (
    entry.status === "current" &&
    entry.verification === "author" &&
    entry.payloadHash === desired
  )
    return entry;
  if (
    !adapter.capabilities.create ||
    (!entry.remote && policy.creation === "manual")
  )
    return persist({
      ...entry,
      sourceRevision: revision,
      payloadHash: desired,
      status: "manual",
      verification: undefined,
    });
  if (entry.intent?.operation === "create" && !entry.remote) {
    const matches = await adapter.find(payload.canonical_url);
    if (matches.length === 1) {
      entry = { ...entry, remote: matches[0], intent: undefined };
      await persist(entry);
    } else
      return persist({
        ...entry,
        status: "conflict",
        error:
          "Uncertain creation: reconcile the remote post before another create attempt.",
      });
  }
  const reconciled = await reconcileRemote();
  if (reconciled) return reconciled;
  await persist({
    ...entry,
    status: "pending",
    intent: {
      hash: desired,
      operation: entry.remote ? "update" : "create",
      startedAt: new Date().toISOString(),
    },
  });
  try {
    const remote = entry.remote
      ? await adapter.update(entry.remote.id, payload)
      : await adapter.create(payload);
    return persist({
      sourceRevision: revision,
      payloadHash: desired,
      remote,
      status: "current",
      lastVerifiedAt: new Date().toISOString(),
      verification: "api",
    });
  } catch (error) {
    await persist(failedEntry(entry, error));
    throw error;
  }
  async function reconcileRemote(): Promise<Delivery | undefined> {
    if (entry.remote) {
      const observed = await adapter.read(entry.remote.id);
      payload = { ...payload, published: observed.payload.published };
      desired = payloadHash(payload);
      if (
        entry.intent?.operation === "update" &&
        payloadHash(observed.payload) === entry.intent.hash &&
        entry.intent.hash === desired
      )
        return persist({
          sourceRevision: revision,
          payloadHash: desired,
          remote: observed,
          status: "current",
          verification: "api",
          lastVerifiedAt: new Date().toISOString(),
        });
      if (payloadHash(observed.payload) !== payloadHash(entry.remote.payload))
        return persist({
          ...entry,
          status: "conflict",
          error: "Remote copy was edited. Review before overwriting.",
        });
      if (entry.payloadHash === desired && !entry.intent)
        return persist({
          ...entry,
          status: "current",
          lastVerifiedAt: new Date().toISOString(),
          verification: "api",
        });
      if (policy.updates === "review" && !reviewed)
        return persist({
          ...entry,
          status: "pending",
          error: "Revision awaits review.",
        });
      payload = { ...payload, published: observed.payload.published };
    } else {
      const existing = await adapter.find(payload.canonical_url);
      if (existing.length)
        return persist({
          ...entry,
          status: "conflict",
          error: "An existing remote copy requires an explicit mapping.",
        });
    }
  }
}
export async function withLedger<T>(
  root: string,
  run: (
    ledger: Record<string, Delivery>,
    save: () => Promise<void>,
  ) => Promise<T>,
) {
  await fs.mkdir(root, { recursive: true });
  const lock = path.join(root, "lock");
  let handle;
  try {
    handle = await fs.open(lock, "wx");
  } catch {
    throw Error(
      "Another delivery owns the ledger lock; inspect it before retrying.",
    );
  }
  try {
    await handle.writeFile(
      JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() }),
    );
    const file = path.join(root, "ledger.json");
    let ledger: Record<string, Delivery> = {};
    try {
      ledger = JSON.parse(await fs.readFile(file, "utf8"));
    } catch (caught) {
      const e = asError(caught);
      if (e.code !== "ENOENT") throw e;
    }
    return await run(ledger, async () => {
      await fs.writeFile(file + ".tmp", JSON.stringify(ledger, null, 2) + "\n");
      await fs.rename(file + ".tmp", file);
    });
  } finally {
    await handle.close();
    await fs.unlink(lock);
  }
}
export async function withRemoteLedger<T>(
  bucket: string,
  run: (
    ledger: Record<string, Delivery>,
    save: () => Promise<void>,
  ) => Promise<T>,
) {
  const { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } =
    await import("@aws-sdk/client-s3");
  const client = new S3Client({ region: "eu-west-1" });
  const prefix = "publication/distribution/";
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: prefix + "lock.json",
      IfNoneMatch: "*",
      Body: JSON.stringify({
        startedAt: new Date().toISOString(),
        revision: process.env.GITHUB_SHA ?? "local",
      }),
    }),
  );
  try {
    let ledger: Record<string, Delivery> = {},
      etag: string | undefined;
    try {
      const obj = await client.send(
        new GetObjectCommand({ Bucket: bucket, Key: prefix + "ledger.json" }),
      );
      ledger = JSON.parse(await obj.Body!.transformToString());
      etag = obj.ETag;
    } catch (caught) {
      const e = asError(caught);
      if (e.name !== "NoSuchKey") throw e;
    }
    return await run(ledger, async () => {
      const saved = await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: prefix + "ledger.json",
          Body: JSON.stringify(ledger),
          ContentType: "application/json",
          ...(etag ? { IfMatch: etag } : { IfNoneMatch: "*" }),
        }),
      );
      etag = saved.ETag;
    });
  } finally {
    await client.send(
      new DeleteObjectCommand({ Bucket: bucket, Key: prefix + "lock.json" }),
    );
  }
}
