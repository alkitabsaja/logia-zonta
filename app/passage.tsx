import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { FlatList, Pressable, ScrollView, View, useWindowDimensions } from "react-native";

import { Action, Masthead, ReaderScreen } from "@/components/reader/ReaderUI";
import { Text } from "@/components/ui/text";
import LucideIcon from "@/lib/icons/LucideIcon";
import { loadChapter, passageName } from "@/lib/bible/mySword";
import { currentEdition, useReader } from "@/lib/bible/readerStore";
import { readerHrefForVerse } from "@/lib/bible/deepLinks";
import { cn } from "@/lib/utils";

export default function PassagePicker() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const columns = width < 354 ? 5 : 6;
  const edition = useReader(currentEdition);
  const passage = useReader((state) => state.passage);
  const books = useReader((state) => state.books);
  const status = useReader((state) => state.status);
  const openPassage = useReader((state) => state.openPassage);
  const [bookChoice, setBookChoice] = useState<number>();
  const selectedBook = bookChoice ?? passage.book;
  const [choosingBook, setChoosingBook] = useState(false);
  const [chapterChoice, setChapterChoice] = useState<number>();
  const [verseNumbers, setVerseNumbers] = useState<number[]>([]);
  const book = books.find(({ id }) => id === selectedBook);
  const showBooks = choosingBook || !book;
  const chapters = book?.chapters ?? [];
  const selectedChapter = chapterChoice ?? passage.chapter;
  useEffect(() => {
    let active = true;
    setVerseNumbers([]);
    if (chapterChoice === undefined) return () => { active = false; };
    void loadChapter(edition.id, { book: selectedBook, chapter: chapterChoice }).then((result) => {
      if (active) setVerseNumbers(result.verses.map(({ number }) => number));
    }).catch(() => {
      if (active) setVerseNumbers([]);
    });
    return () => { active = false; };
  }, [chapterChoice, edition.id, selectedBook]);
  const sections = [
    { title: "Old Testament", data: books.filter(({ id }) => id <= 39) },
    { title: "New Testament", data: books.filter(({ id }) => id >= 40 && id <= 66) },
  ].filter(({ data }) => data.length);

  function backToReading() {
    if (router.canGoBack()) router.back();
    else router.replace("/reading");
  }

  return (
    <ReaderScreen>
      <Masthead>
        <Action
          icon="ChevronLeft"
          accessibilityLabel="Back to Reading"
          className="-ml-2"
          onPress={backToReading}
        />
        <Text accessibilityRole="header" className="flex-1 text-h2 text-foreground">
          Choose passage
        </Text>
        <Action
          label={edition.abbreviation}
          accessibilityLabel={edition.abbreviation + ", open Bible library"}
          onPress={() => router.push("/library")}
        />
      </Masthead>
      {books.length ? (
        <View className="min-h-[58px] flex-row items-center gap-1 border-b border-border bg-card px-6">
          <Action
            label="Books"
            className="px-1.5"
            onPress={() => setChoosingBook(true)}
            accessibilityState={{ selected: showBooks }}
          />
          {book && !showBooks ? (
            <>
              <LucideIcon name="ChevronRight" className="h-4 w-4 text-muted-foreground" />
              <Action
                label={book.name}
                accessibilityLabel={"Change book, " + book.name}
                className="px-1.5"
                onPress={() => setChoosingBook(true)}
              />
              <LucideIcon name="ChevronRight" className="h-4 w-4 text-muted-foreground" />
              <Action label="Chapter" className="px-1.5" onPress={() => setChapterChoice(undefined)} />
              {chapterChoice !== undefined ? <>
                <LucideIcon name="ChevronRight" className="h-4 w-4 text-muted-foreground" />
                <Text className="text-caption text-muted-foreground">Verse</Text>
              </> : null}
            </>
          ) : null}
        </View>
      ) : null}
      {!books.length ? (
        <View className="flex-1 items-center justify-center gap-3 px-6">
          <Text className="text-center text-h2 text-foreground">
            {status === "loading" ? "Opening Bible…" : "No readable books"}
          </Text>
          {status === "error" ? (
            <Action label="Back to Reading" variant="soft" onPress={backToReading} />
          ) : null}
        </View>
      ) : showBooks ? (
        <ScrollView
          key="books"
          className="flex-1"
          contentContainerClassName="gap-7 px-6 pb-7 pt-5"
          showsVerticalScrollIndicator={false}
        >
          {sections.map((section) => (
            <View key={section.title}>
              <Text accessibilityRole="header" className="mb-3 text-h2 text-foreground">
                {section.title}
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {section.data.map((item) => {
                  const selected = item.id === selectedBook;
                  return (
                    <Pressable
                      key={item.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      className={cn(
                        "min-h-11 justify-center rounded-md border px-3 active:opacity-70",
                        selected ? "border-primary bg-secondary" : "border-border bg-card",
                      )}
                      onPress={() => {
                        setBookChoice(item.id);
                        setChapterChoice(undefined);
                        setChoosingBook(false);
                      }}
                    >
                      <Text className="text-button text-foreground">{item.name}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}
        </ScrollView>
      ) : (
        <FlatList
          key={(chapterChoice === undefined ? "chapters-" : "verses-") + selectedBook + "-" + (chapterChoice ?? "") + "-" + columns}
          className="flex-1"
          contentContainerClassName="px-6 pb-5 pt-5"
          data={chapterChoice === undefined ? chapters : verseNumbers}
          numColumns={columns}
          keyExtractor={(chapter) => String(chapter)}
          ListHeaderComponent={
            <Text accessibilityRole="header" className="mb-3 text-h2 text-foreground">
              {chapterChoice === undefined ? "Choose a chapter" : "Choose a verse"}
            </Text>
          }
          renderItem={({ item }) => {
            const isCurrent = chapterChoice === undefined
              ? selectedBook === passage.book && item === passage.chapter
              : false;
            return (
              <View className={cn("p-[3px]", columns === 5 ? "w-1/5" : "w-1/6")}>
                <Action
                  label={String(item)}
                  accessibilityLabel={chapterChoice === undefined ? passageName({ book: selectedBook, chapter: item }) : `Verse ${item}`}
                  accessibilityState={{ selected: isCurrent }}
                  variant={isCurrent ? "soft" : "outline"}
                  className={cn("min-w-0 px-0", isCurrent && "border border-primary")}
                  onPress={() => {
                    if (chapterChoice === undefined) {
                      setChapterChoice(item);
                    } else {
                      const verse = { book: selectedBook, chapter: selectedChapter, verse: item, verseEnd: item };
                      openPassage(verse, true);
                      router.replace(readerHrefForVerse(verse));
                    }
                  }}
                />
              </View>
            );
          }}
        />
      )}
    </ReaderScreen>
  );
}
