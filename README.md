# Quiet Verse Mobile

Quiet Verse is a small Bible reader for Android and iPhone. The bundled Kitab Suci Literal (KSL) New Testament opens offline and contains 27 books, Matthew through Revelation. The passage picker selects a book and chapter, and tapping a verse reveals Copy and Share. The Bible library imports compatible MySword SQLite Bible files from the device, including ZIP and gzip downloads, or from a build-configured online catalog. Set EXPO_PUBLIC_BIBLE_CATALOG_URL to a plain-text one-URL-per-line list or JSON catalog. Tapping an online Bible downloads, validates, saves, and opens it. The library checks GitHub revisions or Last-Modified dates and offers an update when a newer copy is available. Encrypted editions open in MySword. The app remembers the selected edition and passage locally.

## App structure

- Expo Router opens the reader at /reading. /passage and /library handle navigation and editions.
- The public privacy policy is available at /privacy-policy for sharing with app store listings.
- The public Terms of Service is available at /terms-of-service.
- /book-order is an offline game that asks readers to drag ten books by a dedicated grip into canonical order, with whole Bible, Old Testament, and New Testament rounds.
- The reader menu’s Games tab also includes Verse scramble, Verse completion, and Find reference. They draw from all cached daily verse lists and use the active Bible edition, so downloaded lists remain playable offline.
- Who is? is an offline multiple-choice game with Bible character clues, names, and references from the alkitabsaja NT names list. Ambiguous shared-name entries and the place entry for Ephraim are omitted.
- Name scramble is an offline letter-tile game that uses Indonesian name spellings from the bundled Strong dictionary when available, with the NT names list as a fallback.
- Game results use bold, high-contrast feedback panels, with answer choices highlighted after a correct response.
- Chapter count is an offline game that asks how many chapters each book has, using the fixed 66-book canon and its standard chapter counts.
- The reader uses the source file’s paragraph breaks and hides study annotations. The bundled KSL retains its original Strong’s tags.
- Native builds use Expo SQLite and the app’s local documents directory. The web preview uses SQLite in WebAssembly and browser storage. The browser can read the bundled edition after loading the app and its assets.
- The Linen and Ink theme bundles DM Serif Text, DM Sans, Inter, and Cormorant Garamond for offline reading. Display Settings lets readers choose the Bible text family and standard or semibold weight.
- Display settings are available from the reader menu. Text size, appearance, and color profile are saved on the device; each color profile has light and dark treatments, alongside System, Light, and Dark appearance choices. Fonts are bundled for offline use.
- The web export generates a static HTML page for each route, including the privacy policy and Terms of Service. The published web app can be installed as a PWA. It caches the app shell and files as they load, so previously opened content remains available offline. While open, it checks the server for a newer build every six hours and offers a refresh when one is ready. Install and offline support require the published HTTPS web app; the development preview does not register the service worker.
- Vercel builds the web export from the repository root and serves the generated dist directory with clean URLs, so routes such as /privacy-policy and /terms-of-service resolve directly.

Study mode underlines tagged words in the full chapter. Tap a word for a definition from the bundled Indonesian Strong dictionary. Tap a verse to browse its Treasury of Scripture Knowledge Expanded (TSKe) cross-references. Both modules work offline; Study mode also offers their files for free download. Cross-references to books absent from the selected Bible are listed but unavailable until an edition with those books is imported. See `assets/bibles/SOURCES.md` for source and attribution details.

Reading plans are available from the reader menu. Choose one or combine the New Testament, Old Testament, and whole-Bible presets. Whole-Bible plans start in the New Testament and continue into the Old Testament. Marking a reading done advances to the next assigned chapter or chapters, and progress is saved on the device. Whole-Bible plans can show New Testament readings from the bundled edition; a full Bible edition is needed to continue into the Old Testament. The Today screen in the reader menu brings the active daily verse and current plan chapters together.

Verse memorization is available from the reader menu. The first themed schedule loads by default; readers can select multiple lists, copy or practice each date’s verse using the active Bible edition, and save learned marks on the device. The schedule index and selected schedules are saved for offline use; the screen checks the online index when opened so newly added lists appear.

No account, backend, or environment variables are required.

## Source and distribution

The bundled KSL module comes from the project owner’s [interlinear-bible repository](https://github.com/dennyhalim/interlinear-bible). See [the asset record](assets/bibles/SOURCES.md) for its source revision and metadata, and [MySword’s format documentation](https://www.mysword.info/modules-format) for the module format. Font licenses are in assets/fonts.

Copying or sharing a selected verse includes a link such as `https://kitabsuci.alkitabiah.org/#JHN.3.16`; opening it on the web or Android selects and scrolls to that verse. Search results, Today, Memorize, and saved verses also open their verse or range in the reader. Android declares the host as an App Link. For Android to verify the association and open links directly in an installed app, the host must serve the matching `/.well-known/assetlinks.json` for the published Android package and signing certificate.

Use Draftbit Publishing to make native testing builds and submit to Google Play or the App Store.
