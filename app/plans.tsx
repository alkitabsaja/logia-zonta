import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";

import { Action, Masthead, ReaderScreen } from "@/components/reader/ReaderUI";
import { Text } from "@/components/ui/text";
import LucideIcon from "@/lib/icons/LucideIcon";
import { passageName } from "@/lib/bible/mySword";
import { getDailyPlans, readingPlanOptions } from "@/lib/bible/readingPlans";
import { useReader } from "@/lib/bible/readerStore";
import { cn } from "@/lib/utils";

export default function ReadingPlans() {
  const router = useRouter();
  const books = useReader((state) => state.books);
  const plans = useReader((state) => state.readingPlans);
  const startDates = useReader((state) => state.readingPlanStarts);
  const completed = useReader((state) => state.completedPlanDays);
  const setPlans = useReader((state) => state.setReadingPlans);
  const completePlanDay = useReader((state) => state.completePlanDay);
  const openPassage = useReader((state) => state.openPassage);
  const daily = getDailyPlans(books, plans, startDates, new Date(), completed);
  const selectedCount = plans.length;
  const [showReadAhead, setShowReadAhead] = useState(false);
  const upcoming = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() + index + 1);
    return { date, items: getDailyPlans(books, plans, startDates, date, completed) };
  }).filter(({ items }) => items.some((item) => item.passages.length > 0));

  return (
    <ReaderScreen>
      <Masthead>
        <Action icon="ChevronLeft" accessibilityLabel="Back to Reading" className="-ml-2" onPress={() => router.canGoBack() ? router.back() : router.replace("/reading")} />
        <Text accessibilityRole="header" className="flex-1 text-h2 text-foreground">Reading plans</Text>
        <Action icon="BookOpen" accessibilityLabel="Return to Bible" onPress={() => router.replace("/reading")} />
      </Masthead>
      <ScrollView className="flex-1" contentContainerClassName="gap-6 px-6 pb-10 pt-5" showsVerticalScrollIndicator={false}>
        <View className="rounded-xl bg-secondary px-5 py-5">
          <Text className="text-caption uppercase tracking-widest text-muted-foreground">A steady rhythm</Text>
          <Text className="mt-2 text-h2 text-foreground">Read at your pace.</Text>
          <Text className="mt-2 text-sm leading-6 text-muted-foreground">Choose one plan or combine plans, like the New Testament in a year with the Old Testament in three. Want to move faster? Read chapters scheduled for the days ahead.</Text>
        </View>

        {daily.length ? (
          <View className="gap-3">
            <View className="flex-row items-end justify-between">
              <View>
                <Text className="text-h3 text-foreground">Today’s reading</Text>
                <Text className="mt-1 text-caption text-muted-foreground">{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</Text>
              </View>
              <Text className="text-caption text-muted-foreground">{daily.filter((item) => item.done).length}/{daily.length} complete</Text>
            </View>
            {daily.map(({ plan, passages, done, completionKey, completedChapters, totalChapters }) => (
              <View key={plan.id} className="rounded-xl border border-border bg-card p-4">
                <View className="mb-3 flex-row items-start justify-between gap-3">
                  <View className="flex-1">
                    <Text className="text-h5 text-card-foreground">{plan.title}</Text>
                    <Text className="mt-1 text-caption text-muted-foreground">{plan.description}</Text>
                  </View>
                  <Pressable accessibilityRole="button" accessibilityState={{ checked: done }} accessibilityLabel={done ? "Mark reading as not done" : "Mark reading done"} onPress={() => completePlanDay(completionKey)} className={cn("h-10 w-10 items-center justify-center rounded-full border", done ? "border-primary bg-primary" : "border-border")}>
                    <LucideIcon name={done ? "Check" : "Check"} className={cn("h-5 w-5", done ? "text-primary-foreground" : "text-muted-foreground")} />
                  </Pressable>
                </View>
                {passages.length ? (
                  <View className="flex-row flex-wrap gap-2">
                    {passages.map((passage) => (
                      <Action key={passage.book + ":" + passage.chapter} icon="BookOpen" label={passageName(passage)} variant="soft" className="min-h-10" onPress={() => { openPassage(passage, true); router.replace("/reading"); }} />
                    ))}
                  </View>
                ) : (
                  <Text className="rounded-lg bg-muted px-3 py-3 text-sm text-muted-foreground">
                    {completedChapters >= totalChapters ? "You’ve reached the end of this plan. Well read." : "No chapters are scheduled today. Take the day to reflect."}
                  </Text>
                )}
              </View>
            ))}
          </View>
        ) : null}

        {plans.length ? (
          <View className="gap-3">
            <View>
              <Text className="text-h3 text-foreground">Read ahead</Text>
              <Text className="mt-1 text-caption text-muted-foreground">Upcoming chapters from your selected plans.</Text>
            </View>
            <Action
              label={showReadAhead ? "Hide upcoming chapters" : "Show the next 7 days"}
              icon={showReadAhead ? "ChevronUp" : "CalendarDays"}
              variant="outline"
              onPress={() => setShowReadAhead((visible) => !visible)}
            />
            {showReadAhead ? upcoming.length ? upcoming.map(({ date, items }) => (
              <View key={date.toISOString()} className="gap-2 rounded-xl border border-border bg-card p-4">
                <Text className="text-button text-card-foreground">{date.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</Text>
                {items.filter((item) => item.passages.length > 0).map(({ plan, passages, done, completionKey }) => (
                  <View key={plan.id} className="gap-2 border-t border-border pt-3">
                    <View className="flex-row items-center justify-between gap-2">
                      <Text className="flex-1 text-caption text-muted-foreground">{plan.title}</Text>
                      <Action
                        label={done ? "Done" : "Mark done"}
                        icon={done ? "Check" : undefined}
                        variant={done ? "soft" : "outline"}
                        className="min-h-9 px-2"
                        onPress={() => completePlanDay(completionKey)}
                      />
                    </View>
                    <View className="flex-row flex-wrap gap-2">
                      {passages.map((passage) => (
                        <Action
                          key={passage.book + ":" + passage.chapter}
                          icon="BookOpen"
                          label={passageName(passage)}
                          variant="soft"
                          className="min-h-10"
                          onPress={() => { openPassage(passage, true); router.replace("/reading"); }}
                        />
                      ))}
                    </View>
                  </View>
                ))}
              </View>
            )) : <Text className="text-caption text-muted-foreground">No upcoming chapters are available for your selected plans and Bible edition.</Text> : null}
          </View>
        ) : null}

        <View className="gap-3">
          <View>
            <Text className="text-h3 text-foreground">Build your plan</Text>
            <Text className="mt-1 text-caption text-muted-foreground">{selectedCount ? `${selectedCount} ${selectedCount === 1 ? "plan" : "plans"} selected` : "Select any combination to begin today."}</Text>
          </View>
          {readingPlanOptions.map((plan) => {
            const selected = plans.includes(plan.id);
            return (
              <Pressable key={plan.id} accessibilityRole="checkbox" accessibilityState={{ checked: selected }} onPress={() => setPlans(selected ? plans.filter((id) => id !== plan.id) : [...plans, plan.id])} className={cn("flex-row items-center gap-3 rounded-xl border px-4 py-4", selected ? "border-primary bg-secondary" : "border-border bg-card")}>
                <View className={cn("h-6 w-6 items-center justify-center rounded border", selected ? "border-primary bg-primary" : "border-border")}>
                  {selected ? <LucideIcon name="Check" className="h-4 w-4 text-primary-foreground" /> : null}
                </View>
                <View className="flex-1">
                  <Text className="text-button text-card-foreground">{plan.title}</Text>
                  <Text className="mt-1 text-caption text-muted-foreground">{plan.description}</Text>
                </View>
                <LucideIcon name="ChevronRight" className="h-4 w-4 text-muted-foreground" />
              </Pressable>
            );
          })}
          {!books.some(({ id }) => id <= 39) || !books.some(({ id }) => id >= 40) ? (
            <Text className="text-caption leading-5 text-muted-foreground">Your current Bible edition contains only part of the Bible. Plans show readings when you open an edition that includes those books; import one from Bible Library.</Text>
          ) : null}
          {plans.length ? <Action label="Pause all plans" icon="Pause" variant="outline" onPress={() => setPlans([])} /> : null}
        </View>
      </ScrollView>
    </ReaderScreen>
  );
}
