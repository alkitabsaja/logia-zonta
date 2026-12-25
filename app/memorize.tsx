import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";

import { Action, Masthead, ReaderScreen } from "@/components/reader/ReaderUI";
import { Text } from "@/components/ui/text";
import { getScheduledVerse, parseDailyVerseLists, type DailyVerseList, type ScheduledVerse } from "@/lib/bible/dailyVerses";
import { loadChapter, passageName } from "@/lib/bible/mySword";
import { copyText } from "@/lib/bible/platform";
import { useReader } from "@/lib/bible/readerStore";
import LucideIcon from "@/lib/icons/LucideIcon";
import { cn } from "@/lib/utils";

const DAILY_VERSE_INDEX = "https://alkitabsaja.github.io/assets/dailyverse.list";

type ScheduledCard = ScheduledVerse & { url: string; name: string };

export default function MemorizeVerses() {
  const router = useRouter();
  const books = useReader((state) => state.books);
  const editionId = useReader((state) => state.editionId);
  const selectedUrls = useReader((state) => state.dailyVerseListUrls);
  const savedIndex = useReader((state) => state.dailyVerseListIndex);
  const savedSchedules = useReader((state) => state.dailyVerseScheduleCache);
  const memorized = useReader((state) => state.memorizedDailyVerses);
  const setSelectedUrls = useReader((state) => state.setDailyVerseListUrls);
  const saveIndex = useReader((state) => state.setDailyVerseListIndex);
  const cacheSchedule = useReader((state) => state.cacheDailyVerseSchedule);
  const toggleMemorized = useReader((state) => state.completeDailyVerse);
  const openPassage = useReader((state) => state.openPassage);
  const [lists, setLists] = useState<DailyVerseList[]>(() => parseDailyVerseLists(savedIndex));
  const [listSources, setListSources] = useState<Record<string, string>>({});
  const [loadingLists, setLoadingLists] = useState(!savedIndex);
  const [refreshingLists, setRefreshingLists] = useState(false);
  const [listError, setListError] = useState("");
  const [scheduleErrors, setScheduleErrors] = useState<Record<string, string>>({});
  const [loadingSchedules, setLoadingSchedules] = useState<Record<string, boolean>>({});
  const [verseTexts, setVerseTexts] = useState<Record<string, string>>({});
  const [verseErrors, setVerseErrors] = useState<Record<string, string>>({});
  const [loadingVerses, setLoadingVerses] = useState<Record<string, boolean>>({});
  const [copyMessages, setCopyMessages] = useState<Record<string, string>>({});
  const [revealedUrls, setRevealedUrls] = useState<string[]>([]);
  const savedIndexRef = useRef(savedIndex);
  const savedSchedulesRef = useRef(savedSchedules);
  savedIndexRef.current = savedIndex;
  savedSchedulesRef.current = savedSchedules;
  const selectedUrlKey = selectedUrls.join("\n");
  const selectedListUrls = selectedUrlKey ? selectedUrlKey.split("\n") : [];
  const firstListUrl = lists[0]?.url;

  useEffect(() => {
    if (!selectedListUrls.length && firstListUrl) setSelectedUrls([firstListUrl]);
  }, [firstListUrl, selectedListUrls.length, setSelectedUrls]);

  const refreshLists = useCallback(async () => {
    setRefreshingLists(true);
    setListError("");
    try {
      const response = await fetch(DAILY_VERSE_INDEX);
      if (!response.ok) throw new Error("The verse lists could not be checked right now.");
      const source = await response.text();
      const available = parseDailyVerseLists(source);
      if (!available.length) throw new Error("No verse lists were found at the source.");
      const previousUrls = new Set(parseDailyVerseLists(savedIndexRef.current).map(({ url }) => url));
      const added = available.filter(({ url }) => !previousUrls.has(url)).length;
      setLists(available);
      saveIndex(source);
      setListError(added && previousUrls.size ? `${added} new ${added === 1 ? "list was" : "lists were"} added.` : added ? `${available.length} daily lists are available.` : "Lists checked. You’re up to date.");
    } catch (error) {
      setListError(error instanceof Error ? error.message : "The verse lists could not be checked.");
    } finally {
      setRefreshingLists(false);
      setLoadingLists(false);
    }
  }, [saveIndex]);

  useEffect(() => {
    void refreshLists();
  }, [refreshLists]);

  useEffect(() => {
    let active = true;
    const urls = [...selectedListUrls];
    if (!urls.length) {
      setListSources({});
      setLoadingSchedules({});
      return () => { active = false; };
    }

    const cached = Object.fromEntries(urls.flatMap((url) => savedSchedulesRef.current[url] ? [[url, savedSchedulesRef.current[url]]] : []));
    setListSources(cached);
    setScheduleErrors({});
    setLoadingSchedules(Object.fromEntries(urls.filter((url) => !cached[url]).map((url) => [url, true])));
    setVerseErrors({});

    for (const url of urls) {
      void fetch(url)
        .then((response) => {
          if (!response.ok) throw new Error("This schedule could not be opened.");
          return response.text();
        })
        .then((source) => {
          if (!active) return;
          cacheSchedule(url, source);
          setListSources((current) => ({ ...current, [url]: source }));
          setScheduleErrors((current) => ({ ...current, [url]: "" }));
          setLoadingSchedules((current) => ({ ...current, [url]: false }));
        })
        .catch(() => {
          if (!active) return;
          if (cached[url]) setScheduleErrors((current) => ({ ...current, [url]: "Offline: using your downloaded list." }));
          else setVerseErrors((current) => ({ ...current, [url]: "This list couldn’t be downloaded. Check your connection and try again." }));
          setLoadingSchedules((current) => ({ ...current, [url]: false }));
        });
    }
    return () => { active = false; };
  }, [selectedUrlKey, cacheSchedule]);

  const selectedLists = useMemo(() => selectedListUrls.map((url) =>
    lists.find((item) => item.url === url) ?? parseDailyVerseLists(url)[0],
  ).filter((item): item is DailyVerseList => Boolean(item)), [lists, selectedUrlKey]);

  const scheduledCards = useMemo(() => selectedListUrls.flatMap((url): ScheduledCard[] => {
    const source = listSources[url];
    const list = selectedLists.find((item) => item.url === url);
    if (!source || !list) return [];
    const scheduled = getScheduledVerse(source, books);
    return scheduled ? [{ ...scheduled, url, name: list.name }] : [];
  }), [selectedUrlKey, listSources, selectedLists, books]);

  useEffect(() => {
    let active = true;
    if (!scheduledCards.length) {
      setVerseTexts({});
      setLoadingVerses({});
      return () => { active = false; };
    }
    setVerseTexts({});
    setVerseErrors({});
    setLoadingVerses(Object.fromEntries(scheduledCards.map(({ url }) => [url, true])));
    void Promise.all(scheduledCards.map(async (scheduled) => {
      try {
        const chapter = await loadChapter(editionId, scheduled);
        const verses = chapter.verses.filter((item) => item.number >= scheduled.verse && item.number <= scheduled.verseEnd);
        if (!verses.length) throw new Error("This reference isn’t present in the active Bible edition.");
        return { url: scheduled.url, text: verses.map(({ text }) => text).join(" "), error: "" };
      } catch (error) {
        return { url: scheduled.url, text: "", error: error instanceof Error ? error.message : "The verse could not be opened." };
      }
    })).then((results) => {
      if (!active) return;
      setVerseTexts(Object.fromEntries(results.filter((item) => item.text).map(({ url, text }) => [url, text])));
      setVerseErrors(Object.fromEntries(results.filter((item) => item.error).map(({ url, error }) => [url, error])));
      setLoadingVerses({});
    });
    return () => { active = false; };
  }, [scheduledCards, editionId]);

  const completionKeys = scheduledCards.map((item) => `${item.url}:${item.dateKey}`);
  const completedCount = completionKeys.filter((key) => memorized.includes(key)).length;

  function toggleList(url: string) {
    const next = selectedListUrls.includes(url)
      ? selectedListUrls.filter((entry) => entry !== url)
      : [...selectedListUrls, url];
    setSelectedUrls(next);
    setRevealedUrls([]);
    setCopyMessages({});
  }

  async function copyTodayVerse(item: ScheduledCard) {
    const verseText = verseTexts[item.url];
    if (!verseText) return;
    const verseLabel = `${passageName(item)}:${item.verse}${item.verseEnd > item.verse ? `–${item.verseEnd}` : ""}`;
    try {
      await copyText(`${verseLabel} — ${verseText}`);
      setCopyMessages((current) => ({ ...current, [item.url]: "Today’s verse copied." }));
    } catch {
      setCopyMessages((current) => ({ ...current, [item.url]: "Couldn’t copy the verse. Please try again." }));
    }
  }

  return (
    <ReaderScreen>
      <Masthead>
        <Action icon="ChevronLeft" accessibilityLabel="Back to Reading" className="-ml-2" onPress={() => router.canGoBack() ? router.back() : router.replace("/reading")} />
        <Text accessibilityRole="header" className="flex-1 text-h2 text-foreground">Memorize</Text>
        <Action icon="BookOpen" accessibilityLabel="Return to Bible" onPress={() => router.replace("/reading")} />
      </Masthead>
      <ScrollView className="flex-1" contentContainerClassName="gap-6 px-6 pb-10 pt-5" showsVerticalScrollIndicator={false}>
        {scheduledCards.length ? (
          <View className="gap-3">
            <View className="flex-row items-end justify-between gap-3">
              <View className="flex-1">
                <Text className="text-h3 text-foreground">Today’s verses</Text>
                <Text className="mt-1 text-caption text-muted-foreground">{completedCount}/{scheduledCards.length} memorized</Text>
              </View>
            </View>
            {scheduledCards.map((item) => {
              const completionKey = `${item.url}:${item.dateKey}`;
              const isMemorized = memorized.includes(completionKey);
              const revealed = !revealedUrls.includes(item.url);
              const verseText = verseTexts[item.url];
              return (
                <View key={item.url} className="gap-3 rounded-xl border border-border bg-card p-5">
                  <View className="flex-row items-start justify-between gap-3">
                    <View className="flex-1">
                      <Text className="text-button text-card-foreground">{item.name}</Text>
                      <Text className="mt-1 text-caption text-muted-foreground">{new Date().toLocaleDateString(undefined, { month: "long", day: "numeric" })} · {isMemorized ? "Learned" : "Daily verse"}</Text>
                      <Text className="mt-1 text-caption text-muted-foreground">{savedSchedules[item.url] ? "Downloaded for offline use" : "Downloading this list for offline use"}</Text>
                    </View>
                    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: isMemorized }} accessibilityLabel={isMemorized ? "Mark verse not memorized" : "Mark verse memorized"} onPress={() => toggleMemorized(completionKey)} className={cn("h-10 w-10 items-center justify-center rounded-full border", isMemorized ? "border-primary bg-primary" : "border-border")}>
                      <LucideIcon name="Check" className={cn("h-5 w-5", isMemorized ? "text-primary-foreground" : "text-muted-foreground")} />
                    </Pressable>
                  </View>
                  <View>
                    <Text className="text-caption uppercase tracking-widest text-muted-foreground">{passageName(item)}:{item.verse}{item.verseEnd > item.verse ? `–${item.verseEnd}` : ""}</Text>
                    {item.theme ? <Text className="mt-2 text-sm text-muted-foreground">{item.theme}</Text> : null}
                    {loadingSchedules[item.url] || loadingVerses[item.url] ? <ActivityIndicator className="my-5 self-start" /> : verseErrors[item.url] ? <Text className="mt-3 text-sm leading-6 text-muted-foreground">{verseErrors[item.url]}</Text> : verseText ? <Text className="mt-3 text-lg leading-8 text-card-foreground">{revealed ? `“${verseText}”` : "••••••••••••••••••••••••"}</Text> : null}
                  </View>
                  {verseText ? (
                    <View className="flex-row flex-wrap gap-2">
                      <Action icon={revealed ? "EyeOff" : "Eye"} label={revealed ? "Hide verse" : "Show verse"} variant="soft" onPress={() => setRevealedUrls((current) => revealed ? [...current, item.url] : current.filter((url) => url !== item.url))} />
                      <Action icon="Copy" label="Copy verse" variant="outline" onPress={() => { void copyTodayVerse(item); }} />
                      <Action icon="BookOpen" label="Read in Bible" variant="outline" onPress={() => { openPassage(item, true); router.replace("/reading"); }} />
                    </View>
                  ) : null}
                  {copyMessages[item.url] ? <Text className="text-caption text-muted-foreground">{copyMessages[item.url]}</Text> : null}
                  {scheduleErrors[item.url] ? <Text className="text-caption text-muted-foreground">{scheduleErrors[item.url]}</Text> : null}
                </View>
              );
            })}
          </View>
        ) : null}
        {selectedListUrls.length > 0 && scheduledCards.length === 0 && !Object.values(loadingSchedules).some(Boolean) ? (
          <Text className="rounded-xl border border-border bg-card px-4 py-4 text-sm leading-6 text-muted-foreground">Today’s verse reference couldn’t be read from the selected list. Check for a list update or choose another list.</Text>
        ) : null}

        <View className="rounded-xl bg-secondary px-5 py-5">
          <Text className="text-caption uppercase tracking-widest text-muted-foreground">Keep a verse close</Text>
          <Text className="mt-2 text-h2 text-foreground">One verse at a time.</Text>
          <Text className="mt-2 text-sm leading-6 text-muted-foreground">Choose one or more daily lists. Each adds its verse to today’s practice.</Text>
        </View>

        <View className="gap-3">
          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-1">
              <Text className="text-h3 text-foreground">Choose daily lists</Text>
              <Text className="mt-1 text-caption text-muted-foreground">{selectedListUrls.length} selected · schedules save for offline use</Text>
            </View>
            <Action icon="RefreshCw" accessibilityLabel="Check for new verse lists" disabled={refreshingLists} onPress={() => { void refreshLists(); }} />
          </View>
          {loadingLists || refreshingLists ? <ActivityIndicator className="self-start" /> : null}
          {lists.map((item) => {
            const active = selectedListUrls.includes(item.url);
            return (
              <Pressable key={item.url} accessibilityRole="checkbox" accessibilityState={{ checked: active }} onPress={() => toggleList(item.url)} className={cn("flex-row items-center gap-3 rounded-xl border px-4 py-4", active ? "border-primary bg-secondary" : "border-border bg-card")}>
                <View className={cn("h-6 w-6 items-center justify-center rounded border", active ? "border-primary bg-primary" : "border-border")}>
                  {active ? <LucideIcon name="Check" className="h-4 w-4 text-primary-foreground" /> : null}
                </View>
                <Text className="flex-1 text-button capitalize text-card-foreground">{item.name}</Text>
                {active ? <LucideIcon name="ChevronRight" className="h-4 w-4 text-primary" /> : null}
              </Pressable>
            );
          })}
          {!loadingLists && !lists.length ? <Text className="rounded-lg bg-muted px-4 py-3 text-sm leading-5 text-muted-foreground">{listError || "Daily verse lists are not available right now. Check your connection and try again."}</Text> : null}
          {listError && lists.length ? <Text className="text-caption leading-5 text-muted-foreground">{listError}</Text> : null}
        </View>
      </ScrollView>
    </ReaderScreen>
  );
}
