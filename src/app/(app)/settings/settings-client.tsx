"use client";

import type { CurrentUser } from "@/lib/auth";
import type { HomeSection } from "@/lib/home-prefs";
import { DangerZoneCard } from "./_components/danger-zone-card";
import { PreferencesCard } from "./_components/preferences-card";
import { ProfileCard } from "./_components/profile-card";
import { SecurityCard } from "./_components/security-card";

interface SettingsClientProps {
  initialUser: CurrentUser;
  initialHiddenSections?: HomeSection[];
}

export function SettingsClient({ initialUser, initialHiddenSections = [] }: SettingsClientProps) {
  return (
    <div className="space-y-8">
      {/* 1. Profile Information & Privacy */}
      <ProfileCard user={initialUser} />

      {/* 2. Appearance & Dashboard Preferences */}
      <PreferencesCard initialHiddenSections={initialHiddenSections} />

      {/* 3. Security & Active Sessions */}
      <SecurityCard />

      {/* 4. Danger Zone & Session Signout */}
      <DangerZoneCard user={initialUser} />
    </div>
  );
}
