import { create } from "zustand";

import {
  EncryptedBibleError,
  inspectBible,
  bundledBible,
  inspectBundledBible,
  loadBooks,
  startingPassage,
  unpackBible,
  type Book,
  type Edition,
  type Passage,
} from "./mySword";
import type { PickedBible } from "./platform.types";
import { DEFAULT_READING_PLAN_IDS, localDateKey } from "./readingPlans";
import { COLOR_PROFILE_IDS } from "@/theming/colorProfiles";
import type { ReadingFont, ReadingFontWeight } from "@/theming/reader-fonts";
import {
  pickBible,
  readBible,
  readPreferences,
  removeBible,
  saveBible,
  savePreferences,
} from "./platform";

export type SearchHistoryEntry = {
  query: string;
  scope: "chapter" | "book" | "ot" | "nt" | "all";
  mode: "all-words" | "phrase";
  wholeWord: boolean;
};

type Preferences = {
  editions: Edition[];
  editionId: string;
  passage: Passage;
  history: Passage[];
  bookmarks: Bookmark[];
  fontScale: number;
  readingFont: ReadingFont;
  readingFontWeight: ReadingFontWeight;
  colorProfile: string;
  appearance: string;
  readingPlans: string[];
  readingPlanStartDate: string;
  readingPlanStarts: Record<string, string>;
  readingPlanProgress: Record<string, number>;
  dailyVerseListUrl: string;
  dailyVerseListUrls: string[];
  memorizedDailyVerses: string[];
  dailyVerseListIndex: string;
  dailyVerseScheduleCache: Record<string, string>;
  searchHistory: SearchHistoryEntry[];
};

export type Bookmark = Passage & { start: number; end: number };

type ReaderState = Preferences & {
  books: Book[];
  status: "loading" | "ready" | "error";
  message: string;
  initialize: () => Promise<void>;
  openPassage: (passage: Passage, recordHistory?: boolean) => void;
  setFontScale: (fontScale: number) => void;
  setReadingFont: (font: ReadingFont) => void;
  setReadingFontWeight: (weight: ReadingFontWeight) => void;
  setColorProfile: (colorProfile: string) => void;
  setAppearance: (appearance: string) => void;
  setReadingPlans: (readingPlans: string[]) => void;
  advanceReadingPlan: (planId: string, chapterCount: number) => void;
  setDailyVerseListUrl: (url: string) => void;
  setDailyVerseListUrls: (urls: string[]) => void;
  setDailyVerseListIndex: (source: string) => void;
  cacheDailyVerseSchedule: (url: string, source: string) => void;
  completeDailyVerse: (key: string) => void;
  saveBookmark: (bookmark: Bookmark) => void;
  removeBookmark: (bookmark: Bookmark) => void;
  openEdition: (edition: Edition) => Promise<void>;
  prepareEditionImport: () => Promise<{ edition: Edition; duplicate: Edition | null } | null>;
  prepareRemoteEditionImport: (picked: PickedBible) => Promise<{ edition: Edition; duplicate: Edition | null }>;
  saveImportedEdition: (replaceId?: string) => Promise<Edition>;
  cancelEditionImport: () => void;
  deleteEdition: (edition: Edition) => Promise<void>;
  addSearchHistory: (entry: SearchHistoryEntry) => void;
};

function hasPassage(books: Book[], passage: Passage) {
  return books.find(({ id }) => id === passage.book)?.chapters.includes(passage.chapter) ?? false;
}

function findPassage(books: Book[], preferred: Passage): Passage {
  if (hasPassage(books, preferred)) return preferred;
  const first = books[0];
  if (!first) throw new Error("This Bible has no readable chapters.");
  return { book: first.id, chapter: first.chapters[0] };
}

function preferencesOf({ editions, editionId, passage, history, bookmarks, fontScale, readingFont, readingFontWeight, colorProfile, appearance, readingPlans, readingPlanStartDate, readingPlanStarts, readingPlanProgress, dailyVerseListUrl, dailyVerseListUrls, memorizedDailyVerses, dailyVerseListIndex, dailyVerseScheduleCache, searchHistory }: Preferences): Preferences {
  return { editions, editionId, passage, history, bookmarks, fontScale, readingFont, readingFontWeight, colorProfile, appearance, readingPlans, readingPlanStartDate, readingPlanStarts, readingPlanProgress, dailyVerseListUrl, dailyVerseListUrls, memorizedDailyVerses, dailyVerseListIndex, dailyVerseScheduleCache, searchHistory };
}

export const MIN_READER_FONT_SCALE = 0.8;
export const MAX_READER_FONT_SCALE = 1.6;

let preferenceWrites: Promise<unknown> = Promise.resolve();
let pendingImport: { edition: Edition; bytes: Uint8Array } | undefined;

function normalizeFileName(name: string) {
  return name.trim().replace(/\\/g, "/").split("/").pop()?.toLocaleLowerCase() ?? "";
}

function moduleFileStem(name: string) {
  return normalizeFileName(name)
    .replace(/\.(?:gz|zip)$/i, "")
    .replace(/\.(?:bbl\.mybible|mybible|sqlite3?|db)$/i, "");
}

async function prepareImport(picked: PickedBible, editions: Edition[]) {
  const bytes = unpackBible(picked.bytes);
  const id = "local-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
  let edition: Edition;
  try {
    const inspected = await inspectBible(bytes, id, picked.name);
    edition = {
      ...inspected,
      ...(picked.sourceUrl ? { sourceUrl: picked.sourceUrl } : {}),
      ...(picked.remoteLastModified ? { remoteLastModified: picked.remoteLastModified } : {}),
      ...(picked.remoteRevision ? { remoteRevision: picked.remoteRevision } : {}),
    };
  } catch (error) {
    if (error instanceof EncryptedBibleError) throw error;
    throw new Error("This file does not contain a readable MySword Bible.");
  }
  pendingImport = { edition, bytes };
  const fileName = normalizeFileName(picked.name);
  const duplicate = editions.find(
    (entry) =>
      entry.id !== bundledBible.id &&
      (entry.sourceName
        ? normalizeFileName(entry.sourceName) === fileName
        : moduleFileStem(entry.name) === moduleFileStem(picked.name)),
  );
  return { edition, duplicate: duplicate ?? null };
}

function persist(preferences: Preferences) {
  const pending = preferenceWrites.then(() =>
    savePreferences(JSON.stringify(preferencesOf(preferences))),
  );
  preferenceWrites = pending.catch(() => undefined);
  return pending;
}

export const useReader = create<ReaderState>((set, get) => ({
  editions: [bundledBible],
  editionId: bundledBible.id,
  passage: startingPassage,
  history: [],
  bookmarks: [],
  fontScale: 1,
  readingFont: "dm-serif",
  readingFontWeight: "standard",
  colorProfile: "paper",
  appearance: "system",
  readingPlans: DEFAULT_READING_PLAN_IDS,
  readingPlanStartDate: localDateKey(),
  readingPlanStarts: {},
  readingPlanProgress: {},
  dailyVerseListUrl: "",
  dailyVerseListUrls: [],
  memorizedDailyVerses: [],
  dailyVerseListIndex: "",
  dailyVerseScheduleCache: {},
  searchHistory: [],
  books: [],
  status: "loading",
  message: "",

  async initialize() {
    set({ status: "loading", message: "" });
    let bundledEdition = bundledBible;
    try {
      bundledEdition = await inspectBundledBible();
    } catch {
      // The normal bundled load below reports the reader error if this asset is unavailable.
    }
    let editions = [bundledEdition];
    let editionId = bundledBible.id;
    let passage = startingPassage;
    let history: Passage[] = [];
    let bookmarks: Bookmark[] = [];
    let fontScale = 1;
    let readingFont: ReadingFont = "dm-serif";
    let readingFontWeight: ReadingFontWeight = "standard";
    let colorProfile = "paper";
    let appearance = "system";
    let readingPlans: string[] = [...DEFAULT_READING_PLAN_IDS];
    let readingPlanStartDate = localDateKey();
    let readingPlanStarts: Record<string, string> = {};
    let readingPlanProgress: Record<string, number> = {};
    let dailyVerseListUrl = "";
    let dailyVerseListUrls: string[] = [];
    let memorizedDailyVerses: string[] = [];
    let dailyVerseListIndex = "";
    let dailyVerseScheduleCache: Record<string, string> = {};
    let searchHistory: SearchHistoryEntry[] = [];
    try {
      const raw = await readPreferences();
      if (raw) {
        const saved = JSON.parse(raw) as Partial<Preferences>;
        if (typeof saved.fontScale === "number" && Number.isFinite(saved.fontScale)) {
          fontScale = Math.min(MAX_READER_FONT_SCALE, Math.max(MIN_READER_FONT_SCALE, saved.fontScale));
        }
        if (["dm-serif", "cormorant-garamond", "dm-sans", "inter"].includes(saved.readingFont ?? "")) readingFont = saved.readingFont as ReadingFont;
        if (["standard", "semibold"].includes(saved.readingFontWeight ?? "")) readingFontWeight = saved.readingFontWeight as ReadingFontWeight;
        if (COLOR_PROFILE_IDS.includes(saved.colorProfile as typeof COLOR_PROFILE_IDS[number])) colorProfile = saved.colorProfile!;
        if (["system", "light", "dark"].includes(saved.appearance ?? "")) appearance = saved.appearance!;
        else if (saved.colorProfile === "light" || saved.colorProfile === "dark" || saved.colorProfile === "system") {
          appearance = saved.colorProfile;
        }
        if (Array.isArray(saved.readingPlans)) readingPlans = saved.readingPlans.filter((id): id is string => typeof id === "string");
        if (typeof saved.readingPlanStartDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(saved.readingPlanStartDate)) readingPlanStartDate = saved.readingPlanStartDate;
        if (saved.readingPlanStarts && typeof saved.readingPlanStarts === "object" && !Array.isArray(saved.readingPlanStarts)) {
          readingPlanStarts = Object.fromEntries(Object.entries(saved.readingPlanStarts).filter((entry): entry is [string, string] => typeof entry[1] === "string" && /^\d{4}-\d{2}-\d{2}$/.test(entry[1])));
        }
        if (readingPlans.length === 0 && Object.keys(readingPlanStarts).length === 0) {
          readingPlans = [...DEFAULT_READING_PLAN_IDS];
        }
        for (const id of readingPlans) readingPlanStarts[id] ??= readingPlanStartDate;
        if (saved.readingPlanProgress && typeof saved.readingPlanProgress === "object" && !Array.isArray(saved.readingPlanProgress)) {
          readingPlanProgress = Object.fromEntries(Object.entries(saved.readingPlanProgress).filter((entry): entry is [string, number] => typeof entry[1] === "number" && Number.isInteger(entry[1]) && entry[1] >= 0));
        }
        if (typeof saved.dailyVerseListUrl === "string" && (saved.dailyVerseListUrl === "" || /^https:\/\/alkitabsaja\.github\.io\/assets\/[\w-]+\.list$/.test(saved.dailyVerseListUrl))) dailyVerseListUrl = saved.dailyVerseListUrl;
        if (Array.isArray(saved.dailyVerseListUrls)) {
          dailyVerseListUrls = [...new Set(saved.dailyVerseListUrls.filter((url): url is string => typeof url === "string" && /^https:\/\/alkitabsaja\.github\.io\/assets\/[\w-]+\.list$/.test(url)))].slice(0, 20);
        }
        if (!dailyVerseListUrls.length && dailyVerseListUrl) dailyVerseListUrls = [dailyVerseListUrl];
        dailyVerseListUrl = dailyVerseListUrls[0] ?? "";
        if (Array.isArray(saved.memorizedDailyVerses)) memorizedDailyVerses = saved.memorizedDailyVerses.filter((key): key is string => typeof key === "string").slice(-500);
        if (typeof saved.dailyVerseListIndex === "string" && saved.dailyVerseListIndex.length <= 50000) dailyVerseListIndex = saved.dailyVerseListIndex;
        if (saved.dailyVerseScheduleCache && typeof saved.dailyVerseScheduleCache === "object" && !Array.isArray(saved.dailyVerseScheduleCache)) {
          dailyVerseScheduleCache = Object.fromEntries(Object.entries(saved.dailyVerseScheduleCache)
            .filter((entry): entry is [string, string] => /^https:\/\/alkitabsaja\.github\.io\/assets\/[\w-]+\.list$/.test(entry[0]) && typeof entry[1] === "string" && entry[1].length <= 300000)
            .slice(-8));
        }
        const savedSearchHistory: unknown = saved.searchHistory;
        if (Array.isArray(savedSearchHistory)) searchHistory = savedSearchHistory.flatMap((entry: unknown): SearchHistoryEntry[] => {
          if (typeof entry === "string" && entry.trim()) return [{ query: entry, scope: "chapter", mode: "all-words", wholeWord: false }];
          if (entry && typeof entry === "object" && "query" in entry && typeof entry.query === "string" && entry.query.trim()) {
            const candidate = entry as Partial<SearchHistoryEntry>;
            return [{ query: entry.query, scope: ["chapter", "book", "ot", "nt", "all"].includes(candidate.scope ?? "") ? candidate.scope! : "chapter", mode: candidate.mode === "phrase" ? "phrase" : "all-words", wholeWord: candidate.wholeWord === true }];
          }
          return [];
        }).slice(0, 10);
        if (Array.isArray(saved.editions)) {
          editions = [
            bundledEdition,
            ...saved.editions.filter(
              (entry) =>
                /^local-[a-z0-9-]+$/.test(entry?.id) &&
                typeof entry.name === "string" &&
                typeof entry.abbreviation === "string",
            ),
          ];
        }
        if (editions.some(({ id }) => id === saved.editionId))
          editionId = saved.editionId ?? bundledBible.id;
        if (
          saved.passage &&
          Number.isInteger(saved.passage.book) &&
          Number.isInteger(saved.passage.chapter)
        ) {
          passage = saved.passage;
        }
        if (Array.isArray(saved.history)) {
          history = saved.history.filter(
            (entry): entry is Passage =>
              Number.isInteger(entry?.book) && Number.isInteger(entry?.chapter),
          ).slice(0, 30);
        }
        if (Array.isArray(saved.bookmarks)) {
          bookmarks = saved.bookmarks.filter(
            (entry): entry is Bookmark =>
              Number.isInteger(entry?.book) &&
              Number.isInteger(entry?.chapter) &&
              Number.isInteger(entry?.start) &&
              Number.isInteger(entry?.end) &&
              entry.start > 0 &&
              entry.end >= entry.start,
          ).slice(0, 100);
        }
      }
    } catch {
      // Storage can be disabled in private or embedded browsers. Reading can continue.
    }
    for (const id of readingPlans) readingPlanStarts[id] ??= readingPlanStartDate;
    try {
      const books = await loadBooks(editionId);
      set({ editions, editionId, passage: findPassage(books, passage), history, bookmarks, fontScale, readingFont, readingFontWeight, colorProfile, appearance, readingPlans, readingPlanStartDate, readingPlanStarts, readingPlanProgress, dailyVerseListUrl, dailyVerseListUrls, memorizedDailyVerses, dailyVerseListIndex, dailyVerseScheduleCache, searchHistory, books, status: "ready" });
    } catch {
      if (editionId !== bundledBible.id) {
        try {
          const books = await loadBooks(bundledBible.id);
          set({
            editions,
            books,
            history,
            bookmarks,
            fontScale,
            readingFont,
            readingFontWeight,
            colorProfile,
            appearance,
            passage: findPassage(books, passage),
            editionId: bundledBible.id,
            status: "ready",
            message: "The previous Bible could not be opened. Reading the bundled Bible.",
          });
          return;
        } catch {
          // Show the retry state if the bundled edition also fails.
        }
      }
      set({ editions, status: "error", message: "The bundled Bible could not be loaded." });
    }
  },

  setFontScale(fontScale) {
    const bounded = Math.min(MAX_READER_FONT_SCALE, Math.max(MIN_READER_FONT_SCALE, fontScale));
    set({ fontScale: bounded });
    void persist(get()).catch(() => undefined);
  },

  setReadingFont(readingFont) {
    set({ readingFont });
    void persist(get()).catch(() => undefined);
  },

  setReadingFontWeight(readingFontWeight) {
    set({ readingFontWeight });
    void persist(get()).catch(() => undefined);
  },

  setColorProfile(colorProfile) {
    if (!COLOR_PROFILE_IDS.includes(colorProfile as typeof COLOR_PROFILE_IDS[number])) return;
    set({ colorProfile });
    void persist(get()).catch(() => undefined);
  },

  setAppearance(appearance) {
    if (!["system", "light", "dark"].includes(appearance)) return;
    set({ appearance });
    void persist(get()).catch(() => undefined);
  },

  addSearchHistory(entry) {
    const value = entry.query.trim();
    if (!value) return;
    const savedEntry = { ...entry, query: value };
    const searchHistory = [savedEntry, ...get().searchHistory.filter((item) => item.query.toLocaleLowerCase() !== value.toLocaleLowerCase() || item.scope !== entry.scope || item.mode !== entry.mode || item.wholeWord !== entry.wholeWord)].slice(0, 10);
    set({ searchHistory });
    void persist(get()).catch(() => undefined);
  },

  setReadingPlans(readingPlans) {
    const previous = get();
    const today = new Date();
    const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const readingPlanStarts = { ...previous.readingPlanStarts };
    for (const id of readingPlans) {
      if (!previous.readingPlans.includes(id)) readingPlanStarts[id] = todayKey;
    }
    const readingPlanStartDate = previous.readingPlans.length === 0 && readingPlans.length > 0 ? todayKey : previous.readingPlanStartDate;
    set({ readingPlans, readingPlanStartDate, readingPlanStarts });
    void persist(get()).catch(() => undefined);
  },

  advanceReadingPlan(planId, chapterCount) {
    const count = Number.isInteger(chapterCount) ? Math.max(0, chapterCount) : 0;
    if (count === 0) return;
    const readingPlanProgress = {
      ...get().readingPlanProgress,
      [planId]: (get().readingPlanProgress[planId] ?? 0) + count,
    };
    set({ readingPlanProgress });
    void persist(get()).catch(() => undefined);
  },

  setDailyVerseListUrl(dailyVerseListUrl) {
    const dailyVerseListUrls = dailyVerseListUrl ? [dailyVerseListUrl] : [];
    set({ dailyVerseListUrl, dailyVerseListUrls });
    void persist(get()).catch(() => undefined);
  },

  setDailyVerseListUrls(urls) {
    const dailyVerseListUrls = [...new Set(urls.filter((url) => /^https:\/\/alkitabsaja\.github\.io\/assets\/[\w-]+\.list$/.test(url)))].slice(0, 20);
    const dailyVerseListUrl = dailyVerseListUrls[0] ?? "";
    set({ dailyVerseListUrl, dailyVerseListUrls });
    void persist(get()).catch(() => undefined);
  },

  setDailyVerseListIndex(dailyVerseListIndex) {
    set({ dailyVerseListIndex });
    void persist(get()).catch(() => undefined);
  },

  cacheDailyVerseSchedule(url, source) {
    if (!/^https:\/\/alkitabsaja\.github\.io\/assets\/[\w-]+\.list$/.test(url) || source.length > 300000) return;
    const merged = { ...get().dailyVerseScheduleCache, [url]: source };
    const entries = Object.entries(merged).slice(-8);
    set({ dailyVerseScheduleCache: Object.fromEntries(entries) });
    void persist(get()).catch(() => undefined);
  },

  completeDailyVerse(key) {
    const memorizedDailyVerses = get().memorizedDailyVerses.includes(key)
      ? get().memorizedDailyVerses.filter((entry) => entry !== key)
      : [...get().memorizedDailyVerses, key].slice(-500);
    set({ memorizedDailyVerses });
    void persist(get()).catch(() => undefined);
  },

  openPassage(passage, recordHistory = false) {
    if (!hasPassage(get().books, passage)) return;
    const history = recordHistory
      ? [
          passage,
          ...get().history.filter(
            (entry) => entry.book !== passage.book || entry.chapter !== passage.chapter,
          ),
        ].slice(0, 30)
      : get().history;
    set({ passage, history, message: "" });
    void persist(get()).catch(() => undefined);
  },

  saveBookmark(bookmark) {
    const isDuplicate = (entry: Bookmark) =>
      entry.book === bookmark.book &&
      entry.chapter === bookmark.chapter &&
      entry.start === bookmark.start &&
      entry.end === bookmark.end;
    const bookmarks = [bookmark, ...get().bookmarks.filter((entry) => !isDuplicate(entry))].slice(0, 100);
    set({ bookmarks });
    void persist(get()).catch(() => undefined);
  },

  removeBookmark(bookmark) {
    const bookmarks = get().bookmarks.filter(
      (entry) =>
        entry.book !== bookmark.book ||
        entry.chapter !== bookmark.chapter ||
        entry.start !== bookmark.start ||
        entry.end !== bookmark.end,
    );
    set({ bookmarks });
    void persist(get()).catch(() => undefined);
  },

  async openEdition(edition) {
    const books = await loadBooks(edition.id);
    const passage = findPassage(books, get().passage);
    set({ books, editionId: edition.id, passage, status: "ready", message: "" });
    void persist(get()).catch(() => undefined);
  },

  async prepareEditionImport() {
    pendingImport = undefined;
    const picked = await pickBible();
    if (!picked) return null;
    return prepareImport(picked, get().editions);
  },

  async prepareRemoteEditionImport(picked) {
    pendingImport = undefined;
    return prepareImport(picked, get().editions);
  },

  async saveImportedEdition(replaceId) {
    const imported = pendingImport;
    if (!imported) throw new Error("Choose a Bible file to import again.");
    pendingImport = undefined;
    const { edition, bytes } = imported;
    await saveBible(edition.id, bytes);
    try {
      const state = get();
      const replacing = replaceId ? state.editions.find(({ id }) => id === replaceId) : undefined;
      if (replaceId && !replacing) throw new Error("The existing Bible could not be found.");
      const editions = [
        ...state.editions.filter(({ id }) => id !== replaceId),
        edition,
      ];
      const isReplacingCurrent = Boolean(replacing && state.editionId === replacing.id);
      const books = isReplacingCurrent ? await loadBooks(edition.id) : state.books;
      const passage = isReplacingCurrent ? findPassage(books, state.passage) : state.passage;
      const next = {
        editions,
        editionId: isReplacingCurrent ? edition.id : state.editionId,
        passage,
        history: state.history,
        bookmarks: state.bookmarks,
        fontScale: state.fontScale,
        readingFont: state.readingFont,
        readingFontWeight: state.readingFontWeight,
        colorProfile: state.colorProfile,
        appearance: state.appearance,
        readingPlans: state.readingPlans,
        readingPlanStartDate: state.readingPlanStartDate,
        readingPlanStarts: state.readingPlanStarts,
        readingPlanProgress: state.readingPlanProgress,
        dailyVerseListUrl: state.dailyVerseListUrl,
        dailyVerseListUrls: state.dailyVerseListUrls,
        memorizedDailyVerses: state.memorizedDailyVerses,
        dailyVerseListIndex: state.dailyVerseListIndex,
        dailyVerseScheduleCache: state.dailyVerseScheduleCache,
        searchHistory: state.searchHistory,
      };
      await persist(next);
      set({ ...next, books });
      if (replacing) await removeBible(replacing.id).catch(() => undefined);
      return edition;
    } catch (error) {
      await removeBible(edition.id).catch(() => undefined);
      if (error instanceof Error && error.message === "The existing Bible could not be found.")
        throw error;
      throw new Error("The Bible could not be saved on this device.");
    }
  },

  cancelEditionImport() {
    pendingImport = undefined;
  },

  async deleteEdition(edition) {
    if (edition.id === bundledBible.id) throw new Error("The bundled Bible cannot be deleted.");
    const state = get();
    const editions = state.editions.filter(({ id }) => id !== edition.id);
    const deletingCurrent = state.editionId === edition.id;
    const books = deletingCurrent ? await loadBooks(bundledBible.id) : state.books;
    const editionId = deletingCurrent ? bundledBible.id : state.editionId;
    const passage = deletingCurrent ? findPassage(books, state.passage) : state.passage;
    const next = { editions, editionId, passage, history: state.history, bookmarks: state.bookmarks, fontScale: state.fontScale, readingFont: state.readingFont, readingFontWeight: state.readingFontWeight, colorProfile: state.colorProfile, appearance: state.appearance, readingPlans: state.readingPlans, readingPlanStartDate: state.readingPlanStartDate, readingPlanStarts: state.readingPlanStarts, readingPlanProgress: state.readingPlanProgress, dailyVerseListUrl: state.dailyVerseListUrl, dailyVerseListUrls: state.dailyVerseListUrls, memorizedDailyVerses: state.memorizedDailyVerses, dailyVerseListIndex: state.dailyVerseListIndex, dailyVerseScheduleCache: state.dailyVerseScheduleCache, searchHistory: state.searchHistory };
    const bytes = await readBible(edition.id);
    await removeBible(edition.id);
    try {
      await persist(next);
    } catch (error) {
      await saveBible(edition.id, bytes).catch(() => undefined);
      throw error;
    }
    set({ ...next, books });
  },
}));

export function currentEdition(state: ReaderState) {
  return state.editions.find(({ id }) => id === state.editionId) ?? bundledBible;
}
