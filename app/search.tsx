import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Keyboard, Pressable, ScrollView, View } from "react-native";

import { Action, Masthead, ReaderScreen } from "@/components/reader/ReaderUI";
import { Text } from "@/components/ui/text";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import {
  passageName,
  searchVerses,
  type VerseSearchResult,
  type VerseSearchMode,
  type VerseSearchScope,
} from "@/lib/bible/mySword";
import { currentEdition, useReader } from "@/lib/bible/readerStore";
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
  const [scope, setScope] = useState<VerseSearchScope>("chapter");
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
    router.push("/reading");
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
        {showOptions ? <View className="gap-2 rounded-lg border border-border bg-card p-3">
          <Select value={{ value: scope, label: scopes.find((item) => item.id === scope)?.label ?? "This chapter" }} onValueChange={(option) => option && setScope(option.value as VerseSearchScope)}>
            <SelectTrigger accessibilityLabel="Search area"><Text className="text-sm text-foreground">{scopes.find((item) => item.id === scope)?.label ?? "This chapter"}</Text></SelectTrigger>
            <SelectContent>{scopes.map((item) => <SelectItem key={item.id} label={item.label} value={item.id}>{item.label}</SelectItem>)}</SelectContent>
          </Select>
          <View className="flex-row gap-2">
            <Select value={{ value: mode, label: mode === "phrase" ? "Exact phrase" : "All words" }} onValueChange={(option) => option && setMode(option.value as VerseSearchMode)}>
              <SelectTrigger className="flex-1" accessibilityLabel="Match type"><Text className="text-sm text-foreground">{mode === "phrase" ? "Exact phrase" : "All words"}</Text></SelectTrigger>
              <SelectContent>
                <SelectItem label="All words" value="all-words">All words</SelectItem>
                <SelectItem label="Exact phrase" value="phrase">Exact phrase</SelectItem>
              </SelectContent>
            </Select>
            <Action label={wholeWord ? "Whole word: on" : "Whole word: off"} accessibilityState={{ selected: wholeWord }} variant={wholeWord ? "soft" : "outline"} className="min-h-10 px-3" textClassName="text-caption" onPress={() => setWholeWord((value) => !value)} />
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
      <ScrollView className="flex-1" contentContainerClassName="gap-2 px-6 pb-8">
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
        ) : results.length ? (
          <>
            <Text className="pb-1 text-caption text-muted-foreground">
              {results.length === 100 ? "Showing the first 100 matches" : `${results.length} ${results.length === 1 ? "match" : "matches"}`}
            </Text>
            {results.map((result, index) => (
              <Pressable
                key={`${result.book}:${result.chapter}:${result.verse}:${index}`}
                accessibilityRole="button"
                onPress={() => openResult(result)}
                className="rounded-lg border border-border bg-card p-4 active:opacity-70"
              >
                <Text className="mb-1 text-button text-primary">
                  {passageName(result)}:{result.verse}
                </Text>
                <Text className="text-body leading-6 text-foreground">{result.text}</Text>
              </Pressable>
            ))}
          </>
        ) : (
          <View className="items-center gap-2 rounded-lg bg-card px-6 py-10">
            <Text className="text-h3 text-foreground">No matches found</Text>
            <Text className="text-center text-body text-muted-foreground">
              Try another word or choose a wider search area.
            </Text>
          </View>
        )}
      </ScrollView>
    </ReaderScreen>
  );
}
