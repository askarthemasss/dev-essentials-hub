# Contributing to AIToolbox

Thanks for helping make AIToolbox better. This guide covers local setup, how tools are built, and what a good pull request looks like.

By participating, you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Ways to contribute

- Fix a broken or inaccurate tool.
- Add a new tool (there are 129 today; more are welcome).
- Improve accessibility, responsiveness or performance.
- Add tests for tool logic and edge cases.
- Improve documentation or screenshots.
- Triage issues and review pull requests.

For anything larger than a bug fix, open an issue first so we can agree on the approach before you invest time.

## Development setup

Requirements: Node.js 22.12+ (Node 22 LTS) and npm.

```sh
git clone https://github.com/askarthemasss/devtoolbox.git
cd devtoolbox
nvm use          # optional, reads .nvmrc
npm ci
npm run dev      # http://localhost:8080
```

Do not commit `.env` files or credentials. The website is static and the local MCP runtime needs no API keys.

## Project conventions

- React 18 + TypeScript, function components and hooks.
- Tailwind CSS 3 with the existing shadcn/ui primitives. Reuse `src/components/ui/*` instead of adding a new component library.
- Keep the terminal-inspired visual language: mono type for data, muted surfaces, a single primary accent.
- Icons come from `lucide-react`.
- Put reusable, testable logic in `src/lib/`, not inside components.
- No network calls for tool inputs. Browser utilities must work locally in the browser; MCP operations must run locally with bounded inputs and a shared manifest.

## Adding a tool

1. **Add metadata** to `src/data/tools.ts`:

   ```ts
   {
     id: "my-tool",
     name: "My Tool",
     description: "One short sentence describing what it does",
     category: "Generators",
     icon: Sparkles,
   }
   ```

2. **Create the component** at `src/components/tools/MyToolTool.tsx`. The registry normalises the filename and the tool id, so `MyToolTool` matches `my-tool`. Export the component as default. `ToolPage` already wraps it in `ToolLayout`.

   ```tsx
   const MyToolTool = () => (
     <div className="space-y-4">
       {/* controls and output only */}
     </div>
   );

   export default MyToolTool;
   ```

3. **Extract logic** that deserves tests into `src/lib/myTool.ts` and add `src/lib/myTool.test.ts`.

4. **Verify** the tool appears in search, the <kbd>⌘</kbd>+<kbd>K</kbd> palette, its category filter and its own `/tool/my-tool` page.

Tool ids must be unique. Prefer short, lowercase, hyphenated ids. Avoid duplicating an existing tool under a new name.

## Testing and quality

Run the full suite before opening a pull request:

```sh
npm run design:lint
npm run typecheck
npm run typecheck:mcp
npm run typecheck:e2e
npm run lint
npm test
npm run test:mcp
npm run test:e2e
```

- Add tests for parsing, conversion and edge cases (empty input, invalid input, Unicode, very large values).
- Tests use Vitest and Testing Library; files live next to the code as `*.test.ts(x)`.
- Playwright tests live in `e2e/`. `routes.spec.ts` renders every catalogue entry and checks for WCAG A/AA violations with axe; add interaction coverage to `tool-behaviour.spec.ts` when changing tool controls.
- Install the browser once with `npx playwright install chromium`; `npm run test:e2e` builds the app and starts the preview server automatically.
- `npm run design:lint` validates [DESIGN.md](DESIGN.md). Keep it at zero errors and update the contract when changing tokens or component patterns.
- `npm run lint` currently reports nine known warnings from generated shadcn/ui files: six `react-refresh` export warnings and three `jsx-a11y` false positives. Do not add new warnings or errors outside `src/components/ui/`.
- UI changes also go through the review gate in [docs/UI-REVIEW.md](docs/UI-REVIEW.md).
- `npm run build` must finish with the SEO generation step and produce tool pages.

## Pull requests

- Branch from `main` and keep changes focused.
- Use a clear title and describe the problem, the approach and how you verified it.
- Link the issue it closes, if any.
- Include screenshots or a short recording for UI changes.
- Make small, logically separate commits and push incrementally. Preserve individual commits with a normal merge; do not squash.
- Wait for CI and actual Codex review of the latest PR head. Address actionable review findings, resolve threads with evidence, and repeat checks after any subsequent commit. A maintainer verifies the final head before merging and verifies main afterward.
- Routine Dependabot version updates are weekly, patch/minor only, and limited to one dependency per PR except tightly coupled React/runtime packages. Security update proposals remain eligible; review major upgrades as separate planned changes. Keep the current supported framework versions and never bypass peer constraints or required checks.
- Dependency audit findings are reported in CI. The production audit blocks CI on high/critical findings or an unavailable audit result. Lower-severity findings are reported; a green build is not proof of zero vulnerabilities. Run `npm audit --omit=dev --audit-level=high` locally. Do not force dependency upgrades.
- Use synthetic fixtures; do not add keys, private data, paid provider calls or manual deployment to the verification workflow.

Small, well-tested pull requests are reviewed fastest. Please avoid unrelated refactors in a bug-fix PR.

## Reporting bugs

Open a [bug report](https://github.com/askarthemasss/devtoolbox/issues/new?template=bug_report.yml) and include:

- the tool and URL,
- what you expected and what happened,
- steps to reproduce,
- browser and OS versions,
- a sample input that triggers the problem, with secrets removed.

## Requesting a tool

Open a [feature request](https://github.com/askarthemasss/devtoolbox/issues/new?template=feature_request.yml) describing the use case. Explain what the tool should do, example inputs and outputs, and whether it can run fully client-side or as a bounded deterministic local MCP operation. Hosted or arbitrary external API access is out of scope without explicit design review.

## Reporting security issues

Please do not open a public issue for security problems. Use GitHub's [private vulnerability reporting](https://github.com/askarthemasss/devtoolbox/security/advisories/new) and include reproduction steps. We will acknowledge the report as soon as possible and coordinate a fix and disclosure.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
