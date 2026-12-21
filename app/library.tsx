import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, View } from "react-native";
import { Linking } from "react-native";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Action, Masthead, ReaderFooter, ReaderScreen } from "@/components/reader/ReaderUI";
import { Text } from "@/components/ui/text";
import LucideIcon from "@/lib/icons/LucideIcon";
import { bundledBible, type Edition } from "@/lib/bible/mySword";
import { currentEdition, useReader } from "@/lib/bible/readerStore";
import { downloadCrossReferenceCopy, readModuleRevision, saveModuleRevision } from "@/lib/bible/platform";
import {
  downloadRemoteBible,
  downloadRemoteModule,
  bundledStrongDictionaryRevision,
  bundledTskeRevision,
  remoteFileRevision,
  strongDictionaryUrl,
  tskeModuleUrl,
  isRemoteBibleNewer,
  loadBibleCatalog,
  type RemoteBible,
} from "@/lib/bible/remoteCatalog";
import { updateDictionary } from "@/lib/bible/strongDictionary";
import { cn } from "@/lib/utils";
import { useTheme } from "@/theming/ThemeProvider";

type LibraryRow =
  | { kind: "edition"; edition: Edition }
  | { kind: "online-catalog" }
  | { kind: "remote-bible"; bible: RemoteBible & { subtitle?: string } }
  | { kind: "empty-editions" };

const bibleCatalogUrl = process.env.EXPO_PUBLIC_BIBLE_CATALOG_URL ?? "";

export default function BibleLibrary() {
  const router = useRouter();
  const { theme } = useTheme();
  const highlight = { backgroundColor: theme.colors.secondary };
  const current = useReader(currentEdition);
  const editions = useReader((state) => state.editions);
  const prepareEditionImport = useReader((state) => state.prepareEditionImport);
  const prepareRemoteEditionImport = useReader((state) => state.prepareRemoteEditionImport);
  const saveImportedEdition = useReader((state) => state.saveImportedEdition);
  const cancelEditionImport = useReader((state) => state.cancelEditionImport);
  const openEdition = useReader((state) => state.openEdition);
  const deleteEdition = useReader((state) => state.deleteEdition);
  const [chosen, setChosen] = useState("");
  const [busy, setBusy] = useState<"import" | "open" | "delete" | null>(null);
  const lock = useRef(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [remoteBibles, setRemoteBibles] = useState<RemoteBible[]>([]);
  const [catalogBusy, setCatalogBusy] = useState(Boolean(bibleCatalogUrl));
  const [updateCheckBusy, setUpdateCheckBusy] = useState(false);
  const [updateCheckFailedUrls, setUpdateCheckFailedUrls] = useState<string[]>([]);
  const [updatesAvailable, setUpdatesAvailable] = useState<string[]>([]);
  const [remoteBusyUrl, setRemoteBusyUrl] = useState("");
  const [moduleUpdates, setModuleUpdates] = useState({ strong: false, tske: false });
  const [moduleCheckFailed, setModuleCheckFailed] = useState(false);
  const [moduleUpdateBusy, setModuleUpdateBusy] = useState(false);
  const [catalogError, setCatalogError] = useState("");
  const [openAfterReplace, setOpenAfterReplace] = useState(false);
  const [dialog, setDialog] = useState<
    | { type: "replace"; incoming: Edition; existing: Edition }
    | { type: "delete"; edition: Edition }
    | null
  >(null);
  const hasDownloadedKslUpdate = editions.some(
    (edition) => edition.id !== bundledBible.id && edition.sourceUrl === bundledBible.sourceUrl,
  );
  const bundledEdition = editions.find((edition) => edition.id === bundledBible.id);
  const alternatives = editions.filter(
    ({ id }) => id !== current.id && !(hasDownloadedKslUpdate && id === bundledBible.id),
  );
  const selected = alternatives.find(({ id }) => id === chosen) ?? alternatives[0];
  const listItems: LibraryRow[] = [
    ...(alternatives.length
      ? alternatives.map((edition): LibraryRow => ({ kind: "edition", edition }))
      : [{ kind: "empty-editions" as const }]),
    { kind: "online-catalog" },
    ...(updatesAvailable.includes(bundledBible.sourceUrl ?? "")
      ? [{ kind: "remote-bible" as const, bible: { name: bundledEdition?.name ?? "", subtitle: bundledEdition?.abbreviation, url: bundledBible.sourceUrl ?? "" } }]
      : []),
    ...remoteBibles
      .filter((bible) => bible.url !== bundledBible.sourceUrl)
      .map((bible): LibraryRow => ({ kind: "remote-bible", bible })),
  ];

  async function loadRemoteBibles() {
    setUpdateCheckBusy(true);
    setUpdateCheckFailedUrls([]);
    setUpdatesAvailable([]);
    if (!bibleCatalogUrl) {
      setCatalogError("Online Bibles are not configured for this build.");
      setCatalogBusy(false);
      try {
        const installedKsl = [...editions].reverse().find((edition) => edition.sourceUrl === bundledBible.sourceUrl);
        const newer = await isRemoteBibleNewer(
          bundledBible.sourceUrl ?? "",
          installedKsl?.remoteLastModified ?? bundledBible.remoteLastModified,
          installedKsl?.remoteRevision ?? bundledBible.remoteRevision,
        );
        if (newer) setUpdatesAvailable([bundledBible.sourceUrl ?? ""]);
        if (newer === null) setUpdateCheckFailedUrls([bundledBible.sourceUrl ?? ""]);
      } catch {
        setUpdateCheckFailedUrls([bundledBible.sourceUrl ?? ""]);
      } finally {
        setUpdateCheckBusy(false);
      }
      return;
    }
    setCatalogBusy(true);
    setCatalogError("");
    try {
      const entries = await loadBibleCatalog(bibleCatalogUrl);
      setRemoteBibles(entries);
      const installed = editions.filter(
        (edition) => edition.sourceUrl && (edition.remoteLastModified || edition.remoteRevision),
      );
      const trackedKsl = [...editions].reverse().find((edition) => edition.sourceUrl === bundledBible.sourceUrl) ?? bundledBible;
      const trackedUrls = new Set<string>();
      const checksToRun = entries.flatMap((bible) => {
        if (trackedUrls.has(bible.url)) return [];
        const edition = [...installed].reverse().find((item) => item.sourceUrl === bible.url);
        if (!edition) return [];
        trackedUrls.add(bible.url);
        return [{ url: bible.url, edition }];
      });
      if (bundledBible.sourceUrl && !trackedUrls.has(bundledBible.sourceUrl)) {
        checksToRun.push({ url: bundledBible.sourceUrl, edition: trackedKsl });
      }
      const checks = await Promise.all(
        checksToRun.map(({ url, edition }) =>
          isRemoteBibleNewer(url, edition.remoteLastModified, edition.remoteRevision)
            .then((newer) => ({ url, newer, failed: newer === null }))
            .catch(() => ({ url, newer: false, failed: true })),
        ),
      );
      setUpdatesAvailable(checks.filter((check) => check.newer).map((check) => check.url));
      setUpdateCheckFailedUrls(checks.filter((check) => check.failed).map((check) => check.url));
    } catch (failure) {
      setRemoteBibles([]);
      setCatalogError(failure instanceof Error ? failure.message : "The Bible list could not be loaded.");
    } finally {
      setUpdateCheckBusy(false);
      setCatalogBusy(false);
    }
  }

  useEffect(() => {
    void loadRemoteBibles();
    void Promise.all([
      remoteFileRevision(strongDictionaryUrl),
      remoteFileRevision(tskeModuleUrl),
      readModuleRevision("strong-dictionary-v3"),
    ]).then(([strong, tske, installedStrong]) => {
      setModuleUpdates({
        strong: Boolean(strong && strong !== (installedStrong ?? bundledStrongDictionaryRevision)),
        tske: Boolean(tske && tske !== bundledTskeRevision),
      });
    }).catch(() => setModuleCheckFailed(true));
  }, []);

  async function openReading() {
    if (router.canGoBack()) router.dismissTo("/reading");
    else router.replace("/reading");
  }

  async function downloadAndOpenBible(bible: RemoteBible) {
    if (remoteBusyUrl || busy !== null) return;
    setRemoteBusyUrl(bible.url);
    setError("");
    setMessage("");
    try {
      const picked = await downloadRemoteBible(bible);
      const prepared = await prepareRemoteEditionImport(picked);
      if (prepared.duplicate) {
        if (
          prepared.duplicate.sourceUrl === bible.url &&
          updatesAvailable.includes(bible.url)
        ) {
          const updated = await saveImportedEdition(prepared.duplicate.id);
          await openEdition(updated);
          await openReading();
          return;
        }
        setChosen(prepared.duplicate.id);
        setOpenAfterReplace(true);
        setDialog({
          type: "replace",
          incoming: prepared.edition,
          existing: prepared.duplicate,
        });
        return;
      }
      const edition = await saveImportedEdition();
      await openEdition(edition);
      await openReading();
    } catch (failure) {
      cancelEditionImport();
      setError(failure instanceof Error ? failure.message : "The Bible could not be downloaded.");
    } finally {
      setRemoteBusyUrl("");
    }
  }

  async function importBible() {
    if (lock.current) return;
    lock.current = true;
    setBusy("import");
    setError("");
    setMessage("");
    try {
      const prepared = await prepareEditionImport();
      if (prepared?.duplicate) {
        setDialog({ type: "replace", incoming: prepared.edition, existing: prepared.duplicate });
      } else if (prepared) {
        const edition = await saveImportedEdition();
        setChosen(edition.id);
        setMessage(edition.name + " is ready to open.");
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "The Bible could not be imported.");
    } finally {
      lock.current = false;
      setBusy(null);
    }
  }

  async function replaceExisting() {
    if (dialog?.type !== "replace" || lock.current) return;
    const existing = dialog.existing;
    setDialog(null);
    lock.current = true;
    setBusy("import");
    setError("");
    setMessage("");
    try {
      const edition = await saveImportedEdition(existing.id);
      setChosen(useReader.getState().editionId === edition.id ? "" : edition.id);
      setMessage(edition.name + " was replaced and is ready to open.");
      if (openAfterReplace) {
        setOpenAfterReplace(false);
        await openEdition(edition);
        await openReading();
      }
    } catch (failure) {
      setOpenAfterReplace(false);
      setError(failure instanceof Error ? failure.message : "The Bible could not be replaced.");
    } finally {
      lock.current = false;
      setBusy(null);
    }
  }

  function dismissDialog() {
    if (dialog?.type === "replace") cancelEditionImport();
    setOpenAfterReplace(false);
    setDialog(null);
  }

  async function removeEdition(edition: Edition) {
    if (lock.current) return;
    setDialog(null);
    lock.current = true;
    setBusy("delete");
    setError("");
    setMessage("");
    try {
      await deleteEdition(edition);
      if (chosen === edition.id) setChosen("");
      setMessage(edition.name + " was removed from this device.");
    } catch {
      setError("This Bible could not be removed. It is still in your library.");
    } finally {
      lock.current = false;
      setBusy(null);
    }
  }

  async function openSelected() {
    if (!selected || lock.current) return;
    lock.current = true;
    setBusy("open");
    setError("");
    setMessage("");
    try {
      await openEdition(selected);
      if (router.canGoBack()) router.dismissTo("/reading");
      else router.replace("/reading");
    } catch {
      setError("This Bible could not be opened. Your current edition is still available.");
    } finally {
      lock.current = false;
      setBusy(null);
    }
  }

  async function downloadCrossReferences() {
    setError("");
    try {
      await downloadCrossReferenceCopy();
    } catch {
      setError("The TSKe cross-reference module could not be downloaded.");
    }
  }

  async function updateStrongDictionary() {
    if (moduleUpdateBusy) return;
    setModuleUpdateBusy(true);
    setError("");
    try {
      const revision = await remoteFileRevision(strongDictionaryUrl);
      await updateDictionary(await downloadRemoteModule(strongDictionaryUrl));
      if (revision) await saveModuleRevision("strong-dictionary-v3", revision);
      setModuleUpdates((current) => ({ ...current, strong: false }));
      setMessage("The Strong dictionary was updated for Study mode.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "The Strong dictionary could not be updated.");
    } finally {
      setModuleUpdateBusy(false);
    }
  }

  return (
    <ReaderScreen>
      <Masthead>
        <Action
          icon="ChevronLeft"
          accessibilityLabel="Back to Reading"
          className="-ml-2"
          disabled={busy !== null}
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/reading"))}
        />
        <Text accessibilityRole="header" className="text-h2 text-foreground">
          Bible library
        </Text>
      </Masthead>
      <FlatList
        className="flex-1"
        contentContainerClassName="px-6 pb-6 pt-5"
        data={listItems}
        keyExtractor={(item) =>
          item.kind === "edition"
            ? item.edition.id
            : item.kind === "remote-bible"
              ? "remote:" + item.bible.url
              : item.kind
        }
        ListHeaderComponent={
          <View>
            <Text accessibilityRole="header" className="mb-2.5 text-h2 text-foreground">
              Currently reading
            </Text>
            <View className="min-h-[76px] flex-row items-center gap-3 rounded border border-border bg-card px-3 py-2.5">
              <View className="flex-1 gap-1">
                {current.name ? (
                  <Text className="text-h2 text-foreground">{current.name}</Text>
                ) : (
                  <ActivityIndicator size="small" color={theme.colors.primary} />
                )}
                {current.abbreviation ? (
                  <Text className="text-caption text-muted-foreground">{current.abbreviation}</Text>
                ) : null}
              </View>
                {current.id === bundledBible.id ? (
                <LucideIcon name="BookOpen" className="h-5 w-5 text-primary" />
              ) : (
                <Action
                  icon="Trash2"
                  accessibilityLabel={"Delete " + current.name}
                  disabled={busy !== null}
                  onPress={() => setDialog({ type: "delete", edition: current })}
                />
              )}
            </View>
            <Text accessibilityRole="header" className="mb-2.5 mt-6 text-h2 text-foreground">
              Switch edition
            </Text>
          </View>
        }
        ListFooterComponent={
          <View className="mt-4 gap-5">
            {error || message || busy ? (
              <View className="flex-row items-start gap-2">
                {busy ? <ActivityIndicator size="small" color={theme.colors.primary} /> : null}
                <Text
                  accessibilityRole={error ? "alert" : undefined}
                  accessibilityLiveRegion="polite"
                  className={cn(
                    "flex-1 text-caption leading-5",
                    error ? "text-destructive" : "text-muted-foreground",
                  )}
                >
                  {error ||
                    message ||
                    (busy === "import"
                      ? "Importing Bible…"
                      : busy === "delete"
                        ? "Removing Bible…"
                        : "Opening Bible…")}
                </Text>
              </View>
            ) : null}
            <View className="gap-2 border-t border-border pt-4">
              <View className="gap-1">
                <Text accessibilityRole="header" className="text-h4 text-foreground">
                  Study resource
                </Text>
                <Text className="text-caption leading-5 text-muted-foreground">
                  TSKe cross-references are checked against the source module. Download the free module for compatible Bible apps.
                </Text>
              </View>
              <Action
                label={moduleCheckFailed ? "Check unavailable · Download TSKe module" : moduleUpdates.tske ? "Update TSKe module" : "Download free TSKe module"}
                icon="Download"
                variant="soft"
                className="self-start"
                onPress={() => void (moduleUpdates.tske ? Linking.openURL(tskeModuleUrl) : downloadCrossReferences())}
              />
              <View className="gap-1">
                <Text className="text-h4 text-foreground">Strong dictionary</Text>
                <Text className="text-caption leading-5 text-muted-foreground">
                  {moduleCheckFailed ? "Update status is unavailable right now." : moduleUpdates.strong ? "A newer Indonesian Strong dictionary is available." : "The bundled Indonesian Strong dictionary is up to date."}
                </Text>
              </View>
              {moduleUpdates.strong ? (
                <Action label={moduleUpdateBusy ? "Updating…" : "Update Strong dictionary"} icon={moduleUpdateBusy ? undefined : "Download"} variant="primary" className="self-start" disabled={moduleUpdateBusy} onPress={() => void updateStrongDictionary()} />
              ) : null}
            </View>
          </View>
        }
        renderItem={({ item }) => {
          if (item.kind === "empty-editions") {
            return (
              <Text className="pb-4 text-caption leading-5 text-muted-foreground">
                Imported Bibles will appear here. Choose a MySword Bible file or load an online list.
              </Text>
            );
          }
          if (item.kind === "online-catalog") {
            return (
              <View className="gap-2 border-t border-border py-5">
                <View className="gap-1">
                  <Text accessibilityRole="header" className="text-h2 text-foreground">
                    Online Bibles
                  </Text>
                  <Text className="text-caption leading-5 text-muted-foreground">
                    Choose and download an edition from the Bible list.
                  </Text>
                </View>
                {catalogBusy ? (
                  <View className="flex-row items-center gap-2 py-1">
                    <ActivityIndicator size="small" color={theme.colors.primary} />
                    <Text className="text-caption text-muted-foreground">Loading Bible list…</Text>
                  </View>
                ) : null}
                {updateCheckBusy ? (
                  <Text className="text-caption text-muted-foreground">Checking for Bible updates…</Text>
                ) : null}
                {!catalogBusy && updateCheckFailedUrls.length > 0 ? (
                  <Text className="text-caption text-muted-foreground">
                    Update status is unavailable right now. You can still download listed Bibles.
                  </Text>
                ) : null}
                {catalogError ? (
                  <View className="flex-row flex-wrap items-center gap-2">
                    <Text accessibilityRole="alert" className="flex-1 text-caption text-muted-foreground">
                      {catalogError}
                    </Text>
                  <Action
                      label="Try again"
                      variant="soft"
                      disabled={catalogBusy || !bibleCatalogUrl}
                      onPress={() => void loadRemoteBibles()}
                    />
                  </View>
                ) : null}
              </View>
            );
          }
          if (item.kind === "remote-bible") {
            const downloading = remoteBusyUrl === item.bible.url;
            const installed = editions.find((edition) => edition.sourceUrl === item.bible.url);
            const updateAvailable = updatesAvailable.includes(item.bible.url);
            const updateUnavailable = updateCheckFailedUrls.includes(item.bible.url);
            return (
              <View className="flex-row items-center gap-2 border-b border-border py-3">
                <View className="min-w-0 flex-1 gap-1">
                  <Text className="text-h5 text-foreground">{item.bible.name}</Text>
                  <Text numberOfLines={1} className="text-caption text-muted-foreground">
                    {item.bible.subtitle ?? "MySword Bible"}
                  </Text>
                </View>
                {downloading ? <ActivityIndicator size="small" color={theme.colors.primary} /> : null}
                <Action
                  label={downloading ? "Downloading…" : updateAvailable ? "Update" : installed ? updateUnavailable ? "Check unavailable" : "Up to date" : "Download"}
                  icon={downloading ? undefined : updateAvailable || !installed ? "Download" : undefined}
                  variant={updateAvailable ? "primary" : "soft"}
                  disabled={busy !== null || remoteBusyUrl !== "" || catalogBusy || (Boolean(installed) && !updateAvailable)}
                  onPress={() => void downloadAndOpenBible(item.bible)}
                />
              </View>
            );
          }

          const edition = item.edition;
          const isSelected = selected?.id === edition.id;
          return (
            <View className="flex-row items-center border-b border-border">
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                disabled={busy !== null || remoteBusyUrl !== ""}
                className="min-h-16 flex-1 flex-row items-center justify-between gap-2 rounded px-2.5 py-2 active:opacity-70"
                style={isSelected ? highlight : undefined}
                onPress={() => {
                  setChosen(edition.id);
                  setError("");
                  setMessage("");
                }}
              >
                <View className="flex-1 gap-1">
                  <Text className="text-h5 text-foreground">{edition.name}</Text>
                  <Text className="text-caption text-muted-foreground">{edition.abbreviation}</Text>
                </View>
                {isSelected ? (
                  <LucideIcon name="Check" className="h-[18px] w-[18px] text-primary" />
                ) : null}
              </Pressable>
              <Action
                icon="Trash2"
                accessibilityLabel={"Delete " + edition.name}
                disabled={busy !== null || remoteBusyUrl !== ""}
                onPress={() => setDialog({ type: "delete", edition })}
              />
            </View>
          );
        }}
      />
      <ReaderFooter>
        <View className="flex-row gap-2">
          <Action
            icon="Plus"
            label="Import Bible"
            variant={selected ? "soft" : "primary"}
            className="flex-1"
            disabled={busy !== null}
            onPress={() => void importBible()}
          />
          {selected ? (
            <Action
              label={"Open " + selected.abbreviation}
              variant="primary"
              className="flex-[1.3]"
              disabled={busy !== null}
              onPress={() => void openSelected()}
            />
          ) : null}
        </View>
      </ReaderFooter>
      <AlertDialog
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open) dismissDialog();
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {dialog?.type === "replace" ? "Replace this Bible file?" : "Delete this Bible?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {dialog?.type === "replace"
                ? `A file named “${dialog.incoming.sourceName}” is already in your library. Replace the existing copy?`
                : dialog?.type === "delete"
                  ? `Remove “${dialog.edition.name}” from this device? You can import it again later.`
                  : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onPress={dismissDialog}>
              <Text>Cancel</Text>
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive"
              onPress={() => {
                if (dialog?.type === "replace") void replaceExisting();
                else if (dialog?.type === "delete") void removeEdition(dialog.edition);
              }}
            >
              <Text>{dialog?.type === "replace" ? "Replace" : "Delete"}</Text>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ReaderScreen>
  );
}
