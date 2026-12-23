import { ExternalLink } from "lucide-react";
import CopyButton from "@/components/CopyButton";
import type { Resource } from "@/data/resources";
import { cn } from "@/lib/utils";

interface ResourceCardProps {
  resource: Resource;
  className?: string;
}

/**
 * One external-resource card. The card body is a link; when the resource
 * carries a mail search phrase, a separate copy button sits below it so
 * interactive elements are never nested inside the anchor.
 */
const ResourceCard = ({ resource, className }: ResourceCardProps) => (
  <div
    className={cn(
      "flex min-h-[52px] min-w-0 flex-col gap-1 rounded-md border border-border px-3 py-2.5 transition-colors duration-150",
      className,
    )}
  >
    <a
      href={resource.url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex min-w-0 flex-1 flex-col gap-1 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <span className="flex items-center gap-2 font-mono text-sm text-foreground">
        {resource.logo && (
          <span
            aria-hidden="true"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border bg-secondary font-mono text-[11px] font-bold"
            style={{ color: resource.logoColor ?? "inherit" }}
          >
            {resource.logo}
          </span>
        )}
        {resource.name}
        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="sr-only">(opens in a new tab)</span>
      </span>
      <span className="text-xs leading-relaxed text-muted-foreground">{resource.description}</span>
    </a>
    {resource.copyPhrase && (
      <div className="mt-1 flex min-w-0 items-center gap-2">
        <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-muted-foreground">
          {resource.copyPhrase}
        </span>
        <CopyButton
          value={resource.copyPhrase}
          label={`Copy mail search phrase for ${resource.name}`}
          showLabel
          variant="outline"
          className="h-11 px-3 text-xs"
        />
      </div>
    )}
  </div>
);

export default ResourceCard;
