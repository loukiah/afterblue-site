// Eleventy config for afterblueweddings.com.
// Weddings live in src/weddings (one file each); texts, prices and settings in src/_data.
// Everything is edited through Pages CMS (see .pages.yml).

import { HtmlBasePlugin } from "@11ty/eleventy";
import fs from "node:fs";

// While previewing at loukiah.github.io/afterblue-site the paths need that prefix;
// once afterblueweddings.com points here, PATH_PREFIX is "/" (see .github/workflows/deploy.yml).
const PREFIX = process.env.PATH_PREFIX || "/";
const dims = JSON.parse(fs.readFileSync("src/_data/dims.json", "utf8"));

// Turns a photo path into the data a template needs: sizes, a small copy if one exists, portrait or not.
function photo(p) {
  if (!p) return null;
  const file = String(p).split("/").pop();
  const d = dims[file];
  const small = d && fs.existsSync("src/media/photos/" + file.replace(/\.jpg$/, "-s.jpg"));
  return {
    src: p,
    small: small ? p.replace(/\.jpg$/, "-s.jpg") : null,
    w: d ? d[0] : null,
    h: d ? d[1] : null,
    tall: d ? d[1] > d[0] : null,
  };
}

// Groups a story's photos into rows: two portraits side by side, everything else on its own.
function rows(list) {
  const ps = (list || []).map((x) => photo(typeof x === "string" ? x : x.image)).filter(Boolean);
  const out = [];
  for (let i = 0; i < ps.length; i++) {
    const a = ps[i], b = ps[i + 1];
    if (a.tall && b && b.tall) { out.push({ pair: [a, b] }); i++; }
    else out.push({ one: a });
  }
  return out;
}

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(HtmlBasePlugin);
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/media": "media" });
  eleventyConfig.addPassthroughCopy({ "src/robots.txt": "robots.txt" });
  eleventyConfig.addPassthroughCopy({ "src/.nojekyll": ".nojekyll" });
  if (fs.existsSync("src/CNAME")) eleventyConfig.addPassthroughCopy({ "src/CNAME": "CNAME" });

  eleventyConfig.addFilter("photo", photo);
  eleventyConfig.addFilter("rows", rows);
  eleventyConfig.addFilter("nextOf", (list, url) => {
    const i = list.findIndex((w) => w.url === url);
    return list.length > 1 && i > -1 ? list[(i + 1) % list.length] : null;
  });
  eleventyConfig.addFilter("bySlug", (list, slug, fallback = true) => list.find((w) => w.data.slug === slug) || (fallback ? list[0] : null) || null);
  eleventyConfig.addFilter("others", (list, url) => list.filter((w) => w.url !== url).slice(0, 3));
  eleventyConfig.addFilter("year", () => new Date().getFullYear());
  eleventyConfig.addFilter("isoDate", (d) => new Date(d).toISOString().slice(0, 10));

  eleventyConfig.addCollection("weddings", (api) =>
    api.getFilteredByGlob("src/weddings/*.md").filter((w) => w.data.published !== false).sort((a, b) => (a.data.order || 0) - (b.data.order || 0))
  );

  return {
    pathPrefix: PREFIX,
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    templateFormats: ["njk", "md"],
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}
