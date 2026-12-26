## Summary

<!-- What does this change and why? Link the issue it closes. -->

<!-- Link the relevant issue if applicable. Do not invent issue numbers. -->

## Type of change

- [ ] Bug fix
- [ ] New tool
- [ ] Improvement to an existing tool
- [ ] Accessibility, performance or UX
- [ ] Documentation or tooling
- [ ] Refactor (no behavior change)

## Screenshots

<!-- Required for UI changes. Before/after screenshots or a short recording help reviewers. -->

## How to test

<!-- Steps a reviewer can follow to verify the change. Include sample input when relevant. -->

## Checklist

- [ ] The change is focused and follows the existing React/Tailwind/shadcn conventions.
- [ ] New logic lives in `src/lib/` and has tests, or the change is covered by existing tests.
- [ ] Tool inputs are processed locally; no network calls or credentials were added.
- [ ] `npm run typecheck` passes.
- [ ] `npm run lint` passes with no new warnings.
- [ ] `npm test` passes.
- [ ] `npm run build` passes and generates SEO pages.
- [ ] I updated documentation or screenshots where needed.

- [ ] MCP changes were verified with `npm run typecheck:mcp` and `npm run test:mcp`; relevant E2E checks were run.
- [ ] No secrets, personal data, external tool calls or manual production deployments are included.

## Final merge gate (maintainer)

- [ ] Small logical commits preserved; normal merge (not squash).
- [ ] CI passed on the latest exact PR head.
- [ ] Actual Codex review completed on that same head; actionable findings addressed and threads resolved.
- [ ] Any subsequent commit was rechecked and re-reviewed; no stale approval was reused.
- [ ] Post-merge main CI and any existing authorized automatic deployment will be checked separately.
