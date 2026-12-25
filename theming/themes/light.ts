import type { Theme } from "../Theme";

const lightTheme: Theme = {
  name: "light",
  colors: {
    background: "hsl(47.1429 46.6667% 94.1176%)",
    foreground: "hsl(82.5 10.2564% 15.2941%)",
    card: "hsl(46.1538 61.9048% 95.8824%)",
    cardForeground: "hsl(82.5 10.2564% 15.2941%)",
    popover: "hsl(46.1538 61.9048% 95.8824%)",
    popoverForeground: "hsl(82.5 10.2564% 15.2941%)",
    primary: "hsl(122.6087 17.5573% 25.6863%)",
    primaryForeground: "hsl(0 0% 100%)",
    secondary: "hsl(72.8571 25.9259% 89.4118%)",
    secondaryForeground: "hsl(82.5 10.2564% 15.2941%)",
    tertiary: "hsl(122.6087 17.5573% 25.6863%)",
    tertiaryForeground: "hsl(0 0% 100%)",
    muted: "hsl(72.8571 25.9259% 89.4118%)",
    mutedForeground: "hsl(81.1765 9.9415% 33.5294%)",
    accent: "hsl(72.8571 25.9259% 89.4118%)",
    accentForeground: "hsl(82.5 10.2564% 15.2941%)",
    success: "hsl(122.6087 17.5573% 25.6863%)",
    successForeground: "hsl(0 0% 100%)",
    warning: "hsl(31.6981 68.8312% 30.1961%)",
    warningForeground: "hsl(0 0% 100%)",
    destructive: "hsl(348.595 59.0244% 40.1961%)",
    destructiveForeground: "hsl(0 0% 100%)",
    border: "hsl(56.6667 18.3673% 80.7843%)",
    notification: "hsl(72.8571 25.9259% 89.4118%)",
    input: "hsl(56.6667 18.3673% 80.7843%)",
    ring: "hsl(122.6087 17.5573% 25.6863%)",
    overlay: "hsl(0 0% 0%)",
  },
  typography: {
    h1: {
      fontSize: "24px",
      fontFamily: "DMSerifText_400Regular",
      fontWeight: "700",
    },
    h2: {
      fontSize: "21px",
      fontFamily: "DMSerifText_400Regular",
      fontWeight: "700",
    },
    h3: {
      fontSize: "20px",
      fontFamily: "DMSans_SemiBold",
    },
    h4: {
      fontSize: "18px",
      fontFamily: "DMSans_SemiBold",
    },
    h5: {
      fontSize: "16px",
      fontFamily: "DMSans_SemiBold",
    },
    h6: {
      fontSize: "14px",
      fontFamily: "DMSans_SemiBold",
    },
    body: {
      fontSize: "19px",
      fontFamily: "DMSerifText_400Regular",
    },
    caption: {
      fontSize: "13px",
      fontFamily: "DMSans_Regular",
    },
    button: {
      fontSize: "14px",
      fontFamily: "DMSans_SemiBold",
    },
    subtitle: {
      fontSize: "14px",
      fontFamily: "DMSerifText_400Regular_Italic",
    },
  },
};

export default lightTheme;
