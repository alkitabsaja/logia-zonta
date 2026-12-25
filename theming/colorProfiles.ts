import type { Theme } from "./Theme";
import darkTheme from "./themes/dark";
import lightTheme from "./themes/light";

export const colorProfiles = [
  { id: "paper", name: "Paper & Asphalt", background: "#efede3", foreground: "#302f2c", darkBackground: "#302f2c", darkForeground: "#efede3" },
  { id: "cool-ash", name: "Cool Ash & Inky Blue", background: "#e2e5e8", foreground: "#1e2a38", darkBackground: "#1e2a38", darkForeground: "#e2e5e8" },
  { id: "milk", name: "Milk & Gray Blue", background: "#fffdf6", foreground: "#2b323f", darkBackground: "#2b323f", darkForeground: "#fffdf6" },
  { id: "beige-pine", name: "Beige & Pine", background: "#fef7e5", foreground: "#00311e", darkBackground: "#00311e", darkForeground: "#fef7e5" },
  { id: "cool-brown", name: "Cool Brown & Clear Sky", background: "#c7d2dd", foreground: "#342626", darkBackground: "#342626", darkForeground: "#c7d2dd" },
  { id: "ivory-blackberries", name: "Ivory & Juicy Blackberries", background: "#edebe7", foreground: "#434451", darkBackground: "#434451", darkForeground: "#edebe7" },
  { id: "butter-paynes-gray", name: "Butter Yellow & Payne’s Gray", background: "#f2e6b1", foreground: "#565e73", darkBackground: "#565e73", darkForeground: "#f2e6b1" },
  { id: "black-blanche", name: "Black & Blanche Dalmond", background: "#f6e9c7", foreground: "#000000", darkBackground: "#000000", darkForeground: "#f6e9c7" },
  { id: "old-lace-cordovan", name: "Old Lace & Cordovan", background: "#fff6e7", foreground: "#8c2f39", darkBackground: "#8c2f39", darkForeground: "#fff6e7" },
  { id: "espresso-butter", name: "Espresso & Butter", background: "#ffedab", foreground: "#301c1b", darkBackground: "#301c1b", darkForeground: "#ffedab" },
  { id: "petal-dark-brown", name: "Petal Pink & Dark Brown", background: "#f2e2e0", foreground: "#5c4033", darkBackground: "#5c4033", darkForeground: "#f2e2e0" },
  { id: "ochre-floral-white", name: "Ochre & Floral White", background: "#fffaf0", foreground: "#cc7722", darkBackground: "#cc7722", darkForeground: "#fffaf0" },
  { id: "dark-cocoa-lavender", name: "Dark Cocoa & Lavender Mist", background: "#d8c7de", foreground: "#352928", darkBackground: "#352928", darkForeground: "#d8c7de" },
  { id: "moss-eggshell", name: "Moss & Eggshell", background: "#f0eadc", foreground: "#576238", darkBackground: "#576238", darkForeground: "#f0eadc" },
] as const;

export const COLOR_PROFILE_IDS = colorProfiles.map(({ id }) => id);

function hexToHsl(hex: string) {
  const normalized = hex.replace("#", "");
  const red = parseInt(normalized.slice(0, 2), 16) / 255;
  const green = parseInt(normalized.slice(2, 4), 16) / 255;
  const blue = parseInt(normalized.slice(4, 6), 16) / 255;
  const maximum = Math.max(red, green, blue);
  const minimum = Math.min(red, green, blue);
  const delta = maximum - minimum;
  const lightness = (maximum + minimum) / 2;
  let hue = 0;
  let saturation = 0;
  if (delta !== 0) {
    saturation = delta / (1 - Math.abs(2 * lightness - 1));
    if (maximum === red) hue = ((green - blue) / delta) % 6;
    else if (maximum === green) hue = (blue - red) / delta + 2;
    else hue = (red - green) / delta + 4;
    hue *= 60;
    if (hue < 0) hue += 360;
  }
  return `hsl(${Math.round(hue)} ${Math.round(saturation * 100)}% ${Math.round(lightness * 100)}%)`;
}

export function colorProfileTheme(profileId: string, isDark: boolean): Theme | undefined {
  const profile = colorProfiles.find(({ id }) => id === profileId);
  if (!profile) return undefined;
  const backgroundHsl = hexToHsl(isDark ? profile.darkBackground : profile.background);
  const foregroundHsl = hexToHsl(isDark ? profile.darkForeground : profile.foreground);
  return {
    ...(isDark ? darkTheme : lightTheme),
    name: `${profile.id}-${isDark ? "dark" : "light"}`,
    colors: {
      ...(isDark ? darkTheme.colors : lightTheme.colors),
      background: backgroundHsl,
      foreground: foregroundHsl,
      card: backgroundHsl,
      cardForeground: foregroundHsl,
      popover: backgroundHsl,
      popoverForeground: foregroundHsl,
      primary: foregroundHsl,
      primaryForeground: backgroundHsl,
      secondary: isDark ? "hsl(0 0% 100% / 0.12)" : "hsl(0 0% 100% / 0.55)",
      secondaryForeground: foregroundHsl,
      muted: isDark ? "hsl(0 0% 100% / 0.08)" : "hsl(0 0% 0% / 0.06)",
      mutedForeground: foregroundHsl,
      accent: isDark ? "hsl(0 0% 100% / 0.08)" : "hsl(0 0% 0% / 0.06)",
      accentForeground: foregroundHsl,
      border: isDark ? "hsl(0 0% 100% / 0.18)" : "hsl(0 0% 0% / 0.16)",
      input: isDark ? "hsl(0 0% 100% / 0.18)" : "hsl(0 0% 0% / 0.16)",
      ring: foregroundHsl,
    },
  };
}

export const colorProfileThemes = colorProfiles.flatMap(({ id }) => [colorProfileTheme(id, false)!, colorProfileTheme(id, true)!]);
