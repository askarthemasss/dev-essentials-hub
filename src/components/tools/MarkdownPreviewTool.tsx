import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { markdownToSafeHtml } from "@/lib/markdown";

const MarkdownPreviewTool = () => {
  const [input, setInput] = useState(
    "# Hello World\n\nThis is **bold** and *italic* text.\n\n- Item 1\n- Item 2\n\n`code snippet`"
  );

  const [allowRemoteImages, setAllowRemoteImages] = useState(false);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="space-y-2">
        <label htmlFor="markdown-input" className="text-xs font-medium text-muted-foreground font-mono">
          Markdown
        </label>
        <Textarea
          id="markdown-input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          className="min-h-[400px] font-mono text-sm bg-secondary border-border"
        />
      </div>
      <div className="space-y-2">
        <span className="text-xs font-medium text-muted-foreground font-mono">Preview</span>
        <label className="flex items-start gap-2 text-sm text-foreground">
          <input type="checkbox" checked={allowRemoteImages} onChange={(event) => setAllowRemoteImages(event.target.checked)} />
          Load external images
        </label>
        <p className="text-xs text-muted-foreground">Local and data images are shown automatically. External images are blocked until enabled; enabling them contacts their hosts and can reveal your IP address and the image URL.</p>
        <div
          className="markdown-preview min-h-[400px] min-w-0 [overflow-wrap:anywhere] rounded-md border border-border bg-secondary p-4 text-sm leading-relaxed text-foreground"
          dangerouslySetInnerHTML={{ __html: markdownToSafeHtml(input, allowRemoteImages) }}
        />
      </div>
    </div>
  );
};

export default MarkdownPreviewTool;
