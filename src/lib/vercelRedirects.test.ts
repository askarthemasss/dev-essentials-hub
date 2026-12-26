import { describe, expect, it } from "vitest";
import config from "../../vercel.json";

const destination = "https://devtoolbox-hub.pages.dev";
const legacyHosts = [
  "devtoolbox-hub.vercel.app",
  "dev-essentials-hub.vercel.app",
];
const unaffectedHosts = [
  "devtoolbox-hub.pages.dev",
  "devtoolbox-hub-git-main-askarthemasss-projects.vercel.app",
  "dev-essentials-hub-abc123-askarthemasss-projects.vercel.app",
  "devtoolbox-hub.vercel.app.example.com",
  "other-dev-essentials-hub.vercel.app",
];

const rulesForHost = (hostname: string) => config.redirects.filter((rule) =>
  rule.has.length === 1 &&
  rule.has[0].type === "host" &&
  new RegExp(rule.has[0].value).test(hostname),
);

describe("legacy Vercel domain redirect configuration", () => {
  it.each(legacyHosts)("explicitly covers the root before the wildcard for %s", (hostname) => {
    const matching = rulesForHost(hostname);
    expect(matching.map(({ source, destination: target, permanent }) => ({
      source, target, permanent,
    }))).toEqual([
      { source: "/", target: destination + "/", permanent: false },
      { source: "/:path*", target: destination + "/:path*", permanent: false },
    ]);
    // No query in either target; Vercel passes the original query through.
    expect(matching.every((rule) => !rule.destination.includes("?"))).toBe(true);
  });

  it.each(unaffectedHosts)("does not match unrelated host %s", (hostname) => {
    expect(rulesForHost(hostname)).toHaveLength(0);
  });
});
