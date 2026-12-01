"use client";

import { ChevronDown, LogOut, Settings, ShieldCheck, User as UserIcon, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { DropdownMenu } from "radix-ui";
import { authClient } from "@/lib/auth-client";

export interface NavUser {
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

interface NavActionsProps {
  user: NavUser;
  isAdmin?: boolean;
}

function getInitials(displayName?: string, username?: string): string {
  const name = displayName?.trim() || username?.trim() || "User";
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function NavActions({ user, isAdmin = false }: NavActionsProps) {
  const initials = getInitials(user.displayName, user.username);

  const handleLogout = async () => {
    try {
      await authClient.signOut();
      window.location.href = "/login";
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  return (
    <div className="flex items-center gap-3 shrink-0">
      {/* User Avatar Dropdown (Desktop & Mobile) */}
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            className="group flex items-center gap-1.5 rounded-full p-0.5 hover:bg-muted/60 transition-colors cursor-pointer outline-none focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-0 select-none"
            aria-label="User account menu"
          >
            {user.avatarUrl ? (
              <Image
                src={user.avatarUrl}
                alt={user.displayName || user.username}
                width={40}
                height={40}
                className="size-10 rounded-full object-cover border border-border"
                unoptimized
              />
            ) : (
              <div className="size-10 rounded-full bg-muted text-foreground font-medium text-xs sm:text-sm flex items-center justify-center border border-border">
                {initials}
              </div>
            )}
            <ChevronDown
              className="size-4 text-muted-foreground group-hover:text-foreground transition-transform duration-200 group-data-[state=open]:rotate-180"
              strokeWidth={1.75}
            />
          </button>
        </DropdownMenu.Trigger>

        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={8}
            className="z-50 min-w-56 rounded-2xl bg-popover/95 backdrop-blur-xl border border-border p-1.5 shadow-2xl animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 text-foreground"
          >
            <div className="px-3 py-2.5 border-b border-border mb-1">
              <p className="text-xs font-medium text-foreground truncate">{user.displayName}</p>
              <p className="text-[11px] text-muted-foreground truncate">@{user.username}</p>
            </div>

            <DropdownMenu.Item asChild>
              <Link
                href="/library"
                className="flex items-center gap-2.5 px-3 py-2 text-xs sm:text-sm rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer outline-none focus:outline-none focus:bg-muted focus:text-foreground"
              >
                <UserIcon className="size-4 text-muted-foreground" strokeWidth={1.75} />
                <span>Profile</span>
              </Link>
            </DropdownMenu.Item>

            <DropdownMenu.Item asChild>
              <Link
                href={`/friends/${user.username}`}
                className="flex items-center gap-2.5 px-3 py-2 text-xs sm:text-sm rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer outline-none focus:outline-none focus:bg-muted focus:text-foreground"
              >
                <Users className="size-4 text-muted-foreground" strokeWidth={1.75} />
                <span>Public Profile</span>
              </Link>
            </DropdownMenu.Item>

            <DropdownMenu.Item asChild>
              <Link
                href="/settings"
                className="flex items-center gap-2.5 px-3 py-2 text-xs sm:text-sm rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer outline-none focus:outline-none focus:bg-muted focus:text-foreground"
              >
                <Settings className="size-4 text-muted-foreground" strokeWidth={1.75} />
                <span>Settings</span>
              </Link>
            </DropdownMenu.Item>

            {isAdmin && (
              <DropdownMenu.Item asChild>
                <Link
                  href="/admin"
                  className="flex items-center gap-2.5 px-3 py-2 text-xs sm:text-sm rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer outline-none focus:outline-none focus:bg-muted focus:text-foreground"
                >
                  <ShieldCheck className="size-4 text-muted-foreground" strokeWidth={1.75} />
                  <span>Admin Console</span>
                </Link>
              </DropdownMenu.Item>
            )}

            <DropdownMenu.Separator className="h-px bg-border my-1" />

            <DropdownMenu.Item
              onSelect={handleLogout}
              className="flex items-center gap-2.5 px-3 py-2 text-xs sm:text-sm rounded-xl text-destructive hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer outline-none focus:outline-none focus:bg-destructive/10 focus:text-destructive"
            >
              <LogOut className="size-4" strokeWidth={1.75} />
              <span>Sign out</span>
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  );
}
