import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";

import { Action, Masthead, ReaderScreen } from "@/components/reader/ReaderUI";
import { GameFeedback } from "@/components/reader/GameFeedback";
import { Text } from "@/components/ui/text";
import { getAllCachedScheduledVerses, parseDailyVerseLists, type DailyVerseReference } from "@/lib/bible/dailyVerses";
import { loadChapter, passageName } from "@/lib/bible/mySword";
import { readerHrefForVerse } from "@/lib/bible/deepLinks";
import { useReader } from "@/lib/bible/readerStore";

const DAILY_VERSE_INDEX = "https://alkitabsaja.github.io/assets/dailyverse.list";
type WordToken = { id: number; text: string };
type Challenge = { reference: DailyVerseReference; words: WordToken[]; text: string };

function shuffled<T>(items: T[]) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

function scrambleWords(words: WordToken[]) {
  if (words.length < 2) return words;
  let result = shuffled(words);
  if (result.every((word, index) => word.id === words[index]?.id)) {
    result = [...result.slice(1), result[0]!];
  }
  return result;
}

export default function VerseScramble() {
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
  const challengeRequest = useRef(0);
  const [pool, setPool] = useState<DailyVerseReference[]>([]);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [available, setAvailable] = useState<WordToken[]>([]);
  const [placed, setPlaced] = useState<WordToken[]>([]);
  const [loadingSchedule, setLoadingSchedule] = useState(true);
  const [loadingVerse, setLoadingVerse] = useState(false);
  const [scheduleMessage, setScheduleMessage] = useState("");
  const [feedback, setFeedback] = useState<"correct" | "try-again" | "give-up" | null>(null);

  const chooseVerse = useCallback(async (candidates: DailyVerseReference[], currentBookList = books) => {
    if (!candidates.length) return;
    const request = challengeRequest.current + 1;
    challengeRequest.current = request;
    setLoadingVerse(true);
    setFeedback(null);
    setPlaced([]);
    for (const reference of shuffled(candidates)) {
      try {
        const chapter = await loadChapter(editionId, reference);
        if (request !== challengeRequest.current) return;
        const text = chapter.verses
          .filter(({ number }) => number >= reference.verse && number <= reference.verseEnd)
          .map(({ text: verseText }) => verseText)
          .join(" ");
        const words = text.trim().split(/\s+/).filter(Boolean).map((word, id) => ({ id, text: word }));
        if (!text || words.length < 2) continue;
        const nextChallenge = { reference, words, text };
        setChallenge(nextChallenge);
        setAvailable(scrambleWords(words));
        setScheduleMessage("");
        setLoadingVerse(false);
        return;
      } catch {
        if (request !== challengeRequest.current) return;
        // Keep looking through the daily list for a reference supported by this edition.
      }
    }
    if (request !== challengeRequest.current) return;
    setChallenge(null);
    setAvailable([]);
    setLoadingVerse(false);
    setScheduleMessage(
      currentBookList.length
        ? "No usable daily verses were found in this Bible edition. Try another edition or refresh the list."
        : "Open a Bible edition before starting a verse game.",
    );
  }, [books, editionId]);

  useEffect(() => {
    if (!books.length) return;
    let active = true;
    const loadDailyList = async () => {
      setLoadingSchedule(true);
      setScheduleMessage("");
      try {
        const cachedSchedules = savedSchedulesRef.current;
        const cachedPool = getAllCachedScheduledVerses(cachedSchedules, books);
        if (active && cachedPool.length) {
          setPool(cachedPool);
          setLoadingSchedule(false);
          setScheduleMessage(`Using ${cachedPool.length} verses from downloaded lists.`);
          void chooseVerse(cachedPool);
        }
        let url = selectedUrl || Object.keys(cachedSchedules)[0] || "";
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

        let source = cachedSchedules[url] ?? "";

        try {
          const response = await fetch(url);
          if (!response.ok) throw new Error("The daily verse list could not be downloaded.");
          source = await response.text();
          if (!active) return;
          cacheSchedule(url, source);
          const updatedSchedules = Object.fromEntries(Object.entries({ ...cachedSchedules, [url]: source }).slice(-8));
          const references = getAllCachedScheduledVerses(updatedSchedules, books);
          setPool(references);
          setLoadingSchedule(false);
          setScheduleMessage(`Using ${references.length} verses from downloaded lists.`);
          if (references.length) void chooseVerse(references);
        } catch (error) {
          if (!active) return;
          if (cachedPool.length) {
            setScheduleMessage(`Offline: using ${cachedPool.length} verses from downloaded lists.`);
            setLoadingSchedule(false);
          } else if (source) {
            const offlinePool = getAllCachedScheduledVerses(cachedSchedules, books);
            setPool(offlinePool);
            setScheduleMessage(`Offline: using ${offlinePool.length} verses from downloaded lists.`);
            setLoadingSchedule(false);
            if (offlinePool.length) void chooseVerse(offlinePool);
          } else {
            setScheduleMessage(error instanceof Error ? error.message : "The daily verse list could not be opened.");
            setLoadingSchedule(false);
          }
        }
      } catch (error) {
        if (!active) return;
        setScheduleMessage(error instanceof Error ? error.message : "The daily verse list could not be opened.");
        setLoadingSchedule(false);
      }
    };
    void loadDailyList();
    return () => {
      active = false;
      challengeRequest.current += 1;
    };
  }, [books, cacheSchedule, chooseVerse, saveIndex, savedIndex, selectedUrl, setSelectedUrl]);

  function addWord(word: WordToken) {
    setAvailable((current) => current.filter(({ id }) => id !== word.id));
    setPlaced((current) => [...current, word]);
    setFeedback(null);
  }

  function removeWord(word: WordToken) {
    setPlaced((current) => current.filter(({ id }) => id !== word.id));
    setAvailable((current) => [...current, word]);
    setFeedback(null);
  }

  function checkAnswer() {
    if (!challenge || placed.length !== challenge.words.length) return;
    setFeedback(placed.every((word, index) => word.id === challenge.words[index]?.id) ? "correct" : "try-again");
  }

  const canCheck = Boolean(challenge && placed.length === challenge.words.length);

  return (
    <ReaderScreen>
      <Masthead>
        <Action icon="ArrowLeft" accessibilityLabel="Back to reading" onPress={() => router.replace("/reading")} />
        <Text className="ml-2 flex-1 text-h3 text-foreground">Verse scramble</Text>
      </Masthead>
      <ScrollView className="flex-1" contentContainerClassName="gap-5 px-6 pb-8 pt-6">
        <View>
          <Text className="text-h2 text-foreground">Put the verse in order</Text>
          <Text className="mt-2 text-base leading-7 text-muted-foreground">
            Tap the words in order. Each round uses a random verse from your downloaded daily verse lists.
          </Text>
        </View>

        {loadingSchedule && !pool.length ? <ActivityIndicator className="my-6 self-start" /> : null}
        {scheduleMessage ? <Text className="text-sm leading-6 text-muted-foreground">{scheduleMessage}</Text> : null}

        {challenge ? (
          <>
            <View className="rounded-xl border border-border bg-card px-4 py-4">
              <Text className="text-caption text-muted-foreground">
                {pool.length} verses available from downloaded lists
              </Text>
              <Text className="mt-1 text-h4 text-card-foreground">{challenge.reference.theme || "Daily verse"}</Text>
              <Text className="mt-2 text-sm text-muted-foreground">{placed.length} of {challenge.words.length} words placed</Text>
            </View>

            <View className="min-h-24 flex-row flex-wrap content-start gap-2 rounded-xl border border-border bg-card p-4">
              {placed.map((word) => (
                <Pressable
                  key={word.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${word.text} from your answer`}
                  onPress={() => removeWord(word)}
                  className="rounded-lg bg-secondary px-3 py-2"
                >
                  <Text className="text-sm text-secondary-foreground">{word.text}</Text>
                </Pressable>
              ))}
              {!placed.length ? <Text className="text-sm text-muted-foreground">Your answer will appear here.</Text> : null}
            </View>

            {feedback === "correct" || feedback === "give-up" ? (
              <GameFeedback tone={feedback === "correct" ? "success" : "reveal"} title={feedback === "correct" ? "Correct!" : "Verse revealed"}>
                {feedback === "give-up" ? (
                  <View className="gap-1">
                    <Text className="text-sm font-semibold text-card-foreground">Your arrangement</Text>
                    <Text className="text-base leading-7 text-card-foreground">
                      {placed.length ? placed.map(({ text }) => text).join(" ") : "You hadn’t arranged any words yet."}
                    </Text>
                  </View>
                ) : null}
                {feedback === "give-up" ? <Text className="mt-2 text-sm font-semibold text-card-foreground">Correct verse</Text> : null}
                <Text className="text-base leading-7 text-card-foreground">“{challenge.text}”</Text>
                <Text className="text-sm text-muted-foreground">
                  {passageName(challenge.reference)}:{challenge.reference.verse}
                  {challenge.reference.verseEnd > challenge.reference.verse ? `–${challenge.reference.verseEnd}` : ""}
                </Text>
                <Action
                  icon="BookOpen"
                  label="Read this verse"
                  variant="soft"
                  className="mt-1 self-start"
                  onPress={() => {
                    openPassage(challenge.reference, true);
                    router.push(readerHrefForVerse(challenge.reference));
                  }}
                />
              </GameFeedback>
            ) : null}
            {feedback === "try-again" ? (
              <GameFeedback tone="error" title="Not quite">
                <Text className="text-sm text-foreground">Tap words in your answer to move them back, then try again.</Text>
              </GameFeedback>
            ) : null}

            <View className="flex-row flex-wrap gap-2">
              {available.map((word) => (
                <Pressable
                  key={word.id}
                  accessibilityRole="button"
                  onPress={() => addWord(word)}
                  className="rounded-lg border border-border bg-card px-3 py-2.5 active:bg-muted"
                >
                  <Text className="text-sm text-card-foreground">{word.text}</Text>
                </Pressable>
              ))}
            </View>

            <View className="flex-row gap-3">
              <Action
                label="Check verse"
                variant="primary"
                className="flex-1"
                disabled={!canCheck || feedback === "correct" || feedback === "give-up"}
                onPress={checkAnswer}
              />
              <Action
                icon="Shuffle"
                label={loadingVerse ? "Loading" : "New verse"}
                variant="outline"
                className="flex-1"
                disabled={loadingVerse || !pool.length}
                onPress={() => void chooseVerse(pool)}
              />
            </View>
            <Action
              label="Give up"
              variant="plain"
              className="self-center"
              disabled={loadingVerse || feedback === "correct" || feedback === "give-up"}
              onPress={() => {
                setFeedback("give-up");
              }}
            />
          </>
        ) : null}
      </ScrollView>
    </ReaderScreen>
  );
}
