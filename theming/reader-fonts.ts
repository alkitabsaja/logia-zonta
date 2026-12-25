import { CormorantGaramond_400Regular, CormorantGaramond_600SemiBold } from "@expo-google-fonts/cormorant-garamond";
import { DMSerifText_400Regular, DMSerifText_400Regular_Italic } from "@expo-google-fonts/dm-serif-text";
import { Inter_400Regular, Inter_600SemiBold } from "@expo-google-fonts/inter";

export const readerFonts = {
  DMSans_Regular: require("../assets/fonts/dm-sans-regular.ttf"),
  DMSans_SemiBold: require("../assets/fonts/dm-sans-semibold.ttf"),
  Inter_400Regular,
  Inter_600SemiBold,
  CormorantGaramond_400Regular,
  CormorantGaramond_600SemiBold,
  DMSerifText_400Regular,
  DMSerifText_400Regular_Italic,
};

export type ReadingFont = "dm-serif" | "cormorant-garamond" | "dm-sans" | "inter";
export type ReadingFontWeight = "standard" | "semibold";

export function readingFontStyle(font: ReadingFont, weight: ReadingFontWeight) {
  const fontFamilies: Record<ReadingFont, { standard: string; semibold: string }> = {
    "dm-serif": { standard: "DMSerifText_400Regular", semibold: "DMSerifText_400Regular" },
    "cormorant-garamond": { standard: "CormorantGaramond_400Regular", semibold: "CormorantGaramond_600SemiBold" },
    "dm-sans": { standard: "DMSans_Regular", semibold: "DMSans_SemiBold" },
    inter: { standard: "Inter_400Regular", semibold: "Inter_600SemiBold" },
  };
  return {
    fontFamily: fontFamilies[font][weight],
    ...(font === "dm-serif" && weight === "semibold" ? { fontWeight: "600" as const } : {}),
  };
}
