import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Platform, ScrollView, StyleSheet, View } from "react-native";

import { InlineVerse } from "@/components/reader/InlineVerse";
import { Action, Masthead, ReaderFooter, ReaderMenu, ReaderScreen } from "@/components/reader/ReaderUI";
import { Text } from "@/components/ui/text";
import { StudyPanel, type WordSelection } from "@/components/reader/StudyPanel";
import { cn } from "@/lib/utils";
import {
  listPassages,
  loadChapter,
  passageName,
  type Chapter,
} from "@/lib/bible/mySword";
import { copyText, shareText } from "@/lib/bible/platform";
import { currentEdition, useReader, type Bookmark } from "@/lib/bible/readerStore";
import { makeVerseDeepLink, parseIncomingVerseLink, parseVerseDeepLink } from "@/lib/bible/deepLinks";
import { useTheme } from "@/theming/ThemeProvider";

export default function Reading() {
  const router = useRouter();
  const { mode, book: linkedBook, chapter: linkedChapter, verse: linkedVerse, verseEnd: linkedVerseEnd, request: linkedRequest } =
    useLocalSearchParams<{ mode?: string; book?: string; chapter?: string; verse?: string; verseEnd?: string; request?: string }>();
  const studying = mode === "study";
  const { theme } = useTheme();
  const edition = useReader(currentEdition);
  const passage = useReader((state) => state.passage);
  const history = useReader((state) => state.history);
  const bookmarks = useReader((state) => state.bookmarks);
  const fontScale = useReader((state) => state.fontScale);
  const books = useReader((state) => state.books);
  const openPassage = useReader((state) => state.openPassage);
  const verseTarget = useReader((state) => state.verseTarget);
  const clearVerseTarget = useReader((state) => state.clearVerseTarget);
  const saveBookmark = useReader((state) => state.saveBookmark);
  const removeBookmark = useReader((state) => state.removeBookmark);
  const setFontScale = useReader((state) => state.setFontScale);
  const status = useReader((state) => state.status);
  const message = useReader((state) => state.message);
  const initialize = useReader((state) => state.initialize);
  const [wordSelection, setWordSelection] = useState<WordSelection | null>(null);
  const [selectedRange, setSelectedRange] = useState<{ start: number; end: number } | null>(null);
  const [crossReferenceVerse, setCrossReferenceVerse] = useState<number | null>(null);
  const [actionMessage, setActionMessage] = useState("");
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState<{ key: string; chapter: Chapter | null } | null>(null);
  const readingScrollView = useRef<ScrollView>(null);
  const paragraphMeasurements = useRef<Record<number, {
    top?: number;
    lines?: readonly { text: string; y: number }[];
  }>>({});
  const pendingBookmark = useRef<Bookmark | null>(null);
  const pendingVerse = useRef<{ book: number; chapter: number; verse: number; verseEnd: number } | null>(null);
  const pendingCrossReferenceVerse = useRef<number | null>(null);
  const handledDeepLink = useRef("");
  const verseScrollTarget = useRef("");
  const title = passageName(passage);
  const passageKey = edition.id + ":" + passage.book + ":" + passage.chapter;
  const chapter = result?.key === passageKey ? result.chapter : undefined;
  const passages = useMemo(() => listPassages(books), [books]);
  const index = passages.findIndex(
    ({ book, chapter: number }) => book === passage.book && number === passage.chapter,
  );
  const previous = index > 0 ? passages[index - 1] : undefined;
  const next = index >= 0 ? passages[index + 1] : undefined;

  useEffect(() => {
    paragraphMeasurements.current = {};
    const bookmarkToRestore = pendingBookmark.current;
    const verseToRestore = pendingVerse.current;
    const crossReferenceToRestore = pendingCrossReferenceVerse.current;
    if (verseToRestore?.book === passage.book && verseToRestore.chapter === passage.chapter) {
      setSelectedRange({ start: verseToRestore.verse, end: verseToRestore.verseEnd });
      pendingVerse.current = null;
    } else if (
      bookmarkToRestore?.book === passage.book &&
      bookmarkToRestore.chapter === passage.chapter
    ) {
      setSelectedRange({ start: bookmarkToRestore.start, end: bookmarkToRestore.end });
      pendingBookmark.current = null;
    } else {
      setSelectedRange(null);
    }
    setCrossReferenceVerse(crossReferenceToRestore);
    pendingCrossReferenceVerse.current = null;
    setWordSelection(null);
    setActionMessage("");
    if (status !== "ready") return;
    let active = true;
    setResult(null);
    void loadChapter(edition.id, passage)
      .then((data) => {
        if (active) setResult({ key: passageKey, chapter: data });
      })
      .catch(() => {
        if (active) setResult({ key: passageKey, chapter: null });
      });
    return () => {
      active = false;
    };
  }, [edition.id, passage, passageKey, retry, status]);

  useEffect(() => {
    if (status !== "ready") return;
    const queryReference = linkedBook && linkedChapter && linkedVerse
      ? { book: Number(linkedBook), chapter: Number(linkedChapter), verse: Number(linkedVerse), verseEnd: Number(linkedVerseEnd ?? linkedVerse) }
      : null;
    const webHash = Platform.OS === "web" && "location" in globalThis
      ? (globalThis as { location?: { hash?: string } }).location?.hash ?? ""
      : "";
    const webReference = webHash
      ? parseIncomingVerseLink(webHash)
      : null;
    const reference = queryReference && Object.values(queryReference).every(Number.isFinite)
      ? queryReference
      : webReference ?? parseVerseDeepLink(webHash);
    if (!reference) return;
    const key = `${reference.book}.${reference.chapter}.${reference.verse}-${reference.verseEnd}:${linkedRequest ?? "external"}`;
    if (handledDeepLink.current === key) return;
    handledDeepLink.current = key;
    verseScrollTarget.current = `${edition.id}:${reference.book}:${reference.chapter}:${reference.verse}`;
    pendingVerse.current = reference;
    openPassage({ book: reference.book, chapter: reference.chapter });
    if (passage.book === reference.book && passage.chapter === reference.chapter) {
      setSelectedRange({ start: reference.verse, end: reference.verseEnd });
      pendingVerse.current = null;
    }
  }, [linkedBook, linkedChapter, linkedVerse, linkedVerseEnd, linkedRequest, openPassage, passage.book, passage.chapter, status]);

  useEffect(() => {
    if (status !== "ready" || !verseTarget) return;
    const { reference, request } = verseTarget;
    verseScrollTarget.current = `${edition.id}:${reference.book}:${reference.chapter}:${reference.verse}`;
    pendingVerse.current = reference;
    if (passage.book === reference.book && passage.chapter === reference.chapter) {
      setSelectedRange({ start: reference.verse, end: reference.verseEnd });
      pendingVerse.current = null;
    } else {
      openPassage({ book: reference.book, chapter: reference.chapter });
    }
    clearVerseTarget(request);
  }, [clearVerseTarget, edition.id, openPassage, passage.book, passage.chapter, status, verseTarget]);

  useEffect(() => {
    if (!chapter || !selectedRange) return;
    const targetKey = `${passageKey}:${selectedRange.start}`;
    if (verseScrollTarget.current !== targetKey) return;
    if (Platform.OS !== "web") {
      chapter.paragraphs.forEach((paragraph, paragraphIndex) =>
        scrollNativeVerseIntoView(paragraph, paragraphIndex),
      );
      return;
    }
    const documentRef = (globalThis as typeof globalThis & { document?: Document }).document;
    const element = documentRef?.querySelector<HTMLElement>(`[data-verse-number="${selectedRange.start}"]`);
    if (!element) return;
    let scrollContainer = element.parentElement;
    while (scrollContainer && documentRef) {
      const canScroll = scrollContainer.scrollHeight > scrollContainer.clientHeight;
      const overflowY = documentRef.defaultView?.getComputedStyle(scrollContainer).overflowY;
      if (canScroll && (overflowY === "auto" || overflowY === "scroll")) break;
      scrollContainer = scrollContainer.parentElement;
    }
    if (scrollContainer && documentRef) {
      const verseTop = element.getBoundingClientRect().top;
      const containerTop = scrollContainer.getBoundingClientRect().top;
      scrollContainer.scrollTop += verseTop - containerTop - 28;
    } else {
      element.scrollIntoView({ block: "center", behavior: "auto" });
    }
    verseScrollTarget.current = "";
  }, [chapter, edition.id, passageKey, selectedRange]);

  function openCrossReference(reference: { book: number; chapter: number; verse: number }) {
    const target = { book: reference.book, chapter: reference.chapter };
    pendingVerse.current = { ...target, verse: reference.verse, verseEnd: reference.verse };
    pendingCrossReferenceVerse.current = reference.verse;
    verseScrollTarget.current = `${edition.id}:${reference.book}:${reference.chapter}:${reference.verse}`;
    setWordSelection(null);
    if (target.book === passage.book && target.chapter === passage.chapter) {
      setSelectedRange({ start: reference.verse, end: reference.verse });
      setCrossReferenceVerse(reference.verse);
      pendingVerse.current = null;
      pendingCrossReferenceVerse.current = null;
      return;
    }
    openPassage(target);
  }

  function scrollNativeVerseIntoView(
    paragraph: Chapter["paragraphs"][number],
    paragraphIndex: number,
    lines?: readonly { text: string; y: number }[],
  ) {
    if (Platform.OS === "web" || !selectedRange) return;
    const measurement = paragraphMeasurements.current[paragraphIndex] ?? {};
    if (lines) measurement.lines = lines;
    paragraphMeasurements.current[paragraphIndex] = measurement;
    const targetKey = `${passageKey}:${selectedRange.start}`;
    if (verseScrollTarget.current !== targetKey) return;
    const measuredLines = measurement.lines;
    const paragraphTop = measurement.top;
    if (!measuredLines || paragraphTop === undefined) return;
    const targetPartIndex = paragraph.findIndex((part) => part.number === selectedRange.start);
    if (targetPartIndex < 0) return;
    const targetOffset = paragraph.slice(0, targetPartIndex).reduce(
      (offset, part, index) =>
        offset + (index > 0 ? 1 : 0) + (part.showNumber ? String(part.number).length + 1 : 0) + part.text.length,
      0,
    );
    let lineOffset = 0;
    const targetLine = measuredLines.find((line, index) => {
      const isTargetLine = targetOffset < lineOffset + line.text.length || index === measuredLines.length - 1;
      lineOffset += line.text.length;
      return isTargetLine;
    });
    if (!targetLine) return;
    readingScrollView.current?.scrollTo({
      y: Math.max(0, paragraphTop + targetLine.y - 24),
      animated: true,
    });
    verseScrollTarget.current = "";
  }

  function selectVerse(number: number) {
    setActionMessage("");
    setCrossReferenceVerse(number);
    setWordSelection(null);
    if (studying) {
      setSelectedRange({ start: number, end: number });
      return;
    }
    setSelectedRange((current) => {
      if (!current) return { start: number, end: number };
      if (current.start === current.end && current.start === number) return null;
      return { start: current.start, end: number };
    });
  }

  async function runVerseAction(action: "copy" | "share") {
    if (!selectedRange || !chapter) return;
    const start = Math.min(selectedRange.start, selectedRange.end);
    const end = Math.max(selectedRange.start, selectedRange.end);
    const verses = chapter.verses.filter((verse) => verse.number >= start && verse.number <= end);
    const reference = title + ":" + start + (end > start ? "–" + end : "");
    const link = makeVerseDeepLink({ book: passage.book, chapter: passage.chapter, verse: start, verseEnd: end });
    const text = verses.map((verse) => verse.text).join(" ") + "\n\n" + reference + " (" + edition.abbreviation + ")\n" + link;
    try {
      if (action === "copy") {
        await copyText(text);
        setActionMessage("Verse copied.");
      } else {
        const outcome = await shareText(text);
        setActionMessage(outcome === "copied" ? "Verse copied for sharing." : "");
      }
    } catch {
      setActionMessage(
        action === "copy" ? "Could not copy the verse." : "Could not share the verse.",
      );
    }
  }

  function toggleBookmark() {
    if (!selectedRange) return;
    const start = Math.min(selectedRange.start, selectedRange.end);
    const end = Math.max(selectedRange.start, selectedRange.end);
    const bookmark: Bookmark = { book: passage.book, chapter: passage.chapter, start, end };
    const alreadySaved = bookmarks.some(
      (item) =>
        item.book === bookmark.book &&
        item.chapter === bookmark.chapter &&
        item.start === bookmark.start &&
        item.end === bookmark.end,
    );
    if (alreadySaved) {
      removeBookmark(bookmark);
      setActionMessage("Bookmark removed.");
    } else {
      saveBookmark(bookmark);
      setActionMessage("Bookmark saved.");
    }
  }

  function openBookmark(bookmark: Bookmark) {
    if (bookmark.book === passage.book && bookmark.chapter === passage.chapter) {
      pendingBookmark.current = null;
      setSelectedRange({ start: bookmark.start, end: bookmark.end });
      return;
    }
    pendingBookmark.current = bookmark;
    openPassage({ book: bookmark.book, chapter: bookmark.chapter });
  }

  const hasTags = useMemo(
    () =>
      chapter?.paragraphs.some((paragraph) =>
        paragraph.some((verse) => verse.words.some((word) => word.codes.length > 0)),
      ) ?? false,
    [chapter],
  );
  const hasText = Boolean(chapter && chapter.paragraphs.length);

  return (
    <ReaderScreen>
      <Masthead>
        <ReaderMenu
          studying={studying}
          fontScale={fontScale}
          onFontScaleChange={setFontScale}
          history={history}
          bookmarks={bookmarks}
          passageLabel={passageName}
          bookmarkLabel={(item) =>
            passageName(item) + ":" + item.start + (item.end > item.start ? "–" + item.end : "")
          }
          onOpenHistoryPassage={(item) => openPassage(item)}
          onOpenBookmark={openBookmark}
          onRemoveBookmark={removeBookmark}
          onLibrary={() => router.push("/library")}
          onSearch={() => router.push("/search")}
          onReadingPlans={() => router.push("/plans")}
          onMemorize={() => router.push("/memorize")}
          onToday={() => router.push("/today")}
          onStudyMode={() => {
            setSelectedRange(null);
            setWordSelection(null);
            router.setParams({ mode: studying ? "reading" : "study" });
          }}
        />
        <Action
          label={title}
          accessibilityLabel={title + ", choose book and chapter"}
          accessibilityHint="Opens the passage picker"
          trail="ChevronDown"
          className="min-w-0 flex-1 justify-start px-0"
          textClassName="shrink text-h2 text-foreground"
          onPress={() => router.push("/passage")}
        />
        <Action
          icon="ChevronLeft"
          accessibilityLabel="Previous chapter"
          disabled={!previous}
          onPress={() => previous && openPassage(previous)}
        />
        <Action
          icon="ChevronRight"
          accessibilityLabel="Next chapter"
          disabled={!next}
          onPress={() => next && openPassage(next)}
        />
      </Masthead>
      {status === "loading" || (status === "ready" && chapter === undefined) ? (
        <View className="flex-1 items-center justify-center gap-3 px-7">
          <ActivityIndicator color={theme.colors.primary} />
          <Text className="text-caption text-muted-foreground">Opening Bible…</Text>
        </View>
      ) : status === "error" || !hasText ? (
        <View className="flex-1 items-center justify-center gap-3 px-7">
          <Text className="text-center text-h2 text-foreground">
            {status === "error" ? message : "This passage is unavailable."}
          </Text>
          <View className="flex-row gap-2">
            <Action
              label="Try again"
              variant="soft"
              onPress={() =>
                status === "error" ? void initialize() : setRetry((count) => count + 1)
              }
            />
            <Action
              label="Choose passage"
              variant="primary"
              disabled={status === "error"}
              onPress={() => router.push("/passage")}
            />
          </View>
        </View>
      ) : (
        <ScrollView
          ref={readingScrollView}
          key={passageKey}
          className="flex-1"
          contentContainerClassName="gap-4 px-7 pb-8 pt-5"
          showsVerticalScrollIndicator={false}
        >
          {message ? (
            <Text accessibilityLiveRegion="polite" className="text-caption text-muted-foreground">
              {message}
            </Text>
          ) : null}
          {chapter?.title ? (
            <Text className="text-subtitle text-muted-foreground">{chapter.title}</Text>
          ) : null}
          {chapter?.paragraphs.map((paragraph, paragraphIndex) => (
            <Text
              key={paragraphIndex}
              className={cn(
                "text-body leading-[30px] text-foreground",
                edition.rightToLeft && "text-right",
              )}
              style={[
                edition.rightToLeft ? styles.rightToLeft : undefined,
                { fontSize: 19 * fontScale, lineHeight: 30 * fontScale },
              ]}
              onLayout={(event) => {
                const measurement = paragraphMeasurements.current[paragraphIndex] ?? {};
                measurement.top = event.nativeEvent.layout.y;
                paragraphMeasurements.current[paragraphIndex] = measurement;
                scrollNativeVerseIntoView(paragraph, paragraphIndex);
              }}
              onTextLayout={(event) =>
                scrollNativeVerseIntoView(paragraph, paragraphIndex, event.nativeEvent.lines)
              }
            >
              {paragraph.map((verse, partIndex) => (
                <InlineVerse
                  key={partIndex}
                  verse={verse}
                  reference={title + ":" + verse.number}
                  selected={Boolean(
                    selectedRange &&
                      verse.number >= Math.min(selectedRange.start, selectedRange.end) &&
                      verse.number <= Math.max(selectedRange.start, selectedRange.end),
                  )}
                  spaced={partIndex > 0}
                  onSelect={() => selectVerse(verse.number)}
                  activeWord={wordSelection?.word}
                  onStudyWord={
                    studying
                      ? (word) =>
                          {
                          setCrossReferenceVerse(null);
                          setSelectedRange(null);
                          setWordSelection({
                            word,
                            reference: title + (verse.number > 0 ? ":" + verse.number : ""),
                          });
                          }
                      : undefined
                  }
                />
              ))}
            </Text>
          ))}
        </ScrollView>
      )}
      {studying ? (
        <StudyPanel
          selected={wordSelection}
          hasTags={hasTags}
          crossReference={
            crossReferenceVerse === null
              ? null
              : { ...passage, verse: crossReferenceVerse }
          }
          books={books}
          onOpenPassage={openCrossReference}
          onCloseCrossReference={() => {
            setCrossReferenceVerse(null);
            setSelectedRange(null);
          }}
          onCloseWord={() => setWordSelection(null)}
        />
      ) : null}
      {!studying && selectedRange ? (
        <ReaderFooter>
          <View className="mb-2 flex-row items-center justify-between">
            <Text className="text-h4 text-foreground">
              {title}:{Math.min(selectedRange.start, selectedRange.end)}
              {selectedRange.start !== selectedRange.end
                ? "–" + Math.max(selectedRange.start, selectedRange.end)
                : ""}
            </Text>
            <Text className="text-caption text-muted-foreground">{edition.abbreviation}</Text>
          </View>
          <Text className="mb-2 text-caption text-muted-foreground">
            Tap another verse to extend the selection.
          </Text>
          <View className="flex-row gap-2">
            <Action
              icon="Copy"
              label="Copy"
              variant="soft"
              className="flex-1"
              onPress={() => void runVerseAction("copy")}
            />
            <Action
              icon="Share2"
              label="Share"
              variant="primary"
              className="flex-1"
              onPress={() => void runVerseAction("share")}
            />
            <Action
              icon="Bookmark"
              label={bookmarks.some(
                (item) =>
                  item.book === passage.book &&
                  item.chapter === passage.chapter &&
                  item.start === Math.min(selectedRange.start, selectedRange.end) &&
                  item.end === Math.max(selectedRange.start, selectedRange.end),
              ) ? "Saved" : "Save"}
              variant="soft"
              className="flex-1"
              onPress={toggleBookmark}
            />
            <Action
              icon="X"
              accessibilityLabel="Clear selection"
              onPress={() => {
                setSelectedRange(null);
                setActionMessage("");
              }}
            />
          </View>
          {actionMessage ? (
            <Text
              accessibilityLiveRegion="polite"
              className="mt-2 text-caption text-muted-foreground"
            >
              {actionMessage}
            </Text>
          ) : null}
        </ReaderFooter>
      ) : null}
    </ReaderScreen>
  );
}

const styles = StyleSheet.create({
  rightToLeft: { writingDirection: "rtl" },
});
