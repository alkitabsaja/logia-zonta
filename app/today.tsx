import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";

import { Action, Masthead, ReaderScreen } from "@/components/reader/ReaderUI";
import { Text } from "@/components/ui/text";
import { getScheduledVerse, parseDailyVerseLists } from "@/lib/bible/dailyVerses";
import { loadChapter, passageName } from "@/lib/bible/mySword";
import { getDailyPlans } from "@/lib/bible/readingPlans";
import { readerHrefForVerse } from "@/lib/bible/deepLinks";
import { currentEdition, useReader } from "@/lib/bible/readerStore";

const DAILY_VERSE_INDEX = "https://alkitabsaja.github.io/assets/dailyverse.list";

export default function Today() {
  const router = useRouter();
  const books = useReader((state) => state.books);
  const edition = useReader(currentEdition);
  const selectedUrl = useReader((state) => state.dailyVerseListUrl);
  const savedIndex = useReader((state) => state.dailyVerseListIndex);
  const cachedSchedules = useReader((state) => state.dailyVerseScheduleCache);
  const cachedSelectedSchedule = selectedUrl ? cachedSchedules[selectedUrl] ?? "" : "";
  const plans = useReader((state) => state.readingPlans);
  const progress = useReader((state) => state.readingPlanProgress);
  const openPassage = useReader((state) => state.openPassage);
  const advanceReadingPlan = useReader((state) => state.advanceReadingPlan);
  const cacheSchedule = useReader((state) => state.cacheDailyVerseSchedule);
  const [schedule, setSchedule] = useState("");
  const [verseText, setVerseText] = useState("");
  const [loadingVerse, setLoadingVerse] = useState(false);
  const [verseError, setVerseError] = useState("");
  const daily = getDailyPlans(books, plans, progress, new Date());
  const verse = useMemo(() => schedule ? getScheduledVerse(schedule, books) : null, [schedule, books]);

  useEffect(() => {
    let active = true;
    const loadSchedule = async () => {
      setVerseError("");
      setVerseText("");
      setLoadingVerse(true);
      try {
        let url = selectedUrl;
        if (!url) {
          let index = savedIndex;
          if (!index) {
            const response = await fetch(DAILY_VERSE_INDEX);
            if (!response.ok) throw new Error("Today’s verse list could not be checked.");
            index = await response.text();
          }
          url = parseDailyVerseLists(index)[0]?.url ?? "";
        }
        if (!url) throw new Error("Choose a daily verse list to see today’s verse.");
        const cached = cachedSchedules[url] ?? "";
        if (cached && active) setSchedule(cached);
        const response = await fetch(url);
        if (!response.ok) throw new Error("Today’s verse could not be loaded. Try again when you’re online.");
        const source = await response.text();
        if (!active) return;
        cacheSchedule(url, source);
        setSchedule(source);
      } catch (error) {
        if (active) {
          const message = error instanceof Error ? error.message : "Today’s verse could not be loaded.";
          if (cachedSelectedSchedule) {
            setSchedule(cachedSelectedSchedule);
            setVerseError("Offline: showing your downloaded verse schedule.");
          } else setVerseError(message);
        }
      } finally {
        if (active) setLoadingVerse(false);
      }
    };
    void loadSchedule();
    return () => { active = false; };
  }, [selectedUrl, savedIndex, cachedSelectedSchedule, cacheSchedule]);

  useEffect(() => {
    let active = true;
    if (!verse) {
      setVerseText("");
      return () => { active = false; };
    }
    void loadChapter(edition.id, verse)
      .then((chapter) => {
        if (!active) return;
        const text = chapter.verses
          .filter(({ number }) => number >= verse.verse && number <= verse.verseEnd)
          .map(({ text }) => text)
          .join(" ");
        if (!text) throw new Error("This verse is not available in the active Bible edition.");
        setVerseText(text);
      })
      .catch((error: unknown) => {
        if (active) setVerseError(error instanceof Error ? error.message : "Today’s verse could not be opened.");
      });
    return () => { active = false; };
  }, [verse, edition.id]);

  return (
    <ReaderScreen>
      <Masthead>
        <Action icon="ChevronLeft" accessibilityLabel="Back to Reading" className="-ml-2" onPress={() => router.canGoBack() ? router.back() : router.replace("/reading")} />
        <Text accessibilityRole="header" className="flex-1 text-h2 text-foreground">Today</Text>
        <Action icon="BookOpen" accessibilityLabel="Return to Bible" onPress={() => router.replace("/reading")} />
      </Masthead>
      <ScrollView className="flex-1" contentContainerClassName="gap-6 px-6 pb-10 pt-5" showsVerticalScrollIndicator={false}>
        <View className="rounded-xl bg-secondary px-5 py-5">
          <Text className="text-caption uppercase tracking-widest text-muted-foreground">{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</Text>
          <Text className="mt-2 text-h2 text-foreground">A moment in the Word.</Text>
          <Text className="mt-2 text-sm leading-6 text-muted-foreground">Your daily verse and the chapters in your active reading plans.</Text>
        </View>

        <View className="gap-3">
          <Text className="text-h3 text-foreground">Today’s verse</Text>
          <View className="rounded-xl border border-border bg-card p-5">
            {verse ? <Text className="text-caption uppercase tracking-widest text-muted-foreground">{passageName(verse)}:{verse.verse}{verse.verseEnd > verse.verse ? "–" + verse.verseEnd : ""}</Text> : null}
            {verse?.theme ? <Text className="mt-2 text-sm text-muted-foreground">{verse.theme}</Text> : null}
            {loadingVerse && !verse ? <ActivityIndicator className="my-5 self-start" /> : null}
            {verseText ? <Text className="mt-4 text-lg leading-8 text-card-foreground">“{verseText}”</Text> : null}
            {verseError ? <Text className="mt-3 text-sm leading-6 text-muted-foreground">{verseError}</Text> : null}
            {!loadingVerse && !verse && !verseError ? <Text className="text-sm leading-6 text-muted-foreground">A daily verse will appear here when a schedule is available.</Text> : null}
            {verse ? <Action icon="BookOpen" label="Read this passage" variant="soft" className="mt-4 self-start" onPress={() => { openPassage(verse, true); router.replace(readerHrefForVerse(verse)); }} /> : null}
            {!selectedUrl ? <Action icon="CalendarDays" label="Choose a verse schedule" variant="outline" className="mt-4 self-start" onPress={() => router.push("/memorize")} /> : null}
          </View>
        </View>

        <View className="gap-3">
          <View className="flex-row items-end justify-between gap-3">
            <View className="flex-1">
              <Text className="text-h3 text-foreground">Your current reading</Text>
              <Text className="mt-1 text-caption text-muted-foreground">Mark each reading done to move to the next chapters</Text>
            </View>
          </View>
          {daily.map(({ plan, passages, completedChapters, totalChapters, waitingForEdition }) => (
            <View key={plan.id} className="gap-3 rounded-xl border border-border bg-card p-4">
              <View className="flex-row items-center justify-between gap-3">
                <View className="flex-1">
                  <Text className="text-h5 text-card-foreground">{plan.title}</Text>
                  <Text className="mt-1 text-caption text-muted-foreground">{plan.description}</Text>
                </View>
              </View>
              <Text className="text-caption text-muted-foreground">Chapter {Math.min(completedChapters + 1, totalChapters)} of {totalChapters}</Text>
              {passages.length ? (
                <>
                  <View className="flex-row flex-wrap gap-2">{passages.map((passage) => <Action key={passage.book + ":" + passage.chapter} icon="BookOpen" label={passageName(passage)} variant="soft" onPress={() => { openPassage(passage, true); router.replace("/reading"); }} />)}</View>
                  <Action label={`Mark done · next ${passages.length === 1 ? "chapter" : `${passages.length} chapters`}`} icon="Check" variant="primary" onPress={() => advanceReadingPlan(plan.id, passages.length)} />
                </>
              ) : <Text className="text-sm leading-6 text-muted-foreground">{waitingForEdition ? "You’ve finished the New Testament portion. Import a full Bible edition to continue with the Old Testament." : completedChapters >= totalChapters ? "You’ve reached the end of this plan. Well read." : "No chapters scheduled today."}</Text>}
            </View>
          ))}
          {!daily.length ? (
            <View className="gap-3 rounded-xl border border-border bg-card p-5">
              <Text className="text-sm leading-6 text-muted-foreground">You haven’t chosen a reading plan yet. Pick a pace that works for you and your daily chapters will appear here.</Text>
              <Action icon="CalendarDays" label="Explore reading plans" variant="primary" className="self-start" onPress={() => router.push("/plans")} />
            </View>
          ) : null}
        </View>
      </ScrollView>
    </ReaderScreen>
  );
}
