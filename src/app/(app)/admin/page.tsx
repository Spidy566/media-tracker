import { asc } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { users } from "@/db/schema";
import { getCurrentUser, isAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { AdminClient, type Member } from "./admin-client";

export const metadata: Metadata = {
  title: "Admin — Tracklist",
  description: "Member and access management.",
};

export default async function AdminPage() {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    redirect("/login");
  }
  if (!isAdmin(currentUser)) {
    notFound();
  }

  const rawMembers = await db
    .select({
      id: users.id,
      username: users.username,
      displayName: users.displayName,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(asc(users.createdAt));

  const members: Member[] = rawMembers.map((m) => ({
    ...m,
    createdAt: m.createdAt.toISOString(),
  }));

  return <AdminClient currentUserId={currentUser.id} initialMembers={members} />;
}
