import { useEffect, useState, useCallback, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Bot, BookOpen, ExternalLink, Globe, Home, LayoutGrid, ShieldCheck, Sparkles } from "lucide-react";
import { tools } from "@/data/tools";
import { resources } from "@/data/resources";
import { skills } from "@/data/skills";
import { securityTools } from "@/data/security";
import { dedupeResources, quickOpenResourceValue } from "@/lib/quickOpen";
import { OPEN_COMMAND_PALETTE_EVENT } from "@/lib/commandPalette";
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from "@/components/ui/command";

const pages = [
  {
    id: "home",
    name: "Home",
    description: "The AIToolbox homepage",
    to: "/",
    icon: Home,
  },
  {
    id: "agents",
    name: "Agent Hub",
    description: "Connect local MCP and explore agent capabilities",
    to: "/agents",
    icon: Bot,
  },
  {
    id: "tools",
    name: "All tools",
    description: "Browse the full catalogue",
    to: "/tools",
    icon: LayoutGrid,
  },
  {
    id: "resources",
    name: "Developer resources",
    description: "Curated external tools by category",
    to: "/resources",
    icon: Globe,
  },
  {
    id: "skills",
    name: "Agent skills",
    description: "Popular skills from official publishers",
    to: "/skills",
    icon: Sparkles,
  },
  {
    id: "security",
    name: "Security tools",
    description: "Secure your repo, code and agents",
    to: "/security",
    icon: ShieldCheck,
  },
  {
    id: "usage",
    name: "Usage guide",
    description: "Shortcuts, privacy and how the tools work",
    to: "/usage",
    icon: BookOpen,
  },
];

const quickOpenResources = dedupeResources(resources);

const CommandPalette = () => {
  const [open, setOpen] = useState(false);
  const originRef = useRef<HTMLElement | null>(null);
  const skipReturnFocusRef = useRef(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const rememberOrigin = useCallback(() => {
    originRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
  }, []);

  const openPalette = useCallback(() => {
    rememberOrigin();
    setOpen(true);
  }, [rememberOrigin]);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) return;

      event.preventDefault();
      setOpen((current) => {
        if (!current) rememberOrigin();
        return !current;
      });
    };

    const openFromTrigger = () => openPalette();

    document.addEventListener("keydown", down);
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, openFromTrigger);

    return () => {
      document.removeEventListener("keydown", down);
      window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, openFromTrigger);
    };
  }, [openPalette, rememberOrigin]);

  const handleOpenChange = useCallback((nextOpen: boolean) => {
    if (nextOpen) rememberOrigin();
    setOpen(nextOpen);
  }, [rememberOrigin]);

  const handleCloseAutoFocus = useCallback((event: Event) => {
    event.preventDefault();

    // A selection navigates to a new surface, so let RouteFocus move focus to
    // the new page's main region instead of the persistent header trigger.
    if (skipReturnFocusRef.current) {
      skipReturnFocusRef.current = false;
      originRef.current = null;
      return;
    }

    const origin = originRef.current;
    originRef.current = null;

    // If the trigger was unmounted by navigation, RouteFocus moves focus to
    // the new page's main region instead.
    if (origin?.isConnected) {
      window.requestAnimationFrame(() => origin.focus({ preventScroll: true }));
    }
  }, []);

  const handleNavigate = useCallback(
    (path: string) => {
      // Selecting the current page only closes the palette; focus should return
      // to the trigger. A real path change lets RouteFocus own the focus move.
      skipReturnFocusRef.current = path !== pathname;
      setOpen(false);
      if (path !== pathname) navigate(path);
    },
    [navigate, pathname],
  );

  const handleOpenResource = useCallback((url: string) => {
    setOpen(false);
    window.open(url, "_blank", "noopener,noreferrer");
  }, []);

  const handleSelect = useCallback(
    (toolId: string) => {
      handleNavigate(`/tool/${toolId}`);
    },
    [handleNavigate],
  );

  return (
    <CommandDialog
      open={open}
      onOpenChange={handleOpenChange}
      onCloseAutoFocus={handleCloseAutoFocus}
    >
      <CommandInput
        aria-label="Search tools, resources, skills and security tools"
        placeholder={`Search ${tools.length} tools, ${quickOpenResources.length} resources, ${skills.length} skills and ${securityTools.length} security tools…`}
        autoComplete="off"
        spellCheck={false}
      />
      <CommandList>
        <CommandEmpty className="px-4 py-8 text-center text-sm text-muted-foreground">
          No tools, resources, skills or security tools match that search. Try a shorter term.
        </CommandEmpty>
        <CommandGroup heading="All tools">
          {tools.map((tool) => {
            const Icon = tool.icon;
            return (
              <CommandItem
                key={tool.id}
                value={`${tool.name} ${tool.description} ${tool.category}`}
                onSelect={() => handleSelect(tool.id)}
                className="cursor-pointer gap-2"
              >
                <Icon
                  className="h-4 w-4 shrink-0 text-primary group-data-[selected=true]:text-primary-foreground"
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1 truncate font-mono text-sm">{tool.name}</span>
                <span className="hidden shrink-0 text-xs text-muted-foreground group-data-[selected=true]:text-primary-foreground/80 sm:inline">
                  {tool.category}
                </span>
              </CommandItem>
            );
          })}
        </CommandGroup>
        <CommandGroup heading="Resources">
          {quickOpenResources.map((resource) => (
            <CommandItem
              key={`${resource.name}|${resource.url}`}
              value={quickOpenResourceValue(resource)}
              onSelect={() => handleOpenResource(resource.url)}
              className="cursor-pointer gap-2"
            >
              <ExternalLink
                className="h-4 w-4 shrink-0 text-primary group-data-[selected=true]:text-primary-foreground"
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1 truncate font-mono text-sm">{resource.name}</span>
              <span className="hidden shrink-0 text-xs text-muted-foreground group-data-[selected=true]:text-primary-foreground/80 sm:inline">
                {resource.category} · Resource
              </span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Skills">
          {skills.map((skill) => (
            <CommandItem
              key={`${skill.name}|${skill.url}`}
              value={`${skill.name} ${skill.description} ${skill.category} ${skill.publisher} skill agent`}
              onSelect={() => handleOpenResource(skill.url)}
              className="cursor-pointer gap-2"
            >
              <Sparkles
                className="h-4 w-4 shrink-0 text-primary group-data-[selected=true]:text-primary-foreground"
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1 truncate font-mono text-sm">{skill.name}</span>
              <span className="hidden shrink-0 text-xs text-muted-foreground group-data-[selected=true]:text-primary-foreground/80 sm:inline">
                {skill.category} · Skill
              </span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Security">
          {securityTools.map((tool) => (
            <CommandItem
              key={`${tool.name}|${tool.url}`}
              value={`${tool.name} ${tool.description} ${tool.category} ${tool.publisher} security`}
              onSelect={() => handleOpenResource(tool.url)}
              className="cursor-pointer gap-2"
            >
              <ShieldCheck
                className="h-4 w-4 shrink-0 text-primary group-data-[selected=true]:text-primary-foreground"
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1 truncate font-mono text-sm">{tool.name}</span>
              <span className="hidden shrink-0 text-xs text-muted-foreground group-data-[selected=true]:text-primary-foreground/80 sm:inline">
                {tool.category} · Security
              </span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Pages">
          {pages.map((page) => {
            const Icon = page.icon;
            return (
              <CommandItem
                key={page.id}
                value={`${page.name} ${page.description}`}
                onSelect={() => handleNavigate(page.to)}
                className="cursor-pointer gap-2"
              >
                <Icon
                  className="h-4 w-4 shrink-0 text-primary group-data-[selected=true]:text-primary-foreground"
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1 truncate font-mono text-sm">{page.name}</span>
                <span className="hidden shrink-0 text-xs text-muted-foreground group-data-[selected=true]:text-primary-foreground/80 sm:inline">
                  {page.description}
                </span>
              </CommandItem>
            );
          })}
        </CommandGroup>
      </CommandList>
      <div className="flex items-center justify-between gap-3 border-t border-border px-3 py-2 text-[11px] text-muted-foreground">
        <span>{tools.length} tools · {quickOpenResources.length} resources · {skills.length} skills · {securityTools.length} security</span>
        <span className="sm:hidden">Type to filter, tap to open</span>
        <span className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
          <kbd className="rounded border border-border bg-secondary px-1 font-mono text-foreground">↑</kbd>
          <kbd className="rounded border border-border bg-secondary px-1 font-mono text-foreground">↓</kbd>
          navigate
          <kbd className="ml-1 rounded border border-border bg-secondary px-1 font-mono text-foreground">↵</kbd>
          open
          <kbd className="ml-1 rounded border border-border bg-secondary px-1 font-mono text-foreground">esc</kbd>
          close
        </span>
      </div>
    </CommandDialog>
  );
};

export default CommandPalette;
