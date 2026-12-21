import { crossReferenceBundleBytes, openDatabase } from "./platform";
import type { BibleDatabase } from "./platform.types";

export type CrossReference = { book: number; chapter: number; verse: number; label: string };

export function crossReferenceTarget(reference: CrossReference) {
  return { book: reference.book, chapter: reference.chapter, verse: reference.verse };
}

let database: BibleDatabase | undefined;
let opening: Promise<BibleDatabase> | undefined;

async function getDatabase() {
  if (database) return database;
  opening ??= crossReferenceBundleBytes()
    .then(openDatabase)
    .then((db) => {
      database = db;
      return db;
    })
    .finally(() => {
      opening = undefined;
    });
  return opening;
}

export async function loadCrossReferences(book: number, chapter: number, verse: number) {
  const db = await getDatabase();
  const rows = await db.all<{ data: string }>(
    "SELECT Data AS data FROM Commentary WHERE Book = ? AND Chapter = ? AND FromVerse <= ? AND ToVerse >= ? ORDER BY FromVerse, id",
    [book, chapter, verse, verse],
  );
  const references = new Map<string, CrossReference>();
  const linkPattern = /<a\b[^>]*href=["']#b(\d+)\.(\d+)\.(\d+)(?:-(?:b)?\d+\.\d+\.\d+)?["'][^>]*>([\s\S]*?)<\/a>/gi;
  for (const { data } of rows) {
    let match: RegExpExecArray | null;
    while ((match = linkPattern.exec(data)) !== null) {
      const target = { book: Number(match[1]), chapter: Number(match[2]), verse: Number(match[3]) };
      const label = match[4].replace(/<[^>]*>/g, "").replace(/&nbsp;/gi, " ").trim();
      if (!target.book || !target.chapter || !target.verse || !label) continue;
      references.set(
        target.book + ":" + target.chapter + ":" + target.verse,
        { ...target, label },
      );
    }
    linkPattern.lastIndex = 0;
  }
  return [...references.values()];
}
