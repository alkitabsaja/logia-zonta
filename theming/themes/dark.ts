import type { Theme } from "../Theme";
import lightTheme from "./light";

const darkTheme: Theme = {
  name: "dark",
  colors: {
    background: "hsl(90 11.7647% 13.3333%)",
    foreground: "hsl(45 43.4783% 90.9804%)",
    card: "hsl(96 11.6279% 16.8627%)",
    cardForeground: "hsl(45 43.4783% 90.9804%)",
    popover: "hsl(96 11.6279% 16.8627%)",
    popoverForeground: "hsl(45 43.4783% 90.9804%)",
    primary: "hsl(96.7742 28.4404% 78.6275%)",
    primaryForeground: "hsl(114.5455 14.6667% 14.7059%)",
    secondary: "hsl(105 10.1695% 23.1373%)",
    secondaryForeground: "hsl(45 43.4783% 90.9804%)",
    tertiary: "hsl(96.7742 28.4404% 78.6275%)",
    tertiaryForeground: "hsl(114.5455 14.6667% 14.7059%)",
    muted: "hsl(105 10.1695% 23.1373%)",
    mutedForeground: "hsl(68.5714 14.8936% 72.3529%)",
    accent: "hsl(105 10.1695% 23.1373%)",
    accentForeground: "hsl(45 43.4783% 90.9804%)",
    success: "hsl(96.7742 28.4404% 78.6275%)",
    successForeground: "hsl(114.5455 14.6667% 14.7059%)",
    warning: "hsl(36.4286 84.8485% 74.1176%)",
    warningForeground: "hsl(32.4324 56.9231% 12.7451%)",
    destructive: "hsl(355.3247 100% 84.902%)",
    destructiveForeground: "hsl(343.75 53.3333% 17.6471%)",
    border: "hsl(85.2632 12.1019% 30.7843%)",
    notification: "hsl(105 10.1695% 23.1373%)",
    input: "hsl(85.2632 12.1019% 30.7843%)",
    ring: "hsl(96.7742 28.4404% 78.6275%)",
    overlay: "hsl(0 0% 0%)",
  },
  typography: lightTheme.typography,
};

export default darkTheme;
