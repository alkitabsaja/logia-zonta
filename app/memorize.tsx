import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";

import { Action, Masthead, ReaderScreen } from "@/components/reader/ReaderUI";
import { Text } from "@/components/ui/text";
import { getScheduledVerse, parseDailyVerseLists, type DailyVerseList } from "@/lib/bible/dailyVerses";
import { loadChapter, passageName } from "@/lib/bible/mySword";
import { copyText } from "@/lib/bible/platform";
import { readerHrefForVerse } from "@/lib/bible/deepLinks";
import { useReader } from "@/lib/bible/readerStore";
import LucideIcon from "@/lib/icons/LucideIcon";
import { cn } from "@/lib/utils";

const DAILY_VERSE_INDEX = "https://alkitabsaja.github.io/assets/dailyverse.list";

export default function MemorizeVerses() {
  const router = useRouter();
  const books = useReader((state) => state.books);
  const editionId = useReader((state) => state.editionId);
  const selectedUrl = useReader((state) => state.dailyVerseListUrl);
  const savedIndex = useReader((state) => state.dailyVerseListIndex);
  const savedSchedules = useReader((state) => state.dailyVerseScheduleCache);
  const memorized = useReader((state) => state.memorizedDailyVerses);
  const setSelectedUrl = useReader((state) => state.setDailyVerseListUrl);
  const saveIndex = useReader((state) => state.setDailyVerseListIndex);
  const cacheSchedule = useReader((state) => state.cacheDailyVerseSchedule);
  const toggleMemorized = useReader((state) => state.completeDailyVerse);
  const openPassage = useReader((state) => state.openPassage);
  const [lists, setLists] = useState<DailyVerseList[]>(() => parseDailyVerseLists(savedIndex));
  const [listSource, setListSource] = useState("");
  const [loadingLists, setLoadingLists] = useState(!savedIndex);
  const [refreshingLists, setRefreshingLists] = useState(false);
  const [listError, setListError] = useState("");
  const [scheduleError, setScheduleError] = useState("");
  const [loadingSchedule, setLoadingSchedule] = useState(false);
  const [verseText, setVerseText] = useState("");
  const [loadingVerse, setLoadingVerse] = useState(false);
  const [verseError, setVerseError] = useState("");
  const [copyMessage, setCopyMessage] = useState("");
  const [revealed, setRevealed] = useState(true);
  const savedIndexRef = useRef(savedIndex);
  const savedSchedulesRef = useRef(savedSchedules);
  savedIndexRef.current = savedIndex;
  savedSchedulesRef.current = savedSchedules;
  const firstListUrl = lists[0]?.url;

  useEffect(() => {
    if (!selectedUrl && firstListUrl) setSelectedUrl(firstListUrl);
  }, [firstListUrl, selectedUrl, setSelectedUrl]);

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
    if (!selectedUrl) {
      setListSource("");
      setLoadingSchedule(false);
      return () => { active = false; };
    }
    const cachedSource = savedSchedulesRef.current[selectedUrl] ?? "";
    setListSource(cachedSource);
    setScheduleError("");
    setVerseError("");
    setLoadingSchedule(!cachedSource);
    void fetch(selectedUrl)
      .then((response) => {
        if (!response.ok) throw new Error("This schedule could not be opened.");
        return response.text();
      })
      .then((source) => {
        if (!active) return;
        cacheSchedule(selectedUrl, source);
        setListSource(source);
        setScheduleError("");
        setLoadingSchedule(false);
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message = error instanceof Error ? error.message : "This schedule could not be opened.";
        if (cachedSource) setScheduleError("Offline: using your downloaded list.");
        else setVerseError(message);
        setLoadingSchedule(false);
      });
    return () => { active = false; };
  }, [selectedUrl, cacheSchedule]);

  const scheduled = useMemo(() => listSource ? getScheduledVerse(listSource, books) : null, [listSource, books]);
  useEffect(() => {
    let active = true;
    if (!scheduled) {
      setVerseText("");
      setLoadingVerse(false);
      return () => { active = false; };
    }
    setVerseText("");
    setLoadingVerse(true);
    setVerseError("");
    void loadChapter(editionId, scheduled)
      .then((chapter) => {
        if (!active) return;
        const verses = chapter.verses.filter((item) => item.number >= scheduled.verse && item.number <= scheduled.verseEnd);
        if (!verses.length) throw new Error("This reference isn’t present in the active Bible edition.");
        setVerseText(verses.map(({ text }) => text).join(" "));
      })
      .catch((error: unknown) => { if (active) setVerseError(error instanceof Error ? error.message : "The verse could not be opened."); })
      .finally(() => { if (active) setLoadingVerse(false); });
    return () => { active = false; };
  }, [scheduled, editionId, listSource]);

  const selectedList = lists.find((item) => item.url === selectedUrl)
    ?? (selectedUrl ? parseDailyVerseLists(selectedUrl)[0] : undefined);
  const completionKey = scheduled && selectedUrl ? `${selectedUrl}:${scheduled.dateKey}` : "";
  const isMemorized = Boolean(completionKey && memorized.includes(completionKey));

  async function copyTodayVerse() {
    if (!scheduled || !verseText) return;
    const verseLabel = `${passageName(scheduled)}:${scheduled.verse}${scheduled.verseEnd > scheduled.verse ? `–${scheduled.verseEnd}` : ""}`;
    try {
      await copyText(`${verseLabel} — ${verseText}`);
      setCopyMessage("Today’s verse copied.");
    } catch {
      setCopyMessage("Couldn’t copy the verse. Please try again.");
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
        {selectedList ? (
          <View className="gap-3">
            <View className="flex-row items-end justify-between gap-3">
              <View className="flex-1">
                <Text className="text-h3 text-foreground">Today’s verse</Text>
                <Text className="mt-1 text-caption capitalize text-muted-foreground">{selectedList.name} · {new Date().toLocaleDateString(undefined, { month: "long", day: "numeric" })}</Text>
                <Text className="mt-1 text-caption text-muted-foreground">{savedSchedules[selectedUrl] ? "Downloaded for offline use" : "Downloading this list for offline use"}</Text>
              </View>
              {isMemorized ? <View className="flex-row items-center gap-1 rounded-full bg-secondary px-3 py-2"><LucideIcon name="Check" className="h-4 w-4 text-primary" /><Text className="text-caption text-foreground">Learned</Text></View> : null}
            </View>
            <View className="rounded-xl border border-border bg-card p-5">
              {scheduled ? <Text className="text-caption uppercase tracking-widest text-muted-foreground">{passageName(scheduled)}:{scheduled.verse}{scheduled.verseEnd > scheduled.verse ? `–${scheduled.verseEnd}` : ""}</Text> : null}
              {scheduled?.theme ? <Text className="mt-2 text-sm text-muted-foreground">{scheduled.theme}</Text> : null}
              {loadingSchedule ? <ActivityIndicator className="my-6" /> : null}
              {loadingVerse ? <ActivityIndicator className="my-6" /> : verseError ? <Text className="mt-4 text-sm leading-6 text-muted-foreground">{verseError}</Text> : verseText ? <Text className="mt-4 text-lg leading-8 text-card-foreground">{revealed ? `“${verseText}”` : "••••••••••••••••••••••••"}</Text> : null}
              {verseText ? (
                <View className="mt-5 flex-row flex-wrap gap-2">
                  <Action icon={revealed ? "EyeOff" : "Eye"} label={revealed ? "Hide verse" : "Show verse"} variant="soft" onPress={() => setRevealed((value) => !value)} />
                  <Action icon="Copy" label="Copy verse" variant="outline" onPress={() => { void copyTodayVerse(); }} />
                  <Action icon="BookOpen" label="Read in Bible" variant="outline" onPress={() => { if (scheduled) { openPassage(scheduled, true); router.replace(readerHrefForVerse(scheduled)); } }} />
                </View>
              ) : null}
              {copyMessage ? <Text className="mt-3 text-caption text-muted-foreground">{copyMessage}</Text> : null}
              {listSource && !scheduled && !verseError ? (
                <View className="mt-4 gap-3">
                  <Text className="text-sm leading-6 text-muted-foreground">Today’s reference couldn’t be read from this schedule.</Text>
                </View>
              ) : null}
              {scheduleError ? <Text className="mt-3 text-caption text-muted-foreground">{scheduleError}</Text> : null}
            </View>
            {completionKey ? <Action icon={isMemorized ? "RotateCcw" : "Check"} label={isMemorized ? "Practice again" : "I’ve memorized this"} variant={isMemorized ? "outline" : "primary"} onPress={() => { toggleMemorized(completionKey); setRevealed(true); }} /> : null}
          </View>
        ) : null}

        <View className="rounded-xl bg-secondary px-5 py-5">
          <Text className="text-caption uppercase tracking-widest text-muted-foreground">Keep a verse close</Text>
          <Text className="mt-2 text-h2 text-foreground">One verse at a time.</Text>
          <Text className="mt-2 text-sm leading-6 text-muted-foreground">Choose a daily list, read today’s verse, then hide it and practice from memory.</Text>
        </View>

        <View className="gap-3">
          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-1">
              <Text className="text-h3 text-foreground">Choose your daily list</Text>
              <Text className="mt-1 text-caption text-muted-foreground">Lists and the selected schedule are saved for offline use.</Text>
            </View>
            <Action icon="RefreshCw" accessibilityLabel="Check for new verse lists" disabled={refreshingLists} onPress={() => { void refreshLists(); }} />
          </View>
          {loadingLists || refreshingLists ? <ActivityIndicator className="self-start" /> : null}
          {lists.map((item) => {
            const active = selectedUrl === item.url;
            return (
              <Pressable key={item.url} accessibilityRole="radio" accessibilityState={{ checked: active }} onPress={() => { setSelectedUrl(item.url); setRevealed(true); }} className={cn("flex-row items-center gap-3 rounded-xl border px-4 py-4", active ? "border-primary bg-secondary" : "border-border bg-card")}>
                <View className={cn("h-5 w-5 items-center justify-center rounded-full border", active ? "border-primary" : "border-border")}>
                  {active ? <View className="h-2.5 w-2.5 rounded-full bg-primary" /> : null}
                </View>
                <Text className="flex-1 text-button capitalize text-card-foreground">{item.name}</Text>
                {active ? <LucideIcon name="Check" className="h-4 w-4 text-primary" /> : null}
              </Pressable>
            );
          })}
          {!loadingLists && !lists.length ? <Text className="rounded-lg bg-muted px-4 py-3 text-sm leading-5 text-muted-foreground">{listError || "Daily verse lists are not available right now. Check your connection and try again."}</Text> : null}
          {listError && lists.length ? <Text className="text-caption leading-5 text-muted-foreground">{listError}</Text> : null}
          {verseError ? <Text className="text-caption leading-5 text-muted-foreground">{verseError}</Text> : null}
        </View>
      </ScrollView>
    </ReaderScreen>
  );
}
