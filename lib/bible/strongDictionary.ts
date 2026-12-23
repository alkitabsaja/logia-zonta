import {
  dictionaryBundleBytes,
  openDatabase,
  pickBible,
  readBible,
  removeBible,
  saveBible,
} from "./platform";
import type { BibleDatabase } from "./platform.types";
import { plainText, unpackModule } from "./mySword";

const dictionaryId = "strong-dictionary-v3";
let database: BibleDatabase | undefined;
let pending: Promise<boolean> | undefined;

export type Definition = {
  code: string;
  heading: string;
  sections: string[];
  references: string[];
};

async function openDictionary(bytes: Uint8Array) {
  const db = await openDatabase(bytes);
  try {
    const [details] = await db.all<{ abbreviation: string }>(
      "SELECT Abbreviation AS abbreviation FROM Details LIMIT 1",
    );
    const entries = await db.all<{ data: string }>(
      "SELECT Data AS data FROM Dictionary WHERE Word IN ('H1', 'G1')",
    );
    if (
      !["Strong", "VA-Strong"].includes(details?.abbreviation ?? "") ||
      entries.length !== 2 ||
      !entries.some(({ data }) => typeof data === "string" && /<strong>Definition<\/strong>/i.test(data))
    ) {
      throw new Error("Wrong dictionary");
    }
    return db;
  } catch {
    await db.close();
    throw new Error("Choose a compatible MySword Strong dictionary.");
  }
}

async function installDictionary(source: Uint8Array) {
  const bytes = unpackModule(source, "dictionary");
  const db = await openDictionary(bytes);
  try {
    await saveBible(dictionaryId, bytes);
  } catch {
    await db.close();
    // Another open tab may have finished installing the same dictionary.
    try {
      database = await openDictionary(await readBible(dictionaryId));
      return;
    } catch {
      throw new Error(
        "The dictionary could not be saved. Check your available storage and try again.",
      );
    }
  }
  database = db;
}

export async function updateDictionary(source: Uint8Array) {
  const bytes = unpackModule(source, "dictionary");
  const replacement = await openDictionary(bytes);
  try {
    await saveBible(dictionaryId, bytes);
  } catch {
    await replacement.close();
    throw new Error("The dictionary update could not be saved. Check your available storage and try again.");
  }
  const previous = database;
  database = replacement;
  if (previous) await previous.close();
}

export function prepareDictionary(): Promise<boolean> {
  if (database) return Promise.resolve(true);
  if (pending) return pending;
  pending = (async () => {
    let saved: Uint8Array | undefined;
    try {
      saved = await readBible(dictionaryId);
    } catch {
      // There is no readable local dictionary yet.
    }
    if (saved) {
      try {
        database = await openDictionary(saved);
        return true;
      } catch {
        await removeBible(dictionaryId);
      }
    }
    await installDictionary(await dictionaryBundleBytes());
    return true;
  })().finally(() => {
    pending = undefined;
  });
  return pending;
}

export async function importDictionary() {
  const picked = await pickBible();
  if (!picked) return false;
  if (!database) await installDictionary(picked.bytes);
  return true;
}

export async function lookupDefinitions(codes: string[]): Promise<Definition[]> {
  const db = database;
  if (!db) throw new Error("The dictionary is unavailable.");
  return (
    await Promise.all(
      codes.map(async (code) => {
        const [row] = await db.all<{ data: string }>(
          "SELECT Data AS data FROM Dictionary WHERE Word = ?",
          [code],
        );
        if (typeof row?.data !== "string") return null;
        const [entry] = row.data.split(/<p>Dalam Alkitab ini:/i);
        const sections = entry
          .split(/<\/p>|<br\s*\/?>|<li[^>]*>/i)
          .map(plainText)
          .filter((section) => Boolean(section) && !/^G\d+[A-Z]?$/i.test(section));
        const original = sections.find((section) => /^Original:\s*/i.test(section))?.match(/^Original:\s*(.+)/i);
        const heading = plainText(row.data.match(/<h3>([\s\S]*?)<\/h3>/i)?.[1] ?? "");
        const visibleSections = sections.filter((section) => !/^Original:\s*/i.test(section));
        const references = entry.match(/<a\b[^>]*>([^<]+)<\/a>/gi)?.map(plainText) ?? [];
        return { code, heading: heading || original?.[1] || "", sections: visibleSections, references };
      }),
    )
  ).filter((entry): entry is Definition => entry !== null);
}

export async function lookupTranslatedName(code: string): Promise<string | null> {
  const db = database;
  if (!db) throw new Error("The dictionary is unavailable.");
  const [row] = await db.all<{ data: string }>(
    "SELECT Data AS data FROM Dictionary WHERE Word = ?",
    [code],
  );
  if (typeof row?.data !== "string") return null;
  const match = row.data.match(/<p>Arti:\s*<strong>([\s\S]*?)<\/strong>/i);
  if (!match?.[1]) return null;
  const name = plainText(match[1]);
  return /^[\p{L}\p{M}'’-]+$/u.test(name) ? name : null;
}
