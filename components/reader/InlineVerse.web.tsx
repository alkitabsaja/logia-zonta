import { cn } from "@/lib/utils";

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
  const selectable = !onStudyWord && verse.number > 0;

  return (
    <>
      {spaced ? " " : ""}
      <span
        data-verse-number={verse.number > 0 ? verse.number : undefined}
        role={selectable ? "button" : undefined}
        tabIndex={selectable ? 0 : undefined}
        aria-label={selectable ? reference + ". " + verse.text : undefined}
        aria-pressed={selectable ? selected : undefined}
        className={cn(selectable && "cursor-pointer select-none", selected && "bg-secondary")}
        onClick={selectable ? onSelect : undefined}
        onKeyDown={
          selectable
            ? (event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelect();
                }
              }
            : undefined
        }
      >
        {verse.showNumber ? (
          <sup
            role={onStudyWord ? "button" : undefined}
            tabIndex={onStudyWord ? 0 : undefined}
            aria-label={onStudyWord ? "Cross-references for " + reference : undefined}
            className={cn("mr-1 text-caption leading-none text-muted-foreground", onStudyWord && "cursor-pointer")}
            onClick={onStudyWord ? onSelect : undefined}
            onKeyDown={onStudyWord ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onSelect();
              }
            } : undefined}
          >
            {verse.number}
          </sup>
        ) : null}
        {onStudyWord
          ? verse.words.map((word, index) =>
              word.codes.length ? (
                <span
                  key={index}
                  role="button"
                  tabIndex={0}
                  aria-label={word.text + ", " + word.codes.join(", ")}
                  className={cn(
                    "cursor-pointer text-primary",
                    activeWord === word && "bg-secondary",
                  )}
                  onClick={() => onStudyWord(word)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onStudyWord(word);
                    }
                  }}
                >
                  <u>{word.text}</u>
                </span>
              ) : (
                word.text
              ),
            )
          : verse.text}
      </span>
    </>
  );
}
