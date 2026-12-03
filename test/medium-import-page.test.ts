import { test } from "node:test";
import assert from "node:assert/strict";
import { mediumImportPage } from "../core/distribution";

const page = (body_markdown: string) =>
  mediumImportPage({
    title: "Example",
    body_markdown,
    canonical_url: "https://www.danilop.net/writing/example/",
    description: "Summary",
    tags: [],
    published: false,
  });

test("the Medium import page keeps code line breaks as <br> without a trailing empty line", async () => {
  const html = await page(
    "Text\n\n```sh\nmtplx serve \\\n  --port 8001\n\nnext <cmd>\n```\n\n## Next\n\nMore",
  );
  assert.match(
    html,
    /<pre>mtplx serve \\<br> {2}--port 8001<br><br>next &#x3C;cmd><\/pre>/,
  );
  assert.doesNotMatch(html, /<code>|<br><\/pre>/);
  assert.match(html, /<\/pre><h2>Next<\/h2><p>More<\/p>/);
  assert.doesNotMatch(html, /rel="canonical"/);
});
