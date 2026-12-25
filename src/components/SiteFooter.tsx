import { Link } from "react-router-dom";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import BrandMark from "@/components/BrandMark";
import { tools } from "@/data/tools";

const footerLinkClass =
  "touch-target-y inline-flex items-center gap-1 rounded-sm text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card";

/** Shared footer that closes every route with navigation and the privacy promise. */
const SiteFooter = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border bg-card/40">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div className="min-w-0">
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-md text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
            >
              <BrandMark className="h-6 w-6" />
              <span className="font-mono text-base font-bold">AIToolbox</span>
            </Link>
            <p className="mt-3 max-w-sm text-pretty text-sm leading-relaxed text-muted-foreground">
              A local-first workbench for people and agents. {tools.length} browser tools plus a local
              MCP server. No account, hosted upload endpoint or telemetry.
            </p>
            <p className="mt-3 flex items-center gap-2 font-mono text-xs text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
              Browser tools run in this tab.
            </p>
          </div>

          <nav aria-label="Footer">
            <h2 className="font-mono text-xs font-medium text-foreground">Explore</h2>
            <ul className="mt-3 space-y-1">
              <li>
                <Link to="/" className={footerLinkClass}>
                  Home
                </Link>
              </li>
              <li>
                <Link to="/agents" className={footerLinkClass}>
                  Agent Hub
                </Link>
              </li>
              <li>
                <Link to="/tools" className={footerLinkClass}>
                  All {tools.length} tools
                </Link>
              </li>
              <li>
                <Link to="/usage" className={footerLinkClass}>
                  Usage guide
                </Link>
              </li>
            </ul>
          </nav>

          <div>
            <h2 className="font-mono text-xs font-medium text-foreground">Project</h2>
            <ul className="mt-3 space-y-1">
              <li>
                <a
                  href="https://github.com/askarthemasss/devtoolbox"
                  className={footerLinkClass}
                  target="_blank"
                  rel="noreferrer"
                >
                  Source on GitHub
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/askarthemasss/devtoolbox/blob/main/LICENSE"
                  className={footerLinkClass}
                  target="_blank"
                  rel="noreferrer"
                >
                  MIT license
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
              <li>
                <Link to="/tools?view=favorites" className={footerLinkClass}>
                  Your favorites
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="font-mono text-xs font-medium text-foreground">Developer</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Built by Mohamed Askar A
            </p>
            <ul className="mt-1 space-y-1">
              <li>
                <a
                  href="https://x.com/askarthemass"
                  className={footerLinkClass}
                  target="_blank"
                  rel="noreferrer"
                >
                  @askarthemass on X
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/askarthemasss"
                  className={footerLinkClass}
                  target="_blank"
                  rel="noreferrer"
                >
                  @askarthemasss on GitHub
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
              <li>
                <a
                  href="https://askar-codes.pages.dev"
                  className={footerLinkClass}
                  target="_blank"
                  rel="noreferrer"
                >
                  Portfolio
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-border pt-4 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} AIToolbox · MIT licensed</p>
          <p className="font-mono">
            {tools.length} tools · no account · no telemetry
          </p>
        </div>
      </div>
    </footer>
  );
};

export default SiteFooter;
