import type { Book, Passage } from "./mySword";

export type ReadingPlan = {
  id: string;
  title: string;
  scope: "ot" | "nt" | "whole";
  description: string;
  pace: (day: Date) => number;
};

const isWeekend = (day: Date) => day.getUTCDay() === 0 || day.getUTCDay() === 6;

export const readingPlanOptions: ReadingPlan[] = [
  { id: "whole-1y", title: "Whole Bible · 1 chapter daily", scope: "whole", description: "New Testament first, then Old Testament", pace: () => 1 },
  { id: "whole-2y", title: "Whole Bible · 2 chapters daily", scope: "whole", description: "New Testament first, then Old Testament", pace: () => 2 },
  { id: "nt-1y", title: "New Testament in 1 year", scope: "nt", description: "1 chapter each weekday", pace: (day) => isWeekend(day) ? 0 : 1 },
  { id: "ot-3y", title: "Old Testament in 3 years", scope: "ot", description: "1 chapter daily, Sundays off", pace: (day) => day.getUTCDay() === 0 ? 0 : 1 },
  { id: "ot-2y", title: "Old Testament in 2 years", scope: "ot", description: "1 weekday chapter · 2 each weekend day", pace: (day) => isWeekend(day) ? 2 : 1 },
  { id: "ot-1y", title: "Old Testament in 1 year", scope: "ot", description: "3 chapters daily, Sundays off", pace: (day) => day.getUTCDay() === 0 ? 0 : 3 },
];

export const DEFAULT_READING_PLAN_IDS = ["whole-1y"];

export function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function utcDate(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export type DailyPlan = {
  plan: ReadingPlan;
  passages: Passage[];
  totalChapters: number;
  completedChapters: number;
  waitingForEdition: boolean;
};

export function getDailyPlans(
  books: Book[],
  selectedIds: string[],
  progress: Record<string, number>,
  date = new Date(),
): DailyPlan[] {
  return readingPlanOptions.flatMap((plan) => {
    if (!selectedIds.includes(plan.id)) return [];
    let scopeBooks = books
      .filter(({ id }) => plan.scope === "whole" || (plan.scope === "ot" ? id <= 39 : id >= 40))
      .sort((first, second) => {
        if (plan.scope !== "whole") return first.id - second.id;
        const firstSection = first.id >= 40 ? 0 : 1;
        const secondSection = second.id >= 40 ? 0 : 1;
        return firstSection - secondSection || first.id - second.id;
      });
    const expectedBooks = plan.scope === "whole" ? 66 : plan.scope === "ot" ? 39 : 27;
    const hasFullScope = scopeBooks.length >= expectedBooks;
    if (plan.scope === "whole" ? scopeBooks.filter(({ id }) => id >= 40).length < 27 : !hasFullScope) return [];
    if (plan.scope === "whole" && !hasFullScope) scopeBooks = scopeBooks.filter(({ id }) => id >= 40);
    const chapters = scopeBooks.flatMap((book) => book.chapters.map((chapter) => ({ book: book.id, chapter })));
    if (!chapters.length) return [];
    const dueStart = Math.max(0, Math.floor(progress[plan.id] ?? 0));
    const count = plan.pace(utcDate(localDateKey(date)));
    const passages = chapters.slice(dueStart, dueStart + count);
    const totalChapters = plan.scope === "whole" && !hasFullScope ? 1189 : chapters.length;
    return [{ plan, passages, totalChapters, completedChapters: Math.min(dueStart, totalChapters), waitingForEdition: plan.scope === "whole" && !hasFullScope && dueStart >= chapters.length }];
  });
}
