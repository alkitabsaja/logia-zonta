import type { Passage } from "./mySword";

const osisBooks = [
  "GEN", "EXO", "LEV", "NUM", "DEU", "JOS", "JDG", "RUT", "1SA", "2SA", "1KI", "2KI",
  "1CH", "2CH", "EZR", "NEH", "EST", "JOB", "PSA", "PRO", "ECC", "SNG", "ISA", "JER",
  "LAM", "EZK", "DAN", "HOS", "JOL", "AMO", "OBA", "JON", "MIC", "NAM", "HAB", "ZEP",
  "HAG", "ZEC", "MAL", "MAT", "MRK", "LUK", "JHN", "ACT", "ROM", "1CO", "2CO", "GAL",
  "EPH", "PHP", "COL", "1TH", "2TH", "1TI", "2TI", "TIT", "PHM", "HEB", "JAS", "1PE",
  "2PE", "1JN", "2JN", "3JN", "JUD", "REV",
];

export type VerseReference = Passage & { verse: number; verseEnd: number };

let readerLinkSequence = 0;

function nextReaderLinkRequest() {
  readerLinkSequence += 1;
  return `${Date.now().toString(36)}-${readerLinkSequence.toString(36)}`;
}

export function makeVerseDeepLink(reference: VerseReference) {
  const book = osisBooks[reference.book - 1];
  if (!book) return "";
  const verse = `${book}.${reference.chapter}.${reference.verse}`;
  return `https://kitabsuci.alkitabiah.org/#${verse}${reference.verseEnd > reference.verse ? `-${reference.verseEnd}` : ""}`;
}

export function parseVerseDeepLink(value: string): VerseReference | null {
  const match = value.match(/(?:#|\/)?([1-3]?[A-Z]{2,3})\.(\d+)\.(\d+)(?:-(\d+))?$/i);
  if (!match) return null;
  const book = osisBooks.indexOf(match[1].toUpperCase()) + 1;
  const chapter = Number(match[2]);
  const verse = Number(match[3]);
  const verseEnd = Number(match[4] ?? match[3]);
  if (!book || !Number.isInteger(chapter) || chapter < 1 || !Number.isInteger(verse) || verse < 1 || verseEnd < verse) return null;
  return { book, chapter, verse, verseEnd };
}

export function parseIncomingVerseLink(path: string): VerseReference | null {
  const hashIndex = path.indexOf("#");
  if (hashIndex < 0) return null;
  return parseVerseDeepLink(path.slice(hashIndex + 1));
}

export function readerRouteFromIncomingLink(path: string) {
  const verse = parseIncomingVerseLink(path);
  if (!verse) return null;
  return readerRouteForVerse(verse);
}

export function readerRouteForVerse(verse: VerseReference) {
  const params = readerParamsForVerse(verse);
  return `/reading?book=${params.book}&chapter=${params.chapter}&verse=${params.verse}&verseEnd=${params.verseEnd}&request=${params.request}`;
}

export function readerParamsForVerse(verse: VerseReference) {
  return {
    book: String(verse.book),
    chapter: String(verse.chapter),
    verse: String(verse.verse),
    verseEnd: String(verse.verseEnd),
    request: nextReaderLinkRequest(),
  };
}

export function readerHrefForVerse(verse: VerseReference) {
  return { pathname: "/reading" as const, params: readerParamsForVerse(verse) };
}
