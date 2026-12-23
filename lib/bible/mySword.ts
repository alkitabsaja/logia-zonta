import { gunzipSync, unzipSync } from "fflate";

import { bundleBytes, openDatabase, readBible } from "./platform";
import { maxBibleBytes, type BibleDatabase } from "./platform.types";
import { studyWords, type StudyWord } from "./studyWords";

export type Edition = {
  id: string;
  name: string;
  abbreviation: string;
  rightToLeft?: boolean;
  sourceName?: string;
  sourceUrl?: string;
  remoteLastModified?: string;
  remoteRevision?: string;
};
export type Passage = { book: number; chapter: number };
export type Book = { id: number; name: string; chapters: number[] };
type VerseRow = { verse: number; scripture: string };
type ChapterRow = Passage;
export type Verse = { number: number; text: string };
export type VersePart = Verse & { showNumber: boolean; words: StudyWord[] };
export type Chapter = { title: string; paragraphs: VersePart[][]; verses: Verse[] };

export const bundledBible: Edition = {
  id: "ksl",
  name: "",
  abbreviation: "",
  sourceUrl: "https://raw.githubusercontent.com/dennyhalim/interlinear-bible/main/exported/KSL.bbl.zip",
  remoteRevision: "1ef24cbed969a2adf0d6d2098db52f44220b35e6",
};
export const startingPassage: Passage = { book: 43, chapter: 1 };

export async function inspectBundledBible(): Promise<Edition> {
  const bytes = unpackBible(await bundleBytes());
  const edition = await inspectBible(bytes, bundledBible.id, "KSL.bbl.mybible");
  return {
    ...edition,
    sourceUrl: bundledBible.sourceUrl,
    remoteRevision: bundledBible.remoteRevision,
  };
}

export const canonicalBookNames = [
  "Genesis",
  "Exodus",
  "Leviticus",
  "Numbers",
  "Deuteronomy",
  "Joshua",
  "Judges",
  "Ruth",
  "1 Samuel",
  "2 Samuel",
  "1 Kings",
  "2 Kings",
  "1 Chronicles",
  "2 Chronicles",
  "Ezra",
  "Nehemiah",
  "Esther",
  "Job",
  "Psalms",
  "Proverbs",
  "Ecclesiastes",
  "Song of Solomon",
  "Isaiah",
  "Jeremiah",
  "Lamentations",
  "Ezekiel",
  "Daniel",
  "Hosea",
  "Joel",
  "Amos",
  "Obadiah",
  "Jonah",
  "Micah",
  "Nahum",
  "Habakkuk",
  "Zephaniah",
  "Haggai",
  "Zechariah",
  "Malachi",
  "Matthew",
  "Mark",
  "Luke",
  "John",
  "Acts",
  "Romans",
  "1 Corinthians",
  "2 Corinthians",
  "Galatians",
  "Ephesians",
  "Philippians",
  "Colossians",
  "1 Thessalonians",
  "2 Thessalonians",
  "1 Timothy",
  "2 Timothy",
  "Titus",
  "Philemon",
  "Hebrews",
  "James",
  "1 Peter",
  "2 Peter",
  "1 John",
  "2 John",
  "3 John",
  "Jude",
  "Revelation",
];

function bookName(id: number) {
  return canonicalBookNames[id - 1] ?? "Book " + id;
}

export function passageName({ book, chapter }: Passage) {
  return (book === 19 ? "Psalm" : bookName(book)) + " " + chapter;
}

export function listPassages(books: Book[]) {
  return books.flatMap(({ id, chapters }) => chapters.map((chapter) => ({ book: id, chapter })));
}

export function unpackBible(bytes: Uint8Array) {
  const isZip =
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    ((bytes[2] === 0x03 && bytes[3] === 0x04) || (bytes[2] === 0x05 && bytes[3] === 0x06));
  if (!isZip) return unpackModule(bytes, "Bible");
  if (bytes.length > maxBibleBytes) throw new Error("Choose a Bible file smaller than 64 MB.");

  let matchingFiles = 0;
  let moduleTooLarge = false;
  let archive: Record<string, Uint8Array>;
  try {
    archive = unzipSync(bytes, {
      filter: ({ name, originalSize }) => {
        const filename = name.split("/").pop() ?? "";
        if (
          name.startsWith("__MACOSX/") ||
          filename.startsWith("._") ||
          !/\.bbl\.mybible$/i.test(filename)
        )
          return false;

        matchingFiles += 1;
        moduleTooLarge ||= originalSize > maxBibleBytes;
        return matchingFiles === 1 && !moduleTooLarge;
      },
    });
  } catch {
    throw new Error("This ZIP file could not be unpacked.");
  }

  if (!matchingFiles)
    throw new Error("This ZIP file doesn’t contain a MySword Bible (.bbl.mybible).");
  if (matchingFiles > 1) throw new Error("Choose a ZIP file that contains just one MySword Bible.");
  if (moduleTooLarge) throw new Error("Choose a Bible file smaller than 64 MB when unpacked.");
  const [module] = Object.values(archive);
  if (!module) throw new Error("This ZIP file could not be unpacked.");
  return unpackModule(module, "Bible");
}

export class EncryptedBibleError extends Error {
  constructor(abbreviation: string) {
    const edition = abbreviation || "This Bible";
    super(
      edition +
        " is encrypted by MySword. Open it in MySword or import an unencrypted edition here.",
    );
  }
}

export function unpackModule(bytes: Uint8Array, kind: "Bible" | "dictionary") {
  if (bytes.length > maxBibleBytes)
    throw new Error("Choose a " + kind + " file smaller than 64 MB.");
  let data = bytes;
  const isZip =
    data[0] === 0x50 && data[1] === 0x4b &&
    ((data[2] === 0x03 && data[3] === 0x04) || (data[2] === 0x05 && data[3] === 0x06));
  if (kind === "dictionary" && isZip) {
    let matchingFiles = 0;
    let moduleTooLarge = false;
    let archive: Record<string, Uint8Array>;
    try {
      archive = unzipSync(data, {
        filter: ({ name, originalSize }) => {
          const filename = name.split("/").pop() ?? "";
          if (name.startsWith("__MACOSX/") || filename.startsWith("._") || !/\.dct\.mybible$/i.test(filename)) return false;
          matchingFiles += 1;
          moduleTooLarge ||= originalSize > maxBibleBytes;
          return matchingFiles === 1 && !moduleTooLarge;
        },
      });
    } catch {
      throw new Error("This ZIP file could not be unpacked.");
    }
    if (!matchingFiles) throw new Error("This ZIP file doesn’t contain a MySword dictionary.");
    if (matchingFiles > 1) throw new Error("Choose a ZIP file that contains just one dictionary.");
    if (moduleTooLarge) throw new Error("Choose a dictionary smaller than 64 MB when unpacked.");
    const [module] = Object.values(archive);
    if (!module) throw new Error("This ZIP file could not be unpacked.");
    data = module;
  }
  if (data[0] === 31 && data[1] === 139) {
    if (data.length < 18) throw new Error("This compressed " + kind + " is incomplete.");
    const size = new DataView(data.buffer, data.byteOffset, data.byteLength).getUint32(
      data.length - 4,
      true,
    );
    if (size > maxBibleBytes)
      throw new Error("Choose a " + kind + " file smaller than 64 MB when unpacked.");
    try {
      data = gunzipSync(data, { out: new Uint8Array(size) });
    } catch {
      throw new Error("This compressed " + kind + " could not be unpacked.");
    }
  }
  const header = String.fromCharCode(...data.subarray(0, 16));
  if (header !== "SQLite format 3\0") {
    throw new Error(
      kind === "Bible"
        ? "Choose a MySword Bible file (.bbl.mybible, .gz, or .zip)."
        : "Choose the MySword Strong dictionary (.dct.mybible, .gz, or .zip).",
    );
  }
  return data;
}

let activeDatabase: { id: string; db: BibleDatabase } | undefined;
let queries: Promise<unknown> = Promise.resolve();

function withEdition<T>(id: string, query: (db: BibleDatabase) => Promise<T>): Promise<T> {
  const pending = queries.then(async () => {
    if (activeDatabase?.id !== id) {
      const previous = activeDatabase;
      activeDatabase = undefined;
      if (previous) await previous.db.close();
      const bytes = id === bundledBible.id ? unpackBible(await bundleBytes()) : await readBible(id);
      activeDatabase = { id, db: await openDatabase(bytes) };
    }
    return query(activeDatabase.db);
  });
  queries = pending.catch(() => undefined);
  return pending;
}

async function chapterIndex(db: BibleDatabase) {
  const rows = await db.all<ChapterRow>(
    "SELECT Book AS book, Chapter AS chapter FROM Bible GROUP BY Book, Chapter ORDER BY Book, Chapter",
  );
  const books = new Map<number, Book>();
  for (const { book, chapter } of rows) {
    if (!Number.isInteger(book) || !Number.isInteger(chapter) || book < 1 || chapter < 1) continue;
    const entry = books.get(book) ?? { id: book, name: bookName(book), chapters: [] };
    entry.chapters.push(chapter);
    books.set(book, entry);
  }
  return [...books.values()];
}

export function loadBooks(id: string) {
  return withEdition(id, chapterIndex);
}

export async function inspectBible(
  bytes: Uint8Array,
  id: string,
  filename: string,
): Promise<Edition> {
  const db = await openDatabase(bytes);
  try {
    const tables = await db.all<{ name: string }>(
      "SELECT lower(name) AS name FROM sqlite_schema WHERE type = 'table'",
    );
    if (!tables.some(({ name }) => name === "bible")) throw new Error("No Bible table.");
    const columns = await db.all<{ name: string }>("PRAGMA table_info(Bible)");
    const fields = new Set(columns.map(({ name }) => name.toLowerCase()));
    if (["book", "chapter", "verse", "scripture"].some((field) => !fields.has(field))) {
      throw new Error("Missing Bible columns.");
    }
    const [details] = tables.some(({ name }) => name === "details")
      ? await db.all<Record<string, unknown>>("SELECT * FROM Details LIMIT 1")
      : [];
    const values = Object.fromEntries(
      Object.entries(details ?? {}).map(([key, value]) => [key.toLowerCase(), value]),
    );
    const getText = (value: unknown) => (typeof value === "string" ? plainText(value) : "");
    const moduleAbbreviation = getText(values.abbreviation);

    const rows = await db.all<{ scripture: string }>(
      "SELECT Scripture AS scripture FROM Bible WHERE typeof(Scripture) = 'text' AND length(trim(Scripture)) > 0 LIMIT 1",
    );
    if (
      !rows.length &&
      (typeof values.encryption === "number" || typeof values.encryption === "string") &&
      Number(values.encryption) > 0
    ) {
      throw new EncryptedBibleError(moduleAbbreviation);
    }

    if (!rows.length || !(await chapterIndex(db)).length) throw new Error("No readable chapters.");

    const stem = filename
      .replace(/\.(?:gz|zip)$/i, "")
      .replace(/(?:\.bbl\.mybible|\.mybible|\.sqlite3?|\.db)$/i, "");
    const name = getText(values.title) || getText(values.description) || stem || "Imported Bible";
    const abbreviation =
      moduleAbbreviation ||
      stem
        .replace(/[^\p{L}\p{N}]/gu, "")
        .slice(0, 8)
        .toUpperCase() ||
      "Bible";

    return {
      id,
      name: name.slice(0, 150),
      abbreviation: abbreviation.slice(0, 12),
      rightToLeft: values.righttoleft === 1 || values.righttoleft === "1",
      sourceName: filename,
    };
  } finally {
    await db.close();
  }
}

const namedEntities: Record<string, string> = {
  amp: "&",
  apos: "'",
  quot: '"',
  lt: "<",
  gt: ">",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  hellip: "…",
};

const referenceNotes = /<RF(?:\s[^>]*)?>[\s\S]*?<Rf>/g;

export function plainText(value: string) {
  return value
    .replace(referenceNotes, "")
    .replace(/<RX[^>]*>/g, "")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
      if (entity[0] !== "#") return namedEntities[entity.toLowerCase()] ?? match;
      const number =
        entity[1]?.toLowerCase() === "x"
          ? Number.parseInt(entity.slice(2), 16)
          : Number.parseInt(entity.slice(1), 10);
      return number > 0 && number <= 0x10ffff ? String.fromCodePoint(number) : match;
    })
    .replace(/\s+/g, " ")
    .trim();
}

function formatChapter(rows: VerseRow[]): Chapter {
  const result: Chapter = { title: "", paragraphs: [], verses: [] };
  let paragraph: VersePart[] = [];
  const endParagraph = () => {
    if (paragraph.length) result.paragraphs.push(paragraph);
    paragraph = [];
  };

  for (const { verse, scripture } of rows) {
    if (typeof scripture !== "string") continue;
    const text = scripture
      .replace(referenceNotes, "")
      .replace(/<TS\d*(?:\s[^>]*)?>([\s\S]*?)<Ts>/g, (_, title: string) => {
        if (!result.verses.length && !result.title) result.title = plainText(title);
        return "";
      });
    const parts = text.split(/(<CM\s*\/?>|<br\s*\/?>|<\/p>)/gi);
    const verseText: string[] = [];
    for (const part of parts) {
      if (/^(?:<CM\s*\/?>|<br\s*\/?>|<\/p>)$/i.test(part)) {
        endParagraph();
        continue;
      }
      const cleaned = plainText(part);
      if (cleaned) {
        paragraph.push({
          number: verse,
          text: cleaned,
          showNumber: !verseText.length && verse > 0,
          words: studyWords(part, plainText),
        });
        verseText.push(cleaned);
      }
    }
    if (verse > 0 && verseText.length)
      result.verses.push({ number: verse, text: verseText.join(" ") });
  }
  endParagraph();
  return result;
}

export async function loadChapter(id: string, { book, chapter }: Passage) {
  const rows = await withEdition(id, (db) =>
    db.all<VerseRow>(
      "SELECT Verse AS verse, Scripture AS scripture FROM Bible WHERE Book = ? AND Chapter = ? ORDER BY Verse",
      [book, chapter],
    ),
  );
  return formatChapter(rows);
}

export type VerseSearchScope = "chapter" | "book" | "ot" | "nt" | "all";
export type VerseSearchMode = "all-words" | "phrase";
export type VerseSearchResult = Passage & { verse: number; text: string };

export async function searchVerses(
  id: string,
  query: string,
  scope: VerseSearchScope,
  passage: Passage,
  mode: VerseSearchMode = "all-words",
  wholeWord = false,
): Promise<VerseSearchResult[]> {
  const term = query.trim();
  if (!term) return [];
  const strong = term.match(/^([hg])\s*0*(\d+)$/i);
  const terms = term.split(/\s+/).filter(Boolean);
  const conditions = ["typeof(Scripture) = 'text'"];
  const params: (number | string)[] = [];
  if (strong) {
    conditions.push("upper(Scripture) LIKE ?");
    params.push(`%<W${strong[1].toUpperCase()}%${Number(strong[2])}%`);
  } else {
    // Search each word in the markup-bearing source as a candidate filter.
    // Bible modules can place study tags between adjacent words, so phrase
    // matching itself must happen against plainText below.
    for (const word of terms) {
      conditions.push("lower(Scripture) LIKE ?");
      params.push(`%${word.toLocaleLowerCase()}%`);
    }
  }
  if (scope === "chapter") {
    conditions.push("Book = ?", "Chapter = ?");
    params.push(passage.book, passage.chapter);
  } else if (scope === "book") {
    conditions.push("Book = ?");
    params.push(passage.book);
  } else if (scope === "ot") {
    conditions.push("Book BETWEEN 1 AND 39");
  } else if (scope === "nt") {
    conditions.push("Book BETWEEN 40 AND 66");
  }
  const rows = await withEdition(id, (db) =>
    db.all<{ book: number; chapter: number; verse: number; scripture: string }>(
      `SELECT Book AS book, Chapter AS chapter, Verse AS verse, Scripture AS scripture FROM Bible WHERE ${conditions.join(" AND ")} ORDER BY Book, Chapter, Verse`,
      params,
    ),
  );
  const normalizedStrong = strong ? Number(strong[2]).toString() : "";
  return rows
    .filter((row) => Number.isInteger(row.book) && Number.isInteger(row.chapter) && Number.isInteger(row.verse))
    .filter((row) => {
      if (strong) {
        const codePattern = new RegExp(`<W${strong[1]}0*${normalizedStrong}(?:[a-z])?\\s*>`, "i");
        return codePattern.test(row.scripture);
      }
      const text = plainText(row.scripture).toLocaleLowerCase();
      const boundaryMatch = (word: string) => {
        const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return new RegExp(`(^|[^\\p{L}\\p{N}_])${escaped}($|[^\\p{L}\\p{N}_])`, "u").test(text);
      };
      if (mode === "phrase") return text.includes(terms.join(" ").toLocaleLowerCase());
      return terms.every((word) => wholeWord ? boundaryMatch(word.toLocaleLowerCase()) : text.includes(word.toLocaleLowerCase()));
    })
    .map((row) => ({ book: row.book, chapter: row.chapter, verse: row.verse, text: plainText(row.scripture) }))
    .filter((row) => row.text.length > 0);
}
