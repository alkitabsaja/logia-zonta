import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Keyboard, Pressable, ScrollView, View } from "react-native";

import { Action, Masthead, ReaderScreen } from "@/components/reader/ReaderUI";
import { Text } from "@/components/ui/text";
import { Input } from "@/components/ui/input";
import {
  passageName,
  searchVerses,
  type VerseSearchResult,
  type VerseSearchMode,
  type VerseSearchScope,
} from "@/lib/bible/mySword";
import { currentEdition, useReader } from "@/lib/bible/readerStore";
import { readerHrefForVerse } from "@/lib/bible/deepLinks";
import { useTheme } from "@/theming/ThemeProvider";

const scopes: { id: VerseSearchScope; label: string }[] = [
  { id: "chapter", label: "This chapter" },
  { id: "book", label: "This book" },
  { id: "ot", label: "Old Testament" },
  { id: "nt", label: "New Testament" },
  { id: "all", label: "All" },
];

export default function Search() {
  const router = useRouter();
  const { theme } = useTheme();
  const edition = useReader(currentEdition);
  const passage = useReader((state) => state.passage);
  const openPassage = useReader((state) => state.openPassage);
  const searchHistory = useReader((state) => state.searchHistory);
  const addSearchHistory = useReader((state) => state.addSearchHistory);
  const [scope, setScope] = useState<VerseSearchScope>("all");
  const [mode, setMode] = useState<VerseSearchMode>("all-words");
  const [wholeWord, setWholeWord] = useState(false);
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [results, setResults] = useState<VerseSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showOptions, setShowOptions] = useState(true);

  useEffect(() => {
    if (!submittedQuery) {
      setResults([]);
      setLoading(false);
      setError("");
      return;
    }
    let active = true;
    setLoading(true);
    setError("");
    void searchVerses(edition.id, submittedQuery, scope, passage, mode, wholeWord)
      .then((rows) => {
        if (active) setResults(rows);
      })
      .catch(() => {
        if (active) setError("Search could not be completed. Try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [edition.id, passage, scope, submittedQuery, mode, wholeWord]);

  function submitSearch() {
    Keyboard.dismiss();
    const value = query.trim();
    if (!value) return;
    setSubmittedQuery(value);
    addSearchHistory({ query: value, scope, mode, wholeWord });
    setShowOptions(false);
  }

  function openResult(result: VerseSearchResult) {
    openPassage({ book: result.book, chapter: result.chapter }, true);
    router.push(readerHrefForVerse({
      book: result.book,
      chapter: result.chapter,
      verse: result.verse,
      verseEnd: result.verse,
    }));
  }

  function renderHighlightedText(text: string) {
    const terms = (mode === "phrase" ? [submittedQuery] : submittedQuery.split(/\s+/))
      .map((term) => term.trim())
      .filter(Boolean)
      .sort((left, right) => right.length - left.length);
    if (!terms.length) return text;
    const escapedTerms = terms.map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const matcher = new RegExp(`(${escapedTerms.join("|")})`, "gi");
    const highlight = { backgroundColor: theme.colors.secondary };
    return text.split(matcher).map((part, index) =>
      terms.some((term) => part.toLocaleLowerCase() === term.toLocaleLowerCase())
        ? <Text key={`${index}:${part}`} style={highlight}>{part}</Text>
        : part,
    );
  }

  return (
    <ReaderScreen>
      <Masthead>
        <Action
          icon="ArrowLeft"
          accessibilityLabel="Back to reading"
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/reading"))}
        />
        <Text className="flex-1 text-h2 text-foreground">Search the Bible</Text>
        <Text className="text-caption text-muted-foreground">{edition.abbreviation}</Text>
      </Masthead>
      <View className="gap-3 px-6 pb-3 pt-5">
        <View className="flex-row gap-2">
          <Input
            accessibilityLabel="Search words or phrase"
            className="h-12 flex-1"
            value={query}
            onChangeText={(value) => {
              setQuery(value);
              if (!value.trim()) {
                setSubmittedQuery("");
                setShowOptions(true);
              }
            }}
            onSubmitEditing={submitSearch}
            returnKeyType="search"
            placeholder="Search words or phrase"
            autoCapitalize="none"
          />
          <Action
            icon="Search"
            accessibilityLabel="Search"
            variant="primary"
            onPress={submitSearch}
          />
        </View>
        <View className="flex-row items-center justify-between">
          <Text className="text-caption text-muted-foreground">
            {scopes.find((item) => item.id === scope)?.label} · {mode === "phrase" ? "Exact phrase" : "All words"}{wholeWord ? " · Whole word" : ""}
          </Text>
          <Action label={showOptions ? "Hide options" : "Search options"} icon={showOptions ? "ChevronUp" : "SlidersHorizontal"} variant="plain" className="min-h-8 px-2" textClassName="text-caption" onPress={() => setShowOptions((value) => !value)} />
        </View>
        {showOptions ? <View className="gap-3 rounded-lg border border-border bg-card p-3">
          <View className="gap-2">
            <Text className="text-caption text-muted-foreground">Search in</Text>
            <View className="flex-row flex-wrap gap-2">
              {scopes.map((item) => <Action key={item.id} label={item.label} accessibilityState={{ selected: scope === item.id }} variant={scope === item.id ? "soft" : "outline"} className="min-h-9 min-w-0 rounded-full px-3" textClassName="text-caption" onPress={() => setScope(item.id)} />)}
            </View>
          </View>
          <View className="gap-2">
            <Text className="text-caption text-muted-foreground">Match</Text>
            <View className="flex-row flex-wrap gap-2">
              <Action label="All words" accessibilityState={{ selected: mode === "all-words" }} variant={mode === "all-words" ? "soft" : "outline"} className="min-h-9 min-w-0 rounded-full px-3" textClassName="text-caption" onPress={() => setMode("all-words")} />
              <Action label="Exact phrase" accessibilityState={{ selected: mode === "phrase" }} variant={mode === "phrase" ? "soft" : "outline"} className="min-h-9 min-w-0 rounded-full px-3" textClassName="text-caption" onPress={() => setMode("phrase")} />
              <Action label={wholeWord ? "Whole word" : "Whole word off"} accessibilityState={{ selected: wholeWord }} variant={wholeWord ? "soft" : "outline"} className="min-h-9 min-w-0 rounded-full px-3" textClassName="text-caption" onPress={() => setWholeWord((value) => !value)} />
            </View>
          </View>
        </View> : null}
        <Text className="text-caption text-muted-foreground">
          {scope === "chapter"
            ? "Searching " + passageName(passage)
            : scope === "book"
              ? "Searching " + passageName({ ...passage, chapter: 1 }).replace(/ 1$/, "")
              : scope === "ot"
                ? "Searching the Old Testament"
                : scope === "nt"
                  ? "Searching the New Testament"
                  : "Searching this edition"}
        </Text>
      </View>
      {submittedQuery && !loading && !error && results.length ? <FlatList
        className="flex-1"
        contentContainerClassName="gap-2 px-6 pb-8"
        data={results}
        keyExtractor={(result, index) => `${result.book}:${result.chapter}:${result.verse}:${index}`}
        ListHeaderComponent={<Text className="pb-1 text-caption text-muted-foreground">{results.length} {results.length === 1 ? "match" : "matches"}</Text>}
        renderItem={({ item: result }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => openResult(result)}
            className="rounded-lg border border-border bg-card p-4 active:opacity-70"
          >
            <Text className="mb-1 text-button text-primary">
              {passageName(result)}:{result.verse}
            </Text>
            <Text className="text-body leading-6 text-foreground">{renderHighlightedText(result.text)}</Text>
          </Pressable>
        )}
      /> : <ScrollView className="flex-1" contentContainerClassName="gap-2 px-6 pb-8">
        {!submittedQuery ? (
          <View className="gap-3 rounded-lg bg-card px-5 py-5">
            {searchHistory.length ? <>
              <Text className="text-button text-foreground">Recent searches</Text>
              {searchHistory.map((item, index) => <Pressable key={`${item.query}:${item.scope}:${item.mode}:${item.wholeWord}:${index}`} onPress={() => { setQuery(item.query); setScope(item.scope); setMode(item.mode); setWholeWord(item.wholeWord); setSubmittedQuery(item.query); setShowOptions(false); }} className="flex-row items-center gap-3 border-b border-border py-2">
                <Text className="text-caption text-muted-foreground">↻</Text><Text className="flex-1 text-body text-foreground">{item.query}</Text><Text className="text-caption text-muted-foreground">Search</Text>
              </Pressable>)}
            </> : null}
            <View className="items-center gap-2 py-5">
            <Text className="text-h3 text-foreground">Find a verse</Text>
            <Text className="text-center text-body text-muted-foreground">
              Search the text in your current Bible edition.
            </Text>
            </View>
          </View>
        ) : loading ? (
          <View className="items-center gap-3 py-10">
            <ActivityIndicator color={theme.colors.primary} />
            <Text className="text-caption text-muted-foreground">Searching…</Text>
          </View>
        ) : error ? (
          <Text accessibilityLiveRegion="polite" className="py-8 text-center text-body text-destructive">
            {error}
          </Text>
        ) : (
          <View className="items-center gap-2 rounded-lg bg-card px-6 py-10">
            <Text className="text-h3 text-foreground">No matches found</Text>
            <Text className="text-center text-body text-muted-foreground">
              Try another word or choose a wider search area.
            </Text>
          </View>
        )}
      </ScrollView>}
    </ReaderScreen>
  );
}
