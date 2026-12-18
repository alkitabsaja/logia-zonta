import type { Book, Passage } from "./mySword";

export type ReadingPlan = {
  id: string;
  title: string;
  scope: "ot" | "nt" | "whole";
  description: string;
  pace: (day: Date) => number;
};

const isSunday = (day: Date) => day.getUTCDay() === 0;
const isWeekend = (day: Date) => day.getUTCDay() === 0 || day.getUTCDay() === 6;

export const readingPlanOptions: ReadingPlan[] = [
  { id: "nt-1y", title: "New Testament in 1 year", scope: "nt", description: "1 chapter each weekday", pace: (day) => isWeekend(day) ? 0 : 1 },
  { id: "ot-3y", title: "Old Testament in 3 years", scope: "ot", description: "1 chapter daily, Sundays off", pace: (day) => isSunday(day) ? 0 : 1 },
  { id: "ot-2y", title: "Old Testament in 2 years", scope: "ot", description: "1 weekday chapter · 2 each weekend day", pace: (day) => isWeekend(day) ? 2 : 1 },
  { id: "ot-1y", title: "Old Testament in 1 year", scope: "ot", description: "3 chapters daily, Sundays off", pace: (day) => isSunday(day) ? 0 : 3 },
  { id: "whole-2y", title: "Whole Bible in 2 years", scope: "whole", description: "2 chapters daily, Sundays off", pace: (day) => isSunday(day) ? 0 : 2 },
  { id: "whole-1y", title: "Whole Bible in 1 year", scope: "whole", description: "3 weekdays · 4 each weekend day", pace: (day) => isWeekend(day) ? 4 : 3 },
];

export function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function utcDate(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function chaptersForDay(plan: ReadingPlan, start: Date, target: Date) {
  let chapters = 0;
  for (const cursor = new Date(start); cursor < target; cursor.setUTCDate(cursor.getUTCDate() + 1)) {
    chapters += plan.pace(cursor);
  }
  return chapters;
}

export type DailyPlan = {
  plan: ReadingPlan;
  passages: Passage[];
  done: boolean;
  completionKey: string;
  totalChapters: number;
  completedChapters: number;
};

export function getDailyPlans(
  books: Book[],
  selectedIds: string[],
  startDates: Record<string, string>,
  date = new Date(),
  completedKeys: string[] = [],
): DailyPlan[] {
  const todayKey = localDateKey(date);
  const today = utcDate(todayKey);
  return readingPlanOptions.flatMap((plan) => {
    if (!selectedIds.includes(plan.id)) return [];
    const start = utcDate(startDates[plan.id] ?? todayKey);
    if (start > today) return [];
    const scopeBooks = books.filter(({ id }) => plan.scope === "whole" || (plan.scope === "ot" ? id <= 39 : id >= 40));
    const expectedBooks = plan.scope === "whole" ? 66 : plan.scope === "ot" ? 39 : 27;
    if (scopeBooks.length < expectedBooks) return [];
    const chapters = scopeBooks.flatMap((book) => book.chapters.map((chapter) => ({ book: book.id, chapter })));
    if (!chapters.length) return [];
    const dueStart = chaptersForDay(plan, start, today);
    const count = plan.pace(today);
    const passages = chapters.slice(dueStart, dueStart + count);
    const completionKey = `${plan.id}:${todayKey}`;
    return [{ plan, passages, done: completedKeys.includes(completionKey), completionKey, totalChapters: chapters.length, completedChapters: Math.min(dueStart, chapters.length) }];
  });
}
