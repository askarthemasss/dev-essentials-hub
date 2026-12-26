import { Link, useLocation } from "react-router-dom";
import BrandMark from "@/components/BrandMark";
import CommandPaletteTrigger from "@/components/CommandPaletteTrigger";
import { cn } from "@/lib/utils";

const navLinkClass = (active: boolean) =>
  cn(
    "touch-target-y inline-flex h-9 shrink-0 items-center whitespace-nowrap border-b-2 px-1.5 text-xs sm:px-2 font-medium",
    "transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card",
    active
      ? "border-primary text-foreground"
      : "border-transparent text-muted-foreground hover:text-foreground",
  );

/** Shared sticky site header used by every route. */
const SiteHeader = () => {
  const { pathname } = useLocation();
  const agentsActive = pathname === "/agents";
  const toolsActive = pathname === "/tools" || pathname.startsWith("/tool/");
  const resourcesActive = pathname === "/resources";
  const skillsActive = pathname === "/skills";
  const securityActive = pathname === "/security";
  const socialActive = pathname === "/social";
  const usageActive = pathname === "/usage";

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-card/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-2 px-4 py-1.5 sm:h-[52px] sm:flex-nowrap sm:gap-4 sm:py-0">
        <Link
          to="/"
          aria-label="AIToolbox home"
          className="flex h-9 shrink-0 items-center gap-2 rounded-md text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
        >
          <BrandMark className="h-6 w-6 shrink-0" />
          <span className="hidden font-mono text-base font-bold sm:inline">AIToolbox</span>
        </Link>

        <nav
          aria-label="Primary"
          className="order-3 flex w-full min-w-0 items-center gap-0 overflow-x-auto scrollbar-hide sm:order-none sm:ml-3 sm:w-auto sm:gap-2 sm:overflow-visible"
        >
          <Link to="/agents" aria-current={agentsActive ? "page" : undefined} className={navLinkClass(agentsActive)}>
            Agents
          </Link>
          <Link to="/tools" aria-current={toolsActive ? "page" : undefined} className={navLinkClass(toolsActive)}>
            Tools
          </Link>
          <Link to="/resources" aria-current={resourcesActive ? "page" : undefined} className={navLinkClass(resourcesActive)}>
            Resources
          </Link>
          <Link to="/skills" aria-current={skillsActive ? "page" : undefined} className={navLinkClass(skillsActive)}>
            Skills
          </Link>
          <Link to="/security" aria-current={securityActive ? "page" : undefined} className={navLinkClass(securityActive)}>
            Security
          </Link>
          <Link to="/social" aria-current={socialActive ? "page" : undefined} className={navLinkClass(socialActive)}>
            Social
          </Link>
          <Link to="/usage" aria-current={usageActive ? "page" : undefined} className={navLinkClass(usageActive)}>
            Usage
          </Link>
        </nav>

        <div className="ml-auto flex items-center">
          <CommandPaletteTrigger />
        </div>
      </div>
    </header>
  );
};

export default SiteHeader;
