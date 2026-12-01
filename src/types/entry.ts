import type { MediaStatus } from "@/db/schema";

export interface EntryUser {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface EntryMedia {
  id: string;
  externalId: string;
  mediaType: "movie" | "tv" | "game";
  title: string;
  releaseYear: number | null;
  posterUrl: string | null;
  backdropUrl?: string | null;
  summary?: string | null;
  creator: string | null;
  genres: string[];
}

export interface Entry {
  id: string;
  status: MediaStatus;
  rating: number | null;
  reviewNote: string | null;
  updatedAt: string;
  user: EntryUser;
  media: EntryMedia;
}

export type LibraryEntry = Omit<Entry, "user" | "reviewNote">;
export type FriendEntry = Omit<Entry, "user">;
