import { Text } from "@/components/ui/text";
import { useTheme } from "@/theming/ThemeProvider";

import type { InlineVerseProps } from "./InlineVerse.types";

export function InlineVerse({
  verse,
  reference,
  selected,
  spaced,
  onSelect,
  onStudyWord,
  activeWord,
}: InlineVerseProps) {
  const { theme } = useTheme();
  const highlight = { backgroundColor: theme.colors.secondary };
  const selectable = !onStudyWord && verse.number > 0;

  return (
    <Text
      accessibilityRole={selectable ? "button" : undefined}
      accessibilityLabel={selectable ? reference + ". " + verse.text : undefined}
      accessibilityState={selectable ? { selected } : undefined}
      style={selected ? highlight : undefined}
      onPress={selectable ? onSelect : undefined}
    >
      {spaced ? " " : ""}
      {verse.showNumber ? (
        <Text
          accessibilityRole={onStudyWord ? "button" : undefined}
          accessibilityLabel={onStudyWord ? "Cross-references for " + reference : undefined}
          className={onStudyWord ? "text-caption text-primary underline" : "text-caption text-muted-foreground"}
          onPress={onStudyWord ? onSelect : undefined}
        >
          {verse.number}
          {"\u2009"}
        </Text>
      ) : null}
      {onStudyWord
        ? verse.words.map((word, index) =>
            word.codes.length ? (
              <Text
                key={index}
                accessibilityRole="button"
                accessibilityLabel={word.text + ", " + word.codes.join(", ")}
                className="text-primary underline"
                style={activeWord === word ? highlight : undefined}
                onPress={() => onStudyWord(word)}
              >
                {word.text}
              </Text>
            ) : (
              word.text
            ),
          )
        : verse.text}
    </Text>
  );
}
