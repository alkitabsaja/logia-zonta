import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";

import { GameFeedback } from "@/components/reader/GameFeedback";
import { Action, Masthead, ReaderScreen } from "@/components/reader/ReaderUI";
import { Text } from "@/components/ui/text";
import { canonicalChapterCounts } from "@/lib/bible/canonicalChapterCounts";
import { canonicalBookNames } from "@/lib/bible/mySword";

type Question = { book: string; count: number; options: number[] };

function shuffled<T>(items: T[]) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [result[index], result[swap]] = [result[swap]!, result[index]!];
  }
  return result;
}

function newQuestion(previousBook?: string): Question {
  const indexOptions = canonicalBookNames
    .map((book, index) => ({ book, count: canonicalChapterCounts[index]! }))
    .filter(({ book }) => book !== previousBook);
  const correct = indexOptions[Math.floor(Math.random() * indexOptions.length)]!;
  const distractors = shuffled([...new Set(canonicalChapterCounts)].filter((count) => count !== correct.count)).slice(0, 3);
  return { ...correct, options: shuffled([correct.count, ...distractors]) };
}

export default function ChapterCount() {
  const router = useRouter();
  const [question, setQuestion] = useState(() => newQuestion());
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const correct = checked && selected === question.count;

  function nextQuestion() {
    setQuestion(newQuestion(question.book));
    setSelected(null);
    setChecked(false);
  }

  return (
    <ReaderScreen>
      <Masthead>
        <Action icon="ArrowLeft" accessibilityLabel="Back to games" onPress={() => router.replace("/reading")} />
        <Text className="ml-2 flex-1 text-h3 text-foreground">Chapter count</Text>
      </Masthead>
      <ScrollView className="flex-1" contentContainerClassName="gap-5 px-6 pb-8 pt-6">
        <View>
          <Text className="text-h2 text-foreground">How many chapters?</Text>
          <Text className="mt-2 text-base leading-7 text-muted-foreground">Choose the number of chapters in this Bible book.</Text>
        </View>

        <View className="rounded-xl border border-border bg-card p-5">
          <Text className="text-caption text-muted-foreground">How many chapters are in</Text>
          <Text className="mt-2 text-2xl font-bold text-card-foreground">{question.book}?</Text>
        </View>

        <View className="gap-2">
          {question.options.map((count) => {
            const isSelected = selected === count;
            const isCorrect = count === question.count;
            return (
              <Pressable
                key={count}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                disabled={checked}
                onPress={() => setSelected(count)}
                className={`min-h-12 flex-row items-center rounded-lg border px-4 ${checked && isCorrect ? "border-2 border-success bg-success/10" : isSelected ? "border-primary bg-secondary" : "border-border bg-card"}`}
              >
                <Text className={`flex-1 text-base text-card-foreground ${checked && isCorrect ? "font-bold" : ""}`}>{count}</Text>
                {checked && isCorrect ? <Text className="text-sm font-bold text-success">Correct answer</Text> : null}
              </Pressable>
            );
          })}
        </View>

        {checked ? (
          <GameFeedback tone={correct ? "success" : "reveal"} title={correct ? "Correct!" : selected === null ? "Answer revealed" : "Not quite"}>
            <Text className="text-base font-semibold text-foreground">{question.book} has {question.count} chapters.</Text>
          </GameFeedback>
        ) : null}

        <View className="flex-row gap-3">
          {!checked ? <Action label="Check answer" variant="primary" className="flex-1" disabled={selected === null} onPress={() => setChecked(true)} /> : null}
          <Action label={checked ? "Next book" : "Give up"} variant={checked ? "primary" : "outline"} className="flex-1" onPress={() => checked ? nextQuestion() : setChecked(true)} />
        </View>
        <Text className="text-caption text-muted-foreground">Uses the fixed 66-book Bible order and chapter counts.</Text>
      </ScrollView>
    </ReaderScreen>
  );
}
