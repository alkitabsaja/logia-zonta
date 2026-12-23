import { useState, type ReactNode } from "react";
import { Modal, Platform, Pressable, ScrollView, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Constants from "expo-constants";

import { Text } from "@/components/ui/text";
import { getAppVersionLabel } from "@/lib/appVersion";
import LucideIcon, { type IconName } from "@/lib/icons/LucideIcon";
import { cn } from "@/lib/utils";
import type { Passage } from "@/lib/bible/mySword";
import type { Bookmark } from "@/lib/bible/readerStore";
import { ThemeProvider, useTheme } from "@/theming/ThemeProvider";

const drawerTabNativeStyle = StyleSheet.create({
  button: {
    flex: 1,
    alignItems: "center",
    gap: 4,
    borderRadius: 6,
    paddingHorizontal: 4,
    paddingVertical: 8,
  },
});

export function ReaderScreen({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="mx-auto w-full max-w-[680px] flex-1">{children}</View>
    </SafeAreaView>
  );
}

export function Masthead({ children }: { children: ReactNode }) {
  return (
    <View className="mx-[25px] min-h-[54px] flex-row items-center gap-1 border-b border-border">
      {children}
    </View>
  );
}

type ReaderMenuProps = {
  studying: boolean;
  fontScale: number;
  onFontScaleChange: (fontScale: number) => void;
  history: Passage[];
  bookmarks: Bookmark[];
  passageLabel: (passage: Passage) => string;
  bookmarkLabel: (bookmark: Bookmark) => string;
  onOpenHistoryPassage: (passage: Passage) => void;
  onOpenBookmark: (bookmark: Bookmark) => void;
  onRemoveBookmark: (bookmark: Bookmark) => void;
  onLibrary: () => void;
  onSearch: () => void;
  onStudyMode: () => void;
  onReadingPlans: () => void;
  onMemorize: () => void;
  onToday: () => void;
  onBookOrder: () => void;
  onVerseScramble: () => void;
  onVerseCompletion: () => void;
  onFindReference: () => void;
  onWhoIs: () => void;
  onNameScramble: () => void;
  onChapterCount: () => void;
};

type DrawerTab = "menu" | "history" | "bookmarks" | "games";

/** A compact reader-first navigation drawer. */
export function ReaderMenu({
  studying,
  fontScale,
  onFontScaleChange,
  history,
  bookmarks,
  passageLabel,
  bookmarkLabel,
  onOpenHistoryPassage,
  onOpenBookmark,
  onRemoveBookmark,
  onLibrary,
  onSearch,
  onStudyMode,
  onReadingPlans,
  onMemorize,
  onToday,
  onBookOrder,
  onVerseScramble,
  onVerseCompletion,
  onFindReference,
  onWhoIs,
  onNameScramble,
  onChapterCount,
}: ReaderMenuProps) {
  const { theme } = useTheme();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<DrawerTab>("menu");

  function close() {
    setOpen(false);
  }

  function run(action: () => void) {
    close();
    action();
  }

  return (
    <>
      <Action
        icon="Menu"
        accessibilityLabel="Open reader menu"
        onPress={() => setOpen(true)}
        className="mr-1 px-1"
      />
      <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
        <ThemeProvider key={theme.name} initialThemeName={theme.name} themes={[theme]}>
          <View className="flex-1 flex-row">
            <Pressable
              accessibilityLabel="Close reader menu"
              accessibilityRole="button"
              className="absolute inset-0 bg-black/40"
              onPress={close}
            />
            <View
              className="h-full w-[320px] max-w-[86%] border-r border-border px-5 pb-6 pt-4"
              style={{ backgroundColor: theme.colors.card }}
            >
            <View className="mb-5 flex-row items-center justify-between">
              <View>
                <Text className="text-h2 text-card-foreground">
                  {Constants.expoConfig?.extra?.appName ?? "Firman Hidup Kekal"}
                </Text>
                <Text className="mt-0.5 text-caption text-muted-foreground">Your reading space</Text>
              </View>
              <Action icon="X" accessibilityLabel="Close reader menu" onPress={close} />
            </View>

            <View className="mb-5 flex-row rounded-lg bg-muted p-1">
              <DrawerTabButton active={tab === "menu"} icon="Menu" label="Menu" onPress={() => setTab("menu")} />
              <DrawerTabButton
                active={tab === "history"}
                icon="History"
                label="History"
                onPress={() => setTab("history")}
              />
              <DrawerTabButton
                active={tab === "bookmarks"}
                icon="Bookmark"
                label="Saved"
                onPress={() => setTab("bookmarks")}
              />
              <DrawerTabButton
                active={tab === "games"}
                icon="Gamepad2"
                label="Games"
                onPress={() => setTab("games")}
              />
            </View>

            {tab === "menu" ? (
              <ScrollView className="flex-1" contentContainerClassName="gap-2 pb-4" showsVerticalScrollIndicator>
              <View className="gap-2">
                <DrawerItem icon="Sun" label="Today" detail="Verse and reading" onPress={() => run(onToday)} />
                <DrawerItem icon="Library" label="Bible library" onPress={() => run(onLibrary)} />
                <DrawerItem icon="Search" label="Search the Bible" onPress={() => run(onSearch)} />
                <DrawerItem icon="CalendarDays" label="Reading plans" detail="Build a daily rhythm" onPress={() => run(onReadingPlans)} />
                <DrawerItem icon="Brain" label="Memorize verses" detail="Practice a verse each day" onPress={() => run(onMemorize)} />
                <DrawerItem
                  icon="BookOpenCheck"
                  label={studying ? "Exit Study mode" : "Study mode"}
                  detail={studying ? "On" : "Tap tagged words for definitions"}
                  onPress={() => run(onStudyMode)}
                />
                <View className="my-3 h-px bg-border" />
                <View className="flex-row items-center justify-between rounded-lg bg-muted/50 px-3 py-2">
                  <View>
                    <Text className="text-button text-foreground">Text size</Text>
                    <Text className="mt-0.5 text-caption text-muted-foreground">{Math.round(fontScale * 100)}%</Text>
                  </View>
                  <View className="flex-row items-center gap-1">
                    <Action
                      icon="Minus"
                      accessibilityLabel="Make text smaller"
                      disabled={fontScale <= 0.8}
                      onPress={() => onFontScaleChange(fontScale - 0.1)}
                    />
                    <Action
                      icon="Plus"
                      accessibilityLabel="Make text larger"
                      disabled={fontScale >= 1.6}
                      onPress={() => onFontScaleChange(fontScale + 0.1)}
                    />
                  </View>
                </View>
              </View>
              </ScrollView>
            ) : tab === "games" ? (
              <View className="flex-1 gap-2">
                <Text className="mb-2 text-sm leading-6 text-muted-foreground">Quick Bible games for reading and recall.</Text>
                <DrawerItem icon="ListOrdered" label="Book order" detail="Arrange Bible books" onPress={() => run(onBookOrder)} />
                <DrawerItem icon="Shuffle" label="Verse scramble" detail="Put a daily verse in order" onPress={() => run(onVerseScramble)} />
                <DrawerItem icon="CircleQuestionMark" label="Verse completion" detail="Fill in a missing word" onPress={() => run(onVerseCompletion)} />
                <DrawerItem icon="SearchCheck" label="Find reference" detail="Match a verse to its location" onPress={() => run(onFindReference)} />
                <DrawerItem icon="CircleQuestionMark" label="Who is?" detail="Guess the Bible person from a clue" onPress={() => run(onWhoIs)} />
                <DrawerItem icon="Shuffle" label="Name scramble" detail="Unscramble an Indonesian Bible name" onPress={() => run(onNameScramble)} />
                <DrawerItem icon="Hash" label="Chapter count" detail="Guess a book’s chapter count" onPress={() => run(onChapterCount)} />
              </View>
            ) : tab === "history" ? (
              history.length ? (
                <ScrollView className="-mx-2 flex-1" contentContainerClassName="gap-1 px-2 pb-3">
                  {history.map((item) => (
                    <DrawerItem
                      key={item.book + ":" + item.chapter}
                      icon="History"
                      label={passageLabel(item)}
                      onPress={() => run(() => onOpenHistoryPassage(item))}
                    />
                  ))}
                </ScrollView>
              ) : (
                <DrawerEmptyState
                  icon="History"
                  title="Your reading trail"
                  message="Chapters you choose will appear here for quick return."
                />
              )
            ) : bookmarks.length ? (
              <ScrollView className="-mx-2 flex-1" contentContainerClassName="gap-1 px-2 pb-3">
                {bookmarks.map((item) => (
                  <View key={item.book + ":" + item.chapter + ":" + item.start + ":" + item.end} className="flex-row items-center">
                    <DrawerItem
                      icon="Bookmark"
                      label={bookmarkLabel(item)}
                      onPress={() => run(() => onOpenBookmark(item))}
                      className="flex-1"
                    />
                    <Action
                      icon="X"
                      accessibilityLabel={"Remove bookmark " + bookmarkLabel(item)}
                      onPress={() => onRemoveBookmark(item)}
                    />
                  </View>
                ))}
              </ScrollView>
            ) : (
              <DrawerEmptyState
                icon="Bookmark"
                title="No saved verses yet"
                message="Select a verse while reading and tap Save to keep it here."
              />
            )}

            <View className="mt-auto border-t border-border pt-4">
              <View className="flex-row items-center gap-2 px-1">
                <View className="h-2 w-2 rounded-full bg-primary" />
                <Text className="text-caption text-muted-foreground">Offline Bible reader</Text>
              </View>
              <Text className="mt-2 px-1 text-[10px] text-muted-foreground">
                Version {getAppVersionLabel(Constants.nativeApplicationVersion, Constants.expoConfig?.version)}
              </Text>
            </View>
            </View>
          </View>
        </ThemeProvider>
      </Modal>
    </>
  );
}

function DrawerTabButton({
  active,
  icon,
  label,
  onPress,
}: {
  active: boolean;
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  const { theme } = useTheme();
  const nativeStyle = active
    ? [drawerTabNativeStyle.button, { backgroundColor: theme.colors.card }]
    : drawerTabNativeStyle.button;
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      className={Platform.OS === "web" ? cn("flex-1 items-center gap-1 rounded-md px-1 py-2", active && "bg-card") : undefined}
      style={Platform.OS === "web" ? undefined : nativeStyle}
      onPress={onPress}
    >
      <LucideIcon name={icon} className={cn("h-4 w-4", active ? "text-primary" : "text-muted-foreground")} />
      <Text className={cn("text-[11px]", active ? "text-foreground" : "text-muted-foreground")}>{label}</Text>
    </Pressable>
  );
}

function DrawerItem({
  icon,
  label,
  detail,
  onPress,
  className,
}: {
  icon: IconName;
  label: string;
  detail?: string;
  onPress: () => void;
  className?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      className={Platform.OS === "web" ? cn("min-h-14 flex-row items-center gap-3 rounded-lg px-3 active:bg-muted", className) : undefined}
      style={Platform.OS === "web" ? undefined : [
        { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 8, paddingHorizontal: 12 },
        className === "flex-1" ? { flex: 1 } : undefined,
      ]}
      onPress={onPress}
    >
      <LucideIcon name={icon} className="h-5 w-5 text-primary" />
      <View className="min-w-0 flex-1">
        <Text className="text-h5 text-card-foreground" numberOfLines={1}>{label}</Text>
        {detail ? <Text className="mt-0.5 text-caption text-muted-foreground" numberOfLines={1}>{detail}</Text> : null}
      </View>
      <LucideIcon name="ChevronRight" className="h-4 w-4 text-muted-foreground" />
    </Pressable>
  );
}

function DrawerEmptyState({ icon, title, message }: { icon: IconName; title: string; message: string }) {
  return (
    <View className="items-center px-5 pt-16">
      <View className="mb-4 h-14 w-14 items-center justify-center rounded-full bg-muted">
        <LucideIcon name={icon} className="h-6 w-6 text-primary" />
      </View>
      <Text className="text-center text-h4 text-card-foreground">{title}</Text>
      <Text className="mt-2 text-center text-caption leading-5 text-muted-foreground">{message}</Text>
    </View>
  );
}

type ActionProps = Omit<PressableProps, "children" | "style"> & {
  icon?: IconName;
  label?: string;
  trail?: IconName;
  variant?: "plain" | "soft" | "primary" | "outline";
  className?: string;
  textClassName?: string;
  style?: StyleProp<ViewStyle>;
};

export function Action({
  icon,
  label,
  trail,
  variant = "plain",
  className,
  textClassName,
  disabled,
  style,
  ...props
}: ActionProps) {
  const { theme } = useTheme();
  const color = variant === "primary" ? "text-primary-foreground" : "text-primary";
  // Keep the native style provider stable when the button changes variants.
  const backgroundColor =
    variant === "primary"
      ? theme.colors.primary
      : variant === "soft"
        ? theme.colors.secondary
        : undefined;
  const background = backgroundColor ? { backgroundColor } : undefined;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      className={Platform.OS === "web" ? cn(
        "min-h-11 min-w-11 flex-row items-center justify-center gap-1.5 rounded px-2 active:opacity-70",
        variant === "outline" && "border border-border",
        disabled && "opacity-40",
        className,
      ) : undefined}
      style={Platform.OS === "web" ? [background, style] : [
        { minHeight: 44, minWidth: 44, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 4, paddingHorizontal: 8,
          ...(variant === "outline" ? { borderWidth: 1, borderColor: theme.colors.border } : {}),
          ...(disabled ? { opacity: 0.4 } : {}),
          ...(className?.includes("rounded-full") ? { borderRadius: 999 } : {}),
          ...(className?.includes("min-h-9") ? { minHeight: 36 } : {}),
          ...(className?.includes("min-w-0") ? { minWidth: 0 } : {}),
          ...(className?.includes("px-3") ? { paddingHorizontal: 12 } : {}),
        }, background, style,
      ]}
      {...props}
    >
      {icon ? <LucideIcon name={icon} className={cn("h-[18px] w-[18px]", color)} /> : null}
      {label ? (
        <Text className={cn("text-button", color, textClassName)} numberOfLines={1}>
          {label}
        </Text>
      ) : null}
      {trail ? <LucideIcon name={trail} className={cn("h-4 w-4", color)} /> : null}
    </Pressable>
  );
}

export function ReaderFooter({ children }: { children: ReactNode }) {
  return <View className="border-t border-border bg-card px-6 pb-1 pt-2">{children}</View>;
}
