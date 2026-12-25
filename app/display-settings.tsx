import { useRouter } from "expo-router";
import { Pressable, ScrollView, View } from "react-native";

import { Action, Masthead, ReaderScreen } from "@/components/reader/ReaderUI";
import { Text } from "@/components/ui/text";
import { useReader } from "@/lib/bible/readerStore";
import { useTheme } from "@/theming/ThemeProvider";
import { colorProfiles } from "@/theming/colorProfiles";
import lightTheme from "@/theming/themes/light";
import darkTheme from "@/theming/themes/dark";
import { useColorScheme } from "@/lib/useColorScheme";
import { readingFontStyle, type ReadingFont } from "@/theming/reader-fonts";

const readingFontOptions: { id: ReadingFont; label: string }[] = [
  { id: "dm-serif", label: "DM Serif" },
  { id: "cormorant-garamond", label: "Cormorant Garamond" },
  { id: "dm-sans", label: "DM Sans" },
  { id: "inter", label: "Inter" },
];

export default function DisplaySettings() {
  const router = useRouter();
  const fontScale = useReader((state) => state.fontScale);
  const setFontScale = useReader((state) => state.setFontScale);
  const readingFont = useReader((state) => state.readingFont);
  const setReadingFont = useReader((state) => state.setReadingFont);
  const readingFontWeight = useReader((state) => state.readingFontWeight);
  const setReadingFontWeight = useReader((state) => state.setReadingFontWeight);
  const colorProfile = useReader((state) => state.colorProfile);
  const setColorProfile = useReader((state) => state.setColorProfile);
  const appearance = useReader((state) => state.appearance);
  const setAppearance = useReader((state) => state.setAppearance);
  const { theme } = useTheme();
  const { isDarkColorScheme } = useColorScheme();
  const isDarkPalette = appearance === "dark" || (appearance === "system" && isDarkColorScheme);

  return (
    <ReaderScreen>
      <Masthead>
        <Action icon="ArrowLeft" accessibilityLabel="Back" onPress={() => { if (router.canGoBack()) router.back(); else router.replace("/reading"); }} />
        <Text className="flex-1 text-h4 text-foreground">Display settings</Text>
      </Masthead>
      <ScrollView className="flex-1" contentContainerClassName="gap-6 px-6 py-6">
        <View className="gap-3">
          <View>
            <Text className="text-h5 text-foreground">Text size</Text>
            <Text className="mt-1 text-caption text-muted-foreground">Adjust the Bible text in the reader.</Text>
          </View>
          <View className="flex-row items-center justify-between rounded-xl border border-border bg-card p-3">
            <Text className="text-button text-card-foreground">{Math.round(fontScale * 100)}%</Text>
            <View className="flex-row gap-2">
              <Action icon="Minus" label="Smaller" accessibilityLabel="Make text smaller" disabled={fontScale <= 0.8} onPress={() => setFontScale(fontScale - 0.1)} />
              <Action icon="Plus" label="Larger" accessibilityLabel="Make text larger" disabled={fontScale >= 1.6} onPress={() => setFontScale(fontScale + 0.1)} />
            </View>
          </View>
        </View>

        <View className="gap-3">
          <View>
            <Text className="text-h5 text-foreground">Reading font</Text>
            <Text className="mt-1 text-caption text-muted-foreground">Choose the typeface and weight for Bible text.</Text>
          </View>
          <View className="gap-2">
            {readingFontOptions.map((option) => (
              <FontOption
                key={option.id}
                label={option.label}
                font={option.id}
                weight={readingFontWeight}
                selected={readingFont === option.id}
                onPress={() => setReadingFont(option.id)}
              />
            ))}
          </View>
          <View className="flex-row gap-2">
            {(["standard", "semibold"] as const).map((weight) => {
              const selected = readingFontWeight === weight;
              return (
                <Pressable
                  key={weight}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  className={`min-h-11 flex-1 items-center justify-center rounded-lg border px-3 ${selected ? "border-primary bg-primary" : "border-border bg-card"}`}
                  onPress={() => setReadingFontWeight(weight)}
                >
                  <Text className={`text-button ${selected ? "text-primary-foreground" : "text-foreground"}`}>
                    {weight === "standard" ? "Standard" : "Semibold"}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View className="gap-3">
          <View>
            <Text className="text-h5 text-foreground">Appearance</Text>
            <Text className="mt-1 text-caption text-muted-foreground">Choose light, dark, or follow your device.</Text>
          </View>
          <ProfileOption
            label="System"
            detail="Follow your device appearance"
            selected={appearance === "system"}
            background={theme.colors.background ?? "#efede3"}
            foreground={theme.colors.foreground ?? "#302f2c"}
            onPress={() => setAppearance("system")}
          />
          <ProfileOption
            label="Light"
            detail="Always use the light appearance"
            selected={appearance === "light"}
            background={lightTheme.colors.background ?? "#efede3"}
            foreground={lightTheme.colors.foreground ?? "#302f2c"}
            onPress={() => setAppearance("light")}
          />
          <ProfileOption
            label="Dark"
            detail="Always use the dark appearance"
            selected={appearance === "dark"}
            background={darkTheme.colors.background ?? "#302f2c"}
            foreground={darkTheme.colors.foreground ?? "#efede3"}
            onPress={() => setAppearance("dark")}
          />
        </View>

        <View className="gap-3">
          <View>
            <Text className="text-h5 text-foreground">Color profile</Text>
            <Text className="mt-1 text-caption text-muted-foreground">Your selection is saved on this device.</Text>
          </View>
          {colorProfiles.map((profile) => (
            <ProfileOption
              key={profile.id}
              label={profile.name}
              detail={`${isDarkPalette ? profile.darkBackground : profile.background} background · ${isDarkPalette ? profile.darkForeground : profile.foreground} text`}
              selected={colorProfile === profile.id}
              background={isDarkPalette ? profile.darkBackground : profile.background}
              foreground={isDarkPalette ? profile.darkForeground : profile.foreground}
              onPress={() => setColorProfile(profile.id)}
            />
          ))}
        </View>
      </ScrollView>
    </ReaderScreen>
  );
}

function FontOption({ label, font, weight, selected, onPress }: {
  label: string;
  font: ReadingFont;
  weight: "standard" | "semibold";
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      className={`min-h-16 flex-row items-center justify-between rounded-xl border px-3 ${selected ? "border-primary bg-card" : "border-border bg-card"}`}
      onPress={onPress}
    >
      <Text className="text-button text-card-foreground">{label}</Text>
      <Text className="text-2xl text-card-foreground" style={readingFontStyle(font, weight)}>Abc</Text>
    </Pressable>
  );
}

function ProfileOption({ label, detail, selected, background, foreground, onPress }: {
  label: string;
  detail: string;
  selected: boolean;
  background: string;
  foreground: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      className={`min-h-20 flex-row items-center gap-3 rounded-xl border p-3 ${selected ? "border-primary" : "border-border"}`}
      onPress={onPress}
    >
      <View className="h-12 w-12 rounded-lg border border-border" style={{ backgroundColor: background }}>
        <View className="absolute bottom-2 right-2 h-3 w-3 rounded-full" style={{ backgroundColor: foreground }} />
      </View>
      <View className="min-w-0 flex-1">
        <Text className="text-button text-foreground">{label}</Text>
        <Text className="mt-1 text-caption text-muted-foreground">{detail}</Text>
      </View>
      {selected ? <Text className="text-button text-primary">Selected</Text> : null}
    </Pressable>
  );
}
