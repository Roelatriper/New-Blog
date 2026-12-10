import { defineConfig } from "astro/config";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

const site = process.env.SITE_URL ?? "https://mikufans.cv";
const base = process.env.BASE_PATH ?? "/";
const faviconVersion = createHash("sha256")
  .update(readFileSync(new URL("./public/favicon.svg", import.meta.url)))
  .digest("hex")
  .slice(0, 8);

export default defineConfig({
  site,
  base,
  output: "static",
  trailingSlash: "always",
  vite: {
    define: {
      __FAVICON_VERSION__: JSON.stringify(faviconVersion),
    },
  },
  markdown: {
    remarkPlugins: [remarkMath],
    rehypePlugins: [rehypeKatex],
  },
});
