import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";

const DIST_DIR = path.resolve("dist");
const INDEX_FILE = path.join(DIST_DIR, "index.html");
const SITE_URL = "https://crazyjack.nl";
const LOCALES = {
  en: {
    title: "Crazy Jack - Fxck Genres!",
    description: "Amsterdam all-round DJ.  Seamless, high-energy sets. Fxck Genres!",
  },
  nl: {
    title: "Crazy Jack | Allround dj uit Amsterdam",
    description: "Luister naar Crazy Jack, allround dj uit Amsterdam, en vraag een datum aan voor je feest of evenement.",
  },
};
const LANGUAGES = Object.keys(LOCALES);
const ALTERNATES = Object.fromEntries(
  [...LANGUAGES.map((lang) => [lang, `/${lang}/`]), ["x-default", "/"]],
);
const METADATA_BLOCK = /<!-- Page metadata -->[\s\S]*?<!-- End page metadata -->/;

if (!existsSync(INDEX_FILE)) {
  throw new Error("dist/index.html not found. Run `npm run build` before generating language pages.");
}

const html = readFileSync(INDEX_FILE, "utf8");

if (!METADATA_BLOCK.test(html)) {
  throw new Error("dist/index.html is missing the page metadata block.");
}

const absoluteUrl = (page) => new URL(page, SITE_URL).href;

const languageLinks = Object.entries(ALTERNATES).map(
  ([lang, page]) => `<link rel="alternate" hreflang="${lang}" href="${absoluteUrl(page)}" />`,
);

function renderPage(lang, page) {
  const { title, description } = LOCALES[lang];
  const indexing = page
    ? [`<link rel="canonical" href="${absoluteUrl(page)}" />`, ...languageLinks]
    : ['<meta name="robots" content="noindex" />'];
  const metadata = [
    "<!-- Page metadata -->",
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${description}" />`,
    ...indexing,
    "<!-- End page metadata -->",
  ].join("\n    ");

  return html
    .replace(/<html lang="[^"]*">/, `<html lang="${lang}">`)
    .replace(METADATA_BLOCK, metadata);
}

// Keep the root as the fallback URL for visitors without an explicit locale.
writeFileSync(INDEX_FILE, renderPage("en", ALTERNATES["x-default"]));

for (const lang of LANGUAGES) {
  const langDir = path.join(DIST_DIR, lang);
  mkdirSync(langDir, { recursive: true });
  writeFileSync(path.join(langDir, "index.html"), renderPage(lang, ALTERNATES[lang]));
}

// Keep the GitHub Pages client-side routing fallback out of search results.
writeFileSync(path.join(DIST_DIR, "404.html"), renderPage("en"));

const manifestPath = path.join(DIST_DIR, "i18n-manifest.json");
writeFileSync(manifestPath, JSON.stringify({ languages: LANGUAGES }, null, 2));

const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...Object.values(ALTERNATES).map((page) => `  <url><loc>${absoluteUrl(page)}</loc></url>`),
  "</urlset>",
  "",
].join("\n");

writeFileSync(path.join(DIST_DIR, "sitemap.xml"), sitemap);
