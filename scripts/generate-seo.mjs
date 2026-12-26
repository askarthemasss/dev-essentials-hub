import fs from "node:fs/promises";
import path from "node:path";
import { loadEnv } from "vite";

const root = process.cwd();
const distDir = path.join(root, "dist");
const fileEnv = loadEnv(process.env.NODE_ENV || "production", root, "");
const siteUrl = (
  process.env.VITE_SITE_URL ||
  fileEnv.VITE_SITE_URL ||
  "https://devtoolbox-hub.pages.dev"
).replace(/\/+$/, "");
const today = new Date().toISOString().slice(0, 10);

const source = await fs.readFile(path.join(root, "src/data/tools.ts"), "utf8");
const toolPattern =
  /\{\s*id:\s*"((?:\\.|[^"\\])*)",\s*name:\s*"((?:\\.|[^"\\])*)",\s*description:\s*"((?:\\.|[^"\\])*)",[\s\S]*?category:\s*"((?:\\.|[^"\\])*)"/g;

const decode = (value) => JSON.parse(`"${value}"`);
const tools = [...source.matchAll(toolPattern)].map((match) => ({
  id: decode(match[1]),
  name: decode(match[2]),
  description: decode(match[3]),
  category: decode(match[4]),
}));

if (tools.length === 0) {
  throw new Error("SEO generation could not find any tools in src/data/tools.ts");
}

const escapeHtml = (value) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const replaceMeta = (html, attribute, key, value) =>
  html.replace(
    new RegExp(`<meta ${attribute}="${key}" content="[^"]*"\\s*\\/?>`),
    `<meta ${attribute}="${key}" content="${escapeHtml(value)}" />`
  );

function withMetadata(html, { title, description, url, jsonLd }) {
  let output = html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`)
    .replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${url}" />`)
    .replace(
      /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
      `<script type="application/ld+json">${JSON.stringify(jsonLd, null, 2)}</script>`
    );

  output = replaceMeta(output, "name", "description", description);
  output = replaceMeta(output, "property", "og:title", title);
  output = replaceMeta(output, "property", "og:description", description);
  output = replaceMeta(output, "property", "og:url", url);
  output = replaceMeta(output, "property", "og:image", `${siteUrl}/og-image.png`);
  output = replaceMeta(output, "name", "twitter:title", title);
  output = replaceMeta(output, "name", "twitter:description", description);
  output = replaceMeta(output, "name", "twitter:image", `${siteUrl}/og-image.png`);
  return output;
}

const baseHtml = await fs.readFile(path.join(distDir, "index.html"), "utf8");

const homeTitle = "AIToolbox — Local Developer Tools & AI Agent Utilities";
const homeDescription = `${tools.length} browser-based developer tools and a local MCP workbench for AI agents. Format, validate, convert and inspect data without a hosted upload endpoint.`;
const homeJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "AIToolbox",
  url: `${siteUrl}/`,
  description: homeDescription,
  applicationCategory: "DeveloperApplication",
  operatingSystem: "Any",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  featureList:
    "JSON Formatter, Base64 Encoder, UUID Generator, Regex Tester, Color Contrast Checker, JWT Decoder, JSON Diff, Docker Compose Generator, Nginx Config Generator, JSON to TypeScript",
};

const homeHtml = withMetadata(baseHtml, {
  title: homeTitle,
  description: homeDescription,
  url: `${siteUrl}/`,
  jsonLd: homeJsonLd,
});
await fs.writeFile(path.join(distDir, "index.html"), homeHtml);

async function writeStaticRoute(route, html) {
  const routeDir = path.join(distDir, route);
  await fs.mkdir(routeDir, { recursive: true });
  await fs.writeFile(path.join(routeDir, "index.html"), html);
  // Extensionless hosts that map /route -> route.html also get a copy.
  await fs.writeFile(path.join(distDir, `${route}.html`), html);
}

const agentTitle = "Agent Hub — Local MCP Tools & Resources — AIToolbox";
const agentDescription = "Connect an AI agent to deterministic tools and discover the AIToolbox browser, resource, skill and security catalogs through a local Model Context Protocol server.";
await writeStaticRoute("agents", withMetadata(homeHtml, {
  title: agentTitle, description: agentDescription, url: `${siteUrl}/agents`,
  jsonLd: { "@context": "https://schema.org", "@type": "CollectionPage", name: agentTitle, url: `${siteUrl}/agents`, description: agentDescription, isPartOf: { "@type": "WebApplication", name: "AIToolbox", url: `${siteUrl}/` } },
}));

const toolsTitle = `All ${tools.length} Developer Tools — AIToolbox`;
const toolsDescription = `Browse all ${tools.length} browser-based developer tools by category. Formatters, encoders, generators, converters and more — every tool runs locally in your browser.`;
await writeStaticRoute(
  "tools",
  withMetadata(homeHtml, {
    title: toolsTitle,
    description: toolsDescription,
    url: `${siteUrl}/tools`,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: toolsTitle,
      url: `${siteUrl}/tools`,
      description: toolsDescription,
      isPartOf: { "@type": "WebApplication", name: "AIToolbox", url: `${siteUrl}/` },
    },
  })
);

const resourcesTitle = "Developer Resources — AIToolbox";
const resourcesDescription =
  "A curated directory of best-in-class external developer tools: GitHub repo tools, IDEs, AI builders, design, API, performance, security, deployment and docs.";
await writeStaticRoute(
  "resources",
  withMetadata(homeHtml, {
    title: resourcesTitle,
    description: resourcesDescription,
    url: `${siteUrl}/resources`,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: resourcesTitle,
      url: `${siteUrl}/resources`,
      description: resourcesDescription,
      isPartOf: { "@type": "WebApplication", name: "AIToolbox", url: `${siteUrl}/` },
    },
  })
);

const skillsTitle = "Agent Skills — AIToolbox";
const skillsDescription =
  "Popular agent skills from official publishers only, with exact GitHub URLs and install commands: security, agent workflow, design, testing, backend, cloud, AI and MCP skills.";
await writeStaticRoute(
  "skills",
  withMetadata(homeHtml, {
    title: skillsTitle,
    description: skillsDescription,
    url: `${siteUrl}/skills`,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: skillsTitle,
      url: `${siteUrl}/skills`,
      description: skillsDescription,
      isPartOf: { "@type": "WebApplication", name: "AIToolbox", url: `${siteUrl}/` },
    },
  })
);

const securityTitle = "Security Tools — AIToolbox";
const securityDescription =
  "Secure your repo in two minutes with gh secure, plus 20 official security tools: secret scanning, code scanning, dependencies, containers, web testing and AI agent security.";
await writeStaticRoute(
  "security",
  withMetadata(homeHtml, {
    title: securityTitle,
    description: securityDescription,
    url: `${siteUrl}/security`,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: securityTitle,
      url: `${siteUrl}/security`,
      description: securityDescription,
      isPartOf: { "@type": "WebApplication", name: "AIToolbox", url: `${siteUrl}/` },
    },
  })
);

const socialTitle = "Social Data — Reddit, TikTok, YouTube — AIToolbox";
const socialDescription =
  "Search Reddit, TikTok and YouTube, read comments and transcripts, and check creator profiles through Monid's Free Social API: 17 free endpoints, 50 calls/hour, 200/day, plus MCP tools.";
await writeStaticRoute(
  "social",
  withMetadata(homeHtml, {
    title: socialTitle,
    description: socialDescription,
    url: `${siteUrl}/social`,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: socialTitle,
      url: `${siteUrl}/social`,
      description: socialDescription,
      isPartOf: { "@type": "WebApplication", name: "AIToolbox", url: `${siteUrl}/` },
    },
  })
);

const usageTitle = "How to Use AIToolbox — Shortcuts, Privacy and Tips";
const usageDescription = `Find tools, work with inputs and outputs, keep favorites, learn keyboard shortcuts and understand what stays in your browser across ${tools.length} developer tools.`;
await writeStaticRoute(
  "usage",
  withMetadata(homeHtml, {
    title: usageTitle,
    description: usageDescription,
    url: `${siteUrl}/usage`,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "TechArticle",
      headline: "How to Use AIToolbox",
      url: `${siteUrl}/usage`,
      description: usageDescription,
      isPartOf: { "@type": "WebApplication", name: "AIToolbox", url: `${siteUrl}/` },
    },
  })
);

await fs.mkdir(path.join(distDir, "tool"), { recursive: true });

for (const tool of tools) {
  const url = `${siteUrl}/tool/${tool.id}`;
  const title = `${tool.name} — AIToolbox`;
  const description = `${tool.description}. Free browser-based developer tool that runs locally without uploads.`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: title,
    url,
    description,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Any",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };
  const html = withMetadata(homeHtml, { title, description, url, jsonLd });
  const toolDir = path.join(distDir, "tool", tool.id);
  await fs.mkdir(toolDir, { recursive: true });
  await fs.writeFile(path.join(toolDir, "index.html"), html);
  // Also write the extensionless variant for hosts that map /tool/id -> id.html.
  await fs.writeFile(path.join(distDir, "tool", `${tool.id}.html`), html);
}

const urls = [
  `<url><loc>${siteUrl}/</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>`,
  `<url><loc>${siteUrl}/agents</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>`,
  `<url><loc>${siteUrl}/tools</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>`,
  `<url><loc>${siteUrl}/skills</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>`,
  `<url><loc>${siteUrl}/social</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>`,
  `<url><loc>${siteUrl}/security</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>`,
  `<url><loc>${siteUrl}/resources</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>`,
  `<url><loc>${siteUrl}/usage</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.5</priority></url>`,
  ...tools.map(
    (tool) =>
      `<url><loc>${siteUrl}/tool/${tool.id}</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>`
  ),
];

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join(
  "\n"
)}\n</urlset>\n`;
await fs.writeFile(path.join(distDir, "sitemap.xml"), sitemap);

const robots = `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`;
await fs.writeFile(path.join(distDir, "robots.txt"), robots);

// SPA hosts that use 404.html (GitHub Pages, Netlify) get a working 404 page.
const notFoundHtml = withMetadata(homeHtml, {
  title: "Page not found — AIToolbox",
  description: `The page you requested does not exist. Browse ${tools.length} free browser-based developer tools.`,
  url: `${siteUrl}/404`,
  jsonLd: {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Page not found — AIToolbox",
    url: `${siteUrl}/404`,
  },
});
await fs.writeFile(path.join(distDir, "404.html"), notFoundHtml);

console.log(
  `SEO: generated metadata for ${tools.length} tools, /agents, /tools, /resources, /skills, /security, /social, /usage, sitemap.xml, robots.txt and 404.html`
);
