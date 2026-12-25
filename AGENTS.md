# About this app

This file describes this app's stack, structure, and conventions. **Keep it updated and short**: when the app gains a backend, new conventions, or significant structure, edit this file (and the README) in place so future sessions inherit that knowledge. This file is loaded into every session, so it describes the current state only. Never add dated or per-task entries, change logs, or test results, even if earlier ones exist. Put notable decisions in `docs/HISTORY.md` as one line each, and keep this file under about 200 lines.

## Stack

- Expo cross-platform app (iOS / Android / Web), TypeScript (strict), Expo Router (file-based routing under `app/`)
- NativeWind (Tailwind for RN) for styling when the project uses it (`nativewind` in `package.json`); otherwise follow the project's existing styling approach and don't add NativeWind unless asked
- Yarn Berry (v4.x) — check `.yarnrc.yml` for the linker; with Plug'n'Play there is no traditional `node_modules`. Patching dependencies is a last resort; use `yarn patch`, never hand-edit.
- React Query available for server state when a backend is wired
- Path aliases are defined in `tsconfig.json` `paths` — use them instead of long relative imports.

## Theming

Keep colors and typography centralized in the app's existing theme setup (Tailwind config, theme files, or CSS variables) and use them through NativeWind classes (or the project's own styling approach) — never hardcode per screen. When changing colors/typography, update the central definitions. Support both light and dark with readable contrast if the app supports both.

## Conventions

- **Reuse first:** use the app's existing component, icon, and styling libraries and patterns before adding new ones. Check `package.json` and existing components before introducing a dependency.
- **Icons:** use the app's existing icon approach. If icons need NativeWind classes, make sure they go through a wrapper or interop that applies them.
- **Navigation:** set an explicit human-friendly `title` for every screen header — never let route names like `(tabs)` or `products/[id]` appear in the UI. Keep `app/index.tsx` for redirects, not feature UI; use `_layout.tsx` files for stacks/tabs.
- **API routes:** server-only logic can live in Expo Router API routes (`+api.ts` files under `app/`). They require `web.output: "server"` in the app config and run in the preview; secrets they read use unprefixed environment variables, never `EXPO_PUBLIC_`.
- **Fonts:** load through the `expo-font` config plugin (declared in the app config) or `useFonts` in the root layout — follow whichever the app already uses.
- **Screens:** wrap in SafeAreaView (react-native-safe-area-context) and handle scrolling/gestures correctly. Keep bottom tab bars compact — pad content inside screens, not via `tabBarStyle`.
- **Components:** keep components small and focused, follow the app's existing folder structure, and reuse before creating.
- **Performance:** `FlatList`/`SectionList` for long lists — never `ScrollView` + `.map()` for large collections.

## Critical files

- `app/_layout.tsx` — root layout and app-wide providers
- `tailwind.config.js` and `global.css` — NativeWind config and global styles
- `app.config.*` — Expo app config

## Draftbit starter structure (if present)

Apps created from the Draftbit starter ship with the pieces below. Follow them where they exist; don't add them to apps that don't have them.

- **Theming:** `theming/ThemeProvider.tsx` injects theme objects (colors + typography) as CSS variables via NativeWind's `vars()`; typography is flattened (`h1.fontSize` → `--h1-fontSize`). Theme shape in `theming/Theme.ts`, concrete themes in `theming/themes/light.ts` and `dark.ts`, mapped to classes (`text-foreground`, `bg-background`, `text-h1`, `border-border`, …) in `tailwind.config.js`. `lib/useColorScheme.tsx` syncs the system preference. Use `useTheme()` only for raw values; change colors/typography in the theme files.
- **Components:** React Native Reusables (shadcn-style, `@rn-primitives/*`) in `components/ui/`, layout pieces in `components/layout/`, `cn` helper in `lib/utils.ts`. Build higher-level components on these primitives. Without `components/ui/` and `@rn-primitives/*` in `package.json`, compose React Native primitives with NativeWind instead and don't pull `@rn-primitives/*` in unless asked.
- **Icons:** `lib/icons/LucideIcon` wraps Lucide so NativeWind classes apply — `<LucideIcon name="Home" className="h-6 w-6 text-foreground" />`. Don't import from `lucide-react-native` directly, and validate `name` against the wrapper's registry.
- **Portals:** web uses `WebPortalContext`, native uses `PortalHost` from `@rn-primitives/portal`, both set up in `app/_layout.tsx`; the `components/ui/` primitives rely on them.
- **Modals on web:** `react-native` `Modal` renders outside the `ThemeProvider` wrapper on web in apps created before the template fix, so theme classes (`bg-card`, `text-foreground`, `border-border`, …) resolve to nothing and the modal shows up transparent. Prefer the `components/ui/` dialog/sheet primitives or a route; if you use `Modal`, wrap its content in `<ThemeProvider key={theme.name} initialThemeName={theme.name} themes={[theme]}>` with `theme` from `useTheme()`.
- **Alias:** `~/*` maps to the project root, e.g. `import { useTheme } from '~/theming/ThemeProvider';`.

## Current state

<!-- Update this section as the app evolves: connected backend and how data flows,
     key screens and routes, state stores, env vars the app expects, known TODOs. -->

- Firman Hidup Kekal is an offline Bible reader. /reading opens the bundled MySword KSL Indonesian New Testament (27 books, Matthew through Revelation), /passage selects a book and chapter, and /library imports unencrypted MySword Bible modules from device files or the build-configured EXPO_PUBLIC_BIBLE_CATALOG_URL. The catalog may be plain text (one URL per line) or JSON. Tapping an online Bible validates, saves, and opens it; the library checks GitHub file revisions or Last-Modified dates and offers updates when newer versions are available.
- /privacy-policy is a public, shareable privacy policy page describing local storage, optional network connections, sharing, and data retention.
- /terms-of-service is a public, shareable terms page covering app use, imported content, availability, and liability.
- The reader uses MySword paragraph markers and hides study metadata. Native SQLite and the documents directory hold Bible files on iOS and Android. Web uses sql.js and IndexedDB. The Zustand reader store persists the current edition and passage on-device.
- Verse copy and share text includes an OSIS deep link (for example, `https://kitabsuci.alkitabiah.org/#JHN.3.16`). Web root links and native incoming App Links convert the OSIS fragment into a reader route with a unique request ID. The reader must not reopen the target chapter when it is already active, or its chapter effect clears the selected verse. Search, Today, Memorize, and saved bookmarks open and scroll to their target verse or range. Android declares this host as an auto-verified App Link; the host must serve the matching Android `assetlinks.json` for installed builds to open links directly.
- Reading plans are calculated offline from the active Bible edition and saved with reader preferences. Readers can combine the preset New Testament, Old Testament, and whole-Bible chapter schedules; marking a reading done advances its saved chapter progress. Whole-Bible plans start with the New Testament. /today brings together the active daily verse schedule and current chapters from selected plans.
- /memorize defaults to the first themed daily verse schedule from alkitabsaja.github.io and lets readers select multiple schedules. It shows and can copy each of today’s verses, saves selected schedules for offline use, and checks the online index when opened; verse text and memorized marks use the active Bible and local reader preferences.
- /book-order is an offline Bible book ordering game using the fixed canonical 66-book list, independent of the active Bible edition. It offers whole Bible, Old Testament, and New Testament rounds with press-and-hold drag reordering from a dedicated grip.
- The reader menu has a Games tab with Book order, /verse-scramble, /verse-completion, /find-reference, /who-is, and /name-scramble. Verse games draw random references across all cached daily verse lists, use the active Bible edition, and can play offline from those caches. Game results use a shared high-contrast feedback panel.
- /who-is is an offline multiple-choice Bible character clue game. Its bundled name/clue/reference data comes from alkitabsaja.github.io/assets/ntnames.list, with shared-name clues and the Ephraim place entry omitted.
- /name-scramble is an offline tap-to-arrange letter game using Indonesian name spellings from the bundled Strong dictionary, with NT names as fallback.
- /chapter-count is an offline game covering all 66 canonical Bible books, using chapter counts independent of the installed edition.
- The web build statically exports HTML for each route and is an installable PWA. Its service worker caches the app shell and same-origin files as they load for offline use, and checks for new builds every six hours while open, offering a refresh when an update is ready. Installation and offline caching require the published HTTPS web app; the development preview does not register the service worker.
- Linen and Ink bundles DM Serif Text, DM Sans, Inter, and Cormorant Garamond. /display-settings saves reading font family and weight, text size, appearance, and color profile; each color profile has light and dark treatments.
- There is no backend or account. EXPO_PUBLIC_BIBLE_CATALOG_URL is optional and controls the remote Bible catalog in /library. Study mode on /reading shows tagged word definitions from the bundled Indonesian MySword Strong dictionary and TSKe cross-references when a verse is selected. TSKe data for the New Testament is bundled offline; links to books missing from the selected edition remain unavailable. Study mode offers both module files for free download, and a compatible Strong dictionary can be imported on device.
