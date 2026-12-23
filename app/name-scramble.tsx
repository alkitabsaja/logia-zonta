import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";

import { Action, Masthead, ReaderScreen } from "@/components/reader/ReaderUI";
import { GameFeedback } from "@/components/reader/GameFeedback";
import { Text } from "@/components/ui/text";
import names from "@/lib/bible/whoIsData.json";
import { lookupTranslatedName, prepareDictionary } from "@/lib/bible/strongDictionary";

type Entry = { code: string; name: string; clue: string; references: string };
type Tile = { id: number; letter: string };
type Round = { entry: Entry; answer: string; tiles: Tile[] };
const entries = names as Entry[];

function shuffled<T>(items: T[]) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [result[index], result[swap]] = [result[swap]!, result[index]!];
  }
  return result;
}

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();
}

function makeTiles(answer: string) {
  const letters = Array.from(answer);
  let result = shuffled(letters.map((letter, id) => ({ id, letter })));
  if (letters.length > 1 && result.every((tile, index) => tile.letter === letters[index])) {
    result = [...result.slice(1), result[0]!];
  }
  return result;
}

export default function NameScramble() {
  const router = useRouter();
  const [round, setRound] = useState<Round | null>(null);
  const [answerTiles, setAnswerTiles] = useState<Tile[]>([]);
  const [checked, setChecked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const correct = Boolean(round && checked && normalize(answerTiles.map((tile) => tile.letter).join("")) === normalize(round.answer));

  const loadRound = useCallback(async (previousCode?: string) => {
    setLoading(true);
    setMessage("");
    setAnswerTiles([]);
    setChecked(false);
    try {
      await prepareDictionary();
      const candidates = shuffled(entries.filter((entry) => entry.code !== previousCode));
      for (const entry of candidates) {
        const translatedName = await lookupTranslatedName(entry.code);
        const answer = translatedName ?? entry.name.split("/")[0]?.trim() ?? "";
        const letters = Array.from(answer);
        if (letters.length < 3) continue;
        setRound({ entry, answer, tiles: makeTiles(answer) });
        setLoading(false);
        return;
      }
      setRound(null);
      setMessage("No usable names were found in the Strong dictionary.");
    } catch (error) {
      setRound(null);
      setMessage(error instanceof Error ? error.message : "The Strong dictionary could not be opened.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadRound();
  }, [loadRound]);

  const pickedIds = new Set(answerTiles.map((tile) => tile.id));
  const remainingTiles = round?.tiles.filter((tile) => !pickedIds.has(tile.id)) ?? [];

  function selectTile(tile: Tile) {
    if (checked) return;
    setAnswerTiles((current) => [...current, tile]);
  }

  function removeTile(tile: Tile) {
    if (checked) return;
    setAnswerTiles((current) => current.filter((item) => item.id !== tile.id));
  }

  return (
    <ReaderScreen>
      <Masthead>
        <Action icon="ArrowLeft" accessibilityLabel="Back to games" onPress={() => router.replace("/reading")} />
        <Text className="ml-2 flex-1 text-h3 text-foreground">Name scramble</Text>
      </Masthead>
      <ScrollView className="flex-1" contentContainerClassName="gap-5 px-6 pb-8 pt-6">
        <View>
          <Text className="text-h2 text-foreground">Unscramble the name</Text>
          <Text className="mt-2 text-base leading-7 text-muted-foreground">Use the letter tiles to spell the Bible person’s Indonesian name.</Text>
        </View>

        {loading ? <ActivityIndicator className="my-6 self-start" /> : null}
        {message ? <Text className="text-sm leading-6 text-muted-foreground">{message}</Text> : null}
        {round ? (
          <>
            <View className="rounded-xl border border-border bg-card p-4">
              <Text className="text-caption text-muted-foreground">Who is this?</Text>
              <Text className="mt-3 text-lg leading-8 text-card-foreground">{round.entry.clue}</Text>
            </View>

            <Text className="text-sm text-muted-foreground">Your answer · tap a letter to remove it</Text>
            <View className="min-h-14 flex-row flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-3">
              {answerTiles.map((tile) => (
                <Pressable
                  key={tile.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove letter ${tile.letter.toLocaleUpperCase()}`}
                  disabled={checked}
                  onPress={() => removeTile(tile)}
                  className="h-10 min-w-9 items-center justify-center rounded-md bg-secondary px-2"
                >
                  <Text className="font-tile text-xl text-secondary-foreground">{tile.letter.toLocaleUpperCase()}</Text>
                </Pressable>
              ))}
            </View>

            <View className="flex-row flex-wrap gap-2">
              {remainingTiles.map((tile) => (
                <Pressable
                  key={tile.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Add letter ${tile.letter.toLocaleUpperCase()}`}
                  disabled={checked}
                  onPress={() => selectTile(tile)}
                  className="h-11 min-w-10 items-center justify-center rounded-md border border-border bg-card px-3"
                >
                  <Text className="font-tile text-xl text-card-foreground">{tile.letter.toLocaleUpperCase()}</Text>
                </Pressable>
              ))}
            </View>
            {checked ? (
              <GameFeedback tone={correct ? "success" : "reveal"} title={correct ? "Correct!" : "Answer revealed"}>
                <Text className="text-base font-semibold text-foreground">{round.answer}</Text>
                <Text className="text-sm text-foreground">{round.entry.references}</Text>
              </GameFeedback>
            ) : null}

            <View className="flex-row gap-3">
              {!checked ? (
                <Action label="Check answer" variant="primary" className="flex-1" disabled={answerTiles.length !== round.tiles.length || loading} onPress={() => setChecked(true)} />
              ) : null}
              <Action
                label={checked ? "Next name" : "Give up"}
                variant={checked ? "primary" : "outline"}
                className="flex-1"
                disabled={loading}
                onPress={() => {
                  if (checked) void loadRound(round.entry.code);
                  else setChecked(true);
                }}
              />
            </View>
          </>
        ) : null}
        <Text className="text-caption text-muted-foreground">Name spellings come from the bundled Indonesian Strong dictionary.</Text>
      </ScrollView>
    </ReaderScreen>
  );
}
