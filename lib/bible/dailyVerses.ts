import type { Book, Passage } from "./mySword";

export type DailyVerseList = { name: string; url: string };
export type ScheduledVerse = Passage & { verse: number; verseEnd: number; theme: string; dateKey: string };
export type DailyVerseReference = Passage & { verse: number; verseEnd: number; theme: string };

export function parseDailyVerseLists(source: string): DailyVerseList[] {
  return source
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /^https:\/\/alkitabsaja\.github\.io\/assets\/[\w-]+\.list$/i.test(line))
    .map((url) => ({
      url,
      name: decodeURIComponent(url.split("/").pop()?.replace(/\.list$/i, "") ?? "")
        .replace(/([a-z])([A-Z])/g, "$1 $2")
        .replace(/[-_]/g, " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase()),
    }));
}

function monthIndex(value: string) {
  return ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"]
    .indexOf(value.toLocaleLowerCase());
}

function parseReference(reference: string, books: Book[]) {
  const normalized = reference.trim().replace(/\s+/g, " ");
  const candidates = [...books].sort((a, b) => b.name.length - a.name.length);
  for (const book of candidates) {
    const escapedName = book.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const name = book.id === 19 ? "Psalms?" : escapedName;
    const match = normalized.match(new RegExp(`^${name}\\s+(\\d+):(\\d+)(?:\\s*[-–]\\s*(\\d+))?$`, "i"));
    if (!match) continue;
    const chapter = Number(match[1]);
    const verse = Number(match[2]);
    const verseEnd = Number(match[3] ?? match[2]);
    if (book.chapters.includes(chapter) && verse > 0 && verseEnd >= verse) return { book: book.id, chapter, verse, verseEnd };
  }
  return null;
}

function parseSchedule(source: string) {
  const lines = source.split(/\r?\n/);
  const rows: Array<{ month: number; day: number; reference: string; theme: string }> = [];
  const monthDays = new Map<number, number>();
  let activeMonth = -1;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    const header = line.match(/^#\s*([A-Za-z]+)\s*[—–-]/);
    if (header) {
      activeMonth = monthIndex(header[1]);
      continue;
    }
    if (!line || line.startsWith("#") || activeMonth < 0) continue;
    const unnumbered = line.replace(/^\d+[.)]\s*/, "");
    const row = unnumbered.match(/^(.+?\s+\d+:\d+(?:\s*[-–]\s*\d+)?)(?:\t+|\s+[—–]\s+)?(.*)$/);
    if (!row) continue;
    const day = (monthDays.get(activeMonth) ?? 0) + 1;
    monthDays.set(activeMonth, day);
    rows.push({ month: activeMonth, day, reference: row[1].trim(), theme: row[2].trim() });
  }
  return rows;
}

export function getDailyVerseCount(source: string) {
  return parseSchedule(source).length;
}

export function getAllScheduledVerses(source: string, books: Book[]): DailyVerseReference[] {
  return parseSchedule(source).flatMap(({ reference, theme }) => {
    const parsed = parseReference(reference, books);
    return parsed ? [{ ...parsed, theme }] : [];
  });
}

export function getAllCachedScheduledVerses(schedules: Record<string, string>, books: Book[]): DailyVerseReference[] {
  const references = Object.values(schedules).flatMap((source) => getAllScheduledVerses(source, books));
  return [...new Map(references.map((reference) => [
    `${reference.book}:${reference.chapter}:${reference.verse}:${reference.verseEnd}`,
    reference,
  ])).values()];
}

export function getScheduledVerse(source: string, books: Book[], date = new Date()): ScheduledVerse | null {
  const section = parseSchedule(source).filter(({ month }) => month === date.getMonth());
  if (!section.length) return null;
  const entry = section[Math.min(date.getDate() - 1, section.length - 1)];
  const parsed = parseReference(entry.reference, books);
  if (!parsed) return null;
  const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  return { ...parsed, theme: entry.theme, dateKey };
}
