import { siteUrl } from "../../core/deployment.mjs";
import { siteConfig } from "../../core/config";
import { apps } from "../apps";
import { site } from "../data";

// A summary of the site for AI assistants (https://llmstxt.org), built from the
// published articles and the Apps & Games list.
export async function GET() {
  const config = await siteConfig();
  const link = (title: string, url: string, about: string) =>
    `- [${title}](${siteUrl(url, config.url)}): ${about}`;
  return new Response(
    `# Danilo Poccia

> ${config.title}. ${config.description}

## Writing

${site.articles.map((article) => link(article.title, article.url, article.summary)).join("\n")}

## Apps and games

${apps.map((app) => `- [${app.name}](${app.site}): ${app.summary}`).join("\n")}

## More

${[
  link("Writing", "/writing/", "all articles"),
  link("Earlier Work", "/archive/", "articles, talks and videos from before"),
  link("Apps & Games", "/apps/", "devices, prices and where to get each app"),
  link("About", "/about/", "who Danilo Poccia is"),
  link("For AI agents", "/agents/", "tools this site offers to browser agents"),
].join("\n")}
`,
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
}
