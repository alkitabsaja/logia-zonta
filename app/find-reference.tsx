import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";

import { Action, Masthead, ReaderScreen } from "@/components/reader/ReaderUI";
import { GameFeedback } from "@/components/reader/GameFeedback";
import { Text } from "@/components/ui/text";
import { getAllScheduledVerses, getDailyVerseCount, parseDailyVerseLists, type DailyVerseReference } from "@/lib/bible/dailyVerses";
import { loadChapter, passageName } from "@/lib/bible/mySword";
import { readerHrefForVerse } from "@/lib/bible/deepLinks";
import { useReader } from "@/lib/bible/readerStore";

const DAILY_VERSE_INDEX = "https://alkitabsaja.github.io/assets/dailyverse.list";

type Challenge = {
  reference: DailyVerseReference;
  text: string;
  options: DailyVerseReference[];
};

function shuffled<T>(items: T[]) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [result[index], result[swap]] = [result[swap]!, result[index]!];
  }
  return result;
}

function referenceKey(reference: DailyVerseReference) {
  return `${reference.book}:${reference.chapter}:${reference.verse}:${reference.verseEnd}`;
}

function referenceLabel(reference: DailyVerseReference) {
  const range = reference.verseEnd > reference.verse ? `–${reference.verseEnd}` : "";
  return `${passageName(reference)}:${reference.verse}${range}`;
}

export default function FindReference() {
  const router = useRouter();
  const books = useReader((state) => state.books);
  const editionId = useReader((state) => state.editionId);
  const selectedUrl = useReader((state) => state.dailyVerseListUrl);
  const savedIndex = useReader((state) => state.dailyVerseListIndex);
  const savedSchedules = useReader((state) => state.dailyVerseScheduleCache);
  const savedSchedulesRef = useRef(savedSchedules);
  savedSchedulesRef.current = savedSchedules;
  const saveIndex = useReader((state) => state.setDailyVerseListIndex);
  const setSelectedUrl = useReader((state) => state.setDailyVerseListUrl);
  const cacheSchedule = useReader((state) => state.cacheDailyVerseSchedule);
  const openPassage = useReader((state) => state.openPassage);
  const requestId = useRef(0);
  const [pool, setPool] = useState<DailyVerseReference[]>([]);
  const [listCount, setListCount] = useState(0);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [answerFeedback, setAnswerFeedback] = useState<"correct" | "try-again" | null>(null);
  const [loadingSchedule, setLoadingSchedule] = useState(true);
  const [loadingVerse, setLoadingVerse] = useState(false);
  const [message, setMessage] = useState("");

  const chooseVerse = useCallback(async (candidates: DailyVerseReference[]) => {
    const uniqueCandidates = [...new Map(candidates.map((item) => [referenceKey(item), item])).values()];
    if (uniqueCandidates.length < 4) {
      setChallenge(null);
      setMessage("At least four references from this list must be available in the active Bible edition.");
      return;
    }
    const request = requestId.current + 1;
    requestId.current = request;
    setLoadingVerse(true);
    setSelectedAnswer("");
    setAnswerFeedback(null);
    for (const reference of shuffled(uniqueCandidates)) {
      try {
        const chapter = await loadChapter(editionId, reference);
        if (request !== requestId.current) return;
        const text = chapter.verses
          .filter(({ number }) => number >= reference.verse && number <= reference.verseEnd)
          .map(({ text: verseText }) => verseText)
          .join(" ");
        if (!text.trim()) continue;
        const distractors = shuffled(uniqueCandidates.filter((item) => referenceKey(item) !== referenceKey(reference))).slice(0, 3);
        setChallenge({ reference, text, options: shuffled([reference, ...distractors]) });
        setMessage("");
        setLoadingVerse(false);
        return;
      } catch {
        if (request !== requestId.current) return;
      }
    }
    if (request !== requestId.current) return;
    setChallenge(null);
    setMessage("No usable verse text could be loaded from this list in the active Bible edition.");
    setLoadingVerse(false);
  }, [editionId]);

  useEffect(() => {
    if (!books.length) return;
    let active = true;
    const loadDailyList = async () => {
      setLoadingSchedule(true);
      setMessage("");
      try {
        let url = selectedUrl;
        let index = savedIndex;
        if (!url) {
          if (!index) {
            const response = await fetch(DAILY_VERSE_INDEX);
            if (!response.ok) throw new Error("The daily verse list could not be checked. Try again when you’re online.");
            index = await response.text();
            if (active) saveIndex(index);
          }
          url = parseDailyVerseLists(index)[0]?.url ?? "";
          if (!url) throw new Error("No daily verse list is available yet.");
          if (active) setSelectedUrl(url);
        }

        let source = savedSchedulesRef.current[url] ?? "";
        if (source && active) {
          const cachedPool = getAllScheduledVerses(source, books);
          const total = getDailyVerseCount(source);
          setPool(cachedPool);
          setListCount(total);
          setLoadingSchedule(false);
          setMessage(cachedPool.length < total ? `Offline: ${cachedPool.length} verses are available in this Bible edition.` : "Offline: using your downloaded daily verse list.");
          void chooseVerse(cachedPool);
        }

        try {
          const response = await fetch(url);
          if (!response.ok) throw new Error("The daily verse list could not be downloaded.");
          source = await response.text();
          if (!active) return;
          cacheSchedule(url, source);
          const references = getAllScheduledVerses(source, books);
          const total = getDailyVerseCount(source);
          setPool(references);
          setListCount(total);
          setLoadingSchedule(false);
          setMessage(references.length < total ? `${references.length} verses are available in this Bible edition.` : "");
          void chooseVerse(references);
        } catch (error) {
          if (!active) return;
          if (source) {
            setMessage(`Offline: ${getAllScheduledVerses(source, books).length} verses are available in this Bible edition.`);
            setLoadingSchedule(false);
          } else {
            setMessage(error instanceof Error ? error.message : "The daily verse list could not be opened.");
            setLoadingSchedule(false);
          }
        }
      } catch (error) {
        if (!active) return;
        setMessage(error instanceof Error ? error.message : "The daily verse list could not be opened.");
        setLoadingSchedule(false);
      }
    };
    void loadDailyList();
    return () => {
      active = false;
      requestId.current += 1;
    };
  }, [books, cacheSchedule, chooseVerse, saveIndex, savedIndex, selectedUrl, setSelectedUrl]);

  const correct = answerFeedback === "correct";

  return (
    <ReaderScreen>
      <Masthead>
        <Action icon="ArrowLeft" accessibilityLabel="Back to games" onPress={() => router.replace("/reading")} />
        <Text className="ml-2 flex-1 text-h3 text-foreground">Find reference</Text>
      </Masthead>
      <ScrollView className="flex-1" contentContainerClassName="gap-5 px-6 pb-8 pt-6">
        <View>
          <Text className="text-h2 text-foreground">Where is this verse?</Text>
          <Text className="mt-2 text-base leading-7 text-muted-foreground">
            Read the verse and choose its reference from your daily verse list.
          </Text>
        </View>

        {loadingSchedule && !pool.length ? <ActivityIndicator className="my-6 self-start" /> : null}
        {message ? <Text className="text-sm leading-6 text-muted-foreground">{message}</Text> : null}
        {challenge ? (
          <>
            <View className="rounded-xl border border-border bg-card p-4">
              <Text className="text-caption text-muted-foreground">
                {listCount} verses in this list{pool.length < listCount ? ` · ${pool.length} available in this Bible` : ""}
              </Text>
              <Text className="mt-3 text-lg leading-8 text-card-foreground">“{challenge.text}”</Text>
            </View>

            <View className="gap-2">
              {challenge.options.map((option) => {
                const key = referenceKey(option);
                const selected = selectedAnswer === key;
                const isCorrect = key === referenceKey(challenge.reference);
                return (
                  <Pressable
                    key={key}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    disabled={correct || loadingVerse}
                    onPress={() => {
                      setSelectedAnswer(key);
                      setAnswerFeedback(null);
                    }}
                    className={`min-h-12 flex-row items-center rounded-lg border px-4 ${
                      correct && isCorrect
                        ? "border-2 border-success bg-success/10"
                        : selected
                          ? "border-primary bg-secondary"
                          : "border-border bg-card"
                    }`}
                  >
                    <Text className={`flex-1 text-base text-card-foreground ${correct && isCorrect ? "font-bold" : ""}`}>{referenceLabel(option)}</Text>
                    {correct && isCorrect ? <Text className="text-sm font-bold text-success">Correct</Text> : null}
                  </Pressable>
                );
              })}
            </View>
            {correct ? (
              <GameFeedback tone="success" title="Correct reference">
                <Text className="text-base font-semibold text-foreground">{referenceLabel(challenge.reference)}</Text>
              </GameFeedback>
            ) : null}
            {answerFeedback === "try-again" ? (
              <GameFeedback tone="error" title="Not quite">
                <Text className="text-sm text-foreground">Try another reference.</Text>
              </GameFeedback>
            ) : null}

            <View className="flex-row gap-3">
              <Action
                label="Check answer"
                variant="primary"
                className="flex-1"
                disabled={!selectedAnswer || loadingVerse || correct}
                onPress={() => setAnswerFeedback(selectedAnswer === referenceKey(challenge.reference) ? "correct" : "try-again")}
              />
              <Action
                icon="Shuffle"
                label={loadingVerse ? "Loading" : "New verse"}
                variant="outline"
                className="flex-1"
                disabled={loadingVerse || pool.length < 4}
                onPress={() => {
                  setMessage("");
                  void chooseVerse(pool);
                }}
              />
            </View>
            {correct ? (
              <Action
                icon="BookOpen"
                label="Read this verse"
                variant="soft"
                className="self-start"
                onPress={() => {
                  openPassage(challenge.reference, true);
                  router.push(readerHrefForVerse(challenge.reference));
                }}
              />
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </ReaderScreen>
  );
}
