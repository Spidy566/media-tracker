"use client";

import Link from "next/link";
import { usePosters } from "@/components/providers/poster-provider";
import type { CrewMember } from "@/types/media-details";
import { PersonAvatar } from "./person-avatar";

interface CrewSectionProps {
  directors?: CrewMember[];
  writers?: CrewMember[];
  composer?: CrewMember | null;
  composers?: CrewMember[];
  creators?: CrewMember[];
  mediaType: "movie" | "tv";
}

function CrewGroup({
  label,
  members,
  hidePosters,
}: {
  label: string;
  members: CrewMember[];
  hidePosters: boolean;
}) {
  if (members.length === 0) return null;

  return (
    <div className="space-y-2">
      <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
        {label}
      </span>
      <div className="flex flex-wrap gap-3">
        {members.map((member) => {
          const profileUrl = member.profilePath
            ? `https://image.tmdb.org/t/p/w185${member.profilePath}`
            : null;

          return (
            <Link
              key={`${member.id}-${member.job}`}
              href={`/person/${member.id}`}
              className="flex items-center gap-2.5 group/crew select-none"
            >
              {!hidePosters && (
                <PersonAvatar
                  profileUrl={profileUrl}
                  name={member.name}
                  sizeClass="size-9"
                  sizes="36px"
                  initialsClass="text-[10px]"
                  hoverBorderClass="group-hover/crew:border-foreground/40"
                />
              )}
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-medium text-foreground group-hover/crew:text-brand transition truncate">
                  {member.name}
                </span>
                <span className="text-[11px] text-muted-foreground leading-tight">
                  {member.job}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function CrewSection({
  directors,
  writers,
  composer,
  composers,
  creators,
  mediaType,
}: CrewSectionProps) {
  const { hidePosters } = usePosters();

  const musicMembers =
    composers && composers.length > 0 ? composers.slice(0, 3) : composer ? [composer] : [];

  const hasDirectors = Boolean(directors && directors.length > 0);
  const hasWriters = Boolean(writers && writers.length > 0);
  const hasMusic = musicMembers.length > 0;
  const hasCreators = Boolean(creators && creators.length > 0);

  if (!hasCreators && !hasDirectors && !hasWriters && !hasMusic) return null;

  return (
    <div className="space-y-3">
      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        Crew
      </h3>
      <div className="space-y-4">
        {mediaType === "tv" && creators && creators.length > 0 && (
          <CrewGroup label="Created by" members={creators} hidePosters={hidePosters} />
        )}
        {directors && directors.length > 0 && (
          <CrewGroup label="Directed by" members={directors} hidePosters={hidePosters} />
        )}
        {writers && writers.length > 0 && (
          <CrewGroup label="Written by" members={writers} hidePosters={hidePosters} />
        )}
        {hasMusic && <CrewGroup label="Music" members={musicMembers} hidePosters={hidePosters} />}
      </div>
    </div>
  );
}
