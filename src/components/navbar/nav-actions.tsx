"use client";

import { ChevronDown, LogOut, Settings, ShieldCheck } from "lucide-react";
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
    <div className="flex items-center shrink-0">
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            className="group flex items-center gap-1.5 rounded-lg p-0.5 hover:bg-muted transition-colors duration-150 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring select-none"
            aria-label="User account menu"
          >
            {user.avatarUrl ? (
              <Image
                src={user.avatarUrl}
                alt={user.displayName || user.username}
                width={32}
                height={32}
                className="size-8 rounded-lg object-cover border border-input bg-card"
                unoptimized
              />
            ) : (
              <div className="size-8 rounded-lg bg-secondary text-foreground font-bold text-[11px] flex items-center justify-center border border-input">
                {initials}
              </div>
            )}
            <ChevronDown
              className="size-3.5 text-muted-foreground group-hover:text-foreground transition-transform duration-150 group-data-[state=open]:rotate-180"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </button>
        </DropdownMenu.Trigger>

        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={8}
            className="z-50 min-w-52 rounded-xl bg-popover border border-input p-1.5 shadow-xl shadow-black/40 animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 text-foreground"
          >
            <div className="px-3 py-2 border-b border-border mb-1">
              <p className="text-xs font-semibold text-foreground truncate">{user.displayName}</p>
              <p className="text-[11px] font-mono text-muted-foreground truncate">
                @{user.username}
              </p>
            </div>

            <DropdownMenu.Item asChild>
              <Link
                href="/settings"
                className="flex items-center gap-2.5 px-3 py-2 text-xs rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer outline-none focus:bg-secondary focus:text-foreground"
              >
                <Settings className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>Settings</span>
              </Link>
            </DropdownMenu.Item>

            {isAdmin && (
              <DropdownMenu.Item asChild>
                <Link
                  href="/admin"
                  className="flex items-center gap-2.5 px-3 py-2 text-xs rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer outline-none focus:bg-secondary focus:text-foreground"
                >
                  <ShieldCheck className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Admin Console</span>
                </Link>
              </DropdownMenu.Item>
            )}

            <DropdownMenu.Separator className="h-px bg-border my-1" />

            <DropdownMenu.Item
              onSelect={handleLogout}
              className="flex items-center gap-2.5 px-3 py-2 text-xs rounded-lg text-destructive hover:bg-destructive/10 transition-colors cursor-pointer outline-none focus:bg-destructive/10"
            >
              <LogOut className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>Sign out</span>
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  );
}
