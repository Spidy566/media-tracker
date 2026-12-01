"use client";

import { useMutation } from "@tanstack/react-query";
import {
  AlertTriangle,
  Check,
  Copy,
  KeyRound,
  Loader2,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface Member {
  id: string;
  username: string;
  displayName: string;
  createdAt: string;
}

interface AdminClientProps {
  currentUserId: string;
  members: Member[];
}

interface TempPasswordResult {
  username: string;
  tempPassword: string;
}

const JOINED_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

function formatJoinedDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "Unknown";
  return JOINED_DATE_FORMATTER.format(date);
}

async function postAdminJson<TResponse>(url: string, payload: unknown): Promise<TResponse> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (res.status === 401) {
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
    throw new Error("Unauthorized");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || "Request failed");
  }

  return data as TResponse;
}

function TempPasswordBanner({
  result,
  onDismiss,
}: {
  result: TempPasswordResult;
  onDismiss: () => void;
}) {
  const [hasCopied, setHasCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyPassword = async () => {
    try {
      await navigator.clipboard.writeText(result.tempPassword);
      setHasCopied(true);
      toast.success("Copied to clipboard");
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => setHasCopied(false), 2000);
    } catch {
      toast.error("Failed to copy password");
    }
  };

  return (
    <div
      role="status"
      className="p-6 rounded-2xl bg-card border-2 border-brand/40 shadow-xl space-y-4 animate-in fade-in-50 duration-200"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-brand font-bold text-sm">
          <KeyRound className="size-4.5" aria-hidden="true" />
          <span>Temporary Password Generated</span>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onDismiss}
          className="text-xs h-7 cursor-pointer"
        >
          Dismiss
        </Button>
      </div>

      <p className="text-xs text-muted-foreground">
        A temporary password has been created for{" "}
        <strong className="text-foreground">@{result.username}</strong> and all of their active
        sessions have been revoked. Share this password with them:
      </p>

      <div className="flex items-center gap-2 bg-muted p-3 rounded-xl border border-border">
        <span className="font-mono text-base font-bold text-brand tracking-wider flex-1 select-all">
          {result.tempPassword}
        </span>
        <Button
          type="button"
          size="sm"
          onClick={handleCopyPassword}
          className="h-8 px-3 rounded-lg text-xs font-semibold bg-brand text-brand-foreground hover:opacity-90 cursor-pointer shrink-0"
        >
          {hasCopied ? (
            <>
              <Check className="size-3.5 mr-1" aria-hidden="true" /> Copied
            </>
          ) : (
            <>
              <Copy className="size-3.5 mr-1" aria-hidden="true" /> Copy
            </>
          )}
        </Button>
      </div>

      <p className="text-[11px] text-muted-foreground/80 flex items-center gap-1.5">
        <AlertTriangle className="size-3.5 shrink-0 text-status-doing" aria-hidden="true" />
        <span>
          This password will not be shown again. The member should sign in and update their password
          immediately.
        </span>
      </p>
    </div>
  );
}

function RemoveMemberPanel({
  member,
  isRemoving,
  onConfirm,
  onCancel,
}: {
  member: Member;
  isRemoving: boolean;
  onConfirm: (confirmUsername: string) => void;
  onCancel: () => void;
}) {
  const [confirmUsername, setConfirmUsername] = useState("");
  const isUsernameMatch = confirmUsername.trim().toLowerCase() === member.username.toLowerCase();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isUsernameMatch) {
      toast.error("Username does not match");
      return;
    }
    onConfirm(confirmUsername.trim());
  };

  return (
    <div
      role="alertdialog"
      aria-labelledby="remove-member-title"
      className="p-6 rounded-2xl bg-destructive/10 border border-destructive/30 shadow-xl space-y-4 animate-in fade-in-50 duration-200"
    >
      <div className="flex items-center gap-2 text-destructive font-bold text-sm">
        <AlertTriangle className="size-5 shrink-0" aria-hidden="true" />
        <span id="remove-member-title">Remove Member @{member.username}</span>
      </div>

      <p className="text-xs text-muted-foreground">
        This will permanently delete{" "}
        <strong className="text-foreground">{member.displayName}</strong>, revoke all their
        sessions, and cascade delete all their review notes and media entries.
      </p>

      <form onSubmit={handleSubmit} className="space-y-2">
        <label htmlFor="remove-confirm-input" className="text-xs font-medium text-foreground block">
          Type <span className="font-mono font-bold text-destructive">{member.username}</span> to
          confirm:
        </label>
        <div className="flex gap-2 max-w-md">
          <Input
            id="remove-confirm-input"
            value={confirmUsername}
            onChange={(e) => setConfirmUsername(e.target.value)}
            placeholder={member.username}
            className="rounded-xl text-xs bg-card"
          />
          <Button
            type="submit"
            variant="destructive"
            size="sm"
            disabled={isRemoving || !isUsernameMatch}
            className="rounded-xl text-xs font-bold shrink-0 cursor-pointer disabled:opacity-50"
          >
            {isRemoving ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              "Confirm Removal"
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onCancel}
            className="rounded-xl text-xs cursor-pointer"
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}

export function AdminClient({ currentUserId, members }: AdminClientProps) {
  const router = useRouter();
  const [tempPasswordResult, setTempPasswordResult] = useState<TempPasswordResult | null>(null);
  const [removingMember, setRemovingMember] = useState<Member | null>(null);

  const resetPasswordMutation = useMutation({
    mutationFn: (member: Member) =>
      postAdminJson<{ username: string; temporaryPassword: string }>("/api/admin/reset-password", {
        targetUserId: member.id,
      }),
    onSuccess: (data, member) => {
      setTempPasswordResult({
        username: member.username,
        tempPassword: data.temporaryPassword,
      });
      toast.success(`Temporary password generated for @${member.username}`);
    },
    onError: (err: Error) => {
      if (err.message !== "Unauthorized") {
        toast.error(err.message || "Failed to reset password");
      }
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: ({ member, confirmUsername }: { member: Member; confirmUsername: string }) =>
      postAdminJson<{ success: boolean }>("/api/admin/remove-member", {
        targetUserId: member.id,
        confirmUsername,
      }),
    onSuccess: (_, { member }) => {
      toast.success(`@${member.username} has been removed`);
      setRemovingMember(null);
      router.refresh();
    },
    onError: (err: Error) => {
      if (err.message !== "Unauthorized") {
        toast.error(err.message || "Failed to remove member");
      }
    },
  });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-6 text-brand" aria-hidden="true" />
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
              Member Administration
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Manage members, reset passwords, and oversee account access.
          </p>
        </div>
      </div>

      {/* Temporary Password Banner */}
      {tempPasswordResult && (
        <TempPasswordBanner
          key={tempPasswordResult.tempPassword}
          result={tempPasswordResult}
          onDismiss={() => setTempPasswordResult(null)}
        />
      )}

      {/* Remove Member Confirmation Panel */}
      {removingMember && (
        <RemoveMemberPanel
          key={removingMember.id}
          member={removingMember}
          isRemoving={removeMemberMutation.isPending}
          onConfirm={(confirmUsername) =>
            removeMemberMutation.mutate({ member: removingMember, confirmUsername })
          }
          onCancel={() => setRemovingMember(null)}
        />
      )}

      {/* Members List */}
      <section className="p-6 rounded-2xl bg-card border border-border shadow-xs space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="size-5 text-muted-foreground" aria-hidden="true" />
            <h2 className="text-base font-bold text-foreground">Members ({members.length})</h2>
          </div>
        </div>

        <div className="divide-y divide-border/60">
          {members.map((member) => {
            const isSelf = member.id === currentUserId;
            const isResetting =
              resetPasswordMutation.isPending && resetPasswordMutation.variables?.id === member.id;
            const initial =
              member.displayName.trim()[0]?.toUpperCase() ||
              member.username[0]?.toUpperCase() ||
              "U";

            return (
              <div
                key={member.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="size-10 rounded-full bg-muted border border-border flex items-center justify-center text-sm font-semibold text-foreground shrink-0 shadow-xs">
                    {initial}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-foreground truncate">
                        {member.displayName}
                      </span>
                      {isSelf && (
                        <span className="px-2 py-0.5 rounded-full bg-brand/15 text-brand text-[10px] font-bold">
                          You (Admin)
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground block truncate">
                      @{member.username} · Joined {formatJoinedDate(member.createdAt)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => resetPasswordMutation.mutate(member)}
                    disabled={isResetting}
                    className="rounded-xl text-xs font-medium border-border hover:bg-muted cursor-pointer"
                  >
                    {isResetting ? (
                      <Loader2 className="size-3.5 animate-spin mr-1.5" aria-hidden="true" />
                    ) : (
                      <KeyRound
                        className="size-3.5 mr-1.5 text-muted-foreground"
                        aria-hidden="true"
                      />
                    )}
                    Reset Password
                  </Button>

                  {!isSelf && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setRemovingMember(member)}
                      className="rounded-xl text-xs font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                    >
                      <Trash2 className="size-3.5 mr-1.5" aria-hidden="true" />
                      Remove
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
