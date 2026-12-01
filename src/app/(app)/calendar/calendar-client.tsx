"use client";

import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, RotateCcw } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import type { MediaStatus } from "@/db/schema";
import { useEntryMutations } from "@/hooks/use-entry-mutations";
import { buildMonthGrid, formatMonthTitle, getAdjacentMonths, toYMD } from "@/lib/calendar-dates";
import { getStatusVerb } from "@/lib/media-formatters";
import type { CalendarApiResponse, CalendarItem } from "@/types/calendar";
import { AgendaListView } from "./_components/agenda-list-view";
import { CalendarHighlights } from "./_components/calendar-highlights";
import { CalendarToolbar } from "./_components/calendar-toolbar";
import { DayPanel } from "./_components/day-panel";
import { MonthGridView } from "./_components/month-grid-view";

interface CalendarClientProps {
  myStatus: Record<string, MediaStatus>;
}

type MediaTypeFilter = "all" | "movie" | "tv" | "game";

function parseCalendarMonth(raw: string | null, defaultMonth: string, maxAllowedYear: number) {
  if (!raw || !/^\d{4}-\d{2}$/.test(raw)) {
    return defaultMonth;
  }
  const [yStr, mStr] = raw.split("-");
  const y = Number.parseInt(yStr, 10);
  const m = Number.parseInt(mStr, 10);
  if (m < 1 || m > 12 || y < 1990 || y > maxAllowedYear) {
    return defaultMonth;
  }
  return raw;
}

function parseMediaType(raw: string | null): MediaTypeFilter {
  if (raw === "movie" || raw === "tv" || raw === "game") return raw;
  return "all";
}

export function CalendarClient({ myStatus: initialMyStatus }: CalendarClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const today = new Date();
  const todayYmd = toYMD(today);
  const defaultMonth = todayYmd.slice(0, 7);
  const maxAllowedYear = today.getFullYear() + 3;

  const month = parseCalendarMonth(searchParams.get("month"), defaultMonth, maxAllowedYear);
  const type = parseMediaType(searchParams.get("type"));
  const lang = searchParams.get("lang") || "all";
  const isTopOnly = searchParams.get("top") !== "0";
  const depth = isTopOnly ? "top" : "all";
  const view = searchParams.get("view") === "list" ? "list" : "grid";
  const isMyListOnly = searchParams.get("mine") === "1";

  const [selectedDayYmd, setSelectedDayYmd] = useState<string | null>(null);
  const [prevInitialStatus, setPrevInitialStatus] = useState(initialMyStatus);
  const [myStatus, setMyStatus] = useState(initialMyStatus);
  if (prevInitialStatus !== initialMyStatus) {
    setPrevInitialStatus(initialMyStatus);
    setMyStatus(initialMyStatus);
  }

  const updateUrl = (updates: {
    month?: string;
    type?: string;
    lang?: string;
    top?: number;
    view?: string;
    mine?: number;
  }) => {
    const nextMonth = updates.month !== undefined ? updates.month : month;
    const nextType = updates.type !== undefined ? updates.type : type;
    const nextLang = updates.lang !== undefined ? updates.lang : lang;
    const nextTop = updates.top !== undefined ? updates.top : isTopOnly ? 1 : 0;
    const nextView = updates.view !== undefined ? updates.view : view;
    const nextMine = updates.mine !== undefined ? updates.mine : isMyListOnly ? 1 : 0;

    const sp = new URLSearchParams();
    if (nextMonth !== defaultMonth) sp.set("month", nextMonth);
    if (nextType !== "all") sp.set("type", nextType);
    if (nextLang !== "all") sp.set("lang", nextLang);
    if (nextTop === 0) sp.set("top", "0");
    if (nextView === "list") sp.set("view", "list");
    if (nextMine === 1) sp.set("mine", "1");

    const queryStr = sp.toString();
    router.replace(queryStr ? `/calendar?${queryStr}` : "/calendar", { scroll: false });
  };

  const fetchCalendarMonth = async (targetMonth: string): Promise<CalendarApiResponse> => {
    const res = await fetch(
      `/api/calendar?month=${targetMonth}&type=${type}&lang=${encodeURIComponent(lang)}&depth=${depth}`,
    );
    if (!res.ok) {
      throw new Error("Failed to load releases");
    }
    return res.json();
  };

  const { data, isLoading, isError, refetch } = useQuery<CalendarApiResponse>({
    queryKey: ["calendar-releases", month, type, lang, depth],
    queryFn: () => fetchCalendarMonth(month),
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 30,
  });

  const { prev: prevMonth, next: nextMonth } = getAdjacentMonths(month);

  const prefetchMonth = (targetMonth: string) => {
    queryClient.prefetchQuery({
      queryKey: ["calendar-releases", targetMonth, type, lang, depth],
      queryFn: () => fetchCalendarMonth(targetMonth),
      staleTime: 1000 * 60 * 30,
    });
  };

  const { logEntry, isLogging: isMutatingStatus } = useEntryMutations<CalendarItem>({
    onLogSuccess: (_, variables) => {
      const media = variables.meta;
      if (!media) return;
      setMyStatus((prev) => ({
        ...prev,
        [media.externalId]: variables.status,
      }));
      toast.success(getStatusVerb(variables.status), {
        description: media.title,
      });
    },
  });

  const activeSelectedYmd = selectedDayYmd?.startsWith(month) ? selectedDayYmd : null;

  const setQuickStatus = ({
    media,
    status,
  }: {
    media: CalendarItem;
    status: "want_to" | "doing" | "done";
  }) => {
    logEntry({
      media: {
        externalId: media.externalId,
        mediaType: media.mediaType,
        title: media.title,
        releaseYear: media.releaseDate ? Number.parseInt(media.releaseDate.slice(0, 4), 10) : null,
        posterUrl: media.posterUrl,
        creator: null,
        summary: media.summary || null,
        genres: media.genres,
      },
      status,
      meta: media,
    });
  };

  const monthTitle = formatMonthTitle(month);
  const monthGridCells = buildMonthGrid(month);

  const filteredReleases = !data?.releases
    ? []
    : isMyListOnly
      ? data.releases.filter((item) => Boolean(myStatus[item.externalId]))
      : data.releases;

  const dayGroups: Record<string, CalendarItem[]> = {};
  for (const item of filteredReleases) {
    if (!item.releaseDate) continue;
    if (!dayGroups[item.releaseDate]) {
      dayGroups[item.releaseDate] = [];
    }
    dayGroups[item.releaseDate].push(item);
  }

  const sortedAgendaDays = Object.keys(dayGroups)
    .sort()
    .map((day) => ({
      day,
      items: dayGroups[day],
    }));

  const highlights =
    filteredReleases.length > 0
      ? filteredReleases
          .filter((r) => Boolean(r.posterUrl))
          .sort((a, b) => b.popularity - a.popularity)
          .slice(0, 8)
      : [];

  return (
    <div className="w-full flex-1 bg-background text-foreground flex flex-col pb-12">
      <CalendarToolbar
        month={month}
        monthTitle={monthTitle}
        defaultMonth={defaultMonth}
        prevMonth={prevMonth}
        nextMonth={nextMonth}
        type={type}
        lang={lang}
        isTopOnly={isTopOnly}
        view={view}
        isMyListOnly={isMyListOnly}
        onUpdateUrl={updateUrl}
        onPrefetchMonth={prefetchMonth}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-8 w-full">
        {data?.partial && (
          <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-muted/40 border border-border text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <AlertCircle className="size-4 text-status-doing shrink-0" aria-hidden="true" />
              <span>
                Some sources didn&apos;t load:{" "}
                <span className="font-semibold text-foreground font-mono">
                  {data.failedSources.join(", ")}
                </span>
                .
              </span>
            </div>
            <button
              type="button"
              onClick={() => refetch()}
              className="text-xs font-semibold text-foreground hover:underline cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {!isLoading && !isError && (type === "all" || type === "tv") && (
          <p className="text-[11px] text-muted-foreground">
            * TV calendar lists new series premieres, not new seasons of existing shows.
          </p>
        )}

        {isLoading ? (
          <div className="space-y-6">
            <div className="h-48 rounded-2xl bg-card/60 border border-border animate-pulse" />
            <div className="hidden md:grid grid-cols-7 gap-2">
              {Array.from({ length: 14 }, (_, i) => `skel-grid-${i}`).map((key) => (
                <div
                  key={key}
                  className="h-28 rounded-xl bg-card/40 border border-border animate-pulse"
                />
              ))}
            </div>
            <div className="md:hidden space-y-2.5">
              {Array.from({ length: 4 }, (_, i) => `skel-list-${i}`).map((key) => (
                <div
                  key={key}
                  className="h-20 rounded-2xl bg-card/40 border border-border animate-pulse"
                />
              ))}
            </div>
          </div>
        ) : isError ? (
          <div className="py-16 px-6 rounded-3xl bg-card border border-border text-center flex flex-col items-center gap-3">
            <AlertCircle className="size-7 text-destructive" aria-hidden="true" />
            <p className="text-sm font-semibold text-foreground">Failed to load releases</p>
            <p className="text-xs text-muted-foreground max-w-sm">
              Could not fetch the release schedule for {monthTitle}.
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-foreground text-background text-xs font-semibold hover:opacity-90 transition cursor-pointer"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>Try again</span>
            </button>
          </div>
        ) : (
          <>
            <CalendarHighlights
              highlights={highlights}
              myStatus={myStatus}
              todayYmd={todayYmd}
              isMutatingStatus={isMutatingStatus}
              onSelectDay={(ymd) => setSelectedDayYmd(ymd)}
              onQuickStatus={(media, status) => setQuickStatus({ media, status })}
            />

            {filteredReleases.length > 0 && view === "grid" && (
              <MonthGridView
                monthGridCells={monthGridCells}
                dayGroups={dayGroups}
                monthTitle={monthTitle}
                todayYmd={todayYmd}
                myStatus={myStatus}
                onSelectDay={(ymd) => setSelectedDayYmd(ymd)}
              />
            )}

            <AgendaListView
              sortedAgendaDays={sortedAgendaDays}
              todayYmd={todayYmd}
              view={view}
              myStatus={myStatus}
              isMutatingStatus={isMutatingStatus}
              onQuickStatus={(media, status) => setQuickStatus({ media, status })}
            />
          </>
        )}
      </div>

      <DayPanel
        isOpen={Boolean(activeSelectedYmd)}
        onClose={() => setSelectedDayYmd(null)}
        selectedYmd={activeSelectedYmd}
        onSelectYmd={(ymd) => setSelectedDayYmd(ymd)}
        monthYm={month}
        items={data?.releases || []}
        todayYmd={todayYmd}
        myStatus={myStatus}
        isMutatingStatus={isMutatingStatus}
        onStatusChange={(item, status) => setQuickStatus({ media: item, status })}
      />
    </div>
  );
}
