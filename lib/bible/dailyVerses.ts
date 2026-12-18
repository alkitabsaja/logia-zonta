import type { Book, Passage } from "./mySword";

export type DailyVerseList = { name: string; url: string };
export type ScheduledVerse = Passage & { verse: number; verseEnd: number; theme: string; dateKey: string };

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

export function getScheduledVerse(source: string, books: Book[], date = new Date()): ScheduledVerse | null {
  const lines = source.split(/\r?\n/);
  const monthSections = new Map<number, Array<{ reference: string; theme: string }>>();
  let activeMonth = -1;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    const header = line.match(/^#\s*([A-Za-z]+)\s*[—–-]/);
    if (header) {
      activeMonth = monthIndex(header[1]);
      if (activeMonth >= 0 && !monthSections.has(activeMonth)) monthSections.set(activeMonth, []);
      continue;
    }
    if (!line || line.startsWith("#") || activeMonth < 0) continue;
    const unnumbered = line.replace(/^\d+[.)]\s*/, "");
    const row = unnumbered.match(/^(.+?\s+\d+:\d+(?:\s*[-–]\s*\d+)?)(?:\t+|\s+[—–]\s+)?(.*)$/);
    if (!row) continue;
    monthSections.get(activeMonth)?.push({ reference: row[1].trim(), theme: row[2].trim() });
  }
  const section = monthSections.get(date.getMonth());
  if (!section?.length) return null;
  const entry = section[Math.min(date.getDate() - 1, section.length - 1)];
  const parsed = parseReference(entry.reference, books);
  if (!parsed) return null;
  const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  return { ...parsed, theme: entry.theme, dateKey };
}
