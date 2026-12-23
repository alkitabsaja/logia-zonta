import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";

import { Action, Masthead, ReaderScreen } from "@/components/reader/ReaderUI";
import { GameFeedback } from "@/components/reader/GameFeedback";
import { Text } from "@/components/ui/text";
import names from "@/lib/bible/whoIsData.json";

type Entry = { code: string; name: string; clue: string; references: string };
const entries = names as Entry[];

function shuffled<T>(items: T[]) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [result[index], result[swap]] = [result[swap]!, result[index]!];
  }
  return result;
}

function newRound(previousCode?: string) {
  const choices = previousCode ? entries.filter((entry) => entry.code !== previousCode) : entries;
  const answer = choices[Math.floor(Math.random() * choices.length)]!;
  const distractors = shuffled(entries.filter((entry) => entry.code !== answer.code)).slice(0, 3);
  return { answer, options: shuffled([answer, ...distractors]) };
}

export default function WhoIs() {
  const router = useRouter();
  const [round, setRound] = useState(() => newRound());
  const [selected, setSelected] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const correct = checked && selected === round.answer.code;

  function nextRound() {
    setRound(newRound(round.answer.code));
    setSelected(null);
    setChecked(false);
  }

  return (
    <ReaderScreen>
      <Masthead>
        <Action icon="ArrowLeft" accessibilityLabel="Back to games" onPress={() => router.replace("/reading")} />
        <Text className="ml-2 flex-1 text-h3 text-foreground">Who is?</Text>
      </Masthead>
      <ScrollView className="flex-1" contentContainerClassName="gap-5 px-6 pb-8 pt-6">
        <View>
          <Text className="text-h2 text-foreground">Who is this?</Text>
          <Text className="mt-2 text-base leading-7 text-muted-foreground">Read the clue and choose the Bible person.</Text>
        </View>

        <View className="rounded-xl border border-border bg-card p-4">
          <Text className="text-caption text-muted-foreground">Bible character clue</Text>
          <Text className="mt-3 text-lg leading-8 text-card-foreground">{round.answer.clue}</Text>
        </View>

        <View className="gap-2">
          {round.options.map((option) => {
            const isSelected = selected === option.code;
            const isAnswer = option.code === round.answer.code;
            return (
              <Pressable
                key={option.code}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                disabled={checked}
                onPress={() => setSelected(option.code)}
                className={`min-h-12 flex-row items-center rounded-lg border px-4 ${checked && isAnswer ? "border-2 border-success bg-success/10" : isSelected ? "border-primary bg-secondary" : "border-border bg-card"}`}
              >
                <Text className={`flex-1 text-base text-card-foreground ${checked && isAnswer ? "font-bold" : ""}`}>{option.name}</Text>
                {checked && isAnswer ? <Text className="text-sm font-bold text-success">Answer</Text> : null}
              </Pressable>
            );
          })}
        </View>
        {checked ? (
          <GameFeedback tone={correct ? "success" : "reveal"} title={correct ? "Correct!" : selected ? "Not quite" : "Answer revealed"}>
            <Text className="text-base font-semibold text-foreground">{round.answer.name}</Text>
            <Text className="text-sm text-foreground">{round.answer.references}</Text>
          </GameFeedback>
        ) : null}
        <View className="flex-row gap-3">
          {!checked ? (
            <Action label="Check answer" variant="primary" className="flex-1" disabled={!selected} onPress={() => setChecked(true)} />
          ) : null}
          <Action label={checked ? "Next clue" : "Give up"} variant={checked ? "primary" : "outline"} className="flex-1" onPress={() => checked ? nextRound() : setChecked(true)} />
        </View>
        <Text className="text-caption text-muted-foreground">Offline name and clue data from alkitabsaja.github.io/assets/ntnames.list.</Text>
      </ScrollView>
    </ReaderScreen>
  );
}
