import type { StudyWord } from "@/lib/bible/studyWords";
import type { VersePart } from "@/lib/bible/mySword";

export type InlineVerseProps = {
  verse: VersePart;
  reference: string;
  selected: boolean;
  spaced: boolean;
  onSelect: () => void;
  onStudyWord?: (word: StudyWord) => void;
  activeWord?: StudyWord;
};
