"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface PersonAvatarProps {
  profileUrl: string | null;
  name: string;
  sizeClass: string;
  sizes: string;
  initialsClass?: string;
  hoverBorderClass?: string;
}

export function PersonAvatar({
  profileUrl,
  name,
  sizeClass,
  sizes,
  initialsClass = "text-xs",
  hoverBorderClass = "group-hover/person:border-foreground/40",
}: PersonAvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const imageError = Boolean(profileUrl) && failedUrl === profileUrl;
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("");

  return (
    <div
      className={cn(
        "relative rounded-full overflow-hidden bg-muted border border-border shrink-0 transition",
        sizeClass,
        hoverBorderClass,
      )}
    >
      {profileUrl && !imageError ? (
        <Image
          src={profileUrl}
          alt={name}
          fill
          sizes={sizes}
          className="object-cover"
          onError={() => setFailedUrl(profileUrl)}
        />
      ) : (
        <div
          className={cn(
            "w-full h-full flex items-center justify-center bg-card text-muted-foreground font-semibold select-none",
            initialsClass,
          )}
        >
          {initials}
        </div>
      )}
    </div>
  );
}
