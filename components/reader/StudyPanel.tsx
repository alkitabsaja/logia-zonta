import { useEffect, useState } from "react";
import { ActivityIndicator, Platform, ScrollView, View } from "react-native";

import { Action, ReaderFooter } from "@/components/reader/ReaderUI";
import { Text } from "@/components/ui/text";
import {
  importDictionary,
  lookupDefinitions,
  prepareDictionary,
  type Definition,
} from "@/lib/bible/strongDictionary";
import { downloadDictionaryCopy } from "@/lib/bible/platform";
import type { StudyWord } from "@/lib/bible/studyWords";
import { useTheme } from "@/theming/ThemeProvider";
import { CrossReferencePanel } from "@/components/reader/CrossReferencePanel";
import type { Passage } from "@/lib/bible/mySword";

export type WordSelection = { word: StudyWord; reference: string };

type DictionaryState =
  | { status: "loading" | "missing" | "ready" }
  | { status: "error"; message: string };

export function StudyPanel({
  selected,
  hasTags,
  crossReference,
  books,
  onOpenPassage,
  onCloseCrossReference,
  onCloseWord,
}: {
  selected: WordSelection | null;
  hasTags: boolean;
  crossReference: (Passage & { verse: number }) | null;
  books: import("@/lib/bible/mySword").Book[];
  onOpenPassage: (passage: Passage & { verse: number }) => void;
  onCloseCrossReference: () => void;
  onCloseWord: () => void;
}) {
  const { theme } = useTheme();
  const [dictionary, setDictionary] = useState<DictionaryState>({ status: "loading" });
  const [retry, setRetry] = useState(0);
  const [lookup, setLookup] = useState<{
    word: WordSelection;
    entries: Definition[] | null;
  } | null>(null);
  const [code, setCode] = useState<string>();
  const ready = dictionary.status === "ready";

  const crossReferences = crossReference ? (
    <CrossReferencePanel
      passage={crossReference}
      books={books}
      onOpenPassage={onOpenPassage}
      onClose={onCloseCrossReference}
    />
  ) : null;

  useEffect(() => {
    let active = true;
    setDictionary({ status: "loading" });
    void prepareDictionary()
      .then((available) => {
        if (active) setDictionary({ status: available ? "ready" : "missing" });
      })
      .catch((error: unknown) => {
        if (active)
          setDictionary({
            status: "error",
            message: error instanceof Error ? error.message : "The dictionary couldn’t be opened.",
          });
      });
    return () => {
      active = false;
    };
  }, [retry]);

  useEffect(() => {
    if (!selected || !ready) return;
    let active = true;
    void lookupDefinitions(selected.word.codes)
      .then((entries) => {
        if (active) {
          setCode(entries[0]?.code);
          setLookup({ word: selected, entries });
        }
      })
      .catch(() => {
        if (active) setLookup({ word: selected, entries: null });
      });
    return () => {
      active = false;
    };
  }, [ready, selected]);

  async function chooseDictionary() {
    setDictionary({ status: "loading" });
    try {
      const imported = await importDictionary();
      setDictionary({ status: imported ? "ready" : "missing" });
    } catch (error) {
      setDictionary({
        status: "error",
        message: error instanceof Error ? error.message : "The dictionary couldn’t be imported.",
      });
    }
  }

  if (crossReference) return crossReferences;

  if (!hasTags && ready) {
    return (
      <>
        <ReaderFooter>
          <Text className="py-2 text-caption text-muted-foreground">
            This chapter has no Strong’s tags.
          </Text>
        </ReaderFooter>
      </>
    );
  }

  if (dictionary.status !== "ready") {
    return (
      <>
      <ReaderFooter>
        <View className="gap-2 pb-2">
          <Text className="text-h4 text-foreground">Study dictionary</Text>
          {dictionary.status === "loading" ? (
            <View className="flex-row items-center gap-2">
              <ActivityIndicator color={theme.colors.primary} size="small" />
              <Text accessibilityLiveRegion="polite" className="text-caption text-muted-foreground">
                {Platform.OS === "web"
                  ? "Opening dictionary…"
                  : "Preparing dictionary for offline use…"}
              </Text>
            </View>
          ) : (
            <>
              <Text
                accessibilityLiveRegion="polite"
                className="text-caption leading-5 text-muted-foreground"
              >
                {dictionary.status === "error"
                  ? dictionary.message
                  : "Preparing the included Indonesian Strong’s dictionary for offline use."}
              </Text>
              <View className="flex-row flex-wrap gap-2">
                <Action
                  label="Retry setup"
                  variant="soft"
                  onPress={() => setRetry((count) => count + 1)}
                />
                <Action
                  label="Import dictionary"
                  variant="primary"
                  onPress={() => void chooseDictionary()}
                />
              </View>
            </>
          )}
        </View>
      </ReaderFooter>
      </>
    );
  }

  if (!selected) {
    return (
      <>
      <ReaderFooter>
        <View className="gap-2">
          <Text className="text-caption text-muted-foreground">
            Tap a verse number for cross-references, or an underlined word for its definition.
          </Text>
          {Platform.OS === "web" ? (
            <Action
              label="Download the free dictionary file"
              icon="ExternalLink"
              variant="plain"
              onPress={() =>
                void downloadDictionaryCopy().catch(() =>
                  setDictionary({
                    status: "error",
                    message: "The bundled dictionary file couldn’t be opened.",
                  }),
                )
              }
            />
          ) : null}
        </View>
      </ReaderFooter>
      </>
    );
  }

  const entries = lookup?.word === selected ? lookup.entries : undefined;
  const entry = entries?.find((item) => item.code === code) ?? entries?.[0];
  const missing = selected.word.codes.filter(
    (item) => !entries?.some((entry) => entry.code === item),
  );

  return (
    <>
    <ReaderFooter>
      <View className="flex-row items-center justify-between gap-2">
        <View className="min-w-0 flex-1">
          <Text className="text-h2 text-foreground">{selected.word.text}</Text>
          <Text className="text-caption text-muted-foreground">{selected.reference}</Text>
        </View>
        <Action icon="X" accessibilityLabel="Close definition" onPress={onCloseWord} />
      </View>
      {entries && entries.length > 1 ? (
        <View className="flex-row flex-wrap gap-1 py-1">
          {entries.map(({ code: entryCode }) => (
            <Action
              key={entryCode}
              label={entryCode}
              accessibilityState={{ selected: entry?.code === entryCode }}
              variant={entry?.code === entryCode ? "soft" : "plain"}
              onPress={() => setCode(entryCode)}
            />
          ))}
        </View>
      ) : null}
      {entry ? (
        <ScrollView
          key={entry.code}
          className="max-h-[280px]"
          contentContainerClassName="gap-2 pb-3 pt-2"
        >
          <Text className="text-h4 text-primary">
            {entry.heading ? entry.heading + " · " : ""}
            {entry.code}
          </Text>
          {entry.sections.map((section, index) => (
            <Text key={index} className="text-caption leading-5 text-foreground">
              {section}
            </Text>
          ))}
          {entry.references.length ? (
            <>
              <Text className="mt-2 text-h5 text-foreground">Verse references</Text>
              {entry.references.map((group, index) => (
                <Text key={index} className="text-caption leading-5 text-muted-foreground">
                  {group}
                </Text>
              ))}
            </>
          ) : null}
          {missing.length ? (
            <Text className="text-caption text-muted-foreground">
              No entry for {missing.join(", ")}.
            </Text>
          ) : null}
        </ScrollView>
      ) : (
        <Text accessibilityLiveRegion="polite" className="py-3 text-caption text-muted-foreground">
          {entries === undefined
            ? "Opening definition…"
            : entries === null
              ? "The definition couldn’t be opened."
              : "No definition found for " + selected.word.codes.join(", ") + "."}
        </Text>
      )}
    </ReaderFooter>
    </>
  );
}
