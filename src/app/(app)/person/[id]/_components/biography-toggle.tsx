"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

interface BiographyToggleProps {
  text: string;
}

export function BiographyToggle({ text }: BiographyToggleProps) {
  const [expanded, setExpanded] = useState(false);
  const needsClamp = text.length > 320 || text.split("\n").length > 5;

  return (
    <div className="space-y-1">
      <p
        className={cn(
          "text-sm leading-relaxed text-muted-foreground max-w-2xl",
          needsClamp && !expanded && "line-clamp-5",
        )}
      >
        {text}
      </p>
      {needsClamp && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
          className="text-xs font-semibold text-foreground/70 hover:text-foreground transition cursor-pointer"
        >
          {expanded ? "Show less" : "Read more"}
        </button>
      )}
    </div>
  );
}
