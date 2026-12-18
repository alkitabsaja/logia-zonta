import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, View } from "react-native";

import { Action, ReaderFooter } from "@/components/reader/ReaderUI";
import { Text } from "@/components/ui/text";
import { listPassages, passageName, type Book, type Passage } from "@/lib/bible/mySword";
import {
  loadCrossReferences,
  type CrossReference,
} from "@/lib/bible/tskeCrossReferences";
import { useTheme } from "@/theming/ThemeProvider";

export function CrossReferencePanel({
  passage,
  books,
  onOpenPassage,
  onClose,
}: {
  passage: Passage & { verse: number };
  books: Book[];
  onOpenPassage: (passage: Passage) => void;
  onClose: () => void;
}) {
  const { theme } = useTheme();
  const [result, setResult] = useState<{
    key: string;
    references: CrossReference[] | null;
  } | null>(null);
  const key = passage.book + ":" + passage.chapter + ":" + passage.verse;

  useEffect(() => {
    let active = true;
    setResult(null);
    void loadCrossReferences(passage.book, passage.chapter, passage.verse)
      .then((references) => {
        if (active) setResult({ key, references });
      })
      .catch(() => {
        if (active) setResult({ key, references: null });
      });
    return () => {
      active = false;
    };
  }, [key, passage.book, passage.chapter, passage.verse]);

  const current = result?.key === key ? result.references : undefined;
  const availablePassages = new Set(
    listPassages(books).map((item) => item.book + ":" + item.chapter),
  );
  const hasUnavailableLinks = current?.some(
    (item) => !availablePassages.has(item.book + ":" + item.chapter),
  );
  return (
    <ReaderFooter>
      <View className="gap-2">
        <View className="flex-row items-center gap-2">
          <View className="min-w-0 flex-1">
            <Text className="text-h4 text-foreground">Cross-references</Text>
            <Text className="text-caption text-muted-foreground">
              {passageName(passage)}:{passage.verse} · TSKe
            </Text>
          </View>
          <Action
            icon="X"
            accessibilityLabel="Close cross-references and clear verse selection"
            onPress={onClose}
          />
        </View>
        {current === undefined ? (
          <View className="flex-row items-center gap-2 py-1">
            <ActivityIndicator color={theme.colors.primary} size="small" />
            <Text className="text-caption text-muted-foreground">Opening references…</Text>
          </View>
        ) : current === null ? (
          <Text className="text-caption text-muted-foreground">
            Cross-references couldn’t be opened.
          </Text>
        ) : current.length ? (
          <>
          <ScrollView
            className="max-h-[132px]"
            contentContainerClassName="flex-row flex-wrap gap-1"
            showsVerticalScrollIndicator
          >
            {current.map((reference) => (
              <Action
                key={reference.book + ":" + reference.chapter + ":" + reference.verse}
                label={reference.label}
                variant="soft"
                disabled={!availablePassages.has(reference.book + ":" + reference.chapter)}
                onPress={() =>
                  onOpenPassage({
                    book: reference.book,
                    chapter: reference.chapter,
                  })
                }
              />
            ))}
          </ScrollView>
          {hasUnavailableLinks ? (
            <Text className="text-caption text-muted-foreground">
              Import a Bible edition that includes the other books to open every reference.
            </Text>
          ) : null}
          </>
        ) : (
          <Text className="text-caption text-muted-foreground">
            No cross-references are listed for this verse.
          </Text>
        )}
      </View>
    </ReaderFooter>
  );
}
