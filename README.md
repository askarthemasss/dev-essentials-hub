<div align="center">

# DevToolbox

**129 browser-based developer utilities in one fast, private, terminal-themed workspace.**

JSON, YAML, Base64, JWTs, regex, colors, CSS, cron, subnets, hashes and more. Everything runs locally in your browser — no uploads, no accounts, no telemetry.

[![CI](https://github.com/askarthemasss/devtoolbox/actions/workflows/ci.yml/badge.svg)](https://github.com/askarthemasss/devtoolbox/actions/workflows/ci.yml)
[![Live site](https://img.shields.io/badge/live-devtoolbox--hub.pages.dev-3ECF8E?style=flat)](https://devtoolbox-hub.pages.dev)
[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)
[![Node](https://img.shields.io/badge/node-%E2%89%A522.12-339933?logo=node.js&logoColor=white)](.nvmrc)

[**Open the app**](https://devtoolbox-hub.pages.dev) · [Report a bug](https://github.com/askarthemasss/devtoolbox/issues/new?template=bug_report.yml) · [Request a tool](https://github.com/askarthemasss/devtoolbox/issues/new?template=feature_request.yml)

<img src="public/og-image.png" alt="DevToolbox — 129 free online developer tools" width="100%" />

</div>

## Screenshots

<img src="docs/screenshots/home.png" alt="DevToolbox home page with search, category filters and the full tool grid" width="100%" />

<table>
  <tr>
    <td width="68%">
      <img src="docs/screenshots/css-gradient.png" alt="CSS Gradient Generator with live preview and CSS output" width="100%" />
    </td>
    <td width="32%">
      <img src="docs/screenshots/mobile.png" alt="DevToolbox on a narrow mobile viewport" width="100%" />
    </td>
  </tr>
  <tr>
    <td align="center"><sub>Live previews and copy-ready output, like this CSS gradient builder</sub></td>
    <td align="center"><sub>Dense, responsive layout that works on mobile</sub></td>
  </tr>
</table>

## Highlights

- **129 tools across 12 categories** — encoding, formatting, conversion, generation, CSS, security, networking, math and reference.
- **Five clear surfaces** — a searchable homepage, a filterable directory, a usage guide, focused tool pages with notes and related tools, a Resources page, a Skills page, and a Security page.
- **Curated external resources** — [/resources](https://devtoolbox-hub.pages.dev/resources) lists 92 best-in-class external tools across 16 categories (GitHub, IDEs, AI development platforms, personal AI agents, free AI APIs, design, API, performance, security, deployment and docs), plus a generator that turns one pasted GitHub repo URL into diagram, wiki, editor, run and AI links for that repo. These are external links, counted separately from the 129 built-in tools. The homepage separately surfaces 7 seasonal 2026 Dev Wrapped links at the top until 31 January 2027, then hides them automatically; they are not part of the Resources directory count.
- **Agent skills directory** — [/skills](https://devtoolbox-hub.pages.dev/skills) lists 33 popular agent skills across 8 categories (security, agent workflow, design, testing, backend, cloud, AI/media, mobile/MCP/docs) from official publishers or proven authors only. Every card links the exact GitHub URL (skill folder where one exists) with a copyable install command pinned to it, plus a safety note: fake skills copy popular names to spread malware, so verify the publisher and read the SKILL.md and scripts before installing. Counted separately from the 129 built-in tools and the Resources directory.
- **Security directory** — [/security](https://devtoolbox-hub.pages.dev/security) lists 20 official or best-in-class security tools across 7 categories (repo & CI, secrets, code scanning, dependencies, containers, web, AI/agent), led by gh secure from GitHub Security Lab with copyable commands and a repo security checklist saved in your browser. Counted separately from the 129 built-in tools, Resources and Skills.
- **Instant search** — filter the directory by name, description or category, or press <kbd>⌘</kbd>+<kbd>K</kbd> (<kbd>Ctrl</kbd>+<kbd>K</kbd>) to jump to any tool from any page. Search, category and favourites views are URL-backed.
- **Personal shortcuts** — favorites, recently used tools and most-used tools are stored locally.
- **Live previews** — gradients, shadows, flexbox, grids, clip paths, color palettes and more update as you type.
- **Private by design** — files, tokens, passwords and text never leave the page. There is no backend and no analytics.
- **Shareable, crawlable pages** — every tool has its own URL, static HTML metadata, canonical link, Open Graph tags and JSON-LD.
- **Fast by default** — the catalogue is static and every tool component is lazy-loaded on navigation.
- **Accessible UI** — labelled controls, keyboard navigation, visible focus states and responsive layouts.
- **Easy to extend** — add a catalogue entry plus one component file; the registry discovers it automatically.

## Tech stack

| Layer | Technology |
| --- | --- |
| UI | [React 18](https://react.dev) + [TypeScript 5](https://www.typescriptlang.org) |
| Build | [Vite 8](https://vite.dev) with Rolldown |
| Styling | [Tailwind CSS 3](https://tailwindcss.com) + CSS variables |
| Components | [shadcn/ui](https://ui.shadcn.com) + [Radix UI](https://www.radix-ui.com) primitives |
| Icons | [Lucide](https://lucide.dev) |
| Routing | [React Router 7](https://reactrouter.com) |
| Editors & data | `marked`, `turndown`, `yaml`, `papaparse`, `sql-formatter`, `dompurify`, `qrcode` |
| Testing | [Vitest 5](https://vitest.dev) + Testing Library (jsdom) + [Playwright](https://playwright.dev) browser E2E with axe accessibility checks |
| Quality | ESLint 9 + TypeScript strict mode |
| CI/CD | GitHub Actions + Cloudflare Pages (Vercel alias) |
| Fonts | Inter + JetBrains Mono |

No state-management library, database or API server — just React, local storage and browser APIs.

## Quick start

Requirements: **Node.js 22.12+** (Node 22 LTS, pinned in `.nvmrc`) and npm.

```sh
git clone https://github.com/askarthemasss/devtoolbox.git
cd devtoolbox
nvm use          # optional, uses Node 22
npm ci
npm run dev
```

Open [http://localhost:8080](http://localhost:8080).

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server on port 8080 |
| `npm run build` | Build the SPA, then generate per-tool SEO pages, sitemap, robots.txt and 404.html |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Type-check the app |
| `npm test` | Run the Vitest suite once |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run test:e2e` | Build the app and run the Playwright browser suite |
| `npm run test:e2e:ui` | Build the app and open Playwright's interactive UI |
| `npm run typecheck:e2e` | Type-check the Playwright config and tests |

## Project structure

```text
src/
├── data/
│   ├── tools.ts              # catalogue: id, name, description, category, icon
│   └── toolRegistry.ts       # discovers tool components via import.meta.glob
├── components/
│   ├── tools/                # one lazy-loaded component per tool
│   ├── ui/                   # shadcn/ui primitives
│   ├── ToolCard.tsx
│   ├── ToolLayout.tsx
│   ├── SiteHeader.tsx
│   ├── SiteFooter.tsx
│   └── CommandPalette.tsx
├── hooks/                    # SEO, favorites, recents, most-used
├── lib/                      # pure logic + unit tests
└── pages/                    # home, directory, usage guide, tool page, 404
e2e/                          # Playwright route and interaction tests
scripts/generate-seo.mjs      # static metadata, sitemap, robots.txt, 404.html
docs/screenshots/             # README screenshots
```

### Adding a tool

1. Add an entry to `src/data/tools.ts` with a unique `id`, `name`, `description`, `category` and Lucide `icon`.
2. Create `src/components/tools/<Name>Tool.tsx` exporting a default component. The filename is derived from the tool `id` by `src/data/toolRegistry.ts`.
3. Put non-trivial logic in `src/lib/` and add a Vitest test next to it.
4. Run `npm run typecheck`, `npm run typecheck:e2e`, `npm run lint`, `npm test` and `npm run build`. Add a Playwright check for new interactions and run `npm run test:e2e`.

Tool components only render their controls and output. `src/pages/ToolPage.tsx` wraps every component in `ToolLayout` and handles the title, description, lazy loading and SEO.

## All 129 tools

<details>
<summary><strong>Expand the full catalogue</strong></summary>

### Generators (21)

- [UUID Generator](https://devtoolbox-hub.pages.dev/tool/uuid-generator) — Generate random UUIDs (v4)
- [Password Generator](https://devtoolbox-hub.pages.dev/tool/password-generator) — Generate secure passwords
- [Lorem Ipsum Generator](https://devtoolbox-hub.pages.dev/tool/lorem-ipsum) — Generate placeholder text
- [Random Number Generator](https://devtoolbox-hub.pages.dev/tool/random-number) — Generate random numbers in range
- [Hash Generator](https://devtoolbox-hub.pages.dev/tool/hash-generator) — Generate SHA-1, SHA-256, SHA-384 and SHA-512 hashes
- [QR Code Generator](https://devtoolbox-hub.pages.dev/tool/qr-code) — Create QR codes from text/URLs
- [Slug Generator](https://devtoolbox-hub.pages.dev/tool/slug-generator) — Convert text to URL-friendly slugs
- [Color Palette Generator](https://devtoolbox-hub.pages.dev/tool/color-palette) — Generate color palettes
- [Regex Generator](https://devtoolbox-hub.pages.dev/tool/regex-generator) — Build regular expressions
- [Cron Expression Generator](https://devtoolbox-hub.pages.dev/tool/cron-generator) — Build cron schedule expressions
- [Fake Data Generator](https://devtoolbox-hub.pages.dev/tool/fake-data) — Generate fake names, emails, etc.
- [Timestamp Generator](https://devtoolbox-hub.pages.dev/tool/timestamp-generator) — Generate timestamps in formats
- [JSON Schema Generator](https://devtoolbox-hub.pages.dev/tool/json-schema) — Generate JSON Schema from JSON data
- [.gitignore Generator](https://devtoolbox-hub.pages.dev/tool/gitignore-gen) — Generate .gitignore for any stack
- [Markdown Table Generator](https://devtoolbox-hub.pages.dev/tool/md-table) — Create markdown tables visually
- [Docker Compose Generator](https://devtoolbox-hub.pages.dev/tool/docker-compose) — Generate docker-compose.yml files
- [Nginx Config Generator](https://devtoolbox-hub.pages.dev/tool/nginx-config) — Generate Nginx server configurations
- [.env File Generator](https://devtoolbox-hub.pages.dev/tool/env-generator) — Generate .env files from templates
- [GraphQL Schema Builder](https://devtoolbox-hub.pages.dev/tool/graphql-schema) — Build GraphQL schemas visually
- [API Mock Generator](https://devtoolbox-hub.pages.dev/tool/api-mock) — Generate mock API responses from schemas
- [Dockerfile Generator](https://devtoolbox-hub.pages.dev/tool/dockerfile-gen) — Generate Dockerfiles for any stack

### Converters (18)

- [JSON ↔ YAML](https://devtoolbox-hub.pages.dev/tool/json-yaml) — Convert between JSON and YAML
- [JSON ↔ CSV](https://devtoolbox-hub.pages.dev/tool/json-csv) — Convert between JSON and CSV
- [JSON ↔ XML](https://devtoolbox-hub.pages.dev/tool/json-xml) — Convert between JSON and XML
- [Hex ↔ RGB Color](https://devtoolbox-hub.pages.dev/tool/hex-rgb) — Convert hex colors to RGB and back
- [Unix Timestamp ↔ Date](https://devtoolbox-hub.pages.dev/tool/unix-timestamp) — Convert Unix timestamps to dates and back
- [Number Base Converter](https://devtoolbox-hub.pages.dev/tool/number-base) — Convert between binary, octal, decimal, hex
- [Markdown ↔ HTML](https://devtoolbox-hub.pages.dev/tool/markdown-html) — Convert Markdown to HTML and back
- [PX ↔ REM Converter](https://devtoolbox-hub.pages.dev/tool/px-rem) — Convert between pixels and rem units
- [Temperature Converter](https://devtoolbox-hub.pages.dev/tool/temperature) — Convert between °C, °F, K
- [Length/Weight/Volume](https://devtoolbox-hub.pages.dev/tool/length-weight) — Convert measurement units
- [Case Converter](https://devtoolbox-hub.pages.dev/tool/case-converter) — Convert camelCase, snake_case, kebab-case
- [Roman Numeral Converter](https://devtoolbox-hub.pages.dev/tool/roman-numeral) — Convert to/from Roman numerals
- [Binary ↔ Text](https://devtoolbox-hub.pages.dev/tool/binary-text) — Convert binary to text and back
- [Octal ↔ Decimal](https://devtoolbox-hub.pages.dev/tool/octal-decimal) — Convert between octal and decimal
- [Angle Converter](https://devtoolbox-hub.pages.dev/tool/angle-converter) — Convert degrees, radians, gradians
- [JSON Diff](https://devtoolbox-hub.pages.dev/tool/json-diff) — Compare two JSON objects visually
- [JSON to TypeScript](https://devtoolbox-hub.pages.dev/tool/json-to-ts) — Convert JSON to TypeScript interfaces
- [TOML ↔ INI Converter](https://devtoolbox-hub.pages.dev/tool/toml-ini) — Convert between TOML and INI formats

### Formatters (13)

- [JSON Formatter](https://devtoolbox-hub.pages.dev/tool/json-formatter) — Format and validate JSON data
- [XML Formatter](https://devtoolbox-hub.pages.dev/tool/xml-formatter) — Pretty-print XML documents
- [SQL Formatter](https://devtoolbox-hub.pages.dev/tool/sql-formatter) — Format SQL queries
- [CSS Beautifier](https://devtoolbox-hub.pages.dev/tool/css-beautifier) — Beautify CSS stylesheets
- [HTML Beautifier](https://devtoolbox-hub.pages.dev/tool/html-beautifier) — Format HTML markup
- [JavaScript Beautifier](https://devtoolbox-hub.pages.dev/tool/js-beautifier) — Beautify JavaScript code
- [YAML Formatter](https://devtoolbox-hub.pages.dev/tool/yaml-formatter) — Format YAML documents
- [TOML Formatter](https://devtoolbox-hub.pages.dev/tool/toml-formatter) — Format TOML config files
- [Markdown Preview](https://devtoolbox-hub.pages.dev/tool/markdown-preview) — Preview Markdown as HTML
- [CSV Viewer](https://devtoolbox-hub.pages.dev/tool/csv-viewer) — View CSV data in a table
- [JavaScript Minifier](https://devtoolbox-hub.pages.dev/tool/js-minifier) — Minify JavaScript code
- [HTML Minifier](https://devtoolbox-hub.pages.dev/tool/html-minifier) — Minify HTML markup
- [YAML Validator](https://devtoolbox-hub.pages.dev/tool/yaml-validator) — Validate YAML syntax with error details

### Encoders/Decoders (12)

- [Base64 Encode/Decode](https://devtoolbox-hub.pages.dev/tool/base64) — Encode or decode Base64 strings
- [URL Encode/Decode](https://devtoolbox-hub.pages.dev/tool/url-encode) — Encode or decode URL components
- [HTML Entity Encode/Decode](https://devtoolbox-hub.pages.dev/tool/html-entity) — Convert HTML entities
- [JWT Decoder](https://devtoolbox-hub.pages.dev/tool/jwt-decoder) — Decode and inspect JWT tokens
- [Unicode Escape/Unescape](https://devtoolbox-hub.pages.dev/tool/unicode-escape) — Escape or unescape Unicode characters
- [Hex Encode/Decode](https://devtoolbox-hub.pages.dev/tool/hex-encode) — Convert text to/from hexadecimal
- [ROT13 Encoder](https://devtoolbox-hub.pages.dev/tool/rot13) — Apply ROT13 cipher to text
- [Morse Code Translator](https://devtoolbox-hub.pages.dev/tool/morse-code) — Translate text to/from Morse code
- [Punycode Converter](https://devtoolbox-hub.pages.dev/tool/punycode) — Convert international domain names
- [Base32 Encode/Decode](https://devtoolbox-hub.pages.dev/tool/base32) — Encode or decode Base32 strings
- [Hex Dump Viewer](https://devtoolbox-hub.pages.dev/tool/hex-dump) — View text as hex dump output
- [Base58 Encode/Decode](https://devtoolbox-hub.pages.dev/tool/base58) — Encode or decode Base58 strings (Bitcoin)

### Text Tools (12)

- [Word Counter](https://devtoolbox-hub.pages.dev/tool/word-counter) — Count words, characters, sentences
- [Character Counter](https://devtoolbox-hub.pages.dev/tool/char-counter) — Count characters with/without spaces
- [Line Counter](https://devtoolbox-hub.pages.dev/tool/line-counter) — Count lines in text
- [Text Diff](https://devtoolbox-hub.pages.dev/tool/text-diff) — Compare two texts and show differences
- [Find & Replace](https://devtoolbox-hub.pages.dev/tool/find-replace) — Find and replace text patterns
- [Sort Lines](https://devtoolbox-hub.pages.dev/tool/sort-lines) — Sort lines alphabetically or numerically
- [Remove Duplicates](https://devtoolbox-hub.pages.dev/tool/remove-duplicates) — Remove duplicate lines from text
- [Reverse Text](https://devtoolbox-hub.pages.dev/tool/reverse-text) — Reverse characters or lines
- [Text to ASCII Art](https://devtoolbox-hub.pages.dev/tool/ascii-art) — Convert text into ASCII art
- [String Escape/Unescape](https://devtoolbox-hub.pages.dev/tool/string-escape) — Escape special characters in strings
- [Whitespace Remover](https://devtoolbox-hub.pages.dev/tool/whitespace-remover) — Remove extra whitespace
- [Text Case Changer](https://devtoolbox-hub.pages.dev/tool/text-case-changer) — Change text to upper, lower, title case

### CSS Tools (11)

- [CSS Gradient Generator](https://devtoolbox-hub.pages.dev/tool/css-gradient) — Create CSS gradient backgrounds
- [Box Shadow Generator](https://devtoolbox-hub.pages.dev/tool/box-shadow) — Generate CSS box-shadow values
- [Border Radius Preview](https://devtoolbox-hub.pages.dev/tool/border-radius) — Preview border-radius values
- [Flexbox Playground](https://devtoolbox-hub.pages.dev/tool/flexbox-playground) — Interactive flexbox layout builder
- [Grid Generator](https://devtoolbox-hub.pages.dev/tool/grid-generator) — Generate CSS grid layouts
- [CSS Minifier](https://devtoolbox-hub.pages.dev/tool/css-minifier) — Minify CSS stylesheets
- [CSS Units Converter](https://devtoolbox-hub.pages.dev/tool/css-units) — Convert between CSS units
- [CSS Specificity Calculator](https://devtoolbox-hub.pages.dev/tool/css-specificity) — Calculate CSS selector specificity
- [Color Contrast Checker](https://devtoolbox-hub.pages.dev/tool/color-contrast) — Check WCAG color contrast ratios
- [CSS Clip Path Generator](https://devtoolbox-hub.pages.dev/tool/css-clip-path) — Generate CSS clip-path shapes
- [Tailwind Class Converter](https://devtoolbox-hub.pages.dev/tool/tailwind-converter) — Convert CSS to Tailwind classes and vice versa

### Web Tools (9)

- [HTTP Status Codes](https://devtoolbox-hub.pages.dev/tool/http-status) — Reference for HTTP status codes
- [MIME Type Lookup](https://devtoolbox-hub.pages.dev/tool/mime-types) — Look up MIME types by extension
- [Meta Tag Generator](https://devtoolbox-hub.pages.dev/tool/meta-tag) — Generate HTML meta tags
- [Open Graph Preview](https://devtoolbox-hub.pages.dev/tool/og-preview) — Preview Open Graph meta tags
- [Robots.txt Generator](https://devtoolbox-hub.pages.dev/tool/robots-txt) — Generate robots.txt files
- [Sitemap Generator](https://devtoolbox-hub.pages.dev/tool/sitemap) — Generate XML sitemaps
- [Favicon Generator](https://devtoolbox-hub.pages.dev/tool/favicon) — Generate favicon markup
- [Viewport Size Checker](https://devtoolbox-hub.pages.dev/tool/viewport-checker) — Check current viewport dimensions
- [URL Parser](https://devtoolbox-hub.pages.dev/tool/url-parser) — Parse and inspect URL components

### Security (6)

- [Password Strength Checker](https://devtoolbox-hub.pages.dev/tool/password-strength) — Check password strength
- [CSP Header Generator](https://devtoolbox-hub.pages.dev/tool/csp-generator) — Generate Content Security Policy headers
- [CORS Header Helper](https://devtoolbox-hub.pages.dev/tool/cors-helper) — Configure CORS headers
- [HMAC Generator](https://devtoolbox-hub.pages.dev/tool/hmac-generator) — Generate HMAC signatures
- [Checksum Validator](https://devtoolbox-hub.pages.dev/tool/checksum-validator) — Validate file checksums
- [JWT Generator](https://devtoolbox-hub.pages.dev/tool/jwt-generator) — Create and sign JWT tokens

### Math/Calc (7)

- [Percentage Calculator](https://devtoolbox-hub.pages.dev/tool/percentage-calc) — Calculate percentages easily
- [Aspect Ratio Calculator](https://devtoolbox-hub.pages.dev/tool/aspect-ratio) — Calculate aspect ratios
- [Byte/Bit Calculator](https://devtoolbox-hub.pages.dev/tool/byte-calc) — Convert between bytes, KB, MB, GB
- [Scientific Calculator](https://devtoolbox-hub.pages.dev/tool/scientific-calc) — Full scientific calculator
- [Bitwise Calculator](https://devtoolbox-hub.pages.dev/tool/bitwise-calc) — Perform bitwise operations
- [Matrix Calculator](https://devtoolbox-hub.pages.dev/tool/matrix-calc) — Matrix operations and transformations
- [Timestamp Diff](https://devtoolbox-hub.pages.dev/tool/timestamp-diff) — Calculate difference between two dates

### Image/Media (6)

- [Image to Base64](https://devtoolbox-hub.pages.dev/tool/image-base64) — Convert images to Base64 strings
- [SVG to Data URI](https://devtoolbox-hub.pages.dev/tool/svg-data-uri) — Convert SVGs to data URIs
- [Color Picker](https://devtoolbox-hub.pages.dev/tool/color-picker) — Pick and convert colors
- [Image Dimension Viewer](https://devtoolbox-hub.pages.dev/tool/image-dimensions) — View image width and height
- [Placeholder Image](https://devtoolbox-hub.pages.dev/tool/placeholder-image) — Generate placeholder images
- [SVG Path Viewer](https://devtoolbox-hub.pages.dev/tool/svg-path-viewer) — Visualize SVG path data

### Networking (5)

- [IPv4/IPv6 Validator](https://devtoolbox-hub.pages.dev/tool/ip-validator) — Validate IP addresses
- [Subnet Calculator](https://devtoolbox-hub.pages.dev/tool/subnet-calc) — Calculate subnet masks and ranges
- [MAC Address Formatter](https://devtoolbox-hub.pages.dev/tool/mac-formatter) — Format MAC addresses
- [Port Number Reference](https://devtoolbox-hub.pages.dev/tool/port-reference) — Common port numbers reference
- [CIDR Calculator](https://devtoolbox-hub.pages.dev/tool/cidr-calc) — Calculate CIDR ranges

### Miscellaneous (9)

- [Keyboard Shortcuts](https://devtoolbox-hub.pages.dev/tool/keyboard-shortcuts) — Common keyboard shortcuts reference
- [Emoji Picker](https://devtoolbox-hub.pages.dev/tool/emoji-picker) — Search and copy emojis
- [ASCII Table](https://devtoolbox-hub.pages.dev/tool/ascii-table) — Full ASCII character reference
- [Git Cheatsheet](https://devtoolbox-hub.pages.dev/tool/git-cheatsheet) — Common Git commands reference
- [Regex Tester](https://devtoolbox-hub.pages.dev/tool/regex-tester) — Test regular expressions
- [Cron Schedule Viewer](https://devtoolbox-hub.pages.dev/tool/cron-viewer) — Visualize cron schedules
- [Chmod Calculator](https://devtoolbox-hub.pages.dev/tool/chmod-calc) — Calculate file permissions
- [JSON Path Evaluator](https://devtoolbox-hub.pages.dev/tool/jsonpath) — Evaluate JSONPath expressions
- [Regex Explainer](https://devtoolbox-hub.pages.dev/tool/regex-explainer) — Explain regex patterns in plain English

</details>

## Privacy

Tools process inputs, files and generated secrets with browser APIs (Web Crypto, Canvas, FileReader, Blob URLs), without any upload endpoint, account or telemetry. Markdown and Open Graph previews display data and same-origin images by default; external HTTP(S) images are blocked until you enable them, which can reveal your IP address and image URL to the image host. Following links can also contact external sites. Favorites, recents and usage counts live in `localStorage` and can be cleared by wiping site data.

## SEO and deployment

The app is a static Vite build and deploys to any static host. `npm run build` also runs `scripts/generate-seo.mjs`, which writes:

- `dist/tool/<id>/index.html` for all 129 tools with their own title, description, canonical URL, Open Graph/Twitter tags and JSON-LD.
- `dist/tools/index.html` and `dist/usage/index.html` with their own metadata.
- a rewritten home page with matching metadata.
- `dist/sitemap.xml`, `dist/robots.txt` and `dist/404.html`.

Set the canonical origin when deploying to a custom domain:

```sh
cp .env.example .env
# edit VITE_SITE_URL
npm run build
```

`VITE_SITE_URL` drives canonical links, Open Graph URLs, the sitemap and robots.txt. When unset, the build falls back to `https://devtoolbox-hub.pages.dev`, so canonical URLs stay on the primary domain even on the Vercel alias deployment. On hosts that do not rewrite unknown paths, configure a fallback to `index.html` so client-side routes resolve.

The production site is deployed from `main` to Cloudflare Pages at [devtoolbox-hub.pages.dev](https://devtoolbox-hub.pages.dev); the Vercel deployment remains as an alias.

## Contributing

Contributions are welcome — new tools, bug fixes, accessibility improvements, tests and documentation all count.

- Read [CONTRIBUTING.md](CONTRIBUTING.md) for setup, tool-authoring and PR guidelines.
- Follow the [Code of Conduct](CODE_OF_CONDUCT.md).
- Browse [good first issues](https://github.com/askarthemasss/devtoolbox/labels/good%20first%20issue) or open a [tool request](https://github.com/askarthemasss/devtoolbox/issues/new?template=feature_request.yml).
- Before opening a PR, run `npm run typecheck && npm run typecheck:e2e && npm run lint && npm test && npm run test:e2e`.

Please report security issues privately rather than in a public issue. See [CONTRIBUTING.md#reporting-security-issues](CONTRIBUTING.md#reporting-security-issues).

## License

Released under the [MIT License](LICENSE). You can use, modify and distribute this project, including commercially, with attribution.

<div align="center">
<sub>Built for developers who would rather not paste production data into a random website.</sub>
</div>
