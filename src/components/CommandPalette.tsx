import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Bot, ExternalLink, LayoutGrid, ShieldCheck, Sparkles, ArrowRight, Search } from "lucide-react";
import { searchQuickFind, type FindEntry } from "@/lib/quickFind";
import { OPEN_COMMAND_PALETTE_EVENT } from "@/lib/commandPalette";
import { CommandDialog, CommandInput, CommandList, CommandGroup, CommandItem } from "@/components/ui/command";

const icons = {
  "Browser utilities": LayoutGrid,
  "Local MCP operations": Bot,
  "Social data operations": Bot,
  Resources: ExternalLink,
  Skills: Sparkles,
  "Security references": ShieldCheck,
  Pages: ArrowRight,
};

const CommandPalette = () => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("");
  const results = useMemo(() => searchQuickFind(query), [query]);
  const active = results.groups.some((group) => group.entries.some((entry) => entry.id === selected))
    ? selected : results.groups[0]?.entries[0]?.id ?? "";
  const originRef = useRef<HTMLElement | null>(null);
  const skipReturnFocusRef = useRef(false);
  const navigate = useNavigate();
  const { pathname, search, hash } = useLocation();

  const rememberOrigin = useCallback(() => {
    originRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
  }, []);

  const openPalette = useCallback(() => {
    setQuery("");
    setSelected("");
    rememberOrigin();
    setOpen(true);
  }, [rememberOrigin]);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) return;

      event.preventDefault();
      if (open) setOpen(false);
      else openPalette();
    };

    const openFromTrigger = () => openPalette();

    document.addEventListener("keydown", down);
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, openFromTrigger);

    return () => {
      document.removeEventListener("keydown", down);
      window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, openFromTrigger);
    };
  }, [open, openPalette]);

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
      const current = pathname + search + hash;
      const changesRoute = path.split(/[?#]/)[0] !== pathname;
      skipReturnFocusRef.current = changesRoute;
      setOpen(false);
      if (path !== current) {
        navigate(path);
        if (!changesRoute && path.endsWith("#catalog")) {
          window.requestAnimationFrame(() => document.getElementById("catalog")?.scrollIntoView({ block: "start" }));
        }
      }
    },
    [navigate, pathname, search, hash],
  );

  const handleOpenResource = useCallback((url: string) => {
    setOpen(false);
    window.open(url, "_blank", "noopener,noreferrer");
  }, []);

  function handleSelect(entry: FindEntry) {
    if ("path" in entry.target) handleNavigate(entry.target.path);
    else handleOpenResource(entry.target.url);
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={handleOpenChange}
      onCloseAutoFocus={handleCloseAutoFocus}
      shouldFilter={false}
      value={active}
      onValueChange={setSelected}
    >
      <CommandInput
        aria-label="Search tools, MCP operations, resources, skills and security references"
        placeholder="Search tools, MCP, skills and more…"
        autoComplete="off"
        spellCheck={false}
        maxLength={300}
        value={query}
        onValueChange={(value) => { setQuery(value); setSelected(""); }}
      />
      <div role="status" className="border-b border-border px-4 py-2 text-xs text-muted-foreground">
        {query.trim() ? `${results.count} ${results.count === 1 ? "match" : "matches"}` : "Jump to a page or search the entire toolbox"}
      </div>
      <CommandList className="max-h-[min(58dvh,480px)] p-2">
        {results.groups.length === 0 && (
          <div className="px-4 py-8 text-center">
            <Search aria-hidden="true" className="mx-auto mb-3 h-5 w-5 text-muted-foreground" />
            <p className="text-sm font-medium">No matching items</p>
            <p className="mt-1 text-xs text-muted-foreground">Try a shorter term, tool name or category.</p>
          </div>
        )}
        {results.groups.map((group) => (
          <CommandGroup key={group.heading} heading={group.heading}>
            {group.entries.map((entry) => {
              const Icon = icons[entry.kind];
              const external = "url" in entry.target;
              return (
                <CommandItem
                  key={entry.id}
                  value={entry.id}
                  onSelect={() => handleSelect(entry)}
                  className="min-h-11 gap-3 py-2"
                >
                  <Icon className="h-4 w-4 shrink-0 text-muted-foreground group-data-[selected=true]:text-primary-foreground" aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-mono text-sm">{entry.title}</span>
                    <span className="block truncate text-xs text-muted-foreground group-data-[selected=true]:text-primary-foreground">
                      {entry.kind === "Local MCP operations" ? entry.id.slice(4) + " · Local MCP" : entry.kind === "Social data operations" ? entry.id.slice(4) + " · Monid (opt-in)" : entry.description}
                    </span>
                  </span>
                  <span className="max-w-[38%] shrink-0 text-right text-[11px] text-muted-foreground group-data-[selected=true]:text-primary-foreground">
                    <span className="block truncate">{entry.category}</span>
                    <span className="block truncate">{entry.kind === "Resources" ? "Resource · External" : entry.kind === "Skills" ? "Skill · External" : entry.kind === "Security references" ? "Security · External" : entry.kind === "Local MCP operations" ? "Local MCP" : entry.kind === "Social data operations" ? "External data · MCP" : entry.kind === "Browser utilities" ? "Browser" : "Page"}</span>
                  </span>
                  {external && <span className="sr-only">Opens in a new tab</span>}
                </CommandItem>
              );
            })}
          </CommandGroup>
        ))}
      </CommandList>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2 text-[11px] text-muted-foreground">
        <span>Search stays on this device</span>
        <span className="sm:hidden">Tap to open</span>
        <span className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
          <kbd className="rounded border border-border bg-secondary px-1 font-mono text-foreground">↑</kbd>
          <kbd className="rounded border border-border bg-secondary px-1 font-mono text-foreground">↓</kbd>
          navigate
          <kbd className="rounded border border-border bg-secondary px-1 font-mono text-foreground">↵</kbd>
          open
          <kbd className="rounded border border-border bg-secondary px-1 font-mono text-foreground">esc</kbd>
          close
        </span>
      </div>
    </CommandDialog>
  );
};

export default CommandPalette;
