import { test } from "node:test";
import assert from "node:assert/strict";
import {
  assignmentSchema,
  devAdapter,
  syncCopy,
  type Delivery,
  type Payload,
} from "../core/distribution";

const canonical = "https://www.danilop.net/writing/example/";
const payload = (): Payload => ({
  title: "Example",
  body_markdown: "*Originally published on [danilop.net](x).*\n\nBody\n",
  canonical_url: canonical,
  description: "Summary",
  tags: ["ai", "llm"],
  published: false,
});
const policy = assignmentSchema.parse({
  piece: "example",
  destination: "dev",
  creation: "draft",
  updates: "review",
});

/** A DEV double: drafts are listed only in /me/all, never at /articles/{id}. */
function dev(
  options: {
    store?: (a: Record<string, unknown>) => void;
    reject?: number;
  } = {},
) {
  const articles: Record<string, unknown>[] = [];
  const calls: string[] = [];
  const request = (async (input: string | URL, init: RequestInit = {}) => {
    const url = String(input),
      method = init.method ?? "GET";
    calls.push(`${method} ${url.replace("https://dev.to/api", "")}`);
    if (url.includes("/articles/me/all")) return Response.json(articles);
    if (method === "POST") {
      if (options.reject)
        return Response.json(
          { error: "Tag list exceeds the maximum of 4 tags" },
          { status: options.reject },
        );
      const sent = JSON.parse(String(init.body)).article;
      assert(Array.isArray(sent.tags), "tags are sent as an array");
      const stored = {
        ...sent,
        id: 7,
        url: "https://dev.to/danilop/example",
        // /me/all returns tag_list as an array and tags as a string.
        tag_list: sent.tags,
        tags: sent.tags.join(", "),
        user: { username: "danilop" },
      };
      options.store?.(stored);
      articles.push(stored);
      return Response.json({ id: 7 });
    }
    if (/\/articles\/\d+$/.test(url))
      return Response.json({ error: "not found" }, { status: 404 });
    throw Error("Unmocked " + url);
  }) as typeof fetch;
  return { adapter: devAdapter("key", "danilop", request), calls };
}

test("a DEV draft is created once, read back from the author's inventory and recorded as current", async () => {
  const { adapter, calls } = dev();
  let saved: Delivery | undefined;
  const entry = await syncCopy(
    adapter,
    payload(),
    "rev",
    undefined,
    async (e) => {
      saved = e;
    },
    policy,
    true,
  );
  assert.equal(entry.status, "current");
  assert.equal(entry.remote?.id, 7);
  assert.equal(entry.remote?.payload.published, false);
  assert.equal(saved?.intent, undefined);
  assert.equal(calls.filter((c) => c.startsWith("POST")).length, 1);
  assert(!calls.some((c) => /GET \/articles\/\d+$/.test(c)));
});

test("DEV storing different tags or canonical URL fails instead of reporting current", async () => {
  const { adapter } = dev({
    store: (a) => {
      a.tag_list = ["ai"];
      a.canonical_url = "https://dev.to/danilop/example";
    },
  });
  await assert.rejects(
    syncCopy(
      adapter,
      payload(),
      "rev",
      undefined,
      async () => {},
      policy,
      true,
    ),
    /DEV stored different canonical_url, tags for article 7/,
  );
});

test("a rejected create reports DEV's reason and clears the create intent", async () => {
  const { adapter } = dev({ reject: 422 });
  let saved: Delivery | undefined;
  await assert.rejects(
    syncCopy(
      adapter,
      payload(),
      "rev",
      undefined,
      async (e) => {
        saved = e;
      },
      policy,
      true,
    ),
    /DEV POST failed \(422\): Tag list exceeds the maximum of 4 tags/,
  );
  assert.equal(saved?.status, "failed");
  assert.equal(saved?.intent, undefined);
});

test("an ambiguous create failure keeps the intent so a retry reconciles first", async () => {
  const { adapter } = dev({ reject: 502 });
  let saved: Delivery | undefined;
  await assert.rejects(
    syncCopy(
      adapter,
      payload(),
      "rev",
      undefined,
      async (e) => {
        saved = e;
      },
      policy,
      true,
    ),
    /DEV POST failed \(502\)/,
  );
  assert.equal(saved?.intent?.operation, "create");
});

test("DEV tags must be lowercase letters and digits", async () => {
  const { adapter } = dev();
  await assert.rejects(
    adapter.create({ ...payload(), tags: ["open-source"] }),
    /lowercase letters and digits: open-source/,
  );
});
