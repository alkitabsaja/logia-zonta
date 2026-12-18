export type StudyWord = { text: string; codes: string[] };

// MySword places the Strong's tag after the word it describes.
const strongTag = /<W([HG])0*(\d+)[a-z]?\s*>/gi;
const marker = /\uE000([HG]\d+)\uE001/g;
const finalWord = /[\p{L}\p{M}\p{N}]+(?:['’־-][\p{L}\p{M}\p{N}]+)*(?=[^\p{L}\p{M}\p{N}]*$)/u;

export function studyWords(source: string, toPlainText: (text: string) => string): StudyWord[] {
  const marked = toPlainText(
    source.replace(
      strongTag,
      (_, prefix: string, digits: string) => "\uE000" + prefix.toUpperCase() + digits + "\uE001",
    ),
  );
  const pieces: StudyWord[] = [];
  let start = 0;
  let lastWord: StudyWord | undefined;

  for (const tag of marked.matchAll(marker)) {
    const before = marked.slice(start, tag.index);
    const word = finalWord.exec(before);
    if (word) {
      if (word.index) pieces.push({ text: before.slice(0, word.index), codes: [] });
      lastWord = { text: word[0], codes: [] };
      pieces.push(lastWord);
      const punctuation = before.slice(word.index + word[0].length);
      if (punctuation) pieces.push({ text: punctuation, codes: [] });
    } else if (before) {
      pieces.push({ text: before, codes: [] });
    }
    if (lastWord && !lastWord.codes.includes(tag[1])) lastWord.codes.push(tag[1]);
    start = tag.index + tag[0].length;
  }
  if (start < marked.length) pieces.push({ text: marked.slice(start), codes: [] });
  return pieces;
}
