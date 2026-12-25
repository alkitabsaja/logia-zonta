import "@/global.css";
import "@/appearance-polyfill";

import {
  Theme as NavigationTheme,
  ThemeProvider as NavigationThemeProvider,
  DefaultTheme as NavigationDefaultTheme,
  DarkTheme as NavigationDarkTheme,
} from "expo-router/react-navigation";
import { Stack } from "expo-router/stack";
import { StatusBar } from "expo-status-bar";
import * as React from "react";
import { Platform, Pressable, View } from "react-native";
import { useColorScheme } from "@/lib/useColorScheme";
import { ThemeProvider, useTheme } from "@/theming/ThemeProvider";
import darkTheme from "@/theming/themes/dark";
import lightTheme from "@/theming/themes/light";
import { colorProfileTheme, colorProfileThemes } from "@/theming/colorProfiles";
import { useFonts } from "expo-font";
import { readerFonts } from "@/theming/reader-fonts";
import { useReader } from "@/lib/bible/readerStore";
import { PortalHost } from "@rn-primitives/portal";
import { WebPortalContext } from "@/components/WebPortalContext";
import * as SplashScreen from "expo-splash-screen";
import { Text } from "@/components/ui/text";

SplashScreen.preventAutoHideAsync();

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from "expo-router";

function RootContent() {
  const hasMounted = React.useRef(false);
  const [updateWaiting, setUpdateWaiting] = React.useState<ServiceWorker | null>(null);
  const initializeReader = useReader((state) => state.initialize);

  React.useEffect(() => {
    void initializeReader();
  }, [initializeReader]);
  const [portalContainer, setPortalContainer] = React.useState<View | null>(null);
  const { isDarkColorScheme } = useColorScheme();
  const { theme, setTheme } = useTheme();
  const colorProfile = useReader((state) => state.colorProfile);
  const appearance = useReader((state) => state.appearance);
  const [isColorSchemeLoaded, setIsColorSchemeLoaded] = React.useState(false);

  const [fontsLoaded, fontError] = useFonts(readerFonts);
  const isLoadingFonts = !fontsLoaded && !fontError;

  React.useEffect(() => {
    const isDarkAppearance = appearance === "dark" || (appearance === "system" && isDarkColorScheme);
    const profileTheme = colorProfileTheme(colorProfile, isDarkAppearance);
    setTheme(profileTheme?.name ?? (isDarkAppearance ? "dark" : "light"));
  }, [appearance, colorProfile, isDarkColorScheme, setTheme]);

  React.useEffect(() => {
    if (
      Platform.OS !== "web" ||
      process.env.NODE_ENV !== "production" ||
      !("serviceWorker" in navigator)
    ) return;
    let active = true;
    let refreshing = false;
    void navigator.serviceWorker.getRegistration().then((registration) => {
      if (!active || !registration) return;
      if (registration.waiting) setUpdateWaiting(registration.waiting);
      registration.addEventListener("updatefound", () => {
        const installing = registration.installing;
        installing?.addEventListener("statechange", () => {
          if (active && installing.state === "installed" && navigator.serviceWorker.controller) {
            setUpdateWaiting(installing);
          }
        });
      });
    });
    const onControllerChange = () => {
      if (refreshing) return;
      refreshing = true;
      // eslint-disable-next-line no-undef
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
    return () => {
      active = false;
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
    };
  }, []);

  const navigationTheme: NavigationTheme = React.useMemo(() => {
    const navigationThemeBase = isDarkColorScheme ? NavigationDarkTheme : NavigationDefaultTheme;
    const baseColors = navigationThemeBase.colors;
    return {
      ...navigationThemeBase,
      colors: {
        ...baseColors,
        background: theme.colors.background ?? baseColors.background,
        border: theme.colors.border ?? baseColors.border,
        card: theme.colors.card ?? baseColors.card,
        notification: theme.colors.destructive ?? baseColors.notification,
        primary: theme.colors.primary ?? baseColors.primary,
        text: theme.colors.foreground ?? baseColors.text,
      },
    };
  }, [theme, isDarkColorScheme]);

  React.useEffect(() => {
    if (hasMounted.current) {
      return;
    }

    if (Platform.OS === "web" && typeof document !== "undefined") {
      // Adds the background color to the html element to prevent white background on overscroll.
      // eslint-disable-next-line no-undef
      document.documentElement.classList.add("bg-background");
    }
    setIsColorSchemeLoaded(true);
    hasMounted.current = true;
  }, []);

  React.useEffect(() => {
    if (!isLoadingFonts) {
      SplashScreen.hideAsync();
    }
  }, [isLoadingFonts]);

  if (!isColorSchemeLoaded || isLoadingFonts) {
    return null;
  }

  return (
    <WebPortalContext.Provider
      value={{ container: portalContainer as unknown as HTMLElement | null }}
    >
      <NavigationThemeProvider value={navigationTheme}>
        <StatusBar style={theme.name === "dark" || theme.name.endsWith("-dark") ? "light" : "dark"} />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" options={{ title: "Quiet Verse Mobile" }} />
          <Stack.Screen name="reading" options={{ title: "Reading" }} />
          <Stack.Screen name="display-settings" options={{ title: "Display settings" }} />
          <Stack.Screen name="passage" options={{ title: "Choose passage" }} />
          <Stack.Screen name="library" options={{ title: "Bible library" }} />
          <Stack.Screen name="search" options={{ title: "Search the Bible" }} />
          <Stack.Screen name="plans" options={{ title: "Reading plans" }} />
          <Stack.Screen name="memorize" options={{ title: "Memorize verses" }} />
          <Stack.Screen name="today" options={{ title: "Today" }} />
          <Stack.Screen name="book-order" options={{ title: "Book order" }} />
          <Stack.Screen name="verse-scramble" options={{ title: "Verse scramble" }} />
          <Stack.Screen name="verse-completion" options={{ title: "Verse completion" }} />
          <Stack.Screen name="find-reference" options={{ title: "Find reference" }} />
          <Stack.Screen name="who-is" options={{ title: "Who is?" }} />
          <Stack.Screen name="name-scramble" options={{ title: "Name scramble" }} />
          <Stack.Screen name="chapter-count" options={{ title: "Chapter count" }} />
          <Stack.Screen name="privacy-policy" options={{ title: "Privacy policy" }} />
          <Stack.Screen name="terms-of-service" options={{ title: "Terms of Service" }} />
        </Stack>
        {updateWaiting ? (
          <View className="absolute bottom-5 left-4 right-4 z-50 flex-row items-center justify-between gap-4 rounded-xl border border-border bg-card px-4 py-3 shadow-lg web:mx-auto web:max-w-xl">
            <Text className="flex-1 text-sm text-card-foreground">A refreshed version of Quiet Verse is ready.</Text>
            <Pressable
              accessibilityRole="button"
              className="rounded-lg bg-primary px-4 py-2"
              onPress={() => updateWaiting.postMessage("SKIP_WAITING")}
            >
              <Text className="text-sm text-primary-foreground">Refresh</Text>
            </Pressable>
          </View>
        ) : null}
        {
          // View used as a portal container on web
          <View
            // eslint-disable-next-line react-native/no-inline-styles
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              pointerEvents: "none",
            }}
            ref={setPortalContainer}
          />
        }
        {
          // PortalHost used as a portal container on native
          <PortalHost />
        }
      </NavigationThemeProvider>
    </WebPortalContext.Provider>
  );
}

export default function RootLayout() {
  const { isDarkColorScheme } = useColorScheme();

  return (
    <ThemeProvider
      initialThemeName={isDarkColorScheme ? "dark" : "light"}
      themes={[lightTheme, darkTheme, ...colorProfileThemes]}
    >
      <RootContent />
    </ThemeProvider>
  );
}

