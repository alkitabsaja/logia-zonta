import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, PanResponder, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";

import { Action, Masthead, ReaderScreen } from "@/components/reader/ReaderUI";
import { GameFeedback } from "@/components/reader/GameFeedback";
import { Text } from "@/components/ui/text";
import LucideIcon from "@/lib/icons/LucideIcon";
import { canonicalBookNames } from "@/lib/bible/mySword";
import { useTheme } from "@/theming/ThemeProvider";

type Testament = "all" | "old" | "new";
const ROUND_SIZE = 10;
const ROW_STEP = 64;

function shuffled<T>(items: T[]) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

function roundBooks(testament: Testament) {
  const books = canonicalBookNames.filter((_, index) =>
    testament === "all" || (testament === "old" ? index < 39 : index >= 39),
  );
  return shuffled(books).slice(0, ROUND_SIZE);
}

function DraggableBook({
  book,
  index,
  onDrop,
}: {
  book: string;
  index: number;
  onDrop: (index: number, offset: number) => void;
}) {
  const { theme } = useTheme();
  const dragOffset = useRef(new Animated.Value(0)).current;
  const [isDragging, setIsDragging] = useState(false);
  const dragReady = useRef(false);
  const dragTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rowStyle = useMemo(() => ({
    transform: [{ translateY: dragOffset }],
    zIndex: isDragging ? 20 : 0,
    elevation: isDragging ? 8 : 0,
    borderRadius: 8,
    backgroundColor: theme.colors.card,
  }), [dragOffset, isDragging, theme.colors.card]);
  const responder = useMemo(
    () => PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onPanResponderGrant: () => {
        dragReady.current = false;
        if (dragTimer.current) clearTimeout(dragTimer.current);
        dragTimer.current = setTimeout(() => {
          dragReady.current = true;
          setIsDragging(true);
        }, 220);
      },
      onPanResponderMove: (_, gesture) => {
        if (dragReady.current && Math.abs(gesture.dy) > 6) dragOffset.setValue(gesture.dy);
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: (_, gesture) => {
        const didDrag = dragReady.current;
        dragReady.current = false;
        if (dragTimer.current) clearTimeout(dragTimer.current);
        if (didDrag) onDrop(index, gesture.dy);
        dragOffset.setValue(0);
        setIsDragging(false);
      },
      onPanResponderTerminate: () => {
        dragReady.current = false;
        if (dragTimer.current) clearTimeout(dragTimer.current);
        dragOffset.setValue(0);
        setIsDragging(false);
      },
    }),
    [dragOffset, index, onDrop],
  );

  useEffect(() => () => {
    if (dragTimer.current) clearTimeout(dragTimer.current);
  }, []);

  return (
    <Animated.View
      style={rowStyle}
    >
      <View className="min-h-14 flex-row items-center gap-3 rounded-lg border border-border bg-card px-3">
        <Text className="w-7 text-center text-sm text-muted-foreground">{index + 1}</Text>
        <Text className="flex-1 text-base text-card-foreground">{book}</Text>
        <View
          {...responder.panHandlers}
          accessible
          accessibilityRole="button"
          accessibilityLabel={`Drag ${book}`}
          accessibilityHint="Press and hold, then move up or down."
          className="h-11 w-11 items-center justify-center rounded-md bg-muted"
        >
          <LucideIcon name="GripVertical" className="h-5 w-5 text-muted-foreground" />
        </View>
      </View>
    </Animated.View>
  );
}

export default function BookOrder() {
  const router = useRouter();
  const [testament, setTestament] = useState<Testament>("all");
  const [books, setBooks] = useState(() => roundBooks("all"));
  const [result, setResult] = useState<"correct" | "try-again" | null>(null);

  function startRound(nextTestament = testament) {
    setBooks(roundBooks(nextTestament));
    setResult(null);
  }

  function chooseTestament(nextTestament: Testament) {
    setTestament(nextTestament);
    startRound(nextTestament);
  }

  function move(index: number, offset: number) {
    const target = Math.max(0, Math.min(books.length - 1, index + Math.round(offset / ROW_STEP)));
    if (target < 0 || target >= books.length) return;
    if (target === index) return;
    const updated = [...books];
    const [book] = updated.splice(index, 1);
    if (!book) return;
    updated.splice(target, 0, book);
    setBooks(updated);
    setResult(null);
  }

  const handleDrop = (index: number, offset: number) => move(index, offset);

  function checkOrder() {
    const expected = [...books].sort(
      (left, right) => canonicalBookNames.indexOf(left) - canonicalBookNames.indexOf(right),
    );
    setResult(books.every((book, index) => book === expected[index]) ? "correct" : "try-again");
  }

  return (
    <ReaderScreen>
      <Masthead>
        <Action icon="ArrowLeft" accessibilityLabel="Back to reading" onPress={() => router.replace("/reading")} />
        <Text className="ml-2 flex-1 text-h3 text-foreground">Book order</Text>
      </Masthead>
      <ScrollView className="flex-1" contentContainerClassName="gap-5 px-6 pb-8 pt-6">
        <View>
          <Text className="text-h2 text-foreground">Put the books in order</Text>
          <Text className="mt-2 text-base leading-7 text-muted-foreground">
            Press and hold the grip on a book, then drag it into Bible order.
          </Text>
        </View>

        <View className="flex-row gap-2">
          {([
            ["all", "Whole Bible"],
            ["old", "Old Testament"],
            ["new", "New Testament"],
          ] as const).map(([value, label]) => (
            <Action
              key={value}
              label={label}
              variant={testament === value ? "primary" : "outline"}
              className="flex-1 px-2"
              onPress={() => chooseTestament(value)}
            />
          ))}
        </View>

        <View className="gap-2">
          {books.map((book, index) => (
            <DraggableBook key={book} book={book} index={index} onDrop={handleDrop} />
          ))}
        </View>

        {result ? (
          <GameFeedback
            tone={result === "correct" ? "success" : "error"}
            title={result === "correct" ? "Correct!" : "Not quite yet"}
          >
            <Text className="text-base text-foreground">
              {result === "correct" ? "The books are in canonical order." : "Keep rearranging and try again."}
            </Text>
          </GameFeedback>
        ) : null}
        <View className="flex-row gap-3">
          <Action label="Check order" variant="primary" className="flex-1" onPress={checkOrder} />
          <Action label="New round" variant="outline" className="flex-1" onPress={() => startRound()} />
        </View>
      </ScrollView>
    </ReaderScreen>
  );
}
